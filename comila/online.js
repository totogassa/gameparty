// Modo online do site (fora do Claude): os navegadores se ligam direto uns aos outros (WebRTC, pela
// biblioteca Trystero). Servidores públicos servem só para um achar o outro pelo código da sala.
// Quando a rede não deixa ligar direto, os dados passam por servidores MQTT públicos e gratuitos,
// embaralhados com o código da sala.
// Devolve a mesma sala que o Claude oferece ao jogo: presence(), peers(), leave().
'use strict';
(() => {
  if (window.claude || !/(^|\.)github\.io$|^localhost$/.test(location.hostname)) return;
  const EVERY = 50, ALIVE = 1000, GONE = 6000; // ms: envio, sinal de vida, tempo até considerar que saiu
  const okId = s => typeof s === 'string' && /^[cj][a-z0-9]{12}$/.test(s), isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
  let lib = null;
  const load = () => lib ||= new Promise(ok => { const s = document.createElement('script'); s.src = window.COMILA_TRYSTERO || 'trystero.min.js'; s.onload = () => ok(window.Trystero); s.onerror = () => { lib = null; ok(null); }; // sem ela, ainda dá para jogar pelo servidor do meio
    document.head.append(s); });

  // ---- Caminho reserva: o mínimo de MQTT 3.1.1 (conectar, assinar, publicar sem confirmação, sinal de vida)
  const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'], SLOW = 110; // SLOW: ms entre envios por aqui
  const enc = new TextEncoder(), dec = new TextDecoder();
  const pack = (head, ...parts) => { let n = parts.reduce((a, p) => a + p.length, 0); const len = []; do { const b = n % 128; n = n >> 7; len.push(n ? b | 128 : b); } while (n); const out = new Uint8Array(1 + len.length + parts.reduce((a, p) => a + p.length, 0)); out.set([head, ...len]); let o = 1 + len.length; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
  const str = t => { const b = enc.encode(t); return Uint8Array.from([b.length >> 8, b.length & 255, ...b]); };
  function broker(url, topic, onData) {
    let ws = null, up = false, shut = false, buf = new Uint8Array(0), again = 0, tries = 0;
    const open = () => {
      if (shut) return; clearTimeout(again); buf = new Uint8Array(0);
      let w; try { w = ws = new WebSocket(url, 'mqtt'); } catch { return; } w.binaryType = 'arraybuffer';
      const slow = setTimeout(() => w.close(), 8000);
      w.onopen = () => w.send(pack(0x10, str('MQTT'), Uint8Array.of(4, 2, 0, 45), str('comila' + rnd())));
      w.onmessage = e => {
        const d = new Uint8Array(e.data), b = new Uint8Array(buf.length + d.length); b.set(buf); b.set(d, buf.length); buf = b;
        for (;;) {
          let n = 0, k = 1, x = 0, sh = 0; do { if (k >= buf.length || k > 4) return; x = buf[k++]; n |= (x & 127) << sh; sh += 7; } while (x & 128);
          if (n > 65536) return w.close(); if (buf.length < k + n) return;
          const type = buf[0] >> 4, q = buf[0] >> 1 & 3, body = buf.slice(k, k + n); buf = buf.slice(k + n);
          if (type === 2) { if (body[1]) return w.close(); w.send(pack(0x82, Uint8Array.of(0, 1), str(topic), Uint8Array.of(0))); }
          else if (type === 9) { up = true; tries = 0; clearTimeout(slow); }
          else if (type === 3) onData(body.slice(2 + (body[0] << 8 | body[1]) + (q ? 2 : 0)));
        }
      };
      w.onclose = () => { clearTimeout(slow); if (ws !== w) return; up = false; if (!shut) again = setTimeout(open, Math.min(15000, 1000 * 2 ** tries++)); };
    };
    const ping = setInterval(() => { if (up) ws.send(pack(0xc0)); }, 20000);
    const wake = () => { if (!document.hidden && !shut && (!ws || ws.readyState > 1)) { tries = 0; open(); } }; document.addEventListener('visibilitychange', wake);
    open();
    return { send: b => { if (up && ws.readyState === 1 && ws.bufferedAmount < 32768) ws.send(pack(0x30, str(topic), b)); }, close: () => { shut = true; up = false; clearTimeout(again); clearInterval(ping); document.removeEventListener('visibilitychange', wake); if (ws) ws.close(); } };
  }

  // creator: quem criou a sala tem id menor e, no empate, continua comandando a partida.
  async function join(name, creator) {
    const T = await load(), id = (creator ? 'c' : 'j') + rnd(), test = window.COMILA_RELAYS;
    let link = null; try { link = T && T.joinRoom({ appId: 'totogassa-comila-1', maxReceiveBytes: 16384, relayConfig: { warnOnRelayFailure: false, ...(test ? { urls: test } : { redundancy: 8 }) } }, name); } catch {}
    const act = link && link.makeAction('p'), all = new Map(), direct = new Map(); // direct: ligação -> id do jogador
    let my = {}, ver = 0, seq = 0, dirty = true, sentAt = 0, sending = false, open = true, blocked = false, snap = null, wait = [];
    const fresh = new Map(), left = new Map(); // última notícia direta de cada um; quem acabou de sair
    const direct_ = () => [...direct.values()].filter(i => i && Date.now() - fresh.get(i) < 3000);
    const post = (m, target) => act.send(m, { target }).catch(() => {});
    const drop = i => { if (all.delete(i)) snap = null; };

    // Uma só porta para tudo que chega: ligação direta (peerId) ou servidor do meio (peerId vazio).
    const take = (m, peerId) => {
      if (!open || !isObj(m) || !okId(m.i) || m.i === id || !Number.isFinite(m.q)) return;
      const via = !peerId || !!m.f;
      if (via) { if (direct_().includes(m.i)) return; } else { const was = direct.get(peerId); if (was && was !== m.i) return; direct.set(peerId, m.i); fresh.set(m.i, Date.now()); }
      if (Date.now() - (left.get(m.i) || 0) < 3000) return;
      if (m.bye) { if (peerId && !m.f) direct.set(peerId, ''); left.set(m.i, Date.now()); drop(m.i); return; }
      if (!isObj(m.p) || !Number.isFinite(m.v)) return;
      const o = all.get(m.i); if (o && m.q <= o.q) return;
      const d = Array.isArray(m.d) ? m.d.filter(okId).slice(0, 20) : [];
      if (!o || o.v !== m.v) { all.set(m.i, { q: m.q, v: m.v, d, at: Date.now(), peer: { peer: m.i, sameTab: false, isMe: false, kind: 'viewer', guest: false, presence: m.p } }); snap = null; }
      else { o.q = m.q; o.d = d; o.at = Date.now(); }
      if (!o) dirty = true;
      wait.splice(0).forEach(f => f(true));
      // Dois jogadores que não conseguem se ligar direto recebem um ao outro por quem está ligado aos dois.
      if (!via) for (const [k, i] of direct) if (i && i !== m.i && all.has(i) && !all.get(i).d.includes(m.i)) post({ ...m, f: 1 }, k);
    };
    if (link) {
    act.onMessage((m, { peerId }) => take(m, peerId));
    link.onPeerJoin(({ peerId }) => { if (!direct.has(peerId)) direct.set(peerId, ''); dirty = true; });
    link.onPeerLeave(({ peerId }) => { const i = direct.get(peerId), o = all.get(i); direct.delete(peerId); if (o) o.at = Math.min(o.at, Date.now() - GONE + 1500); dirty = true; });
    link.onError(e => { if (e.code === 'peer-connect-failed' || e.code === 'handshake-failed') blocked = true; });
    }

    // Todos dão um alô por segundo no servidor do meio; a partida só passa por ele para quem não está ligado direto.
    const hash = t => crypto.subtle.digest('SHA-256', enc.encode(t)), heard = new Map(); // jogador -> último alô em cada servidor
    const key = await crypto.subtle.importKey('raw', await hash('comila-chave|' + name), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const topic = 'comila/1/' + [...new Uint8Array(await hash('comila-sala|' + name))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
    const mid = (window.COMILA_BROKERS || BROKERS).map((url, k) => broker(url, topic, async b => {
      try {
        const m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12)))); if (!isObj(m) || !okId(m.i) || m.i === id) return;
        if (!heard.has(m.i)) { if (heard.size > 40) return; heard.set(m.i, []); } heard.get(m.i)[k] = Date.now(); take(m, '');
      } catch {}
    }));
    let helloAt = 0, midAt = 0, midVer = -1;
    const far = async (m, to) => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(m)))), b = new Uint8Array(12 + c.length); b.set(iv); b.set(c, 12); for (const k of to) mid[k].send(b); };
    const relay = now => {
      const hello = now - helloAt > ALIVE; if (!hello && !(midVer !== ver && now - midAt >= SLOW)) return;
      const near = direct_(), to = new Set(hello ? mid.keys() : []);
      for (const [i, at] of heard) { const live = mid.map((_, k) => k).filter(k => now - (at[k] || 0) < 4000); if (!live.length) heard.delete(i); else if (!near.includes(i)) to.add(live[0]); }
      if (!to.size) return; if (hello) helloAt = now; midAt = now; midVer = ver;
      far({ i: id, q: ++seq, v: ver, p: my, d: near }, to).catch(() => {});
    };

    const iv = setInterval(() => {
      const now = Date.now();
      for (const [i, o] of all) if (now - o.at > GONE) drop(i);
      relay(now);
      if (sending || !direct.size || !(dirty || now - sentAt > ALIVE)) return;
      dirty = false; sentAt = now; sending = true;
      const done = () => { sending = false; }; setTimeout(done, 400); // uma ligação lenta não trava as outras
      post({ i: id, q: ++seq, v: ver, p: my, d: direct_() }, [...direct.keys()]).then(done);
    }, EVERY);
    const bye = () => { far({ i: id, q: ++seq, bye: 1 }, mid.keys()).catch(() => {}); return direct.size ? post({ i: id, q: ++seq, bye: 1 }, [...direct.keys()]) : new Promise(ok => setTimeout(ok, 120)); };
    addEventListener('pagehide', bye);

    return {
      name,
      peers: () => snap ||= Object.freeze([{ peer: id, sameTab: true, isMe: true, kind: 'viewer', guest: false, presence: my }, ...[...all.values()].map(o => o.peer)]),
      presence: async patch => { my = { ...my, ...patch }; for (const k in my) if (my[k] === null) delete my[k]; ver++; dirty = true; snap = null; },
      // Espera achar alguém na sala: true, false (ninguém) ou 'blocked' (achou, mas a rede não deixou ligar).
      found: ms => all.size ? Promise.resolve(true) : new Promise(ok => { const t = setTimeout(() => ok(blocked ? 'blocked' : false), ms); wait.push(() => { clearTimeout(t); ok(true); }); }),
      connected: () => open,
      leave: async () => { if (!open) return; removeEventListener('pagehide', bye); await Promise.race([bye(), new Promise(r => setTimeout(r, 300))]); open = false; clearInterval(iv); for (const b of mid) b.close(); all.clear(); snap = null; if (link) await link.leave(); }
    };
  }
  window.ComilaNet = { join, onConnection() {}, ready: load };
})();
