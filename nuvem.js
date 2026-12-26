// Ligação com o Firebase para o site fora do claude.ai: qualquer pessoa publica, sem convite nem cadastro.
// Cada navegador ganha uma conta anônima. Oferece as mesmas operações do banco da página no Claude.
async function abrirNuvem({ projeto, chave, emulador }) {
  const raiz = `projects/${projeto}/databases/(default)/documents`;
  const BANCO = (emulador ? 'http://' + emulador.banco : 'https://firestore.googleapis.com') + '/v1/' + raiz;
  const conta = nome => (emulador ? 'http://' + emulador.contas + '/' : 'https://') + nome + '.googleapis.com/v1/';
  const falha = s => ({ code: s === 403 || s === 400 ? 'invalid_argument' : s === 429 ? 'quota_exceeded' : 'unavailable', message: 'HTTP ' + s });
  const pedir = async (url, op) => {
    let r; try { r = await fetch(url, op); } catch (_) { throw falha(0); }
    if (r.status === 404) return null;
    if (!r.ok) throw falha(r.status);
    return r.json();
  };

  // ---------- conta anônima ----------
  const LUGAR = 'gp.conta.' + projeto;
  let sessao = null, renovando = null;
  try { sessao = JSON.parse(localStorage.getItem(LUGAR)); } catch (_) { /* cria outra */ }
  const lembrarSessao = (uid, renovar, ficha, segundos) => {
    sessao = { uid, renovar, ficha, ate: Date.now() + (Number(segundos) - 120) * 1000 };
    try { localStorage.setItem(LUGAR, JSON.stringify(sessao)); } catch (_) { /* vale só nesta visita */ }
  };
  const ficha = async () => {
    if (sessao?.ficha && sessao.ate > Date.now()) return sessao.ficha;
    return renovando ??= (async () => {
      if (sessao?.renovar) {
        const r = await pedir(conta('securetoken') + 'token?key=' + chave, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: sessao.renovar }) });
        lembrarSessao(r.user_id, r.refresh_token, r.id_token, r.expires_in);
      } else {
        const r = await pedir(conta('identitytoolkit') + 'accounts:signUp?key=' + chave, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"returnSecureToken":true}' });
        lembrarSessao(r.localId, r.refreshToken, r.idToken, r.expiresIn);
      }
      return sessao.ficha;
    })().finally(() => { renovando = null; });
  };

  // ---------- formato do Firestore ----------
  const por = v => v === null || v === undefined ? { nullValue: null } : typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v }
    : typeof v === 'number' ? (Number.isSafeInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
    : Array.isArray(v) ? { arrayValue: { values: v.map(por) } } : { mapValue: { fields: campos(v) } };
  const campos = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, por(v)]));
  const tirar = v => 'stringValue' in v ? v.stringValue : 'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? Number(v.doubleValue) : 'booleanValue' in v ? v.booleanValue
    : v.arrayValue ? (v.arrayValue.values || []).map(tirar) : v.mapValue ? objeto(v.mapValue.fields) : null;
  const objeto = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, tirar(v)]));
  const juntar = (a, b) => { const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? juntar(o[k] || {}, b[k]) : b[k]; return o; };
  const foto = (id, dados) => ({ id, exists: dados !== undefined, data: () => dados, metadata: { fromCache: false } });

  // ---------- leitura e gravação ----------
  const ouvintes = {}; // coleção -> { docs: Map, avisar: [] }
  const avisar = nome => { const o = ouvintes[nome]; if (o?.docs) o.avisar.forEach(f => f({ docs: [...o.docs].map(([id, d]) => foto(id, d)), metadata: { fromCache: false } })); };
  const mudouAqui = (caminho, dados) => {
    const i = caminho.lastIndexOf('/'), nome = caminho.slice(0, i), docs = ouvintes[nome]?.docs; if (!docs) return;
    if (dados === undefined) docs.delete(caminho.slice(i + 1)); else docs.set(caminho.slice(i + 1), dados);
    avisar(nome);
  };
  async function listar(nome) {
    const docs = new Map(); let pagina = '';
    do {
      const r = await pedir(`${BANCO}/${nome}?pageSize=300${pagina && '&pageToken=' + encodeURIComponent(pagina)}`) || {};
      for (const d of r.documents || []) docs.set(d.name.split('/').pop(), objeto(d.fields));
      pagina = r.nextPageToken || '';
    } while (pagina && docs.size < 3000);
    return docs;
  }
  const comFicha = async op => ({ ...op, headers: { authorization: 'Bearer ' + await ficha(), 'content-type': 'application/json' } });
  const doc = caminho => {
    const url = BANCO + '/' + caminho, id = caminho.split('/').pop();
    const d = {
      async get() { const r = await pedir(url, sessao ? await comFicha({}) : undefined); return foto(id, r ? objeto(r.fields) : undefined); },
      async set(dados) { await pedir(url, await comFicha({ method: 'PATCH', body: JSON.stringify({ fields: campos(dados) }) })); mudouAqui(caminho, dados); },
      async update(dados) { const s = await d.get(); if (!s.exists) throw falha(400); await d.set(juntar(s.data(), dados)); },
      async delete() { await pedir(url, await comFicha({ method: 'DELETE' })); mudouAqui(caminho); }
    };
    return d;
  };
  const collection = nome => ({
    async get() { return { docs: [...await listar(nome)].map(([id, d]) => foto(id, d)) }; },
    onSnapshot(f, erro) {
      const o = ouvintes[nome] ??= { docs: null, avisar: [] }; o.avisar.push(f);
      const buscar = o.buscar = () => listar(nome).then(m => { o.docs = m; avisar(nome); });
      buscar().catch(e => erro?.(e));
      // De cinco em cinco minutos: mantém a festa em dia sem gastar a cota grátis de leituras.
      setInterval(() => { if (!document.hidden) buscar().catch(() => {}); }, 300000);
    }
  });
  await ficha().catch(() => {}); // sem conta ainda dá para ver e jogar
  return { db: { doc, collection, renovar: nome => ouvintes[nome]?.buscar?.() }, eu: sessao?.uid || null };
}
