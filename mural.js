// Issues do repositório do GitHub. Servem para duas coisas: mostrar os jogos que foram publicados por lá, no jeito antigo,
// e deixar o dono do repositório tirar do site um jogo impróprio, com uma issue que tem GPTIRA:<pessoa> ou GPTIRA:<pessoa>~<jogo>.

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
  return issues.filter(i => !i.pull_request && i.user).sort((a, b) => a.number - b.number);
}

// O que o dono do repositório mandou tirar. Fechar a issue devolve o jogo.
function tiradosDoMural(repo, issues) {
  const dono = repo.split('/')[0].toLowerCase(), tirados = new Set();
  for (const i of issues) if (i.state === 'open' && String(i.user.login).toLowerCase() === dono) for (const m of (i.body || '').matchAll(/GPTIRA:([0-9a-f]{64}(?:~[a-z0-9]{4,20})?)/g)) tirados.add(m[1]);
  return tirados;
}

// Junta as issues do mesmo jogo da mesma conta e devolve { conta: { items } }, como as estantes do banco.
async function jogosDoMural(repo, issues, abrir) {
  const grupos = new Map(), estantes = {};
  await Promise.all(issues.map(async i => { if (/GAMEPARTY[12]:/.test(i.body || '')) try { i.jogo = await abrir(i.body); } catch (_) { /* texto quebrado: fica de fora */ } }));
  for (const i of issues) {
    if (!i.jogo) continue;
    const k = i.user.id + '~' + (typeof i.jogo.id === 'string' ? i.jogo.id : '#' + i.number);
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(i);
  }
  for (const l of grupos.values()) {
    const i = l[l.length - 1], j = i.jogo; if (i.state !== 'open' || j.code.length > 200000) continue;
    const itens = (estantes['gh' + i.user.id] ??= { items: [] }).items; if (itens.length >= 60) continue;
    itens.push({ id: 'mural' + l[0].number, local: j.id, title: j.title, desc: j.desc, controls: j.controls, from: j.from, nick: j.nick, cover: j.cover, ctl: j.ctl, code: j.code, at: Date.parse(l[0].created_at) || 0, mod: Date.parse(i.created_at) || 0, url: `https://github.com/${repo}/issues/${Number(i.number)}` });
  }
  return estantes;
}
