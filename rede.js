// Perfis, amizades, jogos, curtidas e recordes do site, sem conta e sem servidor próprio.
// Cada navegador cria um segredo; dele sai o número público da pessoa, e tudo o que ela grava vai assinado: ninguém grava no
// lugar dela. Os registros ficam em vários servidores públicos do protocolo Nostr (tipo 30078, em que gravar de novo substitui).
// O que é só para amigos (jogos e onde a pessoa está) vai embaralhado, e só os navegadores dos amigos conseguem abrir.
// Oferece as mesmas operações do banco da página no Claude e do Firebase (nuvem.js).
async function abrirRede(servidores) {
  const TIPO = 30078, MARCA = 'gameparty2-', LUGAR = 'gp.segredo', MAXIMO = 64000; // os servidores recusam registros acima de 64 KB
  const enc = new TextEncoder(), dec = new TextDecoder();
  const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
  const b64 = b => { let s = ''; new Uint8Array(b).forEach(c => { s += String.fromCharCode(c); }); return btoa(s); };
  const deB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const sha = b => crypto.subtle.digest('SHA-256', b);
  const objeto = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const juntar = (a, b) => { const o = { ...a }; for (const k in b) o[k] = objeto(b[k]) ? juntar(objeto(o[k]) ? o[k] : {}, b[k]) : b[k]; return o; };
  const foto = (id, dados) => ({ id, exists: dados !== undefined, data: () => dados, metadata: { fromCache: false } });

  let segredo = ''; try { segredo = localStorage.getItem(LUGAR) || ''; } catch (_) { /* vale só nesta visita */ }
  if (!/^[0-9a-f]{64}$/.test(segredo)) { segredo = Assinatura.nova(); try { localStorage.setItem(LUGAR, segredo); } catch (_) { /* idem */ } }
  const eu = Assinatura.publica(segredo);

  // ---------- texto curto ----------
  const passar = async (b, fluxo) => {
    const l = new Blob([b]).stream().pipeThrough(fluxo).getReader(), partes = []; let n = 0;
    for (let p; !(p = await l.read()).done;) { n += p.value.length; if (n > 1e6) { l.cancel().catch(() => {}); throw new Error('grande demais'); } partes.push(p.value); }
    return new Uint8Array(await new Blob(partes).arrayBuffer());
  };
  const apertar = async t => window.CompressionStream ? passar(enc.encode(t), new CompressionStream('gzip')) : enc.encode(t);
  const soltar = async b => dec.decode(b[0] === 31 && b[1] === 139 ? await passar(b, new DecompressionStream('gzip')) : b);

  // ---------- só para amigos ----------
  // O conteúdo usa uma chave nova; a chave vai embaralhada uma vez para cada amigo.
  const chaves = new Map();
  const chaveCom = p => { if (!chaves.has(p)) chaves.set(p, sha(Assinatura.comum(segredo, p)).then(b => crypto.subtle.importKey('raw', b, 'AES-GCM', false, ['encrypt', 'decrypt']))); return chaves.get(p); };
  const trancar = async (k, b) => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, b)), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return b64(o); };
  const destrancar = async (k, t) => { const b = deB64(t); return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12))); };
  const meusAmigos = () => Object.entries(lerPlay(eu)?.amigos || {}).filter(([p, v]) => v === true && /^[0-9a-f]{64}$/.test(p)).map(([p]) => p).slice(0, 200);
  async function escrever(dados, so) {
    const b = await apertar(JSON.stringify(dados));
    if (!so) return JSON.stringify({ c: b64(b) });
    const crua = crypto.getRandomValues(new Uint8Array(32)), k = await crypto.subtle.importKey('raw', crua, 'AES-GCM', false, ['encrypt']), para = {};
    for (const p of [eu, ...meusAmigos()]) try { para[p.slice(0, 16)] = await trancar(await chaveCom(p), crua); } catch (_) { /* número que não existe */ }
    return JSON.stringify({ k: para, c: await trancar(k, b) });
  }
  // Devolve null para o que não é para mim.
  async function abrir(ev) {
    const o = JSON.parse(ev.content);
    if (!o.k) return JSON.parse(await soltar(deB64(o.c)));
    const t = o.k[eu.slice(0, 16)]; if (!t) return null;
    const crua = await destrancar(await chaveCom(ev.pubkey), t);
    return JSON.parse(await soltar(await destrancar(await crypto.subtle.importKey('raw', crua, 'AES-GCM', false, ['decrypt']), o.c)));
  }

  // ---------- registros ----------
  const registros = new Map(); // pessoa|nome -> registro mais novo; .dados é o conteúdo já aberto
  const nomeDe = ev => ev.tags.find(t => t[0] === 'd')?.[1];
  const lerPlay = p => registros.get(p + '|play')?.dados;
  const maisNovo = (a, b) => !b || a.created_at > b.created_at || (a.created_at === b.created_at && a.id < b.id);
  const bemFeito = ev => objeto(ev) && ev.kind === TIPO && /^[0-9a-f]{64}$/.test(ev.pubkey) && /^[0-9a-f]{64}$/.test(ev.id) && Number.isSafeInteger(ev.created_at) && typeof ev.content === 'string' && ev.content.length <= MAXIMO
    && Array.isArray(ev.tags) && ev.tags.every(Array.isArray) && /^(play|on|(jogo|code):[a-z0-9]{4,20})$/.test(nomeDe(ev)) && ev.created_at < Date.now() / 1000 + 3600;
  const resumo = async ev => hex(await sha(enc.encode(JSON.stringify([0, ev.pubkey, ev.created_at, ev.kind, ev.tags, ev.content]))));
  const olhando = new Map(); // o mesmo registro chega de vários servidores: confere uma vez só
  let fila = Promise.resolve(), conferidos = 0;
  function receber(ev) {
    if (!bemFeito(ev)) return;
    const chave = ev.pubkey + '|' + nomeDe(ev), tem = registros.get(chave);
    if (tem?.id === ev.id || !maisNovo(ev, tem)) return;
    if (olhando.has(ev.id)) return; olhando.set(ev.id, 1);
    fila = fila.then(async () => {
      try {
        if (!maisNovo(ev, registros.get(chave)) || (registros.size > 6000 && !registros.has(chave))) return;
        if (await resumo(ev) !== ev.id || !Assinatura.confere(ev.sig, ev.id, ev.pubkey)) return;
        if (++conferidos % 12 === 0) await new Promise(r => setTimeout(r)); // não trava a tela do celular
        await por(ev);
      } catch (_) { /* registro estragado: fica de fora */ } finally { olhando.delete(ev.id); }
    });
  }
  async function por(ev, dados) {
    const n = nomeDe(ev), chave = ev.pubkey + '|' + n;
    ev.dados = dados !== undefined ? dados : ev.content && !n.startsWith('code:') ? await abrir(ev).catch(() => null) : null;
    if (!maisNovo(ev, registros.get(chave))) return;
    registros.set(chave, ev);
    if (ev.pubkey === eu && n !== 'on') guardarMeus();
    if (n === 'play') avisar('play'); else if (n.startsWith('jogo:')) avisar('games');
  }
  // Cópia do que é meu: se um servidor perder algo, este navegador manda de novo.
  let tMeus = 0;
  const cofre = await self.caches?.open('gp-conta').catch(() => null), gaveta = new URL('gp-conta-' + eu, location.href).href;
  const meus = () => [...registros.values()].filter(ev => ev.pubkey === eu && nomeDe(ev) !== 'on');
  const cru = ({ id, pubkey, created_at, kind, tags, content, sig }) => ({ id, pubkey, created_at, kind, tags, content, sig });
  function guardarMeus() { clearTimeout(tMeus); tMeus = setTimeout(() => cofre?.put(gaveta, new Response(JSON.stringify(meus().map(cru)))).catch(() => {}), 200); }

  // ---------- servidores ----------
  const ligacoes = servidores.map(url => ({ url, ws: null, tentativas: 0, vistos: null, pronto: false }));
  const esperas = new Map(); // registro mandado -> quem espera a confirmação
  const vigiados = new Set(); let tVigiar = 0;
  let avisarPronto; const euPronto = new Promise(ok => { avisarPronto = ok; }); setTimeout(() => avisarPronto(), 7000);
  const mandar = (l, m) => { if (l.ws?.readyState === 1) { l.ws.send(JSON.stringify(m)); return true; } return false; };
  const pedir = (l, nome, filtro) => { l.paginas[nome] = { filtro, n: 0, velho: Infinity, folha: 0 }; mandar(l, ['REQ', nome, filtro]); };
  const vigiar = l => { if (vigiados.size) pedir(l, 'on', { kinds: [TIPO], authors: [...vigiados], '#t': [MARCA + 'on'] }); };
  function ligar(l) {
    clearTimeout(l.t); let w; try { w = l.ws = new WebSocket(l.url); } catch (_) { return; }
    const lento = setTimeout(() => w.close(), 10000);
    w.onopen = () => {
      clearTimeout(lento); l.tentativas = 0; l.vistos = new Map(); l.paginas = {};
      pedir(l, 'eu', { kinds: [TIPO], authors: [eu] });
      pedir(l, 'play', { kinds: [TIPO], '#t': [MARCA + 'play'], limit: 500 });
      pedir(l, 'games', { kinds: [TIPO], '#t': [MARCA + 'jogo'], limit: 500 });
      vigiar(l);
    };
    w.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch (_) { return; } if (!Array.isArray(m)) return;
      if (m[0] === 'OK') return esperas.get(m[1])?.(m[2] === true);
      const p = l.paginas?.[m[1]]; if (!p) return;
      if (m[0] === 'EVENT') {
        p.n++; if (Number.isSafeInteger(m[2]?.created_at)) p.velho = Math.min(p.velho, m[2].created_at);
        if (m[1] === 'eu' && bemFeito(m[2])) l.vistos.set(nomeDe(m[2]), m[2]);
        receber(m[2]);
      }
      if (m[0] === 'EOSE' || m[0] === 'CLOSED') fimDaFolha(l, m[1], p);
    };
    w.onclose = () => { clearTimeout(lento); if (l.ws !== w) return; l.ws = null; l.t = setTimeout(() => { if (!document.hidden) ligar(l); }, Math.min(60000, 2000 * 2 ** l.tentativas++)); };
  }
  function fimDaFolha(l, nome, p) {
    if (p.fim) return; p.fim = true;
    // Cada servidor entrega no máximo umas 500 linhas por pedido: continua do mais velho para trás.
    const base = nome.split('_')[0];
    if (p.n >= 400 && p.folha < 8 && (base === 'play' || base === 'games')) { const f = p.folha + 1; pedir(l, base + '_' + f, { ...p.filtro, until: p.velho }); l.paginas[base + '_' + f].folha = f; }
    if (nome === 'eu') fila.then(async () => { // manda para este servidor o que só está aqui
      for (const ev of meus()) if (ev.publico !== false && maisNovo(ev, l.vistos.get(nomeDe(ev)))) { mandar(l, ['EVENT', cru(ev)]); await new Promise(r => setTimeout(r, 150)); }
      l.pronto = true; if (ligacoes.filter(x => x.pronto).length >= 2) avisarPronto();
    });
    if (nome === 'play' || nome === 'games') fila = fila.then(() => { chegou[nome] = true; avisar(nome); });
    if (nome === 'on') l.vigiou = true;
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) for (const l of ligacoes) if (!l.ws || l.ws.readyState > 1) { l.tentativas = 0; ligar(l); } });

  async function gravar(nome, conteudo, dados, espalhar = true) {
    const antes = registros.get(eu + '|' + nome), marca = MARCA + nome.split(':')[0];
    const ev = { pubkey: eu, created_at: Math.max(Math.floor(Date.now() / 1000), (antes?.created_at || 0) + 1), kind: TIPO, tags: [['d', nome], ['t', marca]], content: conteudo };
    if (JSON.stringify(ev).length > MAXIMO) throw { grande: true };
    ev.id = await resumo(ev); ev.sig = Assinatura.assinar(ev.id, segredo); ev.publico = espalhar;
    if (!espalhar) return por(ev, dados);
    await new Promise((ok, nao) => {
      let faltam = 0; const acabou = v => { clearTimeout(t); if (v) ok(); else nao({ code: 'unavailable' }); };
      const t = setTimeout(() => acabou(false), 10000);
      setTimeout(() => esperas.delete(ev.id), 15000);
      esperas.set(ev.id, bom => { if (bom) acabou(true); else if (--faltam <= 0) acabou(false); });
      const tentar = () => { for (const l of ligacoes) if (mandar(l, ['EVENT', cru(ev)])) faltam++; };
      tentar(); if (!faltam) { for (const l of ligacoes) if (!l.ws) ligar(l); setTimeout(tentar, 2500); }
    });
    await por(ev, dados); // só vale aqui depois que um servidor confirmou
  }

  // ---------- operações do banco ----------
  const ouvintes = { play: [], games: [] }, chegou = {}, tAviso = {};
  const montar = nome => {
    const o = new Map();
    for (const [chave, ev] of registros) {
      const [p, n] = chave.split('|'); if (!objeto(ev.dados)) continue;
      if (nome === 'play' && n === 'play') o.set(p, ev.dados);
      if (nome === 'games' && n.startsWith('jogo:') && ev.dados.id === n.slice(5)) { if (!o.has(p)) o.set(p, { nick: ev.dados.nick, items: [] }); if (o.get(p).items.length < 60) o.get(p).items.push(ev.dados); }
    }
    return o;
  };
  function avisar(nome) { if (!chegou[nome] || tAviso[nome]) return; tAviso[nome] = setTimeout(() => { tAviso[nome] = 0; const docs = [...montar(nome)].map(([id, d]) => foto(id, d)); ouvintes[nome].forEach(f => f({ docs, metadata: { fromCache: false } })); }, 120); }

  async function gravarJogos(novo) {
    await euPronto;
    const itens = new Map((novo.items || []).map(g => [g.id, g])), antes = montar('games').get(eu)?.items || [];
    for (const g of antes) if (!itens.has(g.id)) await gravar('jogo:' + g.id, '', null);
    for (const g of itens.values()) if (JSON.stringify(g) !== JSON.stringify(antes.find(a => a.id === g.id))) await gravar('jogo:' + g.id, await escrever(g, g.so), g);
  }
  // Mudaram os amigos: o que é só para eles precisa ir de novo, com as chaves certas.
  async function refazerFechados() {
    for (const g of montar('games').get(eu)?.items || []) if (g.so) try {
      const c = (await lerCodigo(eu, g.id)); if (c) await gravar('code:' + g.id, await escrever(c, true), null);
      await gravar('jogo:' + g.id, await escrever(g, true), g);
    } catch (_) { /* tenta na próxima mudança */ }
  }
  // O código só é buscado quando alguém abre o jogo.
  function buscarUm(pessoa, nome) {
    const chave = pessoa + '|' + nome;
    return new Promise(ok => {
      const pedido = 'um' + Math.random().toString(36).slice(2, 9), t = setTimeout(fim, 8000); let respostas = 0, ligados = 0;
      function fim() { clearTimeout(t); clearInterval(olha); for (const l of ligacoes) if (l.paginas) { delete l.paginas[pedido]; mandar(l, ['CLOSE', pedido]); } fila = fila.then(() => ok(registros.get(chave))); }
      const pedirA = l => { if (l.ws?.readyState === 1 && l.paginas && !l.paginas[pedido]) { ligados++; pedir(l, pedido, { kinds: [TIPO], authors: [pessoa], '#d': [nome] }); } };
      // Espera dois servidores responderem, para não ficar com uma versão velha.
      const olha = setInterval(() => { ligacoes.forEach(pedirA); respostas = ligacoes.filter(l => l.paginas?.[pedido]?.fim).length; if (respostas >= Math.min(3, ligados) && ligados && (registros.get(chave) || respostas === ligados)) fim(); }, 60);
    });
  }
  async function lerCodigo(pessoa, id) { const ev = await buscarUm(pessoa, 'code:' + id); return ev?.content ? abrir(ev) : undefined; }

  const doc = caminho => {
    const [tipo, pessoa, , jogo] = caminho.split('/'), id = caminho.split('/').pop(), meu = pessoa === eu;
    const d = {
      async get() {
        if (tipo === 'games' && jogo) return foto(id, await lerCodigo(pessoa, jogo) || undefined);
        if (tipo === 'games') { if (meu) await euPronto; return foto(id, montar('games').get(pessoa)); }
        if (tipo === 'play') { if (meu) await euPronto; return foto(id, lerPlay(pessoa) || undefined); }
        if (tipo !== 'online') return foto(id, undefined);
        if (!vigiados.has(pessoa)) {
          vigiados.add(pessoa); clearTimeout(tVigiar); for (const l of ligacoes) l.vigiou = false;
          tVigiar = setTimeout(() => ligacoes.forEach(l => { if (l.paginas) vigiar(l); }), 50);
        }
        for (let i = 0; i < 30 && ligacoes.filter(l => l.vigiou).length < 2; i++) await new Promise(r => setTimeout(r, 100));
        await fila;
        return foto(id, registros.get(pessoa + '|on')?.dados || undefined);
      },
      async set(dados) {
        if (!meu) throw { code: 'invalid_argument' };
        if (tipo === 'games' && jogo) return gravar('code:' + jogo, await escrever({ code: dados.code }, dados.so), null);
        if (tipo === 'games') return gravarJogos(dados);
        if (tipo === 'online') return gravar('on', await escrever(dados, true), dados);
        const antes = JSON.stringify(meusAmigos());
        // Quem ainda não escolheu um nome não aparece para ninguém: os dados ficam só neste navegador.
        await gravar('play', await escrever(dados), dados, dados.nick !== 'Alguém');
        if (JSON.stringify(meusAmigos()) !== antes) refazerFechados();
      },
      async update(dados) { const s = await d.get(); if (!s.exists) throw { code: 'invalid_argument' }; await d.set(juntar(s.data(), dados)); },
      async delete() {
        if (!meu) throw { code: 'invalid_argument' };
        if (tipo === 'games' && jogo) return gravar('code:' + jogo, '', null);
        if (tipo === 'games') return gravarJogos({ items: [] });
        if (tipo === 'online') return gravar('on', '', null);
      }
    };
    return d;
  };
  const collection = nome => ({
    async get() { return { docs: [...montar(nome)].map(([id, d]) => foto(id, d)) }; },
    onSnapshot(f, erro) { ouvintes[nome].push(f); if (chegou[nome]) avisar(nome); setTimeout(() => { if (!chegou[nome]) erro?.({ code: 'unavailable' }); }, 15000); }
  });

  try { for (const ev of await (await cofre?.match(gaveta))?.json() || []) if (bemFeito(ev) && ev.pubkey === eu) { await por(ev); if (nomeDe(ev) === 'play' && ev.dados?.nick === 'Alguém') ev.publico = false; } } catch (_) { /* começa vazio */ }
  ligacoes.forEach(ligar);
  return { db: { doc, collection, renovar: () => Promise.resolve() }, eu, segredo };
}
