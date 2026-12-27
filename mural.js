// Mural: o jeito de deixar um jogo online no site sem Firebase. Cada jogo é uma "issue" aberta no repositório do GitHub,
// com o mesmo texto GAMEPARTY2 de Mandar jogo. Quem publica usa a própria conta do GitHub; ver e jogar não pede conta.
// Mandar de novo o mesmo jogo atualiza; fechar a issue mais nova tira do ar.
const MURAL_URL_MAXIMA = 7600; // o GitHub recusa endereços a partir de uns 8 mil caracteres

async function lerMural(repo, forcar) {
  const issues = [], guardado = await self.caches?.open('gp-mural').catch(() => null);
  for (let pagina = 1; pagina <= 10; pagina++) {
    const url = `https://api.github.com/repos/${repo}/issues?state=all&per_page=100&page=${pagina}`;
    // Sem conta, o GitHub deixa 60 consultas por hora: reaproveita a de até dois minutos atrás e, se ele recusar, a última que deu certo.
    const antiga = await guardado?.match(url).catch(() => null), nova = antiga && Date.now() - Number(antiga.headers.get('x-hora')) < 120000;
    let lista;
    if (nova && !forcar) lista = await antiga.json();
    else try {
      const r = await fetch(url, { cache: forcar ? 'no-store' : 'default', headers: { accept: 'application/vnd.github+json' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      lista = await r.json();
      await guardado?.put(url, new Response(JSON.stringify(lista), { headers: { 'x-hora': String(Date.now()) } })).catch(() => {});
    } catch (e) { if (!antiga) throw e; lista = await antiga.json(); }
    issues.push(...lista);
    if (lista.length < 100) break;
  }
  return issues.filter(i => !i.pull_request && i.user && /GAMEPARTY[12]:/.test(i.body || '')).sort((a, b) => a.number - b.number);
}

// Junta as issues do mesmo jogo da mesma conta e devolve { conta: { items } }, como as estantes do banco.
async function jogosDoMural(issues, abrir) {
  const grupos = new Map(), estantes = {};
  await Promise.all(issues.map(async i => { try { i.jogo = await abrir(i.body); } catch (_) { /* texto quebrado: fica de fora */ } }));
  for (const i of issues) {
    if (!i.jogo) continue;
    const k = i.user.id + '~' + (typeof i.jogo.id === 'string' ? i.jogo.id : '#' + i.number);
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(i);
  }
  for (const l of grupos.values()) {
    const i = l[l.length - 1], j = i.jogo; if (i.state !== 'open' || j.code.length > 200000) continue;
    const itens = (estantes['gh' + i.user.id] ??= { items: [] }).items; if (itens.length >= 60) continue;
    itens.push({ id: 'mural' + l[0].number, local: j.id, title: j.title, desc: j.desc, controls: j.controls, from: j.from, nick: j.nick, cover: j.cover, ctl: j.ctl, code: j.code, at: Date.parse(l[0].created_at) || 0, mod: Date.parse(i.created_at) || 0, url: `https://github.com/${GAMEPARTY_MURAL}/issues/${Number(i.number)}` });
  }
  return estantes;
}

// O endereço que abre a página do GitHub já preenchida. Devolve null quando o jogo não cabe no endereço.
function enderecoDoMural(repo, titulo, pacote) {
  const corpo = pacote ? `Jogo do Gameparty. Não mude o texto abaixo: ele é o jogo.\n\n${pacote}` : 'Apague esta linha e cole aqui o jogo, que já foi copiado.';
  const url = `https://github.com/${repo}/issues/new?title=${encodeURIComponent('Jogo: ' + titulo)}&body=${encodeURIComponent(corpo)}`;
  return url.length <= MURAL_URL_MAXIMA ? url : null;
}
