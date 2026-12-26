// Comila: telas, rede e desenho da partida.
// Rede: cada página publica sua presença na sala. Uma delas é a anfitriã, roda as regras
// e publica o retrato do jogo em "s". Se ela sair, outra assume a partir do último retrato.
{
  const $ = id => document.getElementById(id), S = Sim, V = View, { hyp, num, clamp } = Sim;
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

  // ---- Perfil guardado neste navegador
  const KEY = 'comila-perfil-1';
  const me = { name: '', c: Math.floor(Math.random() * 8), coins: 50, own: [0], w: 0, om: [0], k: 0, og: [0], j: 0, of: [0], fs: 0, et: 1, mute: false, mv: 5, ms: [], bx: 0, bq: [0, 0, 0], xp: 0, dk: 0, sf: 7, mm: 7, se: 5, gq: 0, du: 1, mq: 0 };
  try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in me) if (typeof d[k] === typeof me[k]) me[k] = d[k]; } catch {}
  me.c = clamp(me.c | 0, 0, 7); if (!Array.isArray(me.own)) me.own = [0]; if (!me.own.includes(me.w)) me.w = 0; if (!Array.isArray(me.om)) me.om = [0]; if (!Array.isArray(me.og)) me.og = [0];
  if (!me.om.includes(me.k) || !S.SKM[me.k]) me.k = 0; if (!me.og.includes(me.j) || !S.SKG[me.j]) me.j = 0; // om e k: visuais de macaco; og e j: de gorila
  if (!Array.isArray(me.of)) me.of = [0]; if (!me.of.includes(me.fs) || !S.FESTS[me.fs]) me.fs = 0; // of e fs: comemorações
  me.mv = clamp(Math.round(me.mv), 0, 10); // volume da música do lobby, de 0 a 10
  me.et = clamp(me.et | 0, 0, S.EAT.length - 1); // tempo de pegar banana preferido, usado quando esta pessoa comanda a sala
  // xp: experiência; dk: dicas já vistas (um bit cada); sf e mm: volume dos efeitos e da música da partida; se: rapidez da câmera; gq: qualidade; du: duração preferida; mq: mapa escolhido (0 = surpresa).
  for (const [k, a, b] of [['xp', 0, 1e7], ['dk', 0, 4095], ['sf', 0, 10], ['mm', 0, 10], ['se', 1, 10], ['gq', 0, 2], ['du', 0, S.DUR.length - 1], ['mq', 0, S.MAPS.length]]) me[k] = clamp(Math.round(me[k]) || 0, a, b);
  const TITLES = ['Filhote', 'Curioso', 'Comilão', 'Escalador', 'Esperto', 'Veloz', 'Valente', 'Líder do Bando', 'Lenda', 'Rei da Selva'];
  const levelOf = xp => { let n = 1; for (;;) { const need = 50 + n * 25; if (xp < need) return { n, at: xp, need, t: TITLES[Math.min(TITLES.length - 1, Math.floor((n - 1) / 3))] }; xp -= need; n++; } };
  // ms: missões em andamento, [número, progresso]; bx: baús de madeira fechados; bq: os da festa, de ouro e reais.
  me.bx = clamp(me.bx | 0, 0, 999); me.bq = [0, 1, 2].map(i => clamp((Array.isArray(me.bq) ? me.bq[i] : 0) | 0, 0, 999));
  const boxes = k => k ? me.bq[k - 1] : me.bx, addBox = (k, n = 1) => { if (k) me.bq[k - 1] += n; else me.bx += n; };
  me.ms = (Array.isArray(me.ms) ? me.ms : []).filter(q => Array.isArray(q) && S.MISSIONS[q[0]] && q[1] >= 0).slice(0, 3);
  const newQ = no => { const free = S.MISSIONS.map((_, i) => i).filter(i => i !== no && !me.ms.some(q => q[0] === i)); return [free[Math.floor(Math.random() * free.length)], 0]; };
  if (!me.ms.length) me.ms = [[0, 0], [7, 0], [1, 0]]; while (me.ms.length < 3) me.ms.push(newQ());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch {} };

  let toastT; const toast = (m, ms = 2600) => { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, ms); };

  function quest(k, n = 1) { // soma progresso; missão completa vira baú e dá lugar a outra
    let hit = false, won = ''; me.ms.forEach((q, i) => { const m = S.MISSIONS[q[0]]; if (m.k !== k || !(n > 0)) return; hit = true; q[1] += n; if (q[1] >= m.n) { won = S.CHESTS[m.b].n; addBox(m.b); me.ms[i] = newQ(q[0]); } });
    if (hit) save(); if (won) { toast(`Missão completa! Você ganhou um ${won}`); [0, .1, .2, .3].forEach((d, i) => beep(520 + i * 130, 540 + i * 130, .16, 'triangle', .13, d)); }
  }

  // ---- Tela sempre na horizontal: no celular em pé, o jogo é girado 90 graus.
  const st = $('stage'); let turned = false, touch = matchMedia('(pointer: coarse)').matches;
  function layout() {
    const up = innerHeight > innerWidth, inner = $('home').hidden; turned = up && inner && touch;
    st.className = turned ? 'turn' : up && inner && !$('game').hidden ? 'wide' : '';
    if (V.ok) V.size(st.clientWidth, st.clientHeight);
  }
  const pt = e => { if (turned) return [e.clientY, innerWidth - e.clientX]; const b = st.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };

  // ---- Som
  let ac; const wake = () => { if (me.mute) return; try { ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume().catch(() => {}); } catch {} };
  addEventListener('pointerdown', wake); addEventListener('keydown', wake);
  function beep(f, to, d = .12, type = 'triangle', v = .12, wait = 0) {
    v *= me.sf / 7; if (!ac || me.mute || v <= 0 || ac.state !== 'running') return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + wait; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
  }

  // ---- Sessão
  let G = S.newGame(), net = null, myId = '', code = '', solo = false, hosting = false, stale = 0, lastS = null, lone = 0, pubT = 0, seenEv = 0, paid = '', topE = 0, gone = {}, aseq = 0, lcd = 0, joinedAt = 0;
  const ponte = parent !== window && window.COMILA_PONTE; // dentro do Gameparty no Claude, a sala vem da página de fora
  const site = !ponte && !window.claude && window.ComilaNet; // fora do Claude, a sala vem de online.js
  let room = null, busy = false, guest = false, aloneT = 0; // guest: entrou digitando um código; aloneT: há quanto tempo está sem ninguém na sala
  const names = new Map();
  const nameOf = id => /^b\d+$/.test(id) ? S.BOTS[+id.slice(1) % 10] : names.get(id) || 'Macaco';
  const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, 12);

  function localNet() { let pr = {}; return { peers: () => [{ peer: 'eu', sameTab: true, kind: 'viewer', presence: pr }], presence: p => { pr = { ...pr, ...p }; return Promise.resolve(); }, leave: async () => {}, connected: () => true }; }
  const send = p => { if (net) net.presence(p).catch(() => {}); };
  const profile = () => ({ n: me.name || 'Macaco', c: me.c, w: me.w, k: me.k, j: me.j, fs: me.fs, lv: levelOf(me.xp).n, t: joinedAt });

  // Dentro de outra página (o Gameparty): conta em que sala está e aceita entrar na sala de um amigo.
  const contar = m => { if (parent !== window) parent.postMessage({ comila: 1, ...m }, '*'); };
  function enter(n, c, isSolo) {
    net = n; code = c; solo = isSolo; G = S.newGame(); G.bt = me.et; G.du = me.du; G.mq = me.mq; calls.clear(); if (solo) G.nb = 4;
    hosting = false; stale = lone = topE = seenEv = 0; lastS = null; paid = ''; gone = {}; myId = ''; joinedAt = Date.now(); names.clear();
    send({ ...profile(), a: [0, 0], go: 0, bg: document.hidden ? 1 : 0 });
    $('codel').textContent = solo ? 'Treino com bots' : 'Código da sala'; $('code').textContent = solo ? 'Só você' : c; $('copy').hidden = solo;
    shop(); show('lobby'); contar({ sala: solo ? '' : c });
  }
  async function online(c, typed = false) {
    if (!room || busy) return; busy = true; $('net').textContent = 'Entrando na sala…';
    try { const r = await room.join('sala-' + c.toLowerCase(), ...(site ? [!typed] : []));
      if (typed && r.found) { // no site, só entra quando acha alguém
        $('net').textContent = `Procurando a sala ${c}…`; const f = await r.found(20000);
        if (f !== true) { r.leave().catch(() => {}); $('net').textContent = f ? 'Achei a sala, mas a internet de vocês não deixou conectar. Tentem os dois no Wi-Fi, ou um roteando para o outro.' : `Não achei ninguém na sala ${c}. Confira o código e se seu amigo está com o jogo aberto na tela.`; busy = false; return; }
      }
      enter(r, c, false); guest = typed; aloneT = 0; $('net').textContent = 'Modo online pronto.'; }
    catch (e) { if (e && !site && ['not_permitted', 'not_granted', 'revoked', 'capability_disabled', 'capability_removed'].includes(e.code)) offline(); else $('net').textContent = 'Não deu para entrar na sala. Tente de novo em alguns segundos.'; }
    busy = false;
  }
  function leave() { shutBox(); if (net) { const n = net; if (!solo) n.presence({ s: null, bg: 1 }).catch(() => {}); n.leave().catch(() => {}); } net = null; code = ''; show('home'); contar({ sala: '' }); }
  function show(v) { for (const x of ['home', 'lobby', 'game']) $(x).hidden = x !== v; keys.clear(); stick = turnBy = null; firing = false; $('stick').hidden = true; if (v !== 'game' && document.pointerLockElement) document.exitPointerLock(); layout(); }

  // ---- Entradas
  const keys = new Set(), look = V.look || { yaw: 0, pitch: .4 }, pad = $('pad'); let stick = null, turnBy = null, wantDash = false, wantClimb = false, wantFire = false, wantSp = false, firing = false, spq = 0;
  const playing = () => !$('game').hidden, locked = () => document.pointerLockElement === pad;
  const rotate = (dx, dy, k) => { k *= .4 + me.se * .12; look.yaw += dx * k; look.pitch = clamp(look.pitch + dy * k * .7, .16, 1.15); };
  addEventListener('keydown', e => {
    if (!playing() || !$('opts').hidden || e.target.closest?.('input')) return; const k = e.code;
    if (comic()) { if (k === 'KeyM') mute(); return; }
    if (/^(Arrow|Space|Key[WASDQECNRT]|Digit[1-4]|Shift)/.test(k)) e.preventDefault();
    if (e.repeat) return; keys.add(k);
    if (/^Shift/.test(k)) wantDash = true; if (k === 'Space') wantFire = true; if (k === 'KeyM') mute(); if (k === 'KeyC') wantClimb = true; if (k === 'KeyN') bigMap(!mapBig); if (k === 'KeyR') wantSp = true; if (k === 'KeyT') talk(!talking); if (/^Digit[1-4]$/.test(k)) shout(+k[5] - 1);
  });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); firing = false; });
  pad.addEventListener('contextmenu', e => e.preventDefault());
  pad.addEventListener('pointerdown', e => {
    const [x, y] = pt(e);
    if (e.pointerType === 'mouse') {
      if (e.button === 2) { wantDash = true; return; }
      if (locked()) { wantFire = firing = true; return; }
      // Primeiro clique prende o mouse; se o navegador recusar, dá para arrastar.
      turnBy = { id: e.pointerId, x, y, far: 0, mouse: 1 }; try { pad.setPointerCapture(e.pointerId); } catch {} return;
    }
    if (!touch) { touch = true; layout(); }
    if (x < st.clientWidth * .5) { if (stick) return; stick = { id: e.pointerId, x, y, dx: 0, dy: 0 }; $('stick').hidden = false; $('stick').style.left = x - 60 + 'px'; $('stick').style.top = y - 60 + 'px'; $('stick').firstChild.style.transform = ''; }
    else if (!turnBy) turnBy = { id: e.pointerId, x, y, far: 0 };
    try { pad.setPointerCapture(e.pointerId); } catch {}
  });
  addEventListener('pointermove', e => {
    if (!playing()) return; if (locked()) { rotate(clamp(e.movementX, -200, 200), clamp(e.movementY, -200, 200), .0026); return; }
    const [x, y] = pt(e);
    if (turnBy && turnBy.id === e.pointerId) { const dx = x - turnBy.x, dy = y - turnBy.y; turnBy.far += Math.abs(dx) + Math.abs(dy); turnBy.x = x; turnBy.y = y; rotate(dx, dy, turnBy.mouse ? .006 : .0075); }
    if (stick && stick.id === e.pointerId) { let a = (x - stick.x) / 50, b = (y - stick.y) / 50; const l = Math.max(1, hyp(a, b)); stick.dx = a / l; stick.dy = b / l; $('stick').firstChild.style.transform = `translate(${stick.dx * 40}px,${stick.dy * 40}px)`; }
  });
  const up = e => {
    if (e.pointerType === 'mouse') { firing = false; if (turnBy && turnBy.mouse && turnBy.far < 6 && e.type === 'pointerup') { wantFire = true; try { pad.requestPointerLock?.()?.catch?.(() => {}); } catch {} } }
    if (stick && stick.id === e.pointerId) { stick = null; $('stick').hidden = true; } if (turnBy && turnBy.id === e.pointerId) turnBy = null;
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  $('ta').addEventListener('pointerdown', e => { e.preventDefault(); wantFire = firing = true; }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('ta').addEventListener(t, () => { firing = false; });
  $('td').addEventListener('pointerdown', e => { e.preventDefault(); wantDash = true; });
  $('tc').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); wantClimb = true; });
  $('tr').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); wantSp = true; });
  let mapBig = false; const bigMap = v => { mapBig = v; $('game').classList.toggle('mapa', v); $('map').setAttribute('aria-expanded', v); mapT = 0; };
  $('map').onclick = () => bigMap(!mapBig);
  // Direções são relativas à câmera.
  function readInput(dt) {
    const k = (...a) => a.some(x => keys.has(x)) ? 1 : 0;
    const x = stick ? stick.dx : k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), y = stick ? stick.dy : k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp');
    look.yaw += (k('KeyE') - k('KeyQ')) * 2.4 * dt; if (!turnBy && !locked()) look.yaw += x * (y > .3 ? .5 : 1) * 1.15 * dt; // a câmera acompanha as curvas
    const c = Math.cos(look.yaw), s = Math.sin(look.yaw), i = { mx: -y * c - x * s, my: -y * s + x * c }; i.dash = wantDash; i.climb = wantClimb ? 1 : 0; wantDash = wantClimb = false; return i;
  }
  const seen = (p, m) => { const g = m.id === G.gid; if (g && p !== m && p.fx === 2 && !p.cg) return false; return !g || p === m || p.id === G.gid || p.cg || spot(p) || hyp(p.x - m.x, p.y - m.y) < 130 || !S.inBush(G, p); };
  const angle = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  // Mira: para onde a câmera olha, com ajuda para travar em alvo próximo.
  function aim(p) {
    const g = p.id === G.gid, t = (g ? S.monkeys(G).filter(m => !m.cg && seen(m, p)) : [S.gorilla(G)]).filter(Boolean).map(o => ({ a: Math.atan2(o.y - p.y, o.x - p.x), d: hyp(o.x - p.x, o.y - p.y) })).filter(o => g ? o.d < 135 || (o.d < 220 && angle(o.a, look.yaw) < .7) : o.d < 620 && angle(o.a, look.yaw) < (touch ? .6 : .3)).sort((a, b) => a.d - b.d)[0];
    return t ? { a: t.a, lock: true } : { a: g && p.la != null ? p.la : look.yaw, lock: false };
  }

  // ---- Um passo da sessão
  function claimHost() { hosting = true; topE++; G.e = topE; for (const p of G.pl) p.as = p.sq = undefined; gone = {}; pubT = 0; }
  // Votos para pular a história: cada um publica em "sk" o número desta partida (negativo no epílogo).
  const comic = () => G.ph === 'story' || S.tale(G), skId = () => G.ph === 'story' ? G.sd : -G.sd;
  const votes = peers => G.pl.filter(p => !p.bot).map(p => ({ id: p.id, ok: G.sd > 0 && num(peers.find(q => q.peer === p.id)?.presence?.sk) === skId() }));
  function step(dt) {
    const peers = net.peers().filter(p => p.kind !== 'agent' && p.presence), self = peers.find(p => p.sameTab);
    if (self) myId = self.peer; if (!myId) return;
    for (const p of peers) { const n = clean(p.presence.n); if (n) names.set(p.peer, n); }
    names.set(myId, me.name || 'Macaco');
    const others = peers.filter(p => !p.sameTab && p.presence.n);
    const hosts = others.filter(p => p.presence.s && typeof p.presence.s === 'object').sort((a, b) => num(b.presence.s.e) - num(a.presence.s.e) || (a.peer < b.peer ? -1 : 1));
    const h = hosts[0];
    if (h) topE = Math.max(topE, num(h.presence.s.e));
    if (hosting && h && (num(h.presence.s.e) > G.e || (num(h.presence.s.e) === G.e && h.peer < myId))) { hosting = false; lastS = null; stale = 0; send({ s: null }); }
    if (!hosting) {
      if (h && h.presence.s !== lastS) { const first = !lastS; lastS = h.presence.s; S.unpack(G, lastS, myId); stale = 0; if (first && !seenEv) seenEv = G.en; }
      else stale += dt;
      const dead = !h || stale > 3; lone = dead ? lone + dt : 0;
      if (dead) { // Sem anfitrião: assume quem está com a página aberta há mais tempo.
        const cand = [...others.filter(p => p !== h), ...(self ? [self] : [])], vis = cand.filter(p => !p.presence.bg);
        const w = (vis.length ? vis : cand).sort((a, b) => num(a.presence.t) - num(b.presence.t) || (a.peer < b.peer ? -1 : 1))[0];
        if (w && w.sameTab && lone > (solo ? 0 : lastS ? .4 : 2.2)) claimHost();
      }
    } else if (!solo && document.hidden && others.some(p => !p.presence.bg)) { hosting = false; lastS = null; stale = 0; send({ s: null }); }

    let p = G.pl.find(x => x.id === myId); const inp = playing() ? readInput(dt) : { mx: 0, my: 0 };
    if (hosting) {
      if (G.ph === 'lobby' && peers.some(q => num(q.presence.go) === G.r + 1)) {
        S.start(G, peers.filter(q => q.presence.n).sort((a, b) => num(a.presence.t) - num(b.presence.t)).map(q => ({ id: q.peer, c: clamp(num(q.presence.c) | 0, 0, 7), w: q.presence.w, k: q.presence.k, j: q.presence.j, fs: q.presence.fs })));
        p = G.pl.find(x => x.id === myId);
      }
      // A história só é pulada quando todas as pessoas da partida votam; quem sai deixa de contar.
      if (comic()) { const v = votes(peers); if (v.length && v.every(q => q.ok)) G.tl = G.ph === 'story' ? 0 : S.T.end - 1.5; }
      for (const q of [...G.pl]) {
        if (q.bot || q.id === myId) continue; const r = others.find(o => o.peer === q.id);
        if (!r) { // Quem sai do jogo: o gorila vira bot, o macaco some.
          if ((gone[q.id] = (gone[q.id] || 0) + dt) > 4) { if (q.id === G.gid) q.bot = 1; else G.pl = G.pl.filter(x => x !== q); }
          continue;
        }
        gone[q.id] = 0; const P = r.presence.p, A = r.presence.a;
        if (Array.isArray(P) && num(P[4]) === q.tp && !q.cg) { q.x = clamp(num(P[0]), 40, S.W - 40); q.y = clamp(num(P[1]), 50, S.H - 40); q.f = num(P[2]) < 0 ? -1 : 1; q.mv = P[3] ? 1 : 0;
          const T = q.id === G.gid ? 0 : num(P[5]) | 0, t = T > 0 && G.map.trees[T - 1]; if (t && hyp(t.x - q.x, t.y - q.y) < t.r + 45) { q.tr = T; q.z = clamp(num(P[6]), 0, 1); } else q.tr = q.z = 0; }
        if (Array.isArray(A)) { if (q.as !== undefined && num(A[0]) > q.as) S.act(G, q, num(A[1])); q.as = num(A[0]); }
        { const n = num(r.presence.sp); if (q.sq !== undefined && n > q.sq) S.special(G, q); q.sq = n; }
      }
      S.tick(G, dt);
    } else { G.tl = Math.max(0, G.tl - dt); for (const b of G.pr) { b.x += b.vx * dt; b.y += b.vy * dt; } }

    p = G.pl.find(x => x.id === myId); lcd = Math.max(0, lcd - dt);
    if (p && !p.bot) {
      const wasUp = p.tr; S.move(G, p, inp, dt); if (!wasUp && p.tr) { beep(260, 520, .18, 'sine'); if (S.live(G)) quest('climb'); }  if (p.dashed) { p.dashed = 0; beep(300, 720, .16, 'sine'); }
      if (p.cg && wantFire) wantSp = true; if (wantSp && S.live(G)) { if (p.cg || (p.id === G.gid && !(p.rd > 0) && !(rlock > 0))) { if (hosting) S.special(G, p); else send({ sp: ++spq }); if (p.cg) { beep(190 + Math.random() * 60, 120, .07, 'square', .07); shake = Math.max(shake, .06); } else rlock = 1; } }
      if (hyp(inp.mx, inp.my) > .3) p.la = Math.atan2(inp.my, inp.mx);
      if ((wantFire || firing || keys.has('Space')) && S.live(G) && !p.cg && p.st <= 0 && lcd <= 0) {
        const g = p.id === G.gid;
        if (!g && G.ph !== 'hunt') { if (wantFire) say(`Armas travadas. ${leftNow()} para liberar.`); }
        else if (!g && p.am <= 0) { if (wantFire) say('Sem munição. Mais bananas chegam em instantes.'); }
        else { const a = aim(p).a; face = a; lcd = g ? S.B.grab + .02 : S.WEAPONS[p.w].cd + .02; if (hosting) S.act(G, p, a); else send({ a: [++aseq, Math.round(a * 100) / 100] }); beep(g ? 170 : 520, g ? 70 : 240, .13, g ? 'sawtooth' : 'triangle'); }
      }
    }
    wantFire = wantSp = false; rlock = Math.max(0, rlock - dt); hear(peers, dt);
    if ((pubT -= dt) <= 0) {
      pubT = G.ph === 'lobby' ? .25 : .05;
      const o = {}; if (p && !p.bot) o.p = [Math.round(p.x), Math.round(p.y), p.f, p.mv, p.tp, p.tr || 0, Math.round((p.z || 0) * 100) / 100]; if (hosting) o.s = S.pack(G);
      if (hosting || o.p) send(o);
    }
    events();
    if (G.ph === 'end' && p && !p.bot && paid !== code + G.r) { paid = code + G.r; me.coins += p.$; save(); const g = p.id === G.gid; quest('play'); quest('coin', p.$); if (g ? G.win === 'g' : G.win === 'm') quest(g ? 'wing' : 'winm'); if (!g && !p.cg) quest('safe'); gain(p, g ? G.win === 'g' : G.win === 'm'); shop(); }
    const v = G.ph === 'lobby' ? 'lobby' : 'game'; if ($(v).hidden) { shutBox(); show(v); shop(); if (v === 'game') { V.reset(); viewR = -1; } }
    if (p && viewR !== G.r + ':' + p.id) { viewR = G.r + ':' + p.id; look.yaw = Math.atan2(p.y - S.CY, p.x - S.CX); look.pitch = .42; }
  }

  // ---- Experiência: toda partida conta; cada nível dá 25 moedas e cada cinco níveis dão um baú de ouro, e cada dez, um real.
  let xpGain = 0, xpUp = 0, xpBox = '';
  function gain(p, won) { const a = levelOf(me.xp).n; xpGain = 25 + num(p.$) + (won ? 30 : 0); me.xp += xpGain; const b = levelOf(me.xp).n; xpUp = b - a; xpBox = ''; for (let n = a + 1; n <= b; n++) { me.coins += 25; if (n % 5 === 0) { const k = n % 10 ? 2 : 3; addBox(k); xpBox = ` e 1 ${S.CHESTS[k].n}`; } } save(); send(profile()); }

  // ---- Falas rápidas: cada um publica a sua em "em"; só o próprio time lê, menos as do gorila, que todos escutam.
  const CALLS = [['Banana aqui!', 'Gorila perto!', 'Socorro!', 'Valeu!'], ['Achei você!', 'Grrrr!', 'É tudo meu!', 'Boa fuga!']], calls = new Map(); let talking = false, emq = 0, emT = 0, rlock = 0;
  const talk = v => { talking = v; $('calls').hidden = !v; $('talk').setAttribute('aria-expanded', v); };
  function voice(id, k) { const p = G.pl.find(q => q.id === id); if (!p || !G.pl.length) return; const g = id === G.gid, m = G.pl.find(q => q.id === myId); if (m && m.id === G.gid && !g) return; calls.set(id, { t: 2.6, s: CALLS[g ? 1 : 0][k], k }); if (g) beep(120, 70, .25, 'sawtooth', .08); else [0, .07].forEach((d, i) => beep([660, 880, 990, 780][k] + i * 120, [760, 700, 1100, 900][k], .08, 'sine', .08, d)); }
  function shout(k) { const p = G.pl.find(q => q.id === myId); if (!p || emT > 0 || comic() || G.ph === 'draw' || G.ph === 'lobby' || G.ph === 'end') return; emT = 1; talk(false); send({ em: [++emq, k] }); voice(myId, k); }
  function hear(peers, dt) { emT = Math.max(0, emT - dt); for (const [id, c] of calls) if ((c.t -= dt) <= 0) calls.delete(id); for (const q of peers) { const E = q.presence.em; if (q.sameTab || !Array.isArray(E)) continue; const n = num(E[0]), was = heard.get(q.peer); heard.set(q.peer, n); if (was !== undefined && n > was) voice(q.peer, clamp(num(E[1]) | 0, 0, 3)); } for (const q of peers) if (!q.sameTab && !heard.has(q.peer)) heard.set(q.peer, 0); }
  const heard = new Map(); $('talk').onclick = () => talk(!talking); $('calls').onclick = e => { const b = e.target.closest('button'); if (b) shout(+b.dataset.k); };

  // ---- Dicas dentro da partida, uma de cada vez, cada uma aparece uma vez só (ou some antes, se a pessoa já fizer aquilo).
  const cam0 = { y: 0, d: 0 };
  const TIPS = [
    { on: (m, g) => G.ph === 'hide' ? !g : S.live(G), t: () => touch ? 'Arraste o dedo do lado esquerdo para andar' : 'Ande com W, A, S e D', ok: m => m.mv },
    { on: () => S.live(G), t: () => touch ? 'Arraste o dedo do lado direito para girar a câmera' : 'Gire a câmera com o mouse: clique na tela para prender', ok: () => cam0.d > .8 },
    { on: (m, g) => G.ph === 'play' && !g && !m.cg, t: () => 'Fique perto de uma banana até o anel completar', ok: m => m.ate > 0 },
    { on: (m, g) => G.ph === 'play' && !g && !m.cg && S.climbable(G, m), t: () => touch ? 'Toque em Subir para escalar a árvore' : 'Aperte C para escalar a árvore', ok: m => m.tr },
    { on: (m, g) => S.live(G) && !m.cg && G.it.some(i => hyp(G.map.spots[i[0]].x - m.x, G.map.spots[i[0]].y - m.y) < 520), t: () => 'Passe por dentro da bolha colorida para ganhar um poder', ok: m => m.fx },
    { on: (m, g) => S.live(G) && !g && !m.cg && S.monkeys(G).some(p => p.cg), t: () => 'Um amigo foi preso: chegue perto da jaula para soltar', ok: (m, g) => !g && m.fr > 0 },
    { on: m => S.live(G) && m.cg, t: () => touch ? 'Toque em Sacudir sem parar: a jaula abre mais rápido com um amigo perto' : 'Aperte Espaço sem parar: a jaula abre mais rápido com um amigo perto', ok: m => m.cg && m.ep > .3 },
    { on: (m, g) => G.ph === 'hunt' && !g && !m.cg, t: () => touch ? 'Agora sim: aponte para o gorila e toque em Atirar' : 'Agora sim: aponte para o gorila e clique para atirar', ok: m => m.dm > 0 },
    { on: (m, g) => S.live(G) && g, t: () => touch ? 'Chegue perto de um macaco e toque em Agarrar' : 'Chegue perto de um macaco e clique para agarrar', ok: (m, g) => g && m.fr > 0 },
    { on: (m, g) => S.live(G) && g && !(m.rd > 0), t: () => touch ? 'Toque em Rugir para descobrir quem está escondido' : 'Aperte R para rugir e descobrir quem está escondido', ok: (m, g) => g && m.rd > 0 }
  ];
  let tipI = -1, tipT = 0; const NOTIP = (1 << TIPS.length) - 1; // todas vistas = dicas desligadas
  const tipsOn = on => { me.dk = on ? 0 : NOTIP; save(); tipI = -1; tipT = 0; $('tip').hidden = true; toast(on ? 'Dicas ligadas' : 'Dicas desligadas. Para ver de novo, vá em Ajustes.'); };
  $('tipx').onclick = e => { e.currentTarget.blur(); tipsOn(false); };
  function tips(m, g, dt) {
    cam0.d += Math.abs(look.yaw - cam0.y); cam0.y = look.yaw;
    if (!m || G.ph === 'end' || comic()) { tipI = -1; $('tip').hidden = true; return; }
    TIPS.forEach((t, i) => { if (!(me.dk & 1 << i) && t.on(m, g) && t.ok(m, g)) { me.dk |= 1 << i; save(); if (i === tipI) { beep(700, 1100, .12, 'triangle', .1); tipT = 0; } } });
    if ((tipT -= dt) <= 0 && tipI >= 0 && !(me.dk & 1 << tipI)) { me.dk |= 1 << tipI; save(); }
    if (tipT <= 0 || (tipI >= 0 && (!TIPS[tipI].on(m, g) || me.dk & 1 << tipI))) { const pr = [6, 5, 7, 8, 0, 1, 2, 4, 3, 9]; tipI = pr.find(i => !(me.dk & 1 << i) && TIPS[i].on(m, g)) ?? -1; tipT = tipI < 0 ? .3 : 7; }
    $('tip').hidden = tipI < 0 || !$('cagep').hidden && tipI !== 6; if (tipI >= 0) set('tipt', TIPS[tipI].t());
  }

  // ---- Acontecimentos: som, partículas, avisos
  let shake = 0, feedT = 0, face = null, viewR = -1;
  let roarT = 0, roarAt = null, quake = 0, alT = 0, al = ['', '']; const alertBox = (a, b, t) => { al = [a, b]; alT = t; }; if (V.ok) V.on.bolt = () => { beep(90, 30, 1.2, 'sawtooth', .13, .25); beep(300, 40, .5, 'square', .05, .2); };
  const burst = V.burst, word = V.word, leftNow = () => { const n = G.bn - G.ea.filter(Boolean).length; return n === 1 ? 'Falta 1 banana' : `Faltam ${n} bananas`; };
  const say = m => { $('feed').textContent = m; feedT = 3.2; };
  function events() {
    for (const [n, t, a, b, x, y] of G.ev) {
      if (n <= seenEv) continue; seenEv = n; const A = a === myId ? 'Você' : nameOf(a), B = b === myId ? 'você' : nameOf(b);
      if (a === myId) { if (t === 'eat') { quest('eat'); if (V.topAt(x, y)) quest('high'); } if (t === 'free' || t === 'catch') quest(t); if (t === 'take') quest('item'); if (t === 'eat' && num(b) === 4) quest('combo'); if (t === 'roar') quest('roar', num(b)); if (t === 'hit' || t === 'slip') quest('dmg', num(b)); }
      if (t === 'eat') { const H = V.topAt(x, y); burst(x, y, 6, ['#ffd21f', '#fff08a'], 160, H || 30); V.spark(x, y, 12, ['#ffe14a', '#fff6b0'], 120, H || 30); if (a === myId) { word(x, y, num(b) > 2 ? `Comilança × ${num(b)}!` : '+1 munição', num(b) > 2 ? '#ff9a4a' : '#ffd21f', H ? H + 20 : 90); const up = 1 + Math.min(6, num(b) - 1) * .08; beep(500 * up, 900 * up, .1); beep(700, 1200, .1, 'triangle', .1, .08); } }
      if (t === 'catch') { burst(x, y, 12, ['#fff', '#e8431f']); V.spark(x, y, 14, ['#ff5a2a', '#ffc02e'], 200, 50); say(`${A} prendeu ${B}!`); beep(240, 60, .3, 'square', .1); if (b === myId) shake = .4; if (/^b\d/.test(b)) voice(b, 2); }
      if (t === 'shake') { V.rattle(x, y); say(b === myId ? `${A} balançou a árvore e você caiu!` : `${A} derrubou ${B} da árvore!`); beep(150, 50, .35, 'square', .1); if (b === myId || a === myId) shake = .4; }
      if (t === 'free') { burst(x, y, 30, ['#ffd21f', '#fff', '#ff7ac0'], 260, 70); burst(x, y, 16, ['#b3773a', '#8a6234', '#c98d4a'], 230, 60); V.dust(x, y, 14, 130); V.spark(x, y, 24, ['#ffe14a', '#8affc0', '#ffffff'], 200, 60); say(`${A} soltou ${B}!`); if (/^b\d/.test(b)) voice(b, 3); [0, .1, .2].forEach((d, i) => beep(440 * (1 + i * .25), 660 * (1 + i * .25), .14, 'triangle', .12, d)); }
      if (t === 'hit' || t === 'slip') { word(x, y, (t === 'slip' ? 'Escorregou! ' : '') + '−' + num(b), '#ffd21f', 140); burst(x, y, 9, ['#ffd21f', '#fff08a'], 160, 60); beep(180, 90, .14, 'square', .09); V.spark(x, y, 12, ['#ffe14a', '#ff8a3a'], 190, 70); V.hurt(G.gid); if (G.gid === myId) shake = .18; }
      if (t === 'boom') { V.ring(x, y); burst(x, y, 20, ['#ffd21f', '#ff8b3d', '#fff'], 300); V.dust(x, y, 18, 230, 24); V.spark(x, y, 30, ['#ff7a1a', '#ffd84a', '#fff0c0'], 330, 40); beep(130, 30, .4, 'sawtooth', .15); }
      if (t === 'take') { const it = S.ITEMS[clamp(num(b) | 0, 1, 6)]; burst(x, y, 14, [it.c, '#ffffff'], 200, 40); V.spark(x, y, 18, [it.c, '#ffffff'], 170, 40); if (a === myId) { word(x, y, it.n + '!', it.c, 110); [0, .07, .14].forEach((d, i) => beep(520 + i * 180, 560 + i * 180, .12, 'triangle', .12, d)); say(it.d); } else if (num(b) === 4) say(`${A} achou uma chave-mestra!`); }
      if (t === 'block') { V.wave(x, y, 90, '#ffb02e', .4); burst(x, y, 18, ['#8a5a34', '#fff3dc', '#ffb02e'], 240, 50); say(b === myId ? `A Casca Dura de ${A} segurou seu agarrão!` : a === myId ? 'Sua Casca Dura segurou o gorila!' : `A Casca Dura salvou ${A}!`); beep(900, 300, .2, 'square', .1); }
      if (t === 'roar') { V.wave(x, y, S.ROAR.see, '#ff6a3a', .9); V.wave(x, y, S.ROAR.near, '#ffd24a', .5); V.dust(x, y, 20, 260, 22); beep(170, 48, 1, 'sawtooth', .2); beep(90, 40, 1.1, 'square', .1, .05); const m = G.pl.find(p => p.id === myId), d = m ? hyp(m.x - x, m.y - y) : 999; if (d < S.ROAR.see) shake = d < S.ROAR.near ? .4 : .2; if (a === myId) { roarT = S.ROAR.t; roarAt = { x, y }; say(num(b) ? `Seu rugido achou ${num(b) === 1 ? '1 macaco' : num(b) + ' macacos'}!` : 'Ninguém por perto…'); } else if (m && !m.cg && d < S.ROAR.see) say(m.fx === 2 ? 'A camuflagem escondeu você do rugido!' : 'O rugido revelou onde você está!'); }
      if (t === 'fury') { V.wave(x, y, 420, '#ff3a1a', .8); V.wave(x, y, 260, '#ffb02e', .6); V.spark(x, y, 40, ['#ff3a1a', '#ffb02e'], 340, 70); alertBox('GORILA FURIOSO!', a === myId ? 'Você está mais rápido por 5 segundos' : num(b) > 1 ? 'Falta pouco! Corra e aguente firme' : 'Ele está mais rápido: corra!', 2.6); shake = .5; beep(120, 40, 1.1, 'sawtooth', .2); }
      if (t === 'warn') { const w = S.TWISTS[clamp(num(b) | 0, 0, S.TWISTS.length - 1)]; alertBox(w.w, w.d, 4); [0, .22, .44].forEach(d => beep(520, 500, .14, 'square', .08, d)); }
      if (t === 'rock') { V.rock(x, y); const m = G.pl.find(p => p.id === myId); if (m && hyp(m.x - x, m.y - y) < 420) { beep(900, 160, 1.4, 'sine', .06); beep(110, 34, .5, 'sawtooth', .13, 1.5); if (hyp(m.x - x, m.y - y) < 260) quake = 1.5; } }
      if (t === 'item' && V.on) { const m = G.pl.find(p => p.id === myId); if (m && hyp(m.x - x, m.y - y) < 700) beep(980, 1300, .16, 'sine', .06); }
      if (t === 'thorn') { burst(x, y, 12, ['#f0a01e', '#58c45a', '#ffd21f'], 240, 40); beep(700, 180, .16, 'square', .08); }
      if (t === 'go') { say('O gorila acordou!'); { const w = S.gorilla(G); if (w) V.dust(w.x, w.y, 26, 260, 24); } beep(90, 50, .7, 'sawtooth', .16); shake = .35; }
      if (t === 'hunt') { flash = 3.4; shake = .5; [0, .16, .32, .48].forEach((d, i) => beep(330 + i * 110, 340 + i * 110, .2, 'square', .1, d)); beep(80, 40, .8, 'sawtooth', .14, .1); }
    }
    seenEv = Math.min(seenEv, Math.max(G.en, 0));
  }

  // ---- Desenho da partida
  let time = 0, flash = 0; const podium = () => G.ph === 'end' && !S.tale(G) && G.tl < S.T.end - 1.4; // antes do pódio, um instante para ver o lance final
  // ---- História em quadrinhos antes do sorteio e, no fim, antes do pódio
  let voteK = '';
  function story() {
    const on = comic(), fim = G.ph === 'end'; if ($('story').hidden === on) { $('story').hidden = !on; if (on) { voteK = ''; $('story').setAttribute('aria-label', fim ? 'O fim da história' : 'A história de Comila'); if (document.pointerLockElement) document.exitPointerLock(); } } if (!on) return;
    const pl = fim ? S.monkeys(G) : G.pl, foe = fim ? S.gorilla(G) : null, mine = pl.find(p => p.id === myId), who = [...(mine ? [mine] : []), ...pl.filter(p => p !== mine && !p.bot), ...pl.filter(p => p !== mine && p.bot)].map(p => ({ n: nameOf(p.id), c: p.c, k: p.k, w: p.w }));
    const i = Comic.play(G.sd + ':' + G.r + ':' + code + fim, fim ? S.T.end + S.T.tale - 1.4 - G.tl : S.T.story - G.tl, who, fim ? { n: foe ? nameOf(foe.id) : 'Gorila', j: foe ? foe.j : 0, w: G.win, y: G.why } : null);
    if (i >= 0 && fim && G.win === 'g') { beep(300 + (i % 3) * 90, 420 + (i % 3) * 90, .1, 'triangle', .09); if (!i) { beep(95, 40, 1, 'sawtooth', .17); if (G.why === 'cage') [0, .12].forEach(d => beep(900, 520, .16, 'square', .07, d)); } if (i === 1) [0, .22, .44].forEach(d => beep(240, 90, .12, 'square', .1, d)); if (i === 2) [0, .25, .5].forEach((d, j) => beep(70 + j * 12, 120 - j * 25, .28, 'sawtooth', .1, d)); if (i === 3) beep(700, 180, .5, 'sine', .12, .1); if (i === 4) [0, .16, .32, .5].forEach((d, j) => beep(110 * [1, 1.25, 1.5, 2][j], 110 * [1, 1.25, 1.5, 2][j], .26, 'sawtooth', .12, d)); }
    if (i >= 0 && fim && G.win === 'm') { beep(300 + (i % 3) * 90, 420 + (i % 3) * 90, .1, 'triangle', .09); if (!i) [0, .14, .28].forEach(d => beep(700, 160, .14, 'square', .08, d)); if (i === 1) { beep(140, 34, .7, 'sawtooth', .17); beep(70, 30, .8, 'square', .08, .05); } if (i === 2) [0, .2, .4].forEach((d, j) => beep(420 - j * 70, 380 - j * 80, .22, 'triangle', .11, d)); if (i === 3) [0, .25, .5].forEach((d, j) => beep(70 + j * 12, 120 - j * 25, .28, 'sawtooth', .1, d)); if (i === 4) [0, .12, .24, .4].forEach((d, j) => beep(440 * [1, 1.25, 1.5, 2][j], 440 * [1, 1.25, 1.5, 2][j], .2, 'triangle', .13, d)); }
    if (i >= 0 && !fim) { beep(300 + (i % 3) * 90, 420 + (i % 3) * 90, .1, 'triangle', .09); if (i === 1) beep(330, 180, .6, 'sine', .1, .1); if (i === 2 || i === 5) [0, .1, .2].forEach((d, j) => beep(440 + j * 140, 520 + j * 140, .16, 'triangle', .12, d)); if (i === 3) { beep(95, 40, 1.1, 'sawtooth', .17); beep(60, 34, 1.2, 'square', .08, .1); } if (i === 4) beep(120, 60, .5, 'sawtooth', .12); }
    const v = votes(net ? net.peers().filter(p => p.presence) : []), no = v.filter(q => !q.ok), ok = v.length - no.length, my = v.find(q => q.id === myId), k = JSON.stringify([v, my, no.map(q => nameOf(q.id))]);
    if (voteK === k) return; voteK = k; $('skip').hidden = !my; $('skip').disabled = !!my?.ok; set('skip', my?.ok ? 'Você votou' : v.length > 1 ? `Pular (${ok} de ${v.length})` : 'Pular');
    const nm = no.slice(0, 3).map(q => q.id === myId ? 'você' : nameOf(q.id)); if (no.length > 3) nm.push(`mais ${no.length - 3}`);
    set('skipt', !my ? 'Você entra na próxima partida' : v.length < 2 ? '' : !ok ? 'Só pula se todo mundo tocar em Pular' : no.length ? `Para pular, falta${no.length > 1 ? 'm' : ''}: ${nm.join(', ')}` : 'Todos votaram. Pulando…');
  }
  $('skip').onclick = () => { if (comic()) send({ sk: skId() }); };
  // Macacos que o gorila enxerga através de tudo: pelo faro ou logo depois de rugir.
  const spot = p => { const g = S.gorilla(G); return S.live(G) && g && g.id === myId && p !== g && !p.cg && p.fx !== 2 && (g.fx === 5 || (roarT > 0 && hyp(p.x - roarAt.x, p.y - roarAt.y) < S.ROAR.see + 200)); };
  function world(dt) {
    roarT = Math.max(0, roarT - dt); if (quake > 0 && (quake -= dt) <= 0) shake = Math.max(shake, .25);
    story(); if (comic()) { const i = Comic.at, vol = me.mute ? 0 : .4 * me.mm / 7; if (G.ph === 'end') Music.tick(ac, i > 1 && i < 4 ? { map: 9, vol: vol * .6, pan: 0 } : { map: G.win === 'g' ? 2 : 8, vol, pan: 0, fast: G.win === 'm' }, time); else Music.tick(ac, i < 3 || i > 4 ? { map: 8, vol, pan: 0, fast: i > 4 } : null, time); return; }
    const m = G.pl.find(p => p.id === myId); shake = Math.max(0, shake - dt);
    const armed = m && !m.cg && m.st <= 0 && (m.id === G.gid ? S.live(G) : G.ph === 'hunt');
    V.draw({ G, id: myId, dt, time, seen, name: nameOf, aim: armed ? aim(m) : null, face, shake, podium: podium(), spot: m && m.id === G.gid ? spot : null, call: p => calls.get(p.id)?.s });
    // A banda soa mais alto de perto e vem do lado certo.
    const b = G.map.band, f = m || b, d = hyp(b.x - f.x, b.y - f.y), show = podium(), on = G.ph !== 'draw' && G.ph !== 'story' && G.ph !== 'lobby';
    Music.tick(ac, on ? { map: G.mp, vol: me.mute ? 0 : me.mm / 7 * (show ? 1 : clamp(1.05 - d / 1700, .22, .9)), pan: show ? 0 : Math.sin(Math.atan2(b.y - f.y, b.x - f.x) - look.yaw) * Math.min(.6, d / 500), fast: G.ph === 'hunt' } : null, time);
  }

  const set = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
  const M = $('map').getContext('2d'), dots = (x, y, r, c) => { M.fillStyle = c; M.beginPath(); M.arc(x, y, r, 0, 6.29); M.fill(); }; let iconK = '', reelK = '', endK = '', beepN = 0;
  let mapT = 0, landK = ''; const land = document.createElement('canvas'); land.width = 624; land.height = 442;
  const TREE = ['#176b34', '#1f8a4a', '#8a3f2c', '#2f8076', '#17664f', '#4f8a3a', '#e0609e', '#7a6ad0'];
  function drawLand() {
    const c = land.getContext('2d'), img = V.land(), k = 624 / S.W, o = (l, r, f, e) => { c.fillStyle = f; c.strokeStyle = e; c.lineWidth = 10; for (const t of l) { c.beginPath(); c.arc(t.x, t.y, r(t), 0, 6.29); c.fill(); c.stroke(); } };
    c.setTransform(k, 0, 0, k, 0, 0); if (img) c.drawImage(img, 0, 0, S.W, S.H); c.fillStyle = '#07321c59'; c.fillRect(0, 0, S.W, S.H);
    c.lineJoin = 'round'; for (const v of G.map.rivers) { c.beginPath(); v.p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.lineWidth = v.r * 2; c.strokeStyle = Art.THEMES[G.mp].mini[1]; c.stroke(); }
    for (const s of G.map.isles) { c.fillStyle = Art.THEMES[G.mp].base; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 6.29); c.fill(); } for (const b of G.map.bridges) { c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.fillStyle = '#2b1408'; c.fillRect(-b.l - 10, -b.w - 14, b.l * 2 + 20, b.w * 2 + 28); c.fillStyle = '#f0c070'; c.fillRect(-b.l, -b.w, b.l * 2, b.w * 2); c.restore(); }
    o(G.map.ponds, t => t.r, Art.THEMES[G.mp].mini[1], '#0004'); o(G.map.bushes, t => t.r * .8, TREE[G.mp] + '88', '#0000'); o(G.map.rocks, t => t.r, '#8d9296', '#0006'); o(G.map.trees, t => t.r + 22, TREE[G.mp], '#0008');
    const b = G.map.band; c.fillStyle = '#7a4a24'; c.strokeStyle = '#2b1408'; c.lineWidth = 12; c.beginPath(); c.arc(b.x, b.y, b.r * .8, 0, 6.29); c.fill(); c.stroke(); c.fillStyle = '#fff6d6'; c.font = '110px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♫', b.x, b.y + 6);
  }
  const chip = (k, n, c, t, max) => `<div class="fx" style="--c:${c}" data-k="${k}"><span>${n}</span><i style="width:${clamp(t / max, 0, 1) * 100}%"></i></div>`; let fxK = '';
  function minimap(m, gor, ms, g, hunt) {
    const k = G.sd + ':' + G.mp; if (landK !== k && G.pl.length) { landK = k; drawLand(); }
    const z = mapBig ? .62 : 1, q = 624 / S.W; M.setTransform(1, 0, 0, 1, 0, 0); M.drawImage(land, 0, 0); M.setTransform(q, 0, 0, q, 0, 0);
    const dot = (o, r, c) => { dots(o.x, o.y, (r + 13) * z, '#2b1408'); dots(o.x, o.y, r * z, c); }, pulse = .5 + .5 * Math.sin(time * 7);
    const last = G.bn - G.ea.filter(Boolean).length <= 10;
    G.map.food.forEach((o, i) => { if (i >= G.bn || G.ea[i]) return; if (last) dots(o.x, o.y, (62 + pulse * 34) * z, '#ffd21f55'); if (!o.t) return dot(o, 27, '#ffd21f'); // no alto: triângulo
      const r = 50 * z; M.fillStyle = '#fff3a0'; M.strokeStyle = '#2b1408'; M.lineWidth = 15 * z; M.lineJoin = 'round'; M.beginPath(); M.moveTo(o.x, o.y - r); M.lineTo(o.x + r, o.y + r * .75); M.lineTo(o.x - r, o.y + r * .75); M.closePath(); M.stroke(); M.fill(); });
    for (const i of G.it) { const s = G.map.spots[i[0]], r = 46 * z; if (!s) continue; dots(s.x, s.y, (70 + pulse * 40) * z, S.ITEMS[i[1]].c + '66'); M.fillStyle = S.ITEMS[i[1]].c; M.strokeStyle = '#2b1408'; M.lineWidth = 14 * z; M.save(); M.translate(s.x, s.y); M.rotate(Math.PI / 4); M.strokeRect(-r * .75, -r * .75, r * 1.5, r * 1.5); M.fillRect(-r * .75, -r * .75, r * 1.5, r * 1.5); M.restore(); }
    if (!g) for (const [id, c] of calls) { const p = ms.find(q => q.id === id); if (p) dots(p.x, p.y, (90 + (1 - c.t / 2.6) * 190) * z, '#ffffff55'); }
    if (g) for (const p of ms) if (spot(p)) dot(p, 52, '#ff5a3a');
    for (const p of ms) if (p.cg) { const r = 62 * z; dots(p.x, p.y, (90 + pulse * 60) * z, '#ff8a4a66'); M.fillStyle = '#2b1408'; M.fillRect(p.x - r - 14 * z, p.y - r - 14 * z, r * 2 + 28 * z, r * 2 + 28 * z); M.fillStyle = '#ff9a4a'; M.fillRect(p.x - r, p.y - r, r * 2, r * 2); M.fillStyle = '#2b1408'; for (const d of [-.45, 0, .45]) M.fillRect(p.x + d * r - 7 * z, p.y - r, 14 * z, r * 2); }
    if (!g) { for (const p of ms) if (!p.cg && p !== m) dot(p, 44, Art.COLORS[p.c]); if (gor && G.ph !== 'draw' && ((hunt && S.twist(G) !== 3) || (m && hyp(gor.x - m.x, gor.y - m.y) < 480))) { dots(gor.x, gor.y, (100 + pulse * 60) * z, '#e8431f66'); dot(gor, 70, '#e8431f'); } }
    if (m && !m.cg) { M.save(); M.translate(m.x, m.y); M.scale(z * 1.15, z * 1.15); M.rotate(look.yaw); M.fillStyle = '#ffffff4d'; M.beginPath(); M.moveTo(0, 0); M.arc(0, 0, 380, -.5, .5); M.fill(); M.fillStyle = '#fff'; M.strokeStyle = '#2b1408'; M.lineWidth = 26; M.lineJoin = 'round'; M.beginPath(); M.moveTo(100, 0); M.lineTo(-66, -66); M.lineTo(-32, 0); M.lineTo(-66, 66); M.closePath(); M.stroke(); M.fill(); M.restore(); }
  }
  function hud(dt) {
    const live = S.live(G), hunt = G.ph === 'hunt', m = G.pl.find(p => p.id === myId), gor = S.gorilla(G), g = m && m === gor, ms = S.monkeys(G), left = G.bn - G.ea.filter(Boolean).length, cg = ms.filter(p => p.cg).length, sec = Math.ceil(G.tl);
    $('game').dataset.ph = G.ph; set('clock', live ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : ' '); $('hpw').classList.toggle('food', !hunt); $('hp').style.width = (hunt ? G.hp / G.hm : 1 - left / Math.max(1, G.bn)) * 100 + '%';
    const high = G.map.food.reduce((n, f, i) => n + (f.t && i < G.bn && !G.ea[i] ? 1 : 0), 0);
    set('left', `${hunt ? 'Vida do gorila' : left + (left === 1 ? ' banana' : ' bananas') + (high ? ` (${high} no alto)` : '')} · ${cg}/${ms.length} presos`);
    const role = !m ? 'Assistindo' : g ? 'Gorila' : 'Macaco'; if ($('role').dataset.k !== role + hunt) { $('role').dataset.k = role + hunt; $('role').dataset.r = role; $('role').innerHTML = `<b>${role}</b>${!m ? 'Você entra na próxima partida' : g ? hunt ? 'Não seja derrotado' : 'Prenda todos os macacos' : hunt ? 'Derrote o gorila' : 'Colete todas as bananas'}`; }
    $('ammo').hidden = !m; if (m) {
      const k = (g ? 'g' + m.j : 'w' + m.w) + ':' + hunt; if (iconK !== k) { iconK = k; V.icon(k.split(':')[0], $('wi')); set('ta', g ? 'Agarrar' : hunt ? 'Atirar' : 'Travado'); set('td', g ? 'Investida' : 'Pulo'); $('td').style.fontSize = g ? '13px' : ''; $('ta').classList.toggle('off', !g && !hunt); $('ammo').classList.toggle('off', !g && !hunt); }
      set('an', g ? 'Agarrão' : '× ' + m.am); set('al', g ? 'Chegue perto e ataque' : hunt ? S.WEAPONS[m.w].n : 'Atira quando acabarem as bananas'); set('dl', m.dC > 0 ? `Impulso em ${Math.ceil(m.dC)}s` : 'Impulso pronto');
    }
    // Efeitos em curso e reviravolta, com o tempo que falta.
    { const w = live && G.wt > 0 ? S.TWISTS[G.mp] : null, h = (m && m.fx && m.ft > 0 && live ? chip('e', S.ITEMS[m.fx].n, S.ITEMS[m.fx].c, m.ft, S.ITEMS[m.fx].t) : '') + (w ? chip('w', w.n, '#ffffff', Math.min(S.CALM, G.wt), S.CALM) : ''), k = [m && m.fx, !!w].join(); if (fxK !== k) { fxK = k; $('fxs').innerHTML = h; } else for (const e of $('fxs').children) { const t = e.dataset.k === 'e' ? m.ft / S.ITEMS[m.fx].t : G.wt / S.CALM; e.lastChild.style.width = clamp(t, 0, 1) * 100 + '%'; } }
    { const roar = live && g, cell = live && m && m.cg, b = $('tr'), cd = roar ? Math.ceil(m.rd || 0) : 0; b.hidden = !(roar || cell); if (roar) set('tr', cd ? cd + ' s' : touch ? 'Rugir' : 'Rugir (R)'); if (cell) set('tr', touch ? 'Sacudir' : 'Sacudir (espaço)'); b.classList.toggle('go', !cd); b.classList.toggle('key', !touch); }
    { const on = m && (live || G.ph === 'hide'); $('talk').hidden = !on; if (!on && talking) talk(false); const L = CALLS[g ? 1 : 0].join(); if ($('calls').dataset.k !== L) { $('calls').dataset.k = L; [...$('calls').children].forEach((b, i) => { b.textContent = (touch ? '' : i + 1 + '. ') + CALLS[g ? 1 : 0][i]; }); } }
    tips(m, g, dt); alT = Math.max(0, alT - dt);
    { const near = m && !g && !m.cg && (live || G.ph === 'hide') ? S.climbable(G, m) : 0, on = m && m.tr; $('tc').hidden = !(near || on); if (near || on) { set('tc', (on && m.cu ? 'Descer' : 'Subir') + (touch ? '' : ' (C)')); $('tc').classList.toggle('go', !on && G.map.food.some((f, i) => f.t === near && i < G.bn && !G.ea[i])); } $('tc').classList.toggle('key', !touch); }
    $('touch').hidden = !touch || !m || G.ph === 'draw' || G.ph === 'end';
    const gd = m && gor && !g && !m.cg && live ? hyp(gor.x - m.x, gor.y - m.y) : 999; $('danger').style.opacity = clamp((430 - gd) / 420, 0, .8);
    let a = '', b = ''; flash = Math.max(0, flash - dt); if (hunt && flash > 0) { a = 'Acabaram as bananas!'; b = g ? 'Os macacos estão armados. Prenda todos ou aguente até o fim' : 'Armas liberadas: derrote o gorila'; } else if (G.ph === 'hide') { a = g ? `Você acorda em ${sec}` : `Corra! ${sec}`; b = g ? 'Espere os macacos se espalharem' : 'O gorila ainda está tonto'; } else if (live && m && m.cg) { a = 'Você está preso'; b = m.ep > .4 ? 'Continue sacudindo! Um amigo perto termina de abrir' : 'Sacuda a jaula para ela abrir mais rápido quando um amigo chegar'; } else if (live && m && m.st > 0) a = g && hunt && m.st > 1 ? 'Escorregou!' : 'Tudo girando…'; else if (live && m && m.tr && sec > 10) { b = hunt ? 'Daqui dá para atirar. Se o gorila chegar, pule!' : m.ep > 0 ? '' : 'Pulo sai da árvore na hora'; } else if (live && sec <= 10) { a = String(sec); b = 'O tempo acabando dá a vitória ao gorila'; }
    if (live && alT > 0 && !(hunt && flash > 0) && sec > 10) [a, b] = al;
    const op = live && m && !g ? m.cg ? m.ep : Math.max(0, ...ms.filter(c => c.cg && hyp(c.x - m.x, c.y - m.y) < S.FREE_R + 20).map(c => c.ep)) : 0; $('cagep').hidden = !(op > 0); $('cageb').style.width = Math.min(1, op) * 100 + '%'; set('midb', a); set('midp', b); if ((feedT -= dt) <= 0) set('feed', ''); if (G.ph === 'hide' && sec !== beepN) { beepN = sec; beep(440, 440, .08, 'sine', .08); }
    // Minimapa: o chão de verdade ao fundo e, por cima, o que muda. Toque (ou N) para ampliar.
    if (mapBig && G.ph === 'end') bigMap(false);
    if ((mapT -= dt) <= 0) { mapT = .05; minimap(m, gor, ms, g, hunt); }
    // Sorteio
    $('draw').hidden = G.ph !== 'draw';
    if (G.ph === 'draw' && G.pl.length) {
      if (reelK !== G.sd + ':' + G.pl.length) { reelK = G.sd + ':' + G.pl.length; $('reel').innerHTML = G.pl.map(p => `<span>${esc(p.id === myId ? 'Você' : nameOf(p.id))}</span>`).join(''); }
      const u = clamp((S.T.draw - G.tl) / 4, 0, 1), n = G.pl.length, gi = G.pl.findIndex(p => p.id === G.gid), at = ((gi - Math.round(24 * (1 - u) ** 2)) % n + n) % n, done = u >= 1;
      [...$('reel').children].forEach((e, i) => { const c = i === at ? done ? 'win' : 'on' : ''; if (e.className !== c) { e.className = c; if (c) beep(done ? 110 : 620, done ? 55 : 560, done ? .5 : .05, done ? 'sawtooth' : 'triangle', .1); } });
      set('drawt', done ? G.gid === myId ? 'Você é o gorila!' : `${nameOf(G.gid)} é o gorila!` : 'Quem será o gorila?'); set('drawp', done ? G.gid === myId ? 'Prenda todos os macacos antes que comam tudo' : 'Coma todas as bananas para liberar as armas' : 'Sorteando entre todos os jogadores');
    }
    if (G.ph === 'draw') set('drawm', `Mapa: ${S.MAPS[G.mp].n}. ${S.MAPS[G.mp].d}`);
    // Resultado
    $('end').hidden = !podium();
    if (G.ph === 'end') {
      if (endK !== G.sd) {
        endK = G.sd; const mw = G.win === 'm', won = m && (g ? !mw : mw);
        set('endt', mw ? 'Os macacos venceram!' : 'O gorila venceu!'); set('endw', { hp: 'O gorila caiu depois de tanta banana.', hunt: 'O gorila aguentou a caçada até o fim.', cage: 'Todos os macacos foram parar nas jaulas.', time: 'O tempo acabou e ainda sobraram bananas.' }[G.why] || '');
set('score', !m ? '' : g ? `Você ganhou ${num(m.$)} moedas` : `Você comeu ${num(m.ate) === 1 ? '1 banana' : num(m.ate) + ' bananas'} e ganhou ${num(m.$)} moedas`);
        endCards(ms, gor, m);
        if (m) [0, .13, .26].forEach((d, i) => beep(won ? 440 + i * 140 : 330 - i * 60, won ? 500 + i * 140 : 280 - i * 60, .2, 'triangle', .13, d));
      }
      set('endc', `De volta à loja em ${sec} s`);
    }
  }

  // Destaques da partida e a barra de experiência, no pódio.
  function endCards(ms, gor, m) {
    const best = (l, f) => l.reduce((a, p) => num(f(p)) > num(a ? f(a) : 0) ? p : a, null), nm = p => esc(p.id === myId ? 'Você' : nameOf(p.id)), L = [];
    const e = best(ms, p => p.ate), f = best(ms, p => p.fr), d = best(ms, p => p.dm); if (e) L.push(['Maior comilão', nm(e), num(e.ate) === 1 ? '1 banana' : num(e.ate) + ' bananas']); if (f) L.push(['Herói do bando', nm(f), num(f.fr) === 1 ? '1 resgate' : num(f.fr) + ' resgates']); if (d) L.push(['Melhor pontaria', nm(d), Math.round(num(d.dm)) + ' de dano']); if (gor && gor.fr > 0) L.push(['Carcereiro', nm(gor), num(gor.fr) === 1 ? '1 captura' : num(gor.fr) + ' capturas']);
    $('stars').innerHTML = L.map(([a, b, c]) => `<div><span>${a}</span><b>${b}</b><span>${c}</span></div>`).join('');
    const v = levelOf(me.xp); $('xpw').hidden = !m; if (m) { $('xpt').textContent = xpUp ? `Subiu para o nível ${v.n}! +${xpUp * 25} moedas${xpBox}` : `Nível ${v.n}, ${v.t}. +${xpGain} de experiência`; $('xpb').style.width = v.at / v.need * 100 + '%'; if (xpUp) [0, .12, .24, .4].forEach((q, i) => beep(520 + i * 160, 560 + i * 160, .2, 'triangle', .13, q + .6)); }
  }

  // ---- Lobby: loja de armas e visuais, e escolha do mapa
  const MAPL = [{ n: 'Surpresa', d: 'Sorteia um mapa diferente a cada partida.', cost: 0 }, ...S.MAPS];
  const TABS = {
    w: { t: 'Loja de armas', list: S.WEAPONS, own: 'own', cur: 'w', id: 'arm' }, k: { t: 'Visual do macaco', list: S.SKM, own: 'om', cur: 'k', id: 'mon', ic: 'm' },
    j: { t: 'Visual do gorila', list: S.SKG, own: 'og', cur: 'j', id: 'gor', ic: 'g' },
    f: { t: 'Comemorações', list: S.FESTS, own: 'of', cur: 'fs', id: 'fes', ic: 'f' }, q: { t: 'Missões e baús' }, m: { t: 'Escolha o mapa', list: MAPL, id: 'mapa' }, p: { t: 'Ajustes da partida' }
  };
  const eatL = () => String(S.EAT[G.bt]).replace('.', ',') + ' s';
  const BOX = ['w', 'k', 'j', 'f'].flatMap(t => TABS[t].list.map((w, i) => ({ t, i, w })).filter(o => o.w.box)).sort((a, b) => a.w.r - b.w.r), hasBox = o => me[TABS[o.t].own].includes(o.i), pic = o => (TABS[o.t].ic || 'w') + o.i;
  const rar = w => `<b class="rr">${S.RAR[w.r]}</b>`;
  // O que ainda falta de um baú e a chance de cada raridade. Raridade que já acabou vira moedas, sem aumentar a chance das outras.
  const inside = k => BOX.filter(o => !hasBox(o) && S.CHESTS[k].odds[o.w.r] && (!S.CHESTS[k].f || o.t === 'f'));
  const odds = k => { const has = inside(k), w = S.CHESTS[k].odds.map((v, r) => r && has.some(o => o.w.r === r) ? v / 100 : 0); w[0] = 1 - w[1] - w[2] - w[3]; return w; };
  const durL = () => S.DUR[G.du].n;
  let questK = '';
  function quests(first) {
    const k = JSON.stringify([me.ms, me.bx, me.bq, me.own, me.om, me.og, me.of]); if (!first && questK === k) return; questK = k;
    const got = BOX.filter(hasBox).length;
    $('shop').innerHTML = `<article class="arm inbox"><h3>Seus baús</h3><div class="boxes">${S.CHESTS.map((c, i) => { const n = boxes(i), o = odds(i); return `<figure class="${n ? 'has' : ''}"><canvas width="172" height="172"></canvas><figcaption><strong>${c.n}</strong>${inside(i).length ? `${c.d}<ul>${o.map((v, r) => v ? `<li class="r${r}">${r ? S.RAR[r] : 'Só moedas'} ${Math.round(v * 100)}%</li>` : '').join('')}</ul>` : `Você já tem tudo daqui. Agora traz ${c.c} moedas.`}</figcaption><button class="small ${n ? 'go' : ''}" data-open="${i}" ${n ? '' : 'disabled'} aria-label="Abrir ${c.n}, você tem ${n}">${n ? n > 1 ? `Abrir (${n})` : 'Abrir' : 'Nenhum'}</button></figure>`; }).join('')}</div><p>Quanto mais raro, mais difícil. Baús nunca repetem item, e quando não vem item vêm moedas. A cada 5 níveis você ganha um Baú de Ouro, e a cada 10, um Baú Real.</p></article>`
      + me.ms.map((q, i) => { const m = S.MISSIONS[q[0]], v = Math.min(m.n, Math.floor(q[1])); return `<article class="arm quest"><h3>${m.d}</h3><div class="bar2" role="img" aria-label="${v} de ${m.n}"><i style="width:${v / m.n * 100}%"></i></div><p class="win"><canvas width="80" height="80"></canvas>Vale 1 ${S.CHESTS[m.b].n}</p><div class="buy"><span>${v} de ${m.n}</span><button class="small" data-swap="${i}" aria-label="Trocar missão: ${m.d}">Trocar</button></div></article>`; }).join('')
      + `<article class="arm inbox"><h3>Só saem em baús (${got} de ${BOX.length})</h3><div class="all">${BOX.map(o => `<figure class="r${o.w.r} ${hasBox(o) ? 'has' : ''}"><canvas width="140" height="140"></canvas><figcaption>${o.w.n}${rar(o.w)}${hasBox(o) ? '<em>É seu</em>' : ''}</figcaption></figure>`).join('')}</div></article>`;
    if (V.ok) { $('shop').querySelectorAll('.boxes canvas').forEach((c, i) => V.icon('b' + i * 2, c)); $('shop').querySelectorAll('.win canvas').forEach((c, i) => V.icon('b' + S.MISSIONS[me.ms[i][0]].b * 2, c)); $('shop').querySelectorAll('.all canvas').forEach((c, i) => V.icon(pic(BOX[i]), c)); }
  }
  let prize = null, boxT = 0;
  function openBox(k) {
    if (!(boxes(k) > 0)) return; addBox(k, -1); const C = S.CHESTS[k], left = inside(k), o = odds(k); let q = Math.random(), r = o.findIndex(v => (q -= v) < 0); if (r < 0) r = 0; const won = left.length ? C.m : C.c;
    const pool = left.filter(x => x.w.r === r); prize = pool[Math.floor(Math.random() * pool.length)] || null;
    if (prize) me[TABS[prize.t].own].push(prize.i); else me.coins += won; save(); shop(); // já guardado, mesmo se a página fechar durante a animação
    $('box').hidden = false; $('box').className = 'over shut'; $('boxt').textContent = 'Abrindo…'; $('boxp').textContent = C.n; $('boxu').hidden = $('boxk').hidden = $('boxi').hidden = true; V.icon('b' + k * 2, $('boxc'));
    [0, .25, .5, .75].forEach((d, i) => beep(180 + i * 40, 150 + i * 40, .1, 'square', .07, d)); clearTimeout(boxT);
    boxT = setTimeout(() => {
      const r = prize ? prize.w.r : 0; V.icon('b' + (k * 2 + 1), $('boxc')); $('box').className = 'over open r' + r; $('boxi').hidden = !prize; if (prize) V.icon(pic(prize), $('boxi'));
      $('boxt').textContent = prize ? prize.w.n : `+${won} moedas`; if (prize) $('boxp').innerHTML = `${rar(prize.w)} ${{ w: 'Arma', k: 'Skin de macaco', j: 'Skin de gorila', f: 'Comemoração' }[prize.t]}. ${prize.w.d}`; else $('boxp').textContent = left.length ? 'Desta vez não veio item. Tente no próximo baú!' : 'Você já tem todos os itens deste baú.';
      $('boxu').hidden = !prize; $('boxk').hidden = false; $('boxk').focus({ preventScroll: true }); Array.from({ length: 3 + r }, (_, i) => beep(440 + i * 150, 460 + i * 150, .22, 'triangle', .14, i * .11)); if (r === 3) [523, 659, 784, 1047].forEach(f => beep(f, f, .9, 'triangle', .07, .7));
    }, 1100);
  }
  const shutBox = () => { clearTimeout(boxT); $('box').hidden = true; };
  $('boxk').onclick = shutBox; $('boxu').onclick = () => { if (prize) { me[TABS[prize.t].cur] = prize.i; save(); send(profile()); toast(`${prize.w.n} em uso`); } shutBox(); shop(); };
  let tab = 'w', see = null, seeT = 0, built = '', mapK = '';
  function shop() {
    const t = TABS[tab], first = built !== tab; set('coins', String(me.coins)); set('shopt', t.t); set('mapl', `Partida: ${durL()} · Banana: ${eatL()}`); set('mapn', MAPL[G.mq].n); set('mapq', hosting ? 'Escolher mapa' : 'Mapa'); $('shop').className = tab === 'm' ? 'maps' : ''; set('durn', durL()); $('dm').disabled = !hosting || !G.du; $('dp').disabled = !hosting || G.du >= S.DUR.length - 1; $('durw').hidden = $('optw').hidden = tab !== 'p'; { const v = levelOf(me.xp); set('lvl', `Nível ${v.n} · ${v.t}`); } $('eatw').hidden = tab !== 'p'; { const n = me.bx + me.bq[0] + me.bq[1] + me.bq[2]; $('tab-q').textContent = n ? `Missões (${n})` : 'Missões'; $('tab-q').classList.toggle('has', n > 0); } set('eatn', eatL()); $('em').disabled = !hosting || !G.bt; $('ep').disabled = !hosting || G.bt >= S.EAT.length - 1; $('coins').hidden = tab === 'p' || tab === 'm';
    set('shopn', { w: '', k: 'Só muda a aparência. O lenço continua na sua cor.', j: 'Aparece quando você for sorteado gorila.', q: 'Complete missões para ganhar baús. Treino com bots também conta.', f: 'Seu personagem faz no pódio quando você vence, de macaco ou de gorila. Toque em Ver para testar. As exclusivas só saem em baús.', m: hosting ? `${MAPL[G.mq].n}: ${MAPL[G.mq].d}` : `Quem comanda a sala escolhe o mapa. Agora: ${MAPL[G.mq].n}.`, p: hosting ? 'Você escolhe a duração e o tempo para todos da sala.' : 'Quem comanda a sala escolhe a duração e o tempo.' }[tab]); $('shopn').hidden = tab === 'w';
    if (first) for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.t === tab);
    if (tab === 'q') { built = tab; quests(first); return; }
    if (tab === 'p') { built = tab; $('shop').textContent = ''; return; }
    if (first) {
      built = tab; const ord = t.list.map((_, i) => i); if (tab !== 'm') ord.sort((a, b) => (t.list[a].box || 0) - (t.list[b].box || 0) || t.list[a].box && t.list[a].r - t.list[b].r || t.list[a].cost - t.list[b].cost); // da mais barata para a mais cara; as de baú no fim
      $('shop').innerHTML = ord.map(i => [t.list[i], i]).map(([w, i]) => `<article class="arm ${tab === 'm' ? '' : 'r' + w.r}" data-n="${i}"><canvas width="172" height="172"></canvas><h3>${w.n}${tab === 'm' ? '' : rar(w)}</h3>${tab === 'm' ? '' : `<p>${w.d}</p>`}<div class="buy"><span></span>${tab === 'f' ? `<button class="small see" data-see="${i}" aria-label="Ver ${w.n}">Ver</button>` : ''}<button class="small" id="${t.id}${i}" data-i="${i}"></button></div></article>`).join('');
    }
    t.list.forEach((w, i) => {
      const e = $('shop').querySelector(`[data-n="${i}"]`), map = tab === 'm', own = map || me[t.own].includes(i), on = (map ? G.mq : me[t.cur]) === i, b = e.querySelector('[data-i]'); e.classList.toggle('on', on);
      e.querySelector('.buy span').textContent = tab === 'w' ? `Dano ${w.dmg}${i === 3 ? ' × 3' : i === 2 ? ' × 2' : ''}` : !map && tab !== 'f' && own && i && !on ? 'É seu' : '';
      b.textContent = map ? on ? 'Escolhido' : 'Escolher' : on ? tab === 'w' ? 'Equipada' : 'Em uso' : own ? tab === 'w' ? 'Equipar' : 'Usar' : w.box ? 'Só em baús' : `Comprar por ${w.cost}`; if (map) b.setAttribute('aria-label', `${b.textContent}: ${w.n}`); b.disabled = on || (map ? !hosting : !own && !w.box && me.coins < w.cost); b.classList.toggle('go', !own && !w.box); if (tab === 'f') { const v = e.querySelector('.see'); v.textContent = see === i ? 'Parar' : 'Ver'; v.setAttribute('aria-label', `${v.textContent} ${w.n}`); }
      if (first && V.ok) { const c = e.querySelector('canvas'); if (!map) V.icon((t.ic || 'w') + i, c); else if (i) V.icon('p' + (i - 1), c); else { const x = c.getContext('2d'); x.fillStyle = '#e8431f'; x.fillRect(0, 0, 172, 172); x.fillStyle = '#ffd21f'; x.font = '110px Chango, "Arial Black", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 86, 92); } }
    });
  }
  $('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; see = null; shop(); $('shop').parentElement.scrollTop = 0; });
  $('mapb').onclick = () => { $('tab-m').click(); $('shop').querySelector('.on').scrollIntoView({ block: 'nearest' }); };
  $('shop').addEventListener('click', e => {
    if (tab === 'm') { const a = e.target.closest('.arm'); if (!a) return; if (!hosting) return toast('Só quem comanda a sala escolhe o mapa'); if (G.mq === +a.dataset.n) return; G.mq = me.mq = +a.dataset.n; save(); pubT = 0; beep(500, 800, .1); shop(); return; } // a placa inteira escolhe
    const b = e.target.closest('button'); if (!b) return; if ('open' in b.dataset) return openBox(+b.dataset.open); if (b.dataset.swap) { const i = +b.dataset.swap; me.ms[i] = newQ(me.ms[i][0]); save(); shop(); return; }
    if (b.dataset.see) { see = see === +b.dataset.see ? null : +b.dataset.see; seeT = time + 7; shop(); return; } const t = TABS[tab], i = +b.dataset.i, w = t.list[i];
    if (w.box && !me[t.own].includes(i)) { $('tab-q').click(); return; }
    if (!me[t.own].includes(i)) { if (me.coins < w.cost) return; me.coins -= w.cost; me[t.own].push(i); toast(tab === 'w' ? `Arma comprada: ${w.n}` : tab === 'f' ? `Comemoração ${w.n} comprada!` : `Visual ${w.n} comprado!`); beep(600, 1200, .18); }
    if (tab === 'f') { see = i; seeT = time + 7; } me[t.cur] = i; save(); send(profile()); shop();
  });
  function crew(dt) {
    const ps = net.peers().filter(p => p.kind !== 'agent' && p.presence.n).sort((a, b) => num(a.presence.t) - num(b.presence.t)).slice(0, S.MAXP), bots = Math.min(G.nb, S.MAXP - ps.length);
    const all = [...ps.map(p => ({ n: (p.sameTab ? 'Você' : clean(p.presence.n)) + (p.presence.lv ? ` · ${clamp(num(p.presence.lv) | 0, 1, 999)}` : ''), c: clamp(num(p.presence.c) | 0, 0, 7), w: clamp(num(p.presence.w) | 0, 0, S.WEAPONS.length - 1), k: clamp(num(p.presence.k) | 0, 0, S.SKM.length - 1), me: p.sameTab, fest: p.sameTab && tab === 'f' ? see : null })), ...Array.from({ length: Math.max(0, bots) }, (_, i) => ({ n: S.BOTS[i], c: ((ps.length + i) * 3 + 1) % 8, w: 0, k: S.botSkin(i).k, b: 1 }))];
    const wide = st.clientWidth > 700 || st.clientWidth > st.clientHeight; const mk = [G.mq, G.bt, G.du, hosting].join(); if (mapK !== mk) { mapK = mk; shop(); } if (see != null && time > seeT) { see = null; shop(); } const fest = tab === 'f' ? see : null; V.show({ mode: 'lobby', boss: me.j, fest, crew: fest != null ? all.filter(p => p.me) : all.slice(0, S.MAXP), cx: wide ? .28 : .5, cy: wide ? fest != null ? .43 : .52 : .3, span: wide ? .54 : .95 }, dt, time);
    set('nb', String(G.nb)); $('bm').disabled = !hosting || G.nb <= 0; $('bp').disabled = !hosting || G.nb >= 9;
    // Um código sem ninguém abre uma sala vazia: avisa quem digitou, em vez de deixar a pessoa esperando.
    if (guest && !solo) { const was = aloneT; aloneT = ps.length > 1 ? 0 : aloneT + dt; if (was <= 5 && aloneT > 5) toast(`Não há mais ninguém na sala ${code}. Confira o código e se seu amigo está com o jogo aberto.`, 8000); set('codel', aloneT > 5 ? 'Só você nesta sala' : 'Código da sala'); }
    const ready = hosting || lastS; $('start').disabled = !ready; set('start', !ready ? 'Preparando sala…' : 'Começar partida');
  }
  $('bm').onclick = () => { if (hosting) G.nb = Math.max(0, G.nb - 1); }; $('bp').onclick = () => { if (hosting) G.nb = Math.min(9, G.nb + 1); };
  const eat = d => { if (!hosting) return; G.bt = me.et = clamp(G.bt + d, 0, S.EAT.length - 1); save(); pubT = 0; shop(); }; $('em').onclick = () => eat(-1); $('ep').onclick = () => eat(1);
  const dur = d => { if (!hosting) return; G.du = me.du = clamp(G.du + d, 0, S.DUR.length - 1); save(); pubT = 0; shop(); }; $('dm').onclick = () => dur(-1); $('dp').onclick = () => dur(1);
  $('start').onclick = () => send({ go: G.r + 1 }); $('leave').onclick = leave; $('quit').onclick = leave;
  $('copy').onclick = () => navigator.clipboard.writeText(site ? `${location.origin}${location.pathname}?sala=${code}` : code).then(() => toast(site ? 'Link da sala copiado. Mande para seu amigo!' : 'Código copiado'), () => toast('Anote o código: ' + code));
  function mute() { me.mute = !me.mute; save(); muteL(); mvolL(); wake(); }
  const muteL = () => { $('mute').textContent = me.mute ? 'Sem som' : 'Som'; const l = me.mute ? 'Ligar som' : 'Desligar som'; $('muteH').textContent = l; $('muteL').textContent = $('muteS').textContent = me.mute ? 'Sem som' : 'Som'; $('muteS').setAttribute('aria-label', l); $('muteL').setAttribute('aria-label', l); }; $('mute').onclick = $('muteH').onclick = $('muteL').onclick = $('muteS').onclick = mute; muteL();

  // Volume da música do lobby: só desta pessoa. Com o som desligado, "+" liga de novo.
  const mvolL = () => { $('mvv').textContent = me.mv * 10 + '%'; $('mvm').disabled = me.mv < 1; $('mvp').disabled = me.mv > 9 && !me.mute; };
  const mvol = d => { if (me.mute && d > 0) mute(); else me.mv = clamp(me.mv + d, 0, 10); save(); wake(); mvolL(); }; $('mvm').onclick = () => mvol(-1); $('mvp').onclick = () => mvol(1); mvolL();

  // ---- Ajustes: som, câmera e qualidade, só desta pessoa
  const OPT = [['sf', 'Efeitos sonoros', 0, 10, v => v * 10 + '%'], ['mm', 'Música da partida', 0, 10, v => v * 10 + '%'], ['mv', 'Música do lobby', 0, 10, v => v * 10 + '%'], ['se', 'Rapidez da câmera', 1, 10, v => String(v)], ['gq', 'Qualidade dos gráficos', 0, 2, v => ['Auto', 'Leve', 'Bonita'][v]]];
  $('optl').innerHTML = OPT.map(([k, n]) => `<div class="opt"><span id="ol-${k}">${n}</span><div class="step" role="group" aria-labelledby="ol-${k}"><button data-k="${k}" data-d="-1" aria-label="Diminuir">−</button><b id="ov-${k}" role="status"></b><button data-k="${k}" data-d="1" aria-label="Aumentar">+</button></div></div>`).join('');
  const optL = () => { for (const [k, , a, b, f] of OPT) { $('ov-' + k).textContent = f(me[k]); const [l, , r] = $('ov-' + k).parentElement.children; l.disabled = me[k] <= a; r.disabled = me[k] >= b; } $('optm').textContent = me.mute ? 'Ligar som' : 'Desligar som'; $('optt').textContent = me.dk === NOTIP ? 'Ligar dicas' : 'Desligar dicas'; };
  $('optl').onclick = e => { const b = e.target.closest('button'); if (!b) return; const o = OPT.find(q => q[0] === b.dataset.k); me[o[0]] = clamp(me[o[0]] + +b.dataset.d, o[2], o[3]); save(); if (o[0] === 'gq' && V.ok) V.quality(me.gq); mvolL(); optL(); if (o[0] === 'sf') beep(500, 900, .12); };
  const opts = v => { $('opts').hidden = !v; if (v) { keys.clear(); if (document.pointerLockElement) document.exitPointerLock(); optL(); $('optx').focus({ preventScroll: true }); } };
  for (const i of ['optH', 'optG', 'optP']) $(i).onclick = () => opts(true); $('optx').onclick = () => opts(false); $('optm').onclick = () => { mute(); optL(); }; $('optt').onclick = () => { tipsOn(me.dk === NOTIP); optL(); }; addEventListener('keydown', e => { if (e.code === 'Escape' && !$('opts').hidden) opts(false); });
  if (V.ok && me.gq) V.quality(me.gq);

  // ---- Início
  { const v = levelOf(me.xp); if (me.xp) { $('hlv').hidden = false; $('hlv').textContent = `Nível ${v.n}, ${v.t}. ${me.coins} moedas`; } }
  $('name').value = me.name; $('name').addEventListener('input', () => { me.name = clean($('name').value); save(); });
  $('cols').innerHTML = Art.COLORS.map((c, i) => `<button type="button" role="radio" id="col${i}" data-i="${i}" aria-label="${['Vermelho', 'Amarelo', 'Azul', 'Rosa', 'Branco', 'Roxo', 'Laranja', 'Turquesa'][i]}"><i style="background:${c}"></i></button>`).join('');
  const cols = () => [...$('cols').children].forEach((b, i) => b.setAttribute('aria-checked', i === me.c)); cols(); $('cols').onclick = e => { const b = e.target.closest('button'); if (b) { me.c = +b.dataset.i; cols(); save(); } };
  // Placas da tela inicial: cada uma abre um painel no lugar do menu. O bloco do nome vai para o painel aberto.
  const PANES = { amigos: 'goA', macaco: 'goM', regras: 'goR' };
  function pane(k) { $('menu').hidden = !!k; for (const p in PANES) $('p-' + p).hidden = p !== k; if (k === 'amigos' || k === 'macaco') $('p-' + k).querySelector('.slot').append($('nameb')); $('home').scrollTop = 0; $('home').classList.toggle('in', !!k); }
  for (const p in PANES) $(PANES[p]).onclick = () => { pane(p); $('p-' + p).querySelector('.back').focus({ preventScroll: true }); };
  { const c = site ? (new URLSearchParams(location.search).get('sala') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) : ''; if (c) { pane('amigos'); $('room').value = c; } } // link de convite: código já preenchido
  const home0 = () => { const k = Object.keys(PANES).find(p => !$('p-' + p).hidden); pane(); if (k) $(PANES[k]).focus({ preventScroll: true }); };
  for (const b of document.querySelectorAll('.back')) b.onclick = home0; addEventListener('keydown', e => { if (e.code === 'Escape' && $('opts').hidden && $('menu').hidden && !$('home').hidden) home0(); });
  $('solo').onclick = () => enter(localNet(), 'treino', true);
  $('create').onclick = () => online(Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join(''));
  $('joinf').onsubmit = e => { e.preventDefault(); const v = $('room').value, c = (/[?&]sala=(\w+)/i.exec(v)?.[1] || v).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); $('room').value = c; // aceita também o link colado
    if (c.length < 3) return toast('Digite o código que seu amigo passou'); online(c, true); };
  const offline = () => { room = null; $('create').disabled = $('join').disabled = true; $('net').textContent = site ? 'O modo online não carregou. Confira a internet e abra o jogo de novo. O treino funciona.' : 'Online bloqueado: entre na sua conta Claude e peça ao dono do jogo um convite pelo seu e-mail. O treino funciona.'; contar({ pronto: false }); };
  let back = null;
  (async () => { try { if (site) { await site.ready(); room = site; } else room = ponte ? await ponte() : await window.claude?.use?.('room'); } catch {} if (!room) return offline(); $('create').disabled = $('join').disabled = false; $('net').textContent = 'Modo online pronto.'; room.onConnection(() => {}, offline); if (back && !net) online(back); contar({ pronto: true }); })();
  addEventListener('message', e => { const c = e.data?.comilaSala; if (parent === window || e.source !== parent || !room) return;
    if (e.data?.comilaCriar === 1) { if (!net) $('create').click(); return; } if (e.data?.comilaSair === 1) { if (net) leave(); return; }
    if (typeof c !== 'string' || !/^[A-Z0-9]{3,6}$/.test(c) || net && c === code) return; if (net) leave(); pane('amigos'); $('room').value = c; online(c, true); });
  const hot = window.claude?.hot; hot?.snapshot?.(() => ({ code: solo ? '' : code })); hot?.ready?.(d => { const c = String(d?.code || ''); if (/^[A-Z0-9]{3,6}$/.test(c)) { back = c; if (room && !net) online(c); } });
  document.addEventListener('visibilitychange', () => { if (net) { send({ bg: document.hidden ? 1 : 0 }); if (document.hidden && !solo) step(0); } });

  if (!V.ok) { $('nogl').hidden = false; $('solo').disabled = true; offline(); }
  // Fontes prontas antes dos nomes em 3D.
  document.fonts?.load?.('600 44px Fredoka').catch(() => {});
  const cast = [{ c: 0, w: 0, k: 1 }, { c: 2, w: 4 }, { c: 3, w: 2, k: 3 }];
  let last = 0; addEventListener('resize', layout); layout();
  function frame(ts) {
    requestAnimationFrame(frame); if (!V.ok) return; const dt = Math.min(.1, (ts - last) / 1000 || 0); last = ts; time += dt; layout();
    if (net) step(dt); if ($('game').hidden) Music.tick(ac, { map: $('home').hidden ? 9 : 8, vol: me.mute ? 0 : $('home').hidden ? me.mv * .09 : .45, pan: 0 }, time);
    if (!$('home').hidden) { const wide = st.clientWidth > 760 || st.clientWidth > st.clientHeight; V.show({ mode: 'home', boss: me.j, crew: cast, cx: wide ? .7 : .52, cy: wide ? .5 : .24, span: wide ? .56 : .95 }, dt, time); }
    else if (!$('lobby').hidden) crew(dt); else { world(dt); hud(dt); }
  }
  requestAnimationFrame(frame);
}
