'use strict';
{
// ---------- utilidades ----------
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const txt = (v, n) => (typeof v === 'string' ? v : '').slice(0, n);
const novoId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
const guardar = (k, v) => { try { localStorage.setItem('gp.' + k, JSON.stringify(v)); return true; } catch (_) { return false; } };
const lembrar = (k, d) => { try { return JSON.parse(localStorage.getItem('gp.' + k)) ?? d; } catch (_) { return d; } };
const capaValida = c => typeof c === 'string' && c.length < 60000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(c) ? c : null;
const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
let tRecado;
const recado = m => { $('recado').textContent = m; clearTimeout(tRecado); tRecado = setTimeout(() => { $('recado').textContent = ''; }, 4500); };
async function copiar(t, ok) {
  try { await navigator.clipboard.writeText(t); recado(ok); }
  catch (_) { dialogo('<h2>Copie o texto</h2><textarea id="d-copia" readonly rows="8"></textarea><div class="linha"><button>Fechar</button></div>'); $('d-copia').value = t; $('d-copia').select(); }
}
function dialogo(html, aoEnviar) {
  const f = $('dlg-corpo'); f.innerHTML = html;
  f.onsubmit = e => { if (aoEnviar && e.submitter?.value !== 'cancelar') { e.preventDefault(); aoEnviar(f, e.submitter); } };
  if (!$('dlg').open) $('dlg').showModal();
}
const fechar = () => $('dlg').close();

// ---------- dados ----------
// Compartilhado: games/<autor> guarda a vitrine; games/<autor>/code/<jogo> guarda o código;
// play/<pessoa> guarda curtidas, partidas e recordes. Rascunhos: neste navegador e em data/users/<eu>.
let db = null, eu = null, dono = false, podeGravar = true, nuvemPronta = false;
const noClaude = !!window.claude?.use, temNuvem = !noClaude && !!(GAMEPARTY_NUVEM.projeto && GAMEPARTY_NUVEM.chave);
const temRede = !noClaude && !temNuvem && GAMEPARTY_REDE.length > 0, temMural = !noClaude && !!GAMEPARTY_MURAL;
let conectando = noClaude || temNuvem || temRede;
let estantesMural = {}, tirados = new Set(), segredo = ''; // jogos do jeito antigo, e o que o dono do repositório tirou
let estantes = {}, partidas = {};
let rascunhos = lembrar('rascunhos', {});
let apelido = lembrar('apelido', '');
const minhas = lembrar('partidas', { likes: {}, best: {}, plays: {} });

// ---------- apelido e tag ----------
// Em play/<pessoa>: "tag" é a sigla dela, "membros" quem ela convidou para usar, e "usa" qual ela mostra
// ('' a própria, 'nenhuma', ou o número de quem convidou). O convite só vale enquanto o dono o mantiver.
let perfil = lembrar('perfil', { tag: '', usa: '', membros: {} });
const ehTag = t => typeof t === 'string' && /^[A-Z]{3}$/.test(t);
const TAGS_VETADAS = ['CUS', 'FDP', 'VSF', 'PQP', 'VTC', 'TNC', 'SEX', 'XXX', 'KKK', 'NAZ', 'FUK', 'ASS', 'FAG'];
const perfilDe = u => (u === eu ? { ...perfil, ...partidas[eu] } : partidas[u]) || {};
const nickDe = u => { const n = u === eu ? apelido : txt(partidas[u]?.nick, 24) || txt(estantes[u]?.nick, 24); return n === 'Alguém' ? '' : n; };
const CORES_TAG = { azul: ['Azul', '#1f3fd6', '#fff'], vermelho: ['Vermelho', '#c22c1b', '#fff'], verde: ['Verde', '#1a7a45', '#fff'], roxo: ['Roxo', '#7b3fc4', '#fff'], rosa: ['Rosa', '#c2286b', '#fff'], laranja: ['Laranja', '#ff8a1f', '#1d1a26'], amarelo: ['Amarelo', '#ffd23f', '#1d1a26'], ceu: ['Azul-claro', '#7ad3f0', '#1d1a26'], marrom: ['Marrom', '#7a4526', '#fff'], cinza: ['Cinza', '#5a5566', '#fff'] };
const convidou = (dono, u) => dono !== u && perfilDe(dono).membros?.[u] === true && ehTag(perfilDe(dono).tag);
// Quem é o dono da tag que a pessoa mostra. A cor também é a do dono: o grupo todo fica igual.
function donoDaTag(u) {
  const p = perfilDe(u);
  if (p.usa === 'nenhuma') return null;
  if (p.usa && convidou(p.usa, u)) return p.usa;
  return ehTag(p.tag) ? u : null;
}
const tagDe = u => { const d = donoDaTag(u); return d === null ? '' : perfilDe(d).tag; };
const tagHtml = (tag, cor) => { if (!tag || TAGS_VETADAS.includes(tag)) return ''; const [, f, t] = CORES_TAG[Object.hasOwn(CORES_TAG, cor) ? cor : 'azul']; return `<b class="tag" style="background:${f};color:${t}">${esc(tag)}</b> `; };
const nomeHtml = (nick, u) => { const d = donoDaTag(u); return (d === null ? '' : tagHtml(perfilDe(d).tag, perfilDe(d).cor)) + esc(nick); };
const convites = () => eu ? Object.keys(partidas).filter(u => convidou(u, eu)) : [];
function avisarConvites() {
  const vistos = lembrar('convites', []), novos = convites().filter(u => !vistos.includes(u + partidas[u].tag));
  $('btn-config').classList.toggle('novidade', novos.length > 0);
  if (novos.length && avisarConvites.ja !== novos.join()) { avisarConvites.ja = novos.join(); recado(`${nickDe(novos[0]) || 'Alguém'} deu a tag ${partidas[novos[0]].tag} para você. Veja em Configurações.`); }
}

// ---------- controles escolhidos pelo dono do jogo ----------
// "ctl" vai junto do jogo: teclas { nome: tecla }, dir ('' cada jogador escolhe, 'joystick', 'setas' ou 'nada'),
// acao ('' conforme o código, 'sim' ou 'nada') e rotulo, o nome do botão de ação.
const NOME_ACAO = { esquerda: 'Para a esquerda', direita: 'Para a direita', cima: 'Para cima', baixo: 'Para baixo', acao: 'Ação' };
const TECLAS = { ArrowLeft: 'Seta para a esquerda', ArrowRight: 'Seta para a direita', ArrowUp: 'Seta para cima', ArrowDown: 'Seta para baixo', ' ': 'Espaço', Enter: 'Enter' };
for (const c of 'abcdefghijklmnopqrstuvwxyz0123456789') TECLAS[c] = c.toUpperCase();
const COMUNS = { esquerda: ['ArrowLeft', 'a'], direita: ['ArrowRight', 'd'], cima: ['ArrowUp', 'w'], baixo: ['ArrowDown', 's'], acao: [' ', 'Enter'] };
const comunsDe = n => Object.hasOwn(COMUNS, n) ? COMUNS[n] : [n];
// Vem de outras pessoas: só passa o que é conhecido. Devolve null quando tudo está como o normal.
function ctlValido(c) {
  if (!c || typeof c !== 'object') return null;
  const teclas = {};
  for (const [n, t] of Object.entries(c.teclas && typeof c.teclas === 'object' ? c.teclas : {})) if ((Object.hasOwn(COMUNS, n) || /^[a-z0-9]$/.test(n)) && typeof t === 'string' && Object.hasOwn(TECLAS, t)) teclas[n] = t;
  const v = { teclas, dir: ['joystick', 'setas', 'nada'].includes(c.dir) ? c.dir : '', acao: ['sim', 'nada'].includes(c.acao) ? c.acao : '', rotulo: txt(c.rotulo, 10).trim() };
  return Object.keys(teclas).length || v.dir || v.acao || v.rotulo ? v : null;
}
// O que o código usa: nomes de controles e se há botões a mostrar no celular.
function usoDoCodigo(c) {
  const nomes = [], por = n => { if (!nomes.includes(n)) nomes.push(n); };
  const chamadas = c.match(/\b(tecla|apertou)\s*\(/g) || [], lidas = [...c.matchAll(/\b(?:tecla|apertou)\s*\(\s*(['"`])(\w+)\1\s*\)/g)].map(m => m[2]);
  for (const n of Object.keys(COMUNS)) if (lidas.includes(n)) por(n);
  // tecla(variavel): o nome está em outro ponto do código. Sem isso, 'direita' pode ser só o alinhamento de um texto.
  if (chamadas.length > lidas.length) for (const n of Object.keys(COMUNS)) if (new RegExp('[\'"`]' + n + '[\'"`]').test(c)) por(n);
  for (const n of lidas) if (/^[a-z0-9]$/.test(n)) por(n);
  const acao = nomes.includes('acao');
  // "cima" sozinho com a ação costuma ser só outro jeito de pular.
  return { nomes, le: chamadas.length > 0, acao, dir: ['esquerda', 'direita', 'baixo'].some(n => nomes.includes(n)) || (!acao && nomes.includes('cima')) };
}
const teclasDe = (n, teclas) => Object.hasOwn(teclas, n) ? [teclas[n]] : comunsDe(n).filter(t => !Object.values(teclas).includes(t));
const juntar = l => l.map(t => TECLAS[t]).join(' ou ');
const nomeDaAcao = (n, ctl) => n === 'acao' && ctl.rotulo ? ctl.rotulo : NOME_ACAO[n] || 'Comando ' + n.toUpperCase();
// O que muda para quem joga neste aparelho. "estranho" é falso quando a escolha do dono já é a da pessoa.
function mudancasDe(ctl, codigo) {
  if (!ctl) return [];
  const l = [], uso = usoDoCodigo(codigo), html = document.documentElement.dataset;
  const noCelular = matchMedia('(pointer:coarse)').matches;
  if (!noCelular || matchMedia('(any-pointer:fine)').matches) for (const n of uso.nomes) {
    const agora = teclasDe(n, ctl.teclas), antes = comunsDe(n);
    if (agora.join() === antes.join()) continue;
    l.push({ id: n + '=' + agora.join('|'), estranho: true, html: `${esc(nomeDaAcao(n, ctl))}: ${agora.some(t => antes.includes(t)) ? `só <b>${esc(juntar(agora))}</b>` : `<b>${esc(juntar(agora) || 'nenhuma tecla')}</b>, no lugar de ${esc(juntar(antes))}`}` });
  }
  if (noCelular || ['portatil', 'fliperama'].includes(html.video)) {
    if (ctl.dir === 'nada') l.push({ id: 'dir=nada', estranho: true, html: '<b>Sem joystick nem setas:</b> você joga tocando na tela' });
    else if (ctl.dir) l.push({ id: 'dir=' + ctl.dir, estranho: html.controle !== ctl.dir, html: ctl.dir === 'setas' ? '<b>Setas</b> para as direções, no lugar do joystick' : '<b>Joystick</b> para as direções, no lugar das setas' });
    if (ctl.acao === 'nada') l.push({ id: 'acao=nada', estranho: true, html: 'Este jogo <b>não mostra o botão de ação</b>' });
  }
  return l;
}
// Antes de jogar, conta o que mudou nos controles. Aparece de novo só se o dono mudar outra vez.
async function avisarControles(g, codigo, aindaAqui) {
  const l = mudancasDe(g.ctl, codigo), marca = l.map(m => m.id).join(), vistos = lembrar('controlesVistos', {}), visto = vistos[g.key] || '';
  if (marca === visto || (!visto && !l.some(m => m.estranho))) return;
  dialogo(l.length ? `<h2>Os controles mudaram</h2><p>O dono de ${esc(g.title)} escolheu controles diferentes para este jogo:</p><ul class="trocas">${l.map(m => `<li>${m.html}</li>`).join('')}</ul><p class="miudo">Vale só neste jogo. A lista também fica embaixo dele.</p><div class="linha"><button class="cheio">Entendi, jogar</button></div>`
    : `<h2>Os controles voltaram ao normal</h2><p>${esc(g.title)} agora usa os mesmos controles dos outros jogos.</p><div class="linha"><button class="cheio">Entendi, jogar</button></div>`);
  // O aviso de fechamento de uma janela anterior pode chegar atrasado: só vale com esta já fechada.
  await new Promise(r => { const d = $('dlg'), f = () => { if (!d.open) { d.removeEventListener('close', f); r(); } }; d.addEventListener('close', f); });
  if (!aindaAqui()) return;
  if (marca) vistos[g.key] = marca; else delete vistos[g.key];
  guardar('controlesVistos', vistos);
}

const daCasa = JOGOS_DA_CASA.map((j, i) => ({ ...j, uid: 'casa', key: 'casa~' + j.id, nick: 'Gameparty', cover: 'capas/' + j.id + '.jpg', at: -i }));
const DA_CASA = new Set(JOGOS_DA_CASA.map(j => j.id));
function catalogo() {
  const l = [];
  for (const [uid, e] of Object.entries({ ...estantesMural, ...estantes })) for (const g of Array.isArray(e.items) ? e.items : []) {
    if (!g || !/^[a-z0-9]{4,20}$/.test(g.id) || DA_CASA.has(g.id)) continue;
    if (uid !== eu && (tirados.has(uid) || tirados.has(uid + '~' + g.id))) continue;
    if (g.so === true && uid !== eu && amizade(uid) !== 'amigo') continue;
    // Um jogo do jeito antigo some quando o mesmo jogo é publicado de novo pelo Gameparty.
    if (g.url ? Object.values(estantes).some(x => x.items?.some(y => y.id === g.local)) : /^mural\d/.test(g.id)) continue;
    l.push({ id: g.id, uid, key: uid + '~' + g.id, title: txt(g.title, 60) || 'Sem nome', desc: txt(g.desc, 300), controls: txt(g.controls, 300), from: txt(g.from, 100), nick: nickDe(uid) || txt(g.nick, 24) || 'Alguém', cover: capaValida(g.cover), at: Number(g.at) || 0, mod: Number(g.mod) || 0, ctl: ctlValido(g.ctl), so: g.so === true, preco: precoValido(g.preco), max: maxValido(g.max), ...(g.url && estantesMural[uid] ? { code: g.code, url: g.url, local: g.local } : {}) });
  }
  return [...l, ...daCasa];
}
function numeros() {
  const n = {}, de = k => n[k] ??= { likes: 0, plays: 0 };
  const todos = { ...partidas };
  if (!eu || !todos[eu]) todos['~local'] = minhas;
  for (const p of Object.values(todos)) {
    for (const k in p.likes || {}) if (p.likes[k] === true) de(k).likes++;
    for (const k in p.plays || {}) de(k).plays += Math.max(0, Math.min(9999, Number(p.plays[k]) || 0));
  }
  return k => n[k] || { likes: 0, plays: 0 };
}
const meu = campo => (eu && partidas[eu] ? partidas[eu][campo] : minhas[campo]) || {};

// ---------- ouro ----------
// É de brincadeira, sem dinheiro de verdade. No perfil de cada um ficam ouro.ganho, o total já ganho, e compras { jogo: preço pago };
// ouro.vendas é o que os outros pagaram pelos jogos da pessoa. O saldo é ganho + vendas - compras - presentes. O que acabou de ser ganho espera em "ouroNovo", neste navegador, e vai para o perfil de tempos em tempos.
const PRECO_MAXIMO = 9999, SEGUNDOS_POR_OURO = 6;
const precoValido = v => Number.isInteger(v) && v > 0 && v <= PRECO_MAXIMO ? v : 0;
const numeroBom = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
const ouroNovo = () => numeroBom(lembrar('ouroNovo', 0));
// Presentes: quem dá paga e guarda em presentes { "para quem~jogo": preço pago }; quem ganha guarda em recebidos { jogo: quem deu }.
// Quem comprou um jogo meu, para si ou para dar, e por quanto: está no perfil público de cada comprador.
const vendasMinhas = () => !eu ? [] : Object.entries(partidas).filter(([u]) => u !== eu).flatMap(([, p]) => [...Object.entries(p.compras || {}), ...Object.entries(p.presentes || {}).map(([k, v]) => [k.slice(k.indexOf('~') + 1), v])])
  .filter(([k, v]) => k.startsWith(eu + '~') && precoValido(v)).map(([k, v]) => ({ id: k.slice(eu.length + 1), preco: v }));
const vendasAgora = () => vendasMinhas().reduce((a, v) => a + v.preco, 0);
// Fica guardado o maior total já visto: o ouro não some se o perfil de um comprador sumir.
const vendas = () => Math.max(numeroBom(meu('ouro').vendas), vendasAgora());
let vendasAvisadas = 0;
function receberVendas() {
  if (!eu || !partidas[eu] || !podeGravar) return;
  const agora = vendasAgora(), novo = agora - Math.max(numeroBom(partidas[eu].ouro?.vendas), vendasAvisadas); if (novo <= 0) return;
  vendasAvisadas = agora; recado(`Compraram um jogo seu! Você recebeu ${novo} de ouro.`);
  gravarPartida({ ouro: { vendas: agora } });
}
// Dar o próprio jogo não custa: o ouro voltaria para o autor.
const doMeuJogo = k => !!eu && k.slice(k.indexOf('~') + 1).startsWith(eu + '~');
const saldo = () => Math.max(0, numeroBom(meu('ouro').ganho) + ouroNovo() + vendas() - [...Object.values(meu('compras')), ...Object.entries(meu('presentes')).filter(([k]) => !doMeuJogo(k)).map(([, v]) => v)].reduce((a, v) => a + numeroBom(v), 0));
const comprado = g => numeroBom(meu('compras')[g.key]) > 0;
// Quem me deu este jogo. Só vale presente de quem eu aceitei como amigo.
const dadoPor = g => meu('recebidos')[g.key] || (eu && Object.keys(partidas).find(u => u !== eu && perfilDe(eu).amigos?.[u] === true && precoValido(partidas[u].presentes?.[eu + '~' + g.key]))) || '';
const trancado = g => !!g.preco && !(eu && g.uid === eu) && !comprado(g) && !dadoPor(g);
const MOEDA = '<svg class="moeda" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#e09a00"/><circle cx="10" cy="10" r="6.6" fill="#ffd23f"/><path d="M10 5.8l1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4Z" fill="#e09a00"/></svg>';
const ouroHtml = n => `<span class="ouro">${MOEDA}${n}<span class="so-voz"> de ouro</span></span>`;
const tempoDeJogo = n => { const m = Math.max(1, Math.ceil(n * SEGUNDOS_POR_OURO / 60)); return m < 60 ? plural(m, 'minuto', 'minutos') : plural(Math.floor(m / 60), 'hora', 'horas') + (m % 60 ? ' e ' + plural(m % 60, 'minuto', 'minutos') : ''); };
function desenharOuro() { trocar($('btn-ouro'), ouroHtml(saldo())); }
let mexeu = 0, segundos = 0, ganhoAgora = 0;
setInterval(() => {
  if (vista !== 'jogo' || !jogo?.key || jogo.preco || document.hidden || Date.now() - mexeu > 20000) return;
  if (++segundos < SEGUNDOS_POR_OURO) return;
  segundos = 0; ganhoAgora++; guardar('ouroNovo', ouroNovo() + 1);
  desenharOuro(); desenharGanho();
  if (ouroNovo() >= 20) guardarOuro();
}, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden) guardarOuro(); });
function desenharGanho() { if ($('j-ouro')) trocar($('j-ouro'), jogo.preco ? '' : ganhoAgora ? `Você ganhou ${ouroHtml(ganhoAgora)} jogando agora.` : `Jogue para ganhar ouro: ${ouroHtml(60 / SEGUNDOS_POR_OURO)} por minuto.`); }
let guardandoOuro = false;
function guardarOuro() {
  if (guardandoOuro) return filaPartida;
  if (!db || !eu || !podeGravar || !ouroNovo()) return Promise.resolve(true);
  guardandoOuro = true;
  return filaPartida = filaPartida.then(async () => {
    const n = ouroNovo(), d = db.doc('play/' + eu), s = await d.get(), corpo = { ouro: { ...s.data()?.ouro, ganho: numeroBom(s.data()?.ouro?.ganho) + n }, nick: apelido || 'Alguém' };
    if (s.exists) await d.update(corpo); else await d.set({ ...corpo, likes: { ...minhas.likes }, best: { ...minhas.best }, plays: { ...minhas.plays } });
    guardar('ouroNovo', Math.max(0, ouroNovo() - n)); if (partidas[eu]) partidas[eu] = { ...partidas[eu], ouro: corpo.ouro };
    return true;
  }).catch(() => false).finally(() => { guardandoOuro = false; });
}
async function comprar(g, b) {
  // Sem perfil a compra não sai deste aparelho, e o autor não receberia.
  if (temRede && !apelido) return abrirPerfil(() => comprar(g, b));
  b.disabled = true; b.textContent = 'Comprando';
  await guardarOuro();
  if (saldo() >= g.preco && !comprado(g)) {
    const ok = await gravarPartida({ compras: { [g.key]: g.preco } });
    if (!ok && db && eu && podeGravar) { delete minhas.compras[g.key]; guardar('partidas', minhas); recado('Não deu para comprar agora. Seu ouro continua com você.'); }
    else { if (eu && partidas[eu] && ok) partidas[eu] = { ...partidas[eu], compras: { ...partidas[eu].compras, [g.key]: g.preco } }; recado('Jogo comprado! Jogue quando quiser.'); }
  }
  atualizarListas(); if (jogo?.key === g.key && jogo.travado) desenharTranca();
}
// ---------- presentes ----------
const amigoTem = (u, g) => u === g.uid || precoValido(partidas[u]?.compras?.[g.key]) > 0 || !!partidas[u]?.recebidos?.[g.key] || Object.values(partidas).some(p => precoValido(p.presentes?.[u + '~' + g.key]));
const amigoVe = (u, g) => !g.so || (partidas[g.uid]?.amigos?.[u] === true && partidas[u]?.amigos?.[g.uid] === true);
function darPresente(g) {
  const nao = (texto, botao) => dialogo(`<h2>Dar ${esc(g.title)} de presente</h2><p>${texto}</p><div class="linha">${botao}<button>${botao ? 'Cancelar' : 'Entendi'}</button></div>`);
  if (!db || !eu || !podeGravar) return nao(noClaude && db ? 'Sua conta pode jogar, mas não dar presentes nesta página.' : 'Não há conexão com a festa agora. Tente de novo daqui a pouco.', '');
  if (!jogadoresProntos) return nao('Seus amigos ainda estão carregando. Tente de novo daqui a pouco.', '');
  const amigos = pessoas('amigo').sort((x, y) => nickDe(x).localeCompare(nickDe(y))), meuJogo = g.uid === eu, falta = meuJogo ? 0 : g.preco - saldo(), dar = meuJogo ? 'Dar de presente' : 'Dar por ' + g.preco;
  const irPara = (h, t) => `<a class="botao cheio" href="#${h}" onclick="document.getElementById('dlg').close()">${t}</a>`;
  if (!amigos.length) return nao('O presente vai para um amigo do Gameparty, e você ainda não tem amigos aqui.', irPara('amigos', 'Adicionar amigos'));
  if (falta > 0) return nao(`Custa ${ouroHtml(g.preco)} e você tem ${ouroHtml(saldo())}. Faltam ${ouroHtml(falta)}: mais ou menos ${tempoDeJogo(falta)} jogando os jogos grátis.`, irPara('inicio', 'Ganhar ouro'));
  const l = amigos.map(u => ({ u, nao: u === g.uid ? 'fez o jogo' : amigoTem(u, g) ? 'já tem' : amigoVe(u, g) ? '' : 'não vê este jogo, que é só para amigos do autor' })), da = l.some(a => !a.nao);
  dialogo(`<h2>Dar ${esc(g.title)} de presente</h2><p>${meuJogo ? 'O jogo é seu, então o presente é de graça. Seu amigo joga sempre que quiser, sem pagar.' : `Você paga ${ouroHtml(g.preco)} e seu amigo joga sempre que quiser. Você tem ${ouroHtml(saldo())}.`}</p>
    <fieldset class="lista"><legend>Para quem?</legend>${l.map(a => `<label><input type="radio" name="para" value="${esc(a.u)}"${a.nao ? ' disabled' : ''}><span>${nomeHtml(nickDe(a.u) || 'Alguém', a.u)}${a.nao ? ` (${a.nao})` : ''}</span></label>`).join('')}</fieldset>
    <p class="miudo">${meuJogo ? 'Não conta como venda e não dá para desfazer.' : 'O presente não libera o jogo para você e não dá para desfazer.'}</p><p id="d-erro" role="alert"></p><div class="linha">${da ? `<button class="cheio" value="ok">${dar}</button>` : ''}<button value="cancelar">Cancelar</button></div>`, async (f, b) => {
    const u = f.querySelector('[name=para]:checked')?.value, erro = m => { $('d-erro').textContent = m; };
    if (!u) return erro('Escolha um amigo.');
    b.disabled = true; b.textContent = 'Enviando';
    await guardarOuro();
    const chave = u + '~' + g.key, pronto = () => { b.disabled = false; b.textContent = dar; };
    if (amigoTem(u, g)) { pronto(); return erro('Essa pessoa acabou de ganhar este jogo. Escolha outra.'); }
    if (!meuJogo && saldo() < g.preco) { pronto(); return erro('Seu ouro não dá mais para este jogo.'); }
    if (!await gravarPartida({ presentes: { [chave]: g.preco } })) { delete minhas.presentes[chave]; guardar('partidas', minhas); pronto(); return erro('Não deu para enviar agora. ' + (meuJogo ? 'Tente de novo daqui a pouco.' : 'Seu ouro continua com você.')); }
    if (partidas[eu]) partidas[eu] = { ...partidas[eu], presentes: { ...partidas[eu].presentes, [chave]: g.preco } };
    fechar(); atualizarListas(); recado(`Presente enviado! ${nickDe(u) || 'Seu amigo'} já pode jogar ${g.title}.`);
  });
  $('dlg-corpo').onchange = () => { if ($('d-erro')) $('d-erro').textContent = ''; };
}
// Avisa quem ganhou e guarda no perfil dela, para o jogo não sumir se o perfil de quem deu sumir.
const presentesVistos = new Set();
function receberPresentes() {
  if (!eu || !partidas[eu] || !podeGravar || !jogadoresProntos || $('dlg').open) return;
  const l = catalogo().filter(g => g.preco && g.uid !== eu && !comprado(g) && !meu('recebidos')[g.key] && !presentesVistos.has(g.key) && dadoPor(g)); if (!l.length) return;
  const recebidos = {}, de = g => nickDe(dadoPor(g)) || 'Um amigo'; for (const g of l) { presentesVistos.add(g.key); recebidos[g.key] = dadoPor(g); }
  // No meio de um jogo ou do estúdio, só um recado: não cobre a tela.
  if (vista === 'jogo' || vista === 'estudio') recado(l.length === 1 ? `Presente! ${de(l[0])} deu ${l[0].title} para você.` : `Você ganhou ${l.length} jogos de presente. Toque na moeda para ver.`);
  else dialogo(`<h2>Você ganhou um presente!</h2>${l.map(g => `<p><b>${esc(de(g))}</b> deu este jogo para você. É seu para sempre:</p><a class="cartao" href="#jogo-${g.id}" onclick="document.getElementById('dlg').close()">${fotoHtml(g)}<strong>${esc(g.title)}</strong></a>`).join('')}<div class="linha">${l.length === 1 ? `<a class="botao cheio" href="#jogo-${l[0].id}" onclick="document.getElementById('dlg').close()">Jogar agora</a>` : ''}<button>Depois eu jogo</button></div>`);
  gravarPartida({ recebidos });
}
function desenharTranca() {
  const falta = jogo.preco - saldo(), carregando = !!db && !jogadoresProntos;
  palcoJogo.espera(`<div class="tranca"><strong>Este jogo custa ${ouroHtml(jogo.preco)}</strong>${carregando ? '<span>Contando seu ouro</span>' : falta > 0 ? `<span>Você tem ${ouroHtml(saldo())}. Faltam ${ouroHtml(falta)}: mais ou menos ${tempoDeJogo(falta)} jogando os jogos grátis.</span><a class="botao" href="#inicio">Ganhar ouro</a>` : `<span>Você tem ${ouroHtml(saldo())}. Compre uma vez e jogue sempre. O ouro vai para quem fez o jogo.</span><button type="button" id="j-comprar" class="cheio">${temRede && !apelido ? 'Criar perfil e comprar' : 'Comprar por ' + jogo.preco}</button>`}</div>`);
  if ($('j-comprar')) { const g = jogo; $('j-comprar').onclick = e => comprar(g, e.currentTarget); }
}
// Quantas pessoas cabem em cada sala do jogo. O autor escolhe; quem não escolheu fica com 8. Com 1, o jogo não tem sala.
const maxValido = v => Number.isInteger(v) && v >= 1 && v <= 10 ? v : 8;
const campoMax = v => `<label>Máximo de jogadores<select id="d-max">${Array.from({ length: 10 }, (_, i) => i + 1).map(n => `<option value="${n}"${n === maxValido(v) ? ' selected' : ''}>${n === 1 ? '1 (sem sala online)' : n}</option>`).join('')}</select></label><p class="miudo">Quantas pessoas cabem em cada sala.</p>`;
const lerMax = () => maxValido(Number($('d-max').value));
const campoPreco = v => `<label>Preço em ouro<input id="d-preco" type="number" inputmode="numeric" min="0" max="${PRECO_MAXIMO}" step="1" value="${precoValido(v)}"></label><p class="miudo" id="d-preco-nota"></p>`;
function ligarPreco() {
  const mostrar = () => { const n = lerPreco(); $('d-preco-nota').textContent = n === null ? `Use um número inteiro, de 0 a ${PRECO_MAXIMO}.` : n ? `Quem quiser jogar precisa de ${tempoDeJogo(n)} em jogos grátis para juntar esse ouro, que vai para você. É ouro de brincadeira, não é dinheiro.` : 'Com 0, o jogo é grátis e quem joga ganha ouro.'; };
  $('d-preco').oninput = mostrar; mostrar();
}
const lerPreco = () => { const v = $('d-preco').value.trim(), n = Number(v || 0); return $('d-preco').validity.badInput || !Number.isInteger(n) || n < 0 || n > PRECO_MAXIMO ? null : n; };
$('btn-ouro').onclick = () => {
  const l = catalogo().filter(g => comprado(g)), ganhei = catalogo().filter(g => g.preco && g.uid !== eu && !comprado(g) && dadoPor(g));
  dialogo(`<h2>Seu ouro: ${ouroHtml(saldo())}</h2><p>Você ganha ${ouroHtml(60 / SEGUNDOS_POR_OURO)} por minuto jogando qualquer jogo grátis. Com o jogo parado, não conta.</p><p>Gaste nos jogos com preço: compre uma vez e jogue sempre, ou dê de presente para um amigo. É ouro de brincadeira, não é dinheiro.</p><p>Quando alguém compra um jogo seu, o ouro vem para você.${vendas() ? ` Seus jogos já renderam ${ouroHtml(vendas())}.` : ''}</p>${l.length ? `<p><b>Jogos que você comprou:</b> ${l.map(g => `<a href="#jogo-${g.id}">${esc(g.title)}</a>`).join(', ')}</p>` : ''}${ganhei.length ? `<p><b>Jogos que você ganhou de presente:</b> ${ganhei.map(g => `<a href="#jogo-${g.id}">${esc(g.title)}</a>, de ${esc(nickDe(dadoPor(g)) || 'um amigo')}`).join('; ')}</p>` : ''}<div class="linha"><button class="cheio">Entendi</button></div>`);
};
async function codigoDe(g) {
  if (g.code) return g.code;
  const s = await db.doc(`games/${g.uid}/code/${g.id}`).get();
  const c = s.data()?.code;
  if (typeof c !== 'string') throw new Error('sem código');
  return c;
}
// Uma gravação por vez no meu documento de partidas.
let filaPartida = Promise.resolve();
function gravarPartida(mudanca) {
  for (const c in mudanca) if (typeof mudanca[c] === 'object' && c !== 'membros' && c !== 'amigos') Object.assign(minhas[c] ??= {}, mudanca[c]);
  guardar('partidas', minhas);
  if (!db || !eu || !podeGravar) return Promise.resolve(false);
  return filaPartida = filaPartida.then(async () => {
    const d = db.doc('play/' + eu), s = await d.get();
    const corpo = { ...mudanca, nick: apelido || 'Alguém' };
    if (s.exists) await d.update(corpo); else await d.set({ ...corpo, likes: { ...minhas.likes }, best: { ...minhas.best }, plays: { ...minhas.plays } });
    return true;
  }).catch(e => { if (e?.code === 'invalid_argument') podeGravar = false; return false; });
}

async function conectar() {
  if (noClaude) {
    const usar = window.claude.use;
    const user = await usar('user').catch(() => null);
    db = await usar('db').catch(() => null);
    if (!db) { conectando = false; return avisoDb('Entre na sua conta Claude para ver os jogos publicados e publicar os seus.'); }
    eu = await user?.id?.() ?? null;
    dono = await user?.isOwner?.() ?? false;
    if (!eu || await user?.can?.('data.write') === false) podeGravar = false;
  } else if (temNuvem) {
    ({ db, eu } = await abrirNuvem(GAMEPARTY_NUVEM));
    if (!eu) podeGravar = false;
    else {
      db.doc('donos/' + eu).get().then(s => { dono = s.exists; }).catch(() => {});
      $('numero').textContent = 'Seu número nesta festa: ' + eu;
    }
  } else if (temRede) {
    if (temMural) buscarMural();
    if (!window.crypto?.subtle) { conectando = false; return avisoDb('Abra o Gameparty pelo endereço https para ver os jogos dos outros.'); }
    ({ db, eu, segredo } = await abrirRede(GAMEPARTY_REDE)); desenharEu();
    // Quem já tinha apelido e tag neste navegador passa a aparecer para os outros.
    db.doc('play/' + eu).get().then(s => { if (apelido && s.data()?.nick !== apelido && (!s.exists || s.data().nick === 'Alguém')) gravarPartida(s.exists ? {} : { tag: '', cor: 'azul', usa: '', membros: {}, ...perfil }); }).catch(() => {});
  } else return avisoDb('Você está vendo a versão sem servidor: os jogos que criar ficam neste navegador.');
  const espera = setTimeout(() => avisoDb('Os jogos publicados estão demorando para carregar. Os da casa já funcionam.'), 10000);
  const falhou = () => { clearTimeout(espera); conectando = false; avisoDb('Não deu para carregar os jogos publicados agora. Os da casa continuam funcionando.'); };
  const ouvir = (nome, guardarEm) => db.collection(nome).onSnapshot(s => {
    const o = {}; s.docs.forEach(d => { o[d.id] = d.data() || {}; }); guardarEm(o);
    if (nome === 'games' && !s.metadata.fromCache) { clearTimeout(espera); avisoDb(''); nuvemPronta = true; conectando = false; }
    atualizarListas();
  }, falhou);
  ouvir('games', o => { estantes = o; if (eu && !apelido && o[eu]?.nick) apelido = txt(o[eu].nick, 24); });
  ouvir('play', o => { partidas = o; const n = eu && txt(o[eu]?.nick, 24); if (n && n !== 'Alguém' && !apelido) apelido = n; jogadoresProntos = true; receberVendas(); avisarConvites(); avisarPedidos(); marcarOnde(); abrirConvite(); });
  if (noClaude && eu && podeGravar) try {
    const s = await db.collection('data/users/' + eu).get();
    s.docs.forEach(d => { const r = d.data(); if (typeof r?.code === 'string' && (r.at || 0) > (rascunhos[d.id]?.at || 0) && atual?.id !== d.id) rascunhos[d.id] = { ...r, id: d.id }; });
    guardar('rascunhos', rascunhos); atualizarListas();
  } catch (_) { /* ficam os deste navegador */ }
}
// ---------- GitHub: jogos do jeito antigo e o que o dono tirou (mural.js) ----------
async function buscarMural(forcar) {
  try {
    const issues = await lerMural(GAMEPARTY_MURAL, forcar);
    tirados = tiradosDoMural(GAMEPARTY_MURAL, issues); estantesMural = await jogosDoMural(GAMEPARTY_MURAL, issues, desempacotar);
    atualizarListas();
  } catch (_) { /* o resto da festa não depende dele */ }
}
const noMural = r => temMural && (r.online || r.enviado) ? catalogo().find(g => g.url && g.local === r.id) : null;
// Quem volta do GitHub vê a mudança sem atualizar a página.
let mexeuNoMural = 0;
if (temMural) document.addEventListener('visibilitychange', () => { if (!document.hidden && mexeuNoMural > Date.now() - 1800000) for (const t of [1000, 8000, 30000]) setTimeout(() => buscarMural(true), t); });
function denunciar(g) {
  const url = chave => `https://github.com/${GAMEPARTY_MURAL}/issues/new?title=${encodeURIComponent('Tirar do ar: ' + g.title)}&body=${encodeURIComponent(`Jogo: ${g.title}, por ${g.nick}\n${location.href}\n\nGPTIRA:${chave}`)}`;
  dialogo(`<h2>Avisar sobre ${esc(g.title)}</h2><p>O aviso vai para o dono do Gameparty, pelo GitHub: abra a página, que já vem preenchida, e toque em <b>Create</b>.</p><p>Se o dono do Gameparty é você, o jogo sai do site em alguns minutos.</p>
    <div class="linha"><a class="botao cheio" target="_blank" rel="noopener" href="${esc(url(g.uid + '~' + g.id))}">Este jogo</a><a class="botao" target="_blank" rel="noopener" href="${esc(url(g.uid))}">Todos os jogos desta pessoa</a><button value="cancelar">Cancelar</button></div>`);
  $('dlg-corpo').querySelectorAll('a').forEach(a => { a.onclick = () => { mexeuNoMural = Date.now(); fechar(); }; });
}
// Capa pequena, para o registro do jogo caber na rede.
async function capinha(capa) {
  const i = new Image(); i.src = capa; await i.decode();
  const c = document.createElement('canvas'); c.width = 320; c.height = 200;
  c.getContext('2d').drawImage(i, 0, 0, 320, 200);
  return capaValida(c.toDataURL('image/webp', .6)) || capa;
}
function tirarDoMural(r) {
  const g = noMural(r); if (!g) return;
  dialogo(`<h2>Tirar ${esc(g.title)} do ar?</h2><p>Abra a página do jogo no GitHub, com a mesma conta que você usou, e toque em <b>Close issue</b>, no fim da página. O jogo sai do site em alguns minutos e continua salvo aqui.</p><div class="linha"><a class="botao cheio" id="d-github" target="_blank" rel="noopener" href="${esc(g.url)}">Abrir o GitHub</a><button value="cancelar">Cancelar</button></div>`);
  $('d-github').onclick = () => { mexeuNoMural = Date.now(); fechar(); };
}
function avisoDb(m) { $('aviso-db').textContent = m; $('aviso-db').hidden = !m; }

// ---------- palco: iframe isolado onde o jogo roda ----------
const SETAS = { cima: 'M10 3 18 16H2Z', esquerda: 'M3 10 16 2V18Z', direita: 'M17 10 4 2V18Z', baixo: 'M10 17 2 4H18Z' };
// Ponte do Comila: ele roda em um iframe que pode não enxergar window.claude, então quem entra na sala é esta página (ver ponte.js).
function criarPonte(falar) {
  const salas = new Map(); let net = null, n = 0, vivo = true;
  const mandar = m => { if (vivo) falar({ ponte: 1, ...m }); };
  const erroDe = e => ({ code: txt(e?.code, 40) || 'upstream_error', message: txt(e?.message, 200) });
  const gente = c => c.peers().map(q => ({ peer: q.peer, by: null, isMe: q.isMe, sameTab: q.sameTab, kind: q.kind, guest: q.guest, presence: q.presence }));
  const relogio = setInterval(() => { for (const [sala, s] of salas) { const l = s.canal.peers(); if (l !== s.visto) { s.visto = l; mandar({ t: 'gente', sala, gente: gente(s.canal) }); } } }, 30);
  return {
    async receber(m) {
      const s = salas.get(m.sala);
      if (m.t === 'estado') return s?.canal.presence(m.p).catch(() => {});
      if (m.t === 'sair') { salas.delete(m.sala); return s?.canal.leave().catch(() => {}); }
      try {
        if (m.t === 'abrir') {
          net ??= await window.claude.use('room').catch(() => null);
          net?.onConnection?.(() => {}, e => mandar({ t: 'caiu', erro: erroDe(e) }));
          return mandar({ t: 'resposta', id: m.id, tem: !!net });
        }
        if (m.t === 'entrar') {
          const canal = await net.join(String(m.nome)); if (!vivo) return canal.leave().catch(() => {});
          const sala = ++n; salas.set(sala, { canal, visto: null });
          mandar({ t: 'resposta', id: m.id, sala, gente: gente(canal) });
        }
      } catch (e) { mandar({ t: 'resposta', id: m.id, erro: erroDe(e) }); }
    },
    fim() { vivo = false; clearInterval(relogio); for (const s of salas.values()) s.canal.leave().catch(() => {}); salas.clear(); }
  };
}
function criarPalco(alvo, ouvintes = {}) {
  alvo.innerHTML = `<div class="palco"><div class="moldura"></div><div class="placar-sala" hidden></div>
    <div class="controle"><div class="joy" role="img" aria-label="Joystick"><i></i></div><div class="cruz">${['', 'cima', '', 'esquerda', '', 'direita', '', 'baixo', ''].map(n => n ? `<button type="button" data-t="${n}" aria-label="${n}"><svg viewBox="0 0 20 20"><path d="${SETAS[n]}"/></svg></button>` : '<i></i>').join('')}</div><button type="button" class="acao" data-t="acao">Ação</button></div>
    <div class="palco-pe"><button type="button" data-r aria-label="Recomeçar"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 6A7.5 7.5 0 1 0 17.5 11M17 2v5h-5" fill="none" stroke="currentColor" stroke-width="2.5"/></svg><span>Recomeçar</span></button><button type="button" class="cheio" data-c><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5" fill="none" stroke="currentColor" stroke-width="2.5"/></svg><span>Tela cheia</span></button></div></div>`;
  const palco = alvo.firstElementChild, moldura = palco.querySelector('.moldura'), controle = palco.querySelector('.controle');
  let quadro = null, codigo = '', pedidoFoto = null, recomecar = null, fora = null, ponte = null;
  const enviar = m => { if (m.gp === 'tecla' && m.ativo) ouvintes.mexeu?.(); quadro?.contentWindow?.postMessage(m, '*'); };
  controle.querySelectorAll('[data-t]').forEach(b => {
    const m = ativo => e => { e.preventDefault(); b.classList.toggle('on', ativo); enviar({ gp: 'tecla', nome: b.dataset.t, ativo }); };
    b.onpointerdown = m(true); b.onpointerup = b.onpointercancel = b.onpointerleave = m(false);
    b.oncontextmenu = e => e.preventDefault();
  });
  // Joystick: o quanto o dedo sai do centro vira uma ou duas direções.
  const joy = controle.querySelector('.joy'), dirs = new Set();
  const guiar = e => {
    const r = joy.getBoundingClientRect(), raio = r.width / 2;
    let dx = 0, dy = 0;
    if (e) { dx = (e.clientX - r.left) / raio - 1; dy = (e.clientY - r.top) / raio - 1; }
    const d = Math.hypot(dx, dy), k = d > 0.75 ? 0.75 / d : 1, solto = d < 0.25;
    joy.firstElementChild.style.translate = `${dx * k * raio}px ${dy * k * raio}px`;
    const quer = { esquerda: dx < -0.38 * d, direita: dx > 0.38 * d, cima: dy < -0.38 * d, baixo: dy > 0.38 * d };
    for (const n in quer) { const v = quer[n] && !solto; if (v !== dirs.has(n)) { dirs[v ? 'add' : 'delete'](n); enviar({ gp: 'tecla', nome: n, ativo: v }); } }
  };
  joy.onpointerdown = e => { e.preventDefault(); try { joy.setPointerCapture(e.pointerId); } catch (_) { /* segue sem captura */ } joy.dataset.dedo = e.pointerId; guiar(e); };
  joy.onpointermove = e => { if (joy.dataset.dedo === String(e.pointerId)) guiar(e); };
  joy.onpointerup = joy.onpointercancel = joy.onlostpointercapture = e => { if (joy.dataset.dedo === String(e.pointerId)) { delete joy.dataset.dedo; guiar(null); } };
  joy.oncontextmenu = e => e.preventDefault();
  const aoReceber = e => {
    if (fora && e.source === fora.contentWindow && e.data?.ponte === 1) return ponte?.receber(e.data);
    if (fora && e.source === fora.contentWindow && e.data?.comila === 1) return ouvintes.fora?.(e.data, m => fora?.contentWindow?.postMessage(m, '*'));
    if (!quadro || e.source !== quadro.contentWindow || e.data?.gp !== 1) return;
    const m = e.data;
    if (m.t === 'foto') { pedidoFoto?.(capaValida(m.dados)); pedidoFoto = null; }
    else if (m.t === 'pronto') { if (ouvintes.foco !== false) quadro.focus(); ouvintes.pronto?.(); }
    else if (m.t === 'fim') ouvintes.fim?.(Number.isFinite(m.pontos) ? Math.round(m.pontos) : 0);
    else if (m.t === 'erro') ouvintes.erro?.(txt(m.msg, 400), Number(m.linha) || 0);
    else if (m.t === 'log') ouvintes.log?.(txt(m.msg, 400));
    else if (m.t === 'comecou') ouvintes.comecou?.();
    else if (m.t === 'mexeu') ouvintes.mexeu?.();
    else if (m.t === 'quero') ouvintes.quero?.();
    else if (m.t === 'estado') ouvintes.estado?.(m);
  };
  addEventListener('message', aoReceber);
  const p = {
    enviar, enviarFora: m => fora?.contentWindow?.postMessage(m, '*'),
    // Em sala: some o Recomeçar, que é decisão de quem comanda, e aparece o placar na tela cheia.
    sala(html) { palco.classList.toggle('em-sala', html !== null); const e = palco.querySelector('.placar-sala'); e.hidden = !html; trocar(e, html || ''); },
    rodar(c) {
      codigo = c; recomecar = () => p.rodar(c); moldura.replaceChildren();
      quadro = document.createElement('iframe');
      quadro.setAttribute('sandbox', 'allow-scripts'); quadro.title = 'Jogo'; const ctl = ouvintes.controles?.() || { teclas: {} }, uso = usoDoCodigo(c); quadro.srcdoc = paginaDoJogo(c, ctl.teclas);
      moldura.append(quadro);
      // Só aparece o que o jogo usa, a não ser que o dono tenha escolhido. Sem nome escrito no código, aparecem os dois.
      const dir = ctl.dir ? ctl.dir !== 'nada' : uso.dir || (uso.le && !uso.acao), acao = ctl.acao ? ctl.acao === 'sim' : uso.acao || (uso.le && !uso.dir);
      controle.classList.toggle('usa', dir || acao); controle.classList.toggle('sem-direcao', !dir); controle.classList.toggle('sem-acao', !acao);
      controle.classList.toggle('so-joystick', ctl.dir === 'joystick'); controle.classList.toggle('so-setas', ctl.dir === 'setas');
      controle.querySelector('.acao').textContent = ctl.rotulo || 'Ação';
    },
    // Jogo com página própria (o Comila): no site abre do repositório; no claude.ai, da cópia que vai junto (ver README).
    abrirFora(g) {
      recomecar = () => p.abrirFora(g); quadro = null; ponte?.fim(); ouvintes.reabriu?.();
      const caixa = document.createElement('iframe');
      caixa.className = 'fora'; caixa.title = g.title; caixa.allow = 'fullscreen; autoplay; clipboard-write';
      caixa.onload = () => { caixa.focus(); ouvintes.comecou?.(); try { for (const n of ['pointerdown', 'pointermove', 'touchmove', 'keydown']) caixa.contentWindow.addEventListener(n, () => ouvintes.mexeu?.(), { capture: true, passive: true }); } catch (_) { /* página de outro endereço: não conta */ } };
      caixa.src = noClaude ? g.fora.copia : g.fora.site; ponte = noClaude ? criarPonte(m => caixa.contentWindow?.postMessage(m, '*')) : null; fora = caixa; moldura.replaceChildren(caixa);
    },
    espera(html) { quadro = null; recomecar = null; codigo = ''; moldura.innerHTML = `<div class="espera">${html}</div>`; },
    foto: () => new Promise(r => { if (!quadro) return r(null); pedidoFoto = r; enviar({ gp: 'foto' }); setTimeout(() => { if (pedidoFoto === r) { pedidoFoto = null; r(null); } }, 1500); }),
    fim() { ponte?.fim(); removeEventListener('message', aoReceber); document.removeEventListener('fullscreenchange', aoMudar); removeEventListener('keydown', aoEsc); if (palco.classList.contains('cheia')) porCheia(false); alvo.replaceChildren(); }
  };
  palco.querySelector('[data-r]').onclick = () => recomecar?.();
  const cheia = palco.querySelector('[data-c]');
  // O palco cobre a página inteira; onde o navegador deixa, a página também cobre o aparelho.
  // Assim funciona no iPhone, que só permite tela cheia para vídeos.
  function porCheia(v) {
    palco.classList.toggle('cheia', v); document.documentElement.classList.toggle('tem-cheia', v);
    cheia.title = v ? 'Sair da tela cheia' : ''; cheia.setAttribute('aria-label', v ? 'Sair da tela cheia' : 'Tela cheia');
    cheia.querySelector('path').setAttribute('d', v ? 'M8 3v5H3M12 3v5h5M17 12h-5v5M3 12h5v5' : 'M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5');
    if (v) document.documentElement.requestFullscreen?.()?.catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    moldura.querySelector('iframe')?.focus();
  }
  const aoMudar = () => { if (!document.fullscreenElement && palco.classList.contains('cheia')) porCheia(false); };
  const aoEsc = e => { if (e.key === 'Escape' && palco.classList.contains('cheia')) porCheia(false); };
  document.addEventListener('fullscreenchange', aoMudar); addEventListener('keydown', aoEsc);
  cheia.onclick = () => porCheia(!palco.classList.contains('cheia'));
  return p;
}

// ---------- configurações ----------
// O videogame é só a aparência em volta do jogo; cada pessoa escolhe o seu neste navegador.
const TELA = '<rect x="X" y="Y" width="W" height="H" rx="3" fill="#ffb487"/>';
const tela = (x, y, w, h) => TELA.replace('X', x).replace('Y', y).replace('W', w).replace('H', h);
const VIDEOGAMES = {
  normal: ['Normal', `<svg viewBox="0 0 96 72">${tela(4, 8, 88, 55)}</svg>`],
  portatil: ['Portátil', `<svg viewBox="0 0 96 72"><path d="M24 2h48a5 5 0 0 1 5 5v50a13 13 0 0 1-13 13H24a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Z" fill="#1f3fd6"/>${tela(25, 8, 46, 29)}<path d="M32 44h6v6h6v6h-6v6h-6v-6h-6v-6h6Z" fill="#fff"/><circle cx="62" cy="53" r="7" fill="#e8402a"/></svg>`],
  fliperama: ['Fliperama', `<svg viewBox="0 0 96 72"><path d="M22 72V16l6-14h40l6 14v56Z" fill="#1f3fd6"/><path d="M29 4h38l3 9H26Z" fill="#ffd23f"/>${tela(28, 17, 40, 25)}<path d="M16 54l8-8h48l8 8v5H16Z" fill="#ff8fb1"/><circle cx="36" cy="50" r="3" fill="#e8402a"/><circle cx="60" cy="51" r="3" fill="#ffd23f"/></svg>`],
  tv: ['TV antiga', `<svg viewBox="0 0 96 72"><path d="M34 2l14 12L62 2" fill="none" stroke="#8b8794" stroke-width="3"/><rect x="8" y="13" width="80" height="52" rx="9" fill="#7a4526"/><path d="M20 65h8v6h-8zM68 65h8v6h-8z" fill="#4f2a14"/>${tela(15, 19, 53, 39)}<circle cx="78" cy="28" r="4" fill="#ffd23f"/><circle cx="78" cy="41" r="4" fill="#ffd23f"/></svg>`]
};
function usarVideogame(v) { document.documentElement.dataset.video = Object.hasOwn(VIDEOGAMES, v) ? v : 'normal'; }
usarVideogame(lembrar('videogame', 'normal'));
const usarControle = v => { document.documentElement.dataset.controle = v === 'setas' ? 'setas' : 'joystick'; };
usarControle(lembrar('controle', 'joystick'));
const CONTROLES = { joystick: ['Joystick', '<svg viewBox="0 0 96 72"><circle cx="48" cy="36" r="32" fill="#ff8fb1"/><circle cx="58" cy="29" r="16" fill="#e8402a"/></svg>'], setas: ['Setas', '<svg viewBox="0 0 96 72"><path d="M37 3h22v22h22v22H59v22H37V47H15V25h22Z" fill="#ff8fb1"/><path d="M48 8l6 9H42ZM48 64l6-9H42ZM20 36l9-6v12ZM76 36l-9-6v12Z" fill="#e8402a"/></svg>'] };
// Quem programa os jogos: nome, explicação, modelo e o tipo que o claude.ai usa se a conta não tiver o modelo.
const MODELOS = {
  opus: ['Claude Opus 5.6', 'Recomendado para jogos', 'claude-opus-5-6', 'complex'],
  fable: ['Claude Fable 5.2', 'Para ideias bem complicadas', 'claude-fable-5-2', 'complex'],
  sonnet: ['Claude Sonnet 5.6', 'Equilibrado', 'claude-sonnet-5-6', 'default'],
  haiku: ['Claude Haiku 5.5', 'Para jogos simples', 'claude-haiku-5-5', 'default']
};
let modeloEscolhido = 'opus';
const usarModelo = v => { modeloEscolhido = Object.hasOwn(MODELOS, v) ? v : 'opus'; };
usarModelo(lembrar('modelo', 'opus'));
const AJUSTES = { video: ['videogame', usarVideogame], controle: ['controle', usarControle], modelo: ['modelo', usarModelo] };
$('btn-config').onclick = () => {
  dialogo(`<h2>Configurações</h2><div class="eu-linha"><span>${nomeHtml(apelido || 'Sem nome ainda', eu)}</span><button type="button" id="d-perfil">Mudar nome e tag</button></div><fieldset class="escolhas"><legend>Videogame</legend>${Object.entries(VIDEOGAMES).map(([v, [n, d]]) => `<label><input type="radio" name="video" value="${v}"${document.documentElement.dataset.video === v ? ' checked' : ''}>${d}<span>${n}</span></label>`).join('')}</fieldset><fieldset class="escolhas"><legend>Controle no celular</legend>${Object.entries(CONTROLES).map(([v, [n, d]]) => `<label><input type="radio" name="controle" value="${v}"${document.documentElement.dataset.controle === v ? ' checked' : ''}>${d}<span>${n}</span></label>`).join('')}</fieldset><p class="miudo">Vale para os jogos criados aqui, só para você. Se o dono de um jogo escolher outro controle, você recebe um aviso antes de jogar. O Comila tem controles próprios.</p><fieldset class="escolhas"><legend>Quem faz os jogos</legend>${Object.entries(MODELOS).map(([v, [n, d]]) => `<label><input type="radio" name="modelo" value="${v}"${modeloEscolhido === v ? ' checked' : ''}><span>${n}</span><span class="miudo">${d}</span></label>`).join('')}</fieldset><p class="miudo">${noClaude ? 'Vale para os seus próximos pedidos. Se a sua conta não tiver o modelo escolhido, outro responde e o estúdio avisa.' : 'Neste site, escolha o mesmo modelo na conversa do claude.ai em que colar o pedido.'}</p><div class="linha"><button class="cheio">Pronto</button></div>`);
  $('d-perfil').onclick = () => abrirPerfil();
  $('dlg-corpo').querySelectorAll('.escolhas').forEach(f => { f.onchange = e => { const [chave, usar] = AJUSTES[e.target.name]; usar(e.target.value); guardar(chave, e.target.value); }; });
};

const igualar = n => n.normalize('NFKC').trim().toLowerCase();
const nomeUsado = n => igualar(n) !== igualar(apelido) && Object.keys(partidas).some(u => u !== eu && igualar(nickDe(u)) === igualar(n));
function desenharEu() {
  desenharOuro();
  $('btn-perfil').innerHTML = apelido ? nomeHtml(apelido, eu) : 'Criar perfil'; $('btn-perfil').classList.toggle('cheio', !apelido);
}
$('btn-perfil').onclick = () => abrirPerfil();
function abrirPerfil(depois) {
  const p = perfilDe(eu), marcados = new Map(Object.entries(p.membros || {}).filter(([, v]) => v === true)), meusConvites = convites();
  const podeDar = !!(db && eu && podeGravar);
  let usa = p.usa && p.usa !== 'nenhuma' && !convidou(p.usa, eu) ? '' : p.usa || '';
  let cor = Object.hasOwn(CORES_TAG, p.cor) ? p.cor : 'azul';
  const opcao = (v, html) => `<label><input type="radio" name="usa" value="${esc(v)}"${usa === v ? ' checked' : ''}><span>${html}</span></label>`;
  dialogo(`<h2>${apelido ? 'Seu perfil' : 'Criar perfil'}</h2>${temRede && !apelido ? '<p>Só um nome de usuário e, se quiser, uma tag. Não precisa de conta nem de e-mail. O nome, a tag e a sua lista de amigos ficam públicos: melhor não usar seu nome completo.</p>' : ''}<p class="previa" id="d-previa" aria-live="polite"></p>
    <label>Nome de usuário<input id="d-apelido" maxlength="24" required autocomplete="off" value="${esc(apelido)}"></label>
    <label>Sua tag, com 3 letras<input id="d-tag" maxlength="3" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC" value="${esc(ehTag(p.tag) ? p.tag : '')}"></label>
    <fieldset class="cores"><legend>Cor da sua tag</legend>${Object.entries(CORES_TAG).map(([c, [n, f]]) => `<label title="${n}"><input type="radio" name="cor" value="${c}" aria-label="${n}"${cor === c ? ' checked' : ''}><i style="background:${f}"></i></label>`).join('')}</fieldset>
    ${meusConvites.length ? `<fieldset class="lista"><legend>Tag ao lado do seu nome</legend>${opcao('', 'A minha')}${meusConvites.map(u => opcao(u, `${tagHtml(perfilDe(u).tag, perfilDe(u).cor)} de ${esc(nickDe(u) || 'Alguém')}`)).join('')}${opcao('nenhuma', 'Nenhuma')}</fieldset>` : ''}
    <fieldset class="lista"><legend>Quem pode usar a sua tag</legend>${podeDar ? '<input id="d-quem" type="search" placeholder="Buscar nome" aria-label="Buscar nome"><div id="d-gente"></div><p class="miudo">Cada pessoa recebe um aviso e escolhe se quer usar. Se você desmarcar, ela perde a tag.</p>' : `<p class="miudo">${noClaude ? 'Para dar a sua tag a outras pessoas, sua conta precisa poder publicar nesta página.' : 'Dar a tag a outras pessoas só funciona onde os jogadores estão conectados.'}</p>`}</fieldset>${temRede ? '<button type="button" id="d-aparelho">Usar meu perfil em outro aparelho</button>' : ''}
    <p id="d-erro" role="alert"></p><div class="linha"><button class="cheio" value="ok">Salvar</button><button value="cancelar">Cancelar</button></div>`, async (f, b) => {
    const nick = $('d-apelido').value.trim(), tag = $('d-tag').value, erro = m => { $('d-erro').textContent = m; };
    if (!nick) return erro('Escreva um nome de usuário.');
    if (nomeUsado(nick)) return erro('Esse nome já é de outra pessoa. Escolha outro.');
    if (tag && !ehTag(tag)) return erro('A tag precisa ter exatamente 3 letras.');
    if (TAGS_VETADAS.includes(tag)) return erro('Essa sigla não pode ser usada. Escolha outra.');
    const outro = tag && tag !== p.tag && Object.keys(partidas).find(u => u !== eu && partidas[u].tag === tag);
    if (outro) return erro(`A tag ${tag} já é de ${nickDe(outro) || 'outra pessoa'}. Escolha outra ou peça para usar essa.`);
    if (marcados.size > 100) return erro('Dá para escolher até 100 pessoas.');
    if (marcados.size && !tag) return erro('Escolha a sua tag antes de dar para outras pessoas.');
    const membros = Object.fromEntries([...new Set([...Object.keys(p.membros || {}), ...marcados.keys()])].map(u => [u, marcados.has(u)]));
    apelido = nick; perfil = { tag, cor, usa, membros }; guardar('apelido', apelido); guardar('perfil', perfil);
    b.disabled = true; const ok = await gravarPartida(perfil);
    fechar(); atualizarListas();
    recado(ok || !db ? 'Perfil salvo.' : 'Salvo só neste aparelho. Os outros ainda não veem a mudança.');
    if (typeof depois === 'function') depois();
  });
  if ($('d-aparelho')) $('d-aparelho').onclick = outroAparelho;
  const tagInput = $('d-tag');
  const mostrar = () => {
    const t = usa === 'nenhuma' ? '' : usa ? tagHtml(perfilDe(usa).tag, perfilDe(usa).cor) : tagHtml(ehTag(tagInput.value) ? tagInput.value : '', cor);
    $('d-previa').innerHTML = t + esc($('d-apelido').value.trim() || 'Seu nome');
  };
  tagInput.oninput = () => { tagInput.value = tagInput.value.normalize('NFD').replace(/[^a-z]/gi, '').toUpperCase().slice(0, 3); mostrar(); };
  $('d-apelido').oninput = mostrar;
  $('dlg-corpo').querySelector('.cores').onchange = e => { cor = e.target.value; mostrar(); };
  $('dlg-corpo').querySelectorAll('[name=usa]').forEach(x => { x.onchange = () => { usa = x.value; mostrar(); }; });
  mostrar();
  if (podeDar) {
    const gente = [...new Set([...Object.keys(partidas), ...Object.keys(estantes)])].filter(u => u !== eu && nickDe(u)).map(u => ({ u, n: nickDe(u) }))
      .sort((a, b) => marcados.has(b.u) - marcados.has(a.u) || a.n.localeCompare(b.n));
    const vezes = {}; gente.forEach(g => { vezes[g.n] = (vezes[g.n] || 0) + 1; });
    const listar = () => {
      const q = $('d-quem').value.trim().toLowerCase(), l = gente.filter(g => g.n.toLowerCase().includes(q));
      // Apelidos repetidos ganham o fim do número da pessoa, para não dar a tag à pessoa errada.
      $('d-gente').innerHTML = l.slice(0, 40).map(g => `<label><input type="checkbox" value="${esc(g.u)}"${marcados.has(g.u) ? ' checked' : ''}><span>${nomeHtml(g.n, g.u)}${vezes[g.n] > 1 ? ` <span class="miudo">final ${esc(g.u.slice(-4))}</span>` : ''}</span></label>`).join('')
        + (l.length > 40 ? '<p class="miudo">Busque pelo nome para ver mais.</p>' : '') || `<p>${q ? 'Ninguém com esse nome.' : 'Ainda não há outros jogadores com nome.'}</p>`;
    };
    $('d-quem').oninput = listar; $('d-quem').onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
    $('d-gente').onchange = e => { if (e.target.checked) marcados.set(e.target.value, true); else marcados.delete(e.target.value); };
    listar();
  }
  guardar('convites', meusConvites.map(u => u + partidas[u].tag)); avisarConvites();
}

// O perfil é um segredo guardado no navegador; levar o segredo é levar o perfil.
function outroAparelho() {
  dialogo(`<h2>Usar em outro aparelho</h2><p>Copie seu código neste aparelho e cole no outro, nesta mesma janela. <b>Não mostre o código para ninguém</b>: quem tem ele entra no seu perfil.</p><button type="button" id="d-levar">Copiar meu código secreto</button>
    <label>Ou cole aqui o código do outro aparelho<input id="d-segredo" type="password" autocomplete="off"></label><p class="miudo">O perfil deste aparelho será trocado pelo outro.</p><p id="d-erro" role="alert"></p><div class="linha"><button class="cheio" value="ok">Entrar com o código</button><button value="cancelar">Cancelar</button></div>`, () => {
    const c = $('d-segredo').value.match(/GP-([0-9a-f]{64})/)?.[1];
    if (!c) { $('d-erro').textContent = 'Este não é um código do Gameparty. Ele começa com GP-.'; return; }
    try { localStorage.setItem('gp.segredo', c); for (const k of ['apelido', 'perfil', 'partidas', 'ouroNovo']) localStorage.removeItem('gp.' + k); } catch (_) { return recado('Este navegador não deixou guardar o perfil.'); }
    location.reload();
  });
  $('d-levar').onclick = () => copiar('GP-' + segredo, 'Código copiado. Cole só no seu outro aparelho.');
}

// ---------- listas ----------
const fotoHtml = g => `<span class="foto">${g.cover ? `<img src="${esc(g.cover)}" alt="" loading="lazy">` : `<b>${esc(g.title || 'Sem nome')}</b>`}</span>`;
const precoHtml = g => !g.preco ? '' : `<span class="preco">${ouroHtml(g.preco)}${comprado(g) ? ' Comprado' : g.uid !== eu && dadoPor(g) ? ' Presente' : ''}</span>`;
const trocar = (el, html) => { if (el._html !== html) { el._html = html; el.innerHTML = html; } };
function atualizarListas() {
  desenharEu();
  const n = numeros(), q = $('busca').value.trim().toLowerCase(), ordem = $('ordem').value;
  let l = catalogo().filter(g => (g.title + ' ' + g.nick + ' ' + tagDe(g.uid) + ' ' + g.desc).toLowerCase().includes(q));
  const valor = { novos: g => g.at, curtidos: g => n(g.key).likes, jogados: g => n(g.key).plays }[ordem];
  l.sort((a, b) => valor(b) - valor(a) || b.at - a.at);
  trocar($('grade'), l.map(g => { const k = n(g.key); return `<a class="cartao" href="#jogo-${g.id}">${fotoHtml(g)}<strong>${esc(g.title)}</strong>${precoHtml(g)}${g.so ? '<span class="miudo so">Só para amigos</span>' : ''}<span class="miudo">por ${nomeHtml(g.nick, g.uid)}</span><span class="miudo">${plural(k.likes, 'curtida', 'curtidas')}, ${plural(k.plays, 'partida', 'partidas')}</span></a>`; }).join('')
    || '<div class="vazio"><p>Nenhum jogo com esse nome. Que tal criar?</p></div>');

  const vendi = vendasMinhas(), vendidos = id => vendi.filter(v => v.id === id).length;
  const meusPub = new Map((eu && estantes[eu]?.items || []).map(g => [g.id, g])), pub = { has: id => meusPub.has(id) }, para = id => (meusPub.get(id)?.so ? 'Só para amigos' : 'Online para todos') + (precoValido(meusPub.get(id)?.preco) ? `, por ${meusPub.get(id).preco} de ouro` : '') + (vendidos(id) ? '. ' + plural(vendidos(id), 'venda', 'vendas') : '');
  const botoes = id => `<button class="cheio" data-editar="${esc(id)}">Editar jogo</button><button data-dados="${esc(id)}">Nome e capa</button>`;
  const meus = Object.values(rascunhos).sort((a, b) => (b.at || 0) - (a.at || 0));
  // Publicados em outro aparelho e sem rascunho aqui.
  const soPub = catalogo().filter(g => g.uid === eu && !rascunhos[g.id]);
  trocar($('meus'), meus.map(r => `<div class="cartao">${fotoHtml({ title: r.title, cover: capaValida(r.cover) })}<strong>${esc(r.title || 'Sem nome')}</strong><span class="miudo">${pub.has(r.id) || noMural(r) ? (pub.has(r.id) ? para(r.id) : 'Online para todos') + (r.pub && r.pub !== marcaDe(r) ? '. Suas últimas mudanças no jogo ainda não foram publicadas' : '') : 'Rascunho'}</span>
    <div class="linha">${botoes(r.id)}${pub.has(r.id) ? `<button data-ver="${esc(r.id)}">Jogar</button><button data-tirar="${esc(r.id)}">Tirar do ar</button>` : ''}${noMural(r) ? `<button data-ver="${esc(noMural(r).id)}">Jogar</button><button data-tirar="${esc(r.id)}">Tirar do ar</button>` : ''}<button data-apagar="${esc(r.id)}">Apagar</button></div></div>`).join('')
    + soPub.map(g => `<div class="cartao">${fotoHtml(g)}<strong>${esc(g.title)}</strong><span class="miudo">${para(g.id)}</span><div class="linha">${botoes(g.id)}<button data-ver="${g.id}">Jogar</button></div></div>`).join('')
    || '<div class="vazio"><h2>Seu primeiro jogo começa aqui</h2><p>Descreva uma ideia para o Claude ou escreva o código você mesmo.</p><button class="cheio" data-novo>Criar jogo</button></div>');
  if (vista === 'jogo') atualizarJogo();
  if (vista === 'amigos') desenharAmigos();
  receberPresentes();
}
$('dlg').addEventListener('close', () => receberPresentes());
$('busca').oninput = $('ordem').onchange = atualizarListas;

$('meus').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if ('novo' in d) return escolherComo();
  if (d.editar) return editarJogo(d.editar);
  if (d.dados) return editarDados(d.dados);
  if (d.ver) { location.hash = 'jogo-' + d.ver; return; }
  if (d.tirar) return meuPublicado(d.tirar) ? tirarDoAr(d.tirar) : tirarDoMural(rascunhos[d.tirar]);
  if (d.apagar) {
    const r = rascunhos[d.apagar], publicado = (estantes[eu]?.items || []).some(g => g.id === d.apagar);
    dialogo(`<h2>Apagar ${esc(r.title || 'este jogo')}?</h2><p>${publicado ? 'Ele também sai da festa e ninguém mais poderá jogar.' : noMural(r) ? 'O jogo some deste aparelho, mas continua online. Para sair do site também, use antes Tirar do ar.' : 'O código será perdido.'}</p><div class="linha"><button class="cheio" value="ok">Apagar jogo</button><button value="cancelar">Cancelar</button></div>`, async () => {
      try {
        if (publicado) await despublicar(eu, r.id);
        if (noClaude && db && eu && podeGravar) await db.doc(`data/users/${eu}/${r.id}`).delete();
        delete rascunhos[r.id]; guardar('rascunhos', rascunhos);
        if (atual?.id === r.id) atual = null;
        fechar(); atualizarListas(); recado('Jogo apagado.');
      } catch (_) { fechar(); recado('Não deu para apagar agora. Tente de novo.'); }
    });
  }
};
// Marca curta do código, para saber se o rascunho difere do que está publicado.
function soma(c) { let h = 5381; for (let i = 0; i < c.length; i++) h = (h * 33 ^ c.charCodeAt(i)) >>> 0; return h.toString(36) + c.length; }
const marcaDe = r => soma(r.code + (ctlValido(r.ctl) ? JSON.stringify(ctlValido(r.ctl)) : ''));
// O rascunho de um jogo meu. Busca o publicado quando não há rascunho aqui, ou quando outro aparelho publicou depois e aqui nada mudou.
async function meuRascunho(id) {
  const r = rascunhos[id], g = eu && catalogo().find(g => g.id === id && g.uid === eu);
  if (!g || (r && !(r.pub && g.mod > (r.mod || 0) && r.pub === marcaDe(r)))) return r;
  const code = await codigoDe(g);
  const novo = { ...r, id, title: g.title, desc: g.desc, controls: g.controls, cover: g.cover, from: g.from, code, chat: r?.chat || [], mod: g.mod, ctl: g.ctl, preco: g.preco, max: g.max };
  novo.pub = marcaDe(novo);
  if (atual?.id === id) atual = null;
  salvarRascunho(novo); return novo;
}
async function editarJogo(id) {
  try { if (await meuRascunho(id)) abrirRascunho(id); } catch (_) { recado('Não deu para abrir esse jogo agora. Tente de novo.'); }
}
// Foto do aparelho, cortada em 16:10 e reduzida até caber na estante.
async function fotoParaCapa(arquivo) {
  const i = await createImageBitmap(arquivo), c = document.createElement('canvas');
  c.width = 320; c.height = 200;
  const e = Math.max(320 / i.width, 200 / i.height), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 320, 200);
  x.drawImage(i, (320 - i.width * e) / 2, (200 - i.height * e) / 2, i.width * e, i.height * e);
  for (const q of [.75, .55, .35]) { const u = c.toDataURL('image/jpeg', q); if (u.length < 30000 && capaValida(u)) return u; }
  throw new Error('capa grande');
}
// Muda nome, descrição, como jogar e capa. Em jogo publicado vale na hora para todos, sem mexer no código.
async function editarDados(id) {
  let r; try { r = await meuRascunho(id); } catch (_) { /* avisa abaixo */ }
  if (!r) return recado('Não deu para abrir esse jogo agora. Tente de novo.');
  const publicado = (estantes[eu]?.items || []).some(g => g.id === id);
  let capa = null;
  dialogo(`<h2>Nome e capa</h2><div id="d-capa">${fotoHtml({ title: r.title, cover: capaValida(r.cover) })}</div>
    <label>Trocar a capa por uma imagem sua<input type="file" id="d-foto" accept="image/*"></label>
    <label>Nome do jogo<input id="d-titulo" maxlength="60" required value="${esc(r.title)}"></label>
    <label>Descrição<textarea id="d-desc" maxlength="300" rows="2">${esc(r.desc)}</textarea></label>
    <label>Como jogar<input id="d-controles" maxlength="300" value="${esc(r.controls)}"></label>${campoMax(r.max)}${campoPreco(r.preco)}
    ${publicado ? `<p class="miudo">Ao salvar, a mudança aparece para ${meuPublicado(id)?.so ? 'seus amigos' : 'todos'}.</p>` : ''}<p id="d-erro" role="alert"></p>
    <div class="linha"><button class="cheio" value="ok">Salvar</button><button value="cancelar" formnovalidate>Cancelar</button></div>`, async (f, b) => {
    const novo = { title: $('d-titulo').value.trim(), desc: $('d-desc').value.trim(), controls: $('d-controles').value.trim(), cover: capa || r.cover, preco: lerPreco(), max: lerMax() };
    if (novo.preco === null) return $('d-preco').focus();
    if (!novo.title) { $('d-erro').textContent = 'Dê um nome ao jogo.'; return; }
    b.disabled = true; b.textContent = 'Salvando';
    try {
      if (publicado) {
        const d = db.doc('games/' + eu), corpo = (await d.get()).data() || {};
        const menor = temRede && capa ? await capinha(capa).catch(() => capa) : capa;
        const cheio = { ...corpo, items: (corpo.items || []).map(g => g.id === id ? { ...g, ...novo, ...(temRede ? { cover: capa ? menor : g.cover } : {}) } : g) };
        if (!temRede && JSON.stringify(cheio).length > 240000) throw { cheio: true };
        await d.set(cheio); estantes[eu] = cheio;
      }
      Object.assign(r, novo); if (capa) r.capaMinha = true;
      salvarRascunho(r); fechar(); atualizarListas(); recado('Mudanças salvas.');
    } catch (e) {
      b.disabled = false; b.textContent = 'Tentar de novo';
      $('d-erro').textContent = e?.grande ? 'Este jogo é grande demais para ficar online. Ele continua salvo neste aparelho.' : e?.cheio ? 'Sua estante está cheia. Use uma capa mais simples ou apague um jogo antigo.' : 'Não deu para salvar agora. Nada mudou no jogo.';
    }
  });
  ligarPreco();
  $('d-foto').onchange = async e => {
    const a = e.target.files[0]; if (!a) return;
    try { capa = await fotoParaCapa(a); $('d-capa').innerHTML = fotoHtml({ cover: capa }); $('d-erro').textContent = ''; }
    catch (_) { $('d-erro').textContent = 'Não consegui usar essa imagem. Escolha outra, em JPG ou PNG.'; }
  };
}
const meuPublicado = id => (eu && estantes[eu]?.items || []).find(g => g.id === id);
function tirarDoAr(id) {
  dialogo(`<h2>Tirar ${esc(meuPublicado(id).title)} do ar?</h2><p>Ninguém mais poderá jogar. Ele continua salvo aqui, e você pode publicar de novo quando quiser.</p><div class="linha"><button class="cheio" value="ok">Tirar do ar</button><button value="cancelar">Cancelar</button></div>`, async (f, b) => {
    b.disabled = true;
    try { await despublicar(eu, id); fechar(); recado('O jogo saiu do ar.'); } catch (_) { fechar(); recado('Não deu para tirar agora. Tente de novo.'); }
  });
}
async function despublicar(uid, id) {
  const d = db.doc('games/' + uid), s = await d.get(), corpo = s.data();
  if (corpo) await d.set({ ...corpo, items: (corpo.items || []).filter(g => g.id !== id) });
  await db.doc(`games/${uid}/code/${id}`).delete();
}

// ---------- ler um jogo guardado como texto ----------
// GAMEPARTY2:<gzip em base64>:FIM, ou GAMEPARTY1 sem compressão: é como estão os jogos publicados antes pelo GitHub (mural.js).
// O limite evita que um texto pequeno, feito de má-fé, vire centenas de megabytes ao abrir.
const passar = async (b, fluxo) => {
  const l = new Blob([b]).stream().pipeThrough(fluxo).getReader(), partes = []; let n = 0;
  for (let p; !(p = await l.read()).done;) { n += p.value.length; if (n > 4e6) { l.cancel().catch(() => {}); throw new Error('grande demais'); } partes.push(p.value); }
  return new Uint8Array(await new Blob(partes).arrayBuffer());
};
// Aceita recado antes e depois, aspas e quebras de linha que os aplicativos de mensagem colocam.
async function desempacotar(t) {
  const m = t.match(/GAMEPARTY([12]):([\s\S]*)/);
  if (!m) throw new Error('Não achei um jogo aqui. O texto certo tem GAMEPARTY no começo.');
  const cortado = new Error('Chegou só um pedaço do jogo. Peça para mandarem de novo, como arquivo.');
  const ler = async b64 => {
    let b = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    if (m[1] === '2') b = await passar(b, new DecompressionStream('gzip'));
    const j = JSON.parse(new TextDecoder().decode(b)); if (typeof j.code !== 'string') throw 0; return j;
  };
  const fim = m[2].indexOf(':FIM');
  if (m[1] === '2' && fim < 0) throw cortado;
  const corpo = fim < 0 ? m[2] : m[2].slice(0, fim), limpo = corpo.replace(/[^A-Za-z0-9+/=]/g, '');
  for (const c of [limpo, limpo.replace(/(=+).*$/, '$1'), corpo.trim().split(/[^A-Za-z0-9+/=]/)[0]]) try { return await ler(c); } catch (_) { /* tenta o próximo jeito */ }
  throw cortado;
}

// ---------- página do jogo ----------
let palcoJogo = null, jogo = null;
async function abrirJogo(id) {
  const g = catalogo().find(g => g.id === id);
  if (!g) {
    jogo = { id, procurando: true };
    $('v-jogo').innerHTML = `<div class="vazio"><h1>${conectando ? 'Procurando o jogo' : 'Este jogo não está na festa'}</h1><p>Ele pode ter sido retirado pelo autor.</p><a href="#inicio">Ver todos os jogos</a></div>`;
    return;
  }
  const veio = palcoJogo; if (veio) veio.fim();
  jogo = g; g.travado = trancado(g); mexeu = segundos = ganhoAgora = 0;
  $('v-jogo').innerHTML = `<div class="jogo"><div class="jogo-info"><div id="j-palco"></div><section id="j-sala" aria-label="Sala online"></section><h1>${esc(g.title)}</h1>
    <p class="miudo">por <span id="j-autor"></span>${g.from ? '. ' + esc(g.from) : ''}</p>${g.desc ? `<p>${esc(g.desc)}</p>` : ''}${g.controls ? `<p><b>Como jogar:</b> ${esc(g.controls)}</p>` : ''}<p class="miudo" id="j-ouro"></p><div id="j-trocas"></div>
    <div class="linha">${eu && g.uid === eu ? '<button id="j-editar" class="cheio">Editar jogo</button>' : ''}<button id="j-curtir" class="cheio"></button>${g.fora || (g.preco && g.uid !== eu) ? '' : '<button id="j-remix">Fazer minha versão</button>'}${g.preco ? '<button id="j-presente">Dar de presente</button>' : ''}<button id="j-link">Convidar alguém</button>${g.fora && noClaude ? `<a class="botao" href="${esc(g.fora.claude)}" target="_blank" rel="noopener">Abrir na página do ${esc(g.title)}</a>` : ''}${dono && g.uid !== 'casa' && g.uid !== eu ? '<button id="j-tirar">Tirar da festa</button>' : ''}${temRede && temMural && /^[0-9a-f]{64}$/.test(g.uid) && g.uid !== eu ? '<button id="j-avisar">Denunciar</button>' : ''}</div></div>
    ${g.fora ? '' : '<aside class="jogo-lado"><h2>Recordes</h2><div id="j-placar"></div></aside>'}</div>`;
  $('v-jogo').firstElementChild.classList.toggle('largo', !!g.fora);
  let contou = false;
  palcoJogo = criarPalco($('j-palco'), {
    controles: () => g.ctl, mexeu() { mexeu = Date.now(); },
    comecou() { if (!contou) { contou = true; gravarPartida({ plays: { [g.key]: (Number(meu('plays')[g.key]) || 0) + 1 } }); } },
    pronto() { salaPronta(); }, quero() { salaQuero(); }, estado(m) { salaEstado(m); },
    fim(p) { salaFim(p); if (p > 0 && p > (Number(meu('best')[g.key]) || 0)) { recado('Novo recorde seu: ' + p); gravarPartida({ best: { [g.key]: p } }).then(atualizarJogo); atualizarJogo(); } },
    erro() { salaFim(0); recado('Este jogo teve um problema. O autor precisa consertar.'); },
    reabriu() { comila = { pronto: null, sala: '' }; desenharSala(); },
    // O Comila avisa quando está pronto e em que sala entrou.
    fora(m, falar) {
      if (typeof m.pronto === 'boolean') comila.pronto = m.pronto;
      if (typeof m.sala === 'string') comila.sala = /^[A-Z0-9]{3,6}$/.test(m.sala) ? m.sala : '';
      desenharSala();
      if (typeof m.sala === 'string') marcarOnde(/^[A-Z0-9]{3,6}$/.test(m.sala) ? m.sala : '');
      if (m.pronto === true && salaPedida) { falar({ comilaSala: salaPedida }); salaPedida = ''; }
      if (m.pronto === false && salaPedida) { salaPedida = ''; recado('O modo online do Comila não abriu nesta conta. Só dá para treinar com bots.'); }
    }
  });
  palcoJogo.espera('Carregando o jogo');
  $('j-curtir').onclick = async () => {
    if (db && !podeGravar) return recado('Sua conta pode jogar, mas não curtir nesta página.');
    const v = !meu('likes')[g.key];
    await gravarPartida({ likes: { [g.key]: v } }); atualizarListas();
  };
  if ($('j-editar')) $('j-editar').onclick = () => editarJogo(g.id);
  if ($('j-presente')) $('j-presente').onclick = () => darPresente(g);
  if ($('j-avisar')) $('j-avisar').onclick = () => denunciar(g);
  if ($('j-remix')) $('j-remix').onclick = async () => {
    try {
      const id = novoId();
      salvarRascunho({ id, title: (g.title + ' 2').slice(0, 60), desc: g.desc, controls: g.controls, code: await codigoDe(g), ctl: g.ctl, max: g.max, cover: null, from: `Versão de ${g.title}, por ${g.nick}`, chat: [] });
      abrirRascunho(id);
    } catch (_) { recado('Não deu para copiar o jogo agora.'); }
  };
  $('j-link').onclick = () => noClaude
    ? dialogo('<h2>Convidar alguém</h2><p>Use o botão Compartilhar do Claude, no alto da página, e copie o link com este jogo aberto. Ele abre direto aqui.</p><div class="linha"><button class="cheio">Entendi</button></div>')
    : copiar(location.href, 'Link copiado.');
  if ($('j-tirar')) $('j-tirar').onclick = () => dialogo(`<h2>Tirar ${esc(g.title)} da festa?</h2><p>O jogo deixa de aparecer para todos.</p><div class="linha"><button class="cheio" value="ok">Tirar da festa</button><button value="cancelar">Cancelar</button></div>`, async () => {
    try { await despublicar(g.uid, g.id); fechar(); location.hash = 'inicio'; } catch (_) { fechar(); recado('Não deu para tirar agora.'); }
  });
  atualizarJogo(); desenharGanho();
  const p = palcoJogo;
  $('j-sala').hidden = g.travado;
  if (g.travado) return desenharTranca();
  if (g.fora) return p.abrirFora(g);
  desenharSala();
  try {
    const c = await codigoDe(g); if (p !== palcoJogo) return;
    const l = mudancasDe(g.ctl, c);
    if (l.length) $('j-trocas').innerHTML = `<p><b>Controles deste jogo:</b></p><ul class="trocas">${l.map(m => `<li>${m.html}</li>`).join('')}</ul>`;
    await avisarControles(g, c, () => p === palcoJogo); if (p !== palcoJogo) return;
    if (salaPedida) { const s = salaPedida; salaPedida = ''; if (maxValido(g.max) > 1) return abrirSala(s, false); recado('Este jogo agora é para uma pessoa só.'); }
    if (!sala) p.rodar(c);
  }
  catch (_) { if (p === palcoJogo) p.espera('Não deu para carregar este jogo. Atualize a página para tentar de novo.'); }
}
function atualizarJogo() {
  if (!jogo) return;
  if (jogo.procurando) {
    const { id, fim } = jogo;
    if (catalogo().some(g => g.id === id)) abrirJogo(id);
    else if (nuvemPronta && !fim) { abrirJogo(id); jogo.fim = true; }
    return;
  }
  if (!$('j-curtir')) return;
  if (jogo.travado) { if (!trancado(jogo)) return abrirJogo(jogo.id); if (!$('j-comprar')?.disabled) desenharTranca(); }
  trocar($('j-autor'), nomeHtml(nickDe(jogo.uid) || jogo.nick, jogo.uid));
  const likes = numeros()(jogo.key).likes, k = jogo.key;
  $('j-curtir').textContent = (meu('likes')[k] ? 'Curtido' : 'Curtir') + (likes ? ' (' + likes + ')' : '');
  $('j-curtir').setAttribute('aria-pressed', !!meu('likes')[k]);
  if (!$('j-placar')) return;
  const todos = Object.entries(partidas).filter(([u]) => u !== eu).map(([u, p]) => ({ n: txt(p.nick, 24) || 'Alguém', u, b: Number(p.best?.[k]) || 0 }));
  todos.push({ n: (apelido || 'Você') + (apelido ? ' (você)' : ''), u: eu, b: Number(meu('best')[k]) || 0 });
  const l = todos.filter(r => r.b > 0).sort((a, b) => b.b - a.b).slice(0, 10);
  trocar($('j-placar'), l.length ? `<ol class="placar">${l.map((r, i) => `<li><span>${i + 1}. ${nomeHtml(r.n, r.u)}</span><b>${r.b}</b></li>`).join('')}</ol>${apelido ? '' : '<button id="j-apelido">Criar perfil</button>'}` : '<p>Ninguém marcou pontos ainda. O primeiro lugar está livre.</p>');
  if ($('j-apelido')) $('j-apelido').onclick = () => abrirPerfil();
}

// ---------- salas online ----------
// Cada pessoa publica na sala o próprio estado: { gp, nick, num, cor, desde, r: {n, s}, e, p, d }. "num" é o lugar dela, a partir de 0;
// quem tem o menor comanda. "r" é a partida: número e semente dos sorteios. Todos seguem a partida de número maior.
// No claude.ai a ligação é da própria página; no site, a mesma do Comila (comila/online.js).
const CORES_SALA = ['#e8402a', '#1f3fd6', '#1f8a42', '#e06a00', '#7b3fc4', '#d9407f', '#0b8a86', '#7a4526', '#3b4252', '#a88400'];
let sala = null, redeSite = null;
let comila = { pronto: null, sala: '' }; // o que o Comila contou: se o modo online abriu e em que sala está
const limiteDeTempo = (p, ms) => Promise.race([p, new Promise((_, x) => setTimeout(() => x(new Error('demorou')), ms))]);
function rede() {
  if (noClaude) return window.claude.use('room');
  return redeSite ??= new Promise(ok => {
    window.COMILA_TRYSTERO = 'comila/trystero.min.js';
    const s = document.createElement('script'); s.src = 'comila/online.js';
    s.onload = () => ok(window.ComilaNet || null); s.onerror = () => { redeSite = null; ok(null); };
    document.head.append(s);
  });
}
const novoCodigo = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[b % 24]).join('');
async function abrirSala(codigo, criar) {
  if (!jogo || jogo.fora || sala || maxValido(jogo.max) === 1) return;
  const g = jogo, minha = sala = { codigo, g, canal: null, outros: [], eu: { gp: 1, ...(temRede && eu && apelido ? { u: eu } : {}), nick: apelido || '', num: 99, cor: '', desde: Date.now(), r: { n: 0, s: 0 }, e: 'espera', p: 0, d: {} } };
  desenharSala();
  try {
    const [code, net] = await Promise.all([codigoDe(g), limiteDeTempo(rede(), 12000)]);
    if (!net) throw new Error('sem sala');
    const canal = await limiteDeTempo(net.join(`gp-${g.id}-${codigo.toLowerCase()}`, ...(noClaude ? [] : [criar])).then(c => { if (sala !== minha) c.leave(); return c; }), 12000);
    if (sala !== minha) return;
    minha.canal = canal; canal.presence(minha.eu).catch(() => {});
    canal.onPeers?.(() => {}, () => { if (sala === minha) { sairDaSala(true); recado('A sala caiu. Entre de novo com o mesmo código.'); } });
    minha.escolher = Date.now() + (criar ? 300 : noClaude ? 1500 : 3000); // tempo de enxergar quem já está
    palcoJogo.sala(''); palcoJogo.rodar(code);
    minha.relogio = setInterval(baterSala, 60);
    marcarOnde(codigo); desenharSala();
  } catch (_) {
    if (sala !== minha) return;
    sairDaSala(true); recado('Não deu para abrir a sala agora. Tente de novo daqui a pouco.');
  }
}
function sairDaSala(recarregar) {
  if (!sala) return;
  const { relogio, canal, g } = sala; sala = null;
  clearInterval(relogio); try { canal?.leave()?.catch?.(() => {}); } catch (_) { /* já caiu */ }
  marcarOnde('');
  if (!recarregar || !palcoJogo) return;
  const p = palcoJogo; p.sala(null); desenharSala();
  codigoDe(g).then(c => { if (p === palcoJogo && !sala) p.rodar(c); }).catch(() => {});
}
function publicarNaSala(mudanca) { Object.assign(sala.eu, mudanca); sala.sujo = true; sala.canal.presence(mudanca).catch(() => {}); }
// O que vem dos outros é conferido campo a campo.
function lerPessoa(q) {
  const o = q.presence, inteiro = v => Number.isSafeInteger(v) && v >= 0 ? v : 0, num = Number.isInteger(o.num) && o.num >= 0 && o.num < 99 ? o.num : 99;
  const d = o.d && typeof o.d === 'object' && !Array.isArray(o.d) ? o.d : {};
  return { id: String(q.peer), by: typeof q.by === 'string' ? q.by : temRede && typeof o.u === 'string' && /^[0-9a-f]{64}$/.test(o.u) ? o.u : null, nick: txt(o.nick, 24).trim() || 'Jogador ' + (num < 99 ? num + 1 : ''), num, cor: CORES_SALA[num % CORES_SALA.length], desde: Number(o.desde) || 0, n: inteiro(o.r?.n), s: inteiro(o.r?.s) >>> 0, e: ['jogando', 'fim'].includes(o.e) ? o.e : 'espera', p: Number.isFinite(o.p) ? Math.round(o.p) : 0, d };
}
function baterSala() {
  const s = sala, eu = s.eu, ps = s.canal.peers();
  if (ps === s.visto && !s.sujo && !(eu.num === 99 && Date.now() > s.escolher)) return;
  s.visto = ps; s.sujo = false;
  const aba = ps.find(q => q.sameTab)?.peer || '';
  s.outros = ps.filter(q => !q.sameTab && q.kind === 'viewer' && q.presence?.gp === 1).map(lerPessoa);
  // Lugar na sala: o primeiro livre. Se dois pegarem o mesmo, quem chegou depois troca.
  const bateu = eu.num < 99 && s.outros.some(o => o.num === eu.num && (o.desde < eu.desde || (o.desde === eu.desde && o.id < aba)));
  if ((eu.num === 99 && Date.now() > s.escolher) || bateu) {
    const livre = [...Array(maxValido(s.g.max)).keys()].find(i => !s.outros.some(o => o.num === i));
    if (livre === undefined) { sairDaSala(true); return recado(`Esta sala está cheia. Cabem ${maxValido(s.g.max)} pessoas.`); }
    publicarNaSala({ num: livre, cor: CORES_SALA[livre] }); s.sujo = false;
  }
  const nova = s.outros.reduce((a, o) => o.n > a.n ? o : a, { n: eu.r.n });
  if (nova.n > eu.r.n && eu.num < 99) {
    const correndo = s.outros.some(o => o.n === nova.n && o.e === 'jogando');
    publicarNaSala({ r: { n: nova.n, s: nova.s }, e: correndo ? 'jogando' : 'espera', p: 0, d: {} }); s.sujo = false;
    if (correndo) s.partida = true;
  }
  mandarSala(); desenharSala();
}
const chefeDaSala = () => [{ id: '', num: sala.eu.num, desde: sala.eu.desde }, ...sala.outros].reduce((a, o) => o.num < a.num || (o.num === a.num && o.desde < a.desde) ? o : a);
const mandoNaSala = () => sala.eu.num < 99 && chefeDaSala().id === '';
// Quem está nesta partida, com os pontos de agora, do maior para o menor.
function placarDaSala() {
  const meuUid = eu;
  return montarPlacar(sala.eu, sala.outros, meuUid);
}
function montarPlacar(eu, outros, meuUid) {
  return [{ id: '', by: meuUid, nick: apelido || 'Você', num: eu.num, cor: eu.cor || CORES_SALA[0], e: eu.e, p: eu.p, eu: true }, ...outros.map(o => o.n === eu.r.n ? o : { ...o, e: 'espera', p: 0, d: {} })]
    .sort((a, b) => (b.e !== 'espera') - (a.e !== 'espera') || b.p - a.p || a.num - b.num);
}
const alguemJogando = () => placarDaSala().some(o => o.e === 'jogando');
function mandarSala() {
  const s = sala; if (!s.pronta) return;
  const l = placarDaSala(), mando = mandoNaSala(), chefe = chefeDaSala(), nome = chefe.id ? chefe.nick : '', correndo = l.some(o => o.e === 'jogando');
  let avisos;
  if (s.eu.num === 99) avisos = ['Entrando'];
  else if (s.eu.e === 'fim') avisos = correndo ? ['Esperando os outros terminarem'] : [l.length > 1 ? l.filter(o => o.e === 'fim').slice(0, 3).map((o, i) => `${i + 1}º ${o.nick} ${o.p}`).join('   ') : '', mando ? 'Toque para jogar de novo' : `Esperando ${nome} começar outra`];
  else avisos = mando ? ['Toque para começar', l.length > 1 ? `${l.length} pessoas na sala` : 'Só você na sala por enquanto'] : [`Esperando ${nome} começar`];
  palcoJogo.enviar({ gp: 'sala', sala: { codigo: s.codigo, numero: s.eu.num % 99, cor: s.eu.cor, avisos }, outros: l.filter(o => !o.eu).map(o => ({ id: o.id, nome: o.nick, cor: o.cor, numero: o.num, pontos: o.p, jogando: o.e === 'jogando', dados: o.d })) });
  if (s.partida) { s.partida = false; palcoJogo.enviar({ gp: 'partida', semente: s.eu.r.s }); }
}
function comecarPartida() {
  const n = Math.max(sala.eu.r.n, ...sala.outros.map(o => o.n)) + 1;
  publicarNaSala({ r: { n, s: crypto.getRandomValues(new Uint32Array(1))[0] }, e: 'jogando', p: 0, d: {} });
  sala.partida = true; baterSala();
}
function salaPronta() { if (sala?.canal) { sala.pronta = true; sala.sujo = true; if (sala.eu.e === 'jogando') sala.partida = true; } }
function salaQuero() { if (sala?.pronta && mandoNaSala() && !alguemJogando()) comecarPartida(); }
function salaEstado(m) { if (sala?.pronta && sala.eu.e !== 'espera' && m.dados && typeof m.dados === 'object') publicarNaSala({ p: Number.isFinite(m.pontos) ? Math.round(m.pontos) : 0, d: m.dados }); }
function salaFim(p) { if (sala?.pronta && sala.eu.e === 'jogando') publicarNaSala({ e: 'fim', ...(p ? { p } : {}) }); }
function desenharSala() {
  const e = $('j-sala'); if (!e) return;
  if (jogo?.fora && comila.sala) return trocar(e, `<div class="titulo-lista"><h2>Sala <span class="codigo">${comila.sala}</span></h2><button data-s="convidar">Convidar</button><button data-s="sair">Sair da sala</button></div><p class="miudo">Passe o código para seus amigos. Eles abrem o Comila aqui no Gameparty e digitam o código.</p>`);
  if (jogo?.fora && comila.pronto !== true) return trocar(e, `<h2>Jogar com amigos</h2><p>${comila.pronto === false ? 'O modo online não abriu. Toque em Recomeçar para tentar de novo. O treino com bots funciona.' : 'Conectando ao modo online'}</p>`);
  if (!sala && maxValido(jogo?.max) === 1) return trocar(e, '<p class="miudo">Este jogo é para uma pessoa só.</p>');
  if (!sala) return trocar(e, `<h2>Jogar com amigos</h2><p class="miudo">Cabem até ${maxValido(jogo?.max)} pessoas em cada sala.</p><form id="s-entrar" class="linha"><button type="button" class="cheio" data-s="criar">Criar sala</button><input id="s-codigo" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="Código" aria-label="Código da sala"><button>Entrar na sala</button></form>`);
  if (!sala.canal || sala.eu.num === 99) return trocar(e, `<h2>Sala ${sala.codigo}</h2><p>Entrando na sala</p>`);
  trocar(e, `<div class="titulo-lista"><h2>Sala <span class="codigo">${sala.codigo}</span></h2><button data-s="convidar">Convidar</button><button data-s="sair">Sair da sala</button></div><ol class="placar" id="s-gente"></ol><button class="cheio" data-s="comecar" id="s-comecar"></button><p class="miudo" id="s-nota"></p>`);
  const l = placarDaSala(), mando = mandoNaSala(), correndo = l.some(o => o.e === 'jogando'), chefe = chefeDaSala().id;
  trocar($('s-gente'), l.map(o => `<li><span><i class="ponto" style="background:${o.cor}"></i>${nomeHtml(o.nick, o.by)}${o.eu ? ' (você)' : ''}${o.id === chefe ? ' <span class="miudo">comanda a sala</span>' : ''}</span><b>${o.e === 'espera' ? 'Esperando' : (o.e === 'fim' ? 'Fim: ' : '') + o.p}</b></li>`).join(''));
  $('s-comecar').hidden = !mando; $('s-comecar').textContent = sala.eu.r.n ? (correndo ? 'Recomeçar para todos' : 'Jogar de novo') : 'Começar para todos';
  $('s-nota').textContent = l.length === 1 ? 'Só você por enquanto. Passe o código para seus amigos.' : mando ? '' : 'Quem comanda a sala começa a partida.';
  palcoJogo.sala(sala.eu.e === 'espera' ? '' : l.filter(o => o.e !== 'espera').slice(0, 4).map(o => `<span><i class="ponto" style="background:${o.cor}"></i>${esc(o.nick)} ${o.p}</span>`).join(''));
}
$('v-jogo').addEventListener('click', e => {
  const a = e.target.closest('[data-s]')?.dataset.s; if (!a) return;
  if (jogo?.fora) {
    if (a === 'criar') palcoJogo.enviarFora({ comilaCriar: 1 });
    if (a === 'sair') palcoJogo.enviarFora({ comilaSair: 1 });
    if (a === 'convidar') copiar(noClaude ? `Entre na minha sala do ${jogo.title} no Gameparty. Código: ${comila.sala}` : location.href.split('#')[0] + `#jogo-${jogo.id}.${comila.sala}`, noClaude ? 'Convite copiado.' : 'Link da sala copiado.');
    return;
  }
  if (a === 'criar') abrirSala(novoCodigo(), true);
  if (a === 'sair') sairDaSala(true);
  if (a === 'comecar' && sala?.pronta && mandoNaSala()) comecarPartida();
  if (a === 'convidar' && sala) copiar(noClaude ? `Entre na minha sala de ${sala.g.title} no Gameparty. Código: ${sala.codigo}` : location.href.split('#')[0] + `#jogo-${sala.g.id}.${sala.codigo}`, noClaude ? 'Convite copiado.' : 'Link da sala copiado.');
});
$('v-jogo').addEventListener('submit', e => {
  if (e.target.id !== 's-entrar') return;
  e.preventDefault(); const c = $('s-codigo').value.trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(c)) { $('s-codigo').focus(); return recado('O código da sala tem 4 letras.'); }
  if (jogo?.fora) return palcoJogo.enviarFora({ comilaSala: c });
  abrirSala(c, false);
});

// ---------- amigos ----------
// Em play/<pessoa>, "amigos" guarda true para quem ela aceitou ou chamou, e false para quem recusou ou tirou.
// A amizade vale quando os dois lados dizem true. Em online/<pessoa> fica onde ela está agora.
let jogadoresProntos = false, salaPedida = '', salaAtual = '', visivel = lembrar('visivel', true), ondeEstao = {}, tOnde = null, ultimoOnde = '', filaOnde = Promise.resolve();
const VIVO = 200000; // um pouco mais que o intervalo entre dois sinais de vida
function amizade(u) {
  const eles = partidas[u]?.amigos?.[eu] === true, nos = perfilDe(eu).amigos?.[u];
  return nos === true ? (eles ? 'amigo' : 'enviado') : eles && nos !== false ? 'pedido' : '';
}
const pessoas = tipo => eu ? Object.keys(partidas).filter(u => u !== eu && amizade(u) === tipo) : [];
function avisarPedidos() {
  const l = pessoas('pedido'); $('nav-amigos').classList.toggle('novidade', l.length > 0);
  if (l.length && avisarPedidos.ja !== l.join()) { avisarPedidos.ja = l.join(); recado((nickDe(l[0]) || 'Alguém') + ' quer ser seu amigo. Veja em Amigos.'); }
}
async function mudarAmizade(u, v) {
  if (!apelido) { abrirPerfil(() => mudarAmizade(u, v)); return recado('Escolha primeiro um nome, para a pessoa saber quem é você.'); }
  const amigos = { ...perfilDe(eu).amigos, [u]: v };
  if (!await gravarPartida({ amigos })) return recado('Não deu para salvar agora. Tente de novo.');
  partidas[eu] = { ...partidas[eu], amigos };
  avisarPedidos(); atualizarListas(); buscarOnde(); marcarOnde();
  if (v) recado(amizade(u) === 'amigo' ? `Você e ${nickDe(u) || 'essa pessoa'} agora são amigos.` : 'Pedido enviado. Falta a pessoa aceitar, em Amigos.');
}
// O link de amizade: #amigo-<número>. Quem abre adiciona a pessoa sem procurar o nome.
let convitePedido = '';
function abrirConvite() {
  const u = convitePedido; if (!u || !db || !jogadoresProntos || (!partidas[u] && Date.now() < abrirConvite.ate)) return;
  convitePedido = '';
  if (u === eu) return recado('Este é o seu próprio link. Mande para os seus amigos.');
  if (!partidas[u]) return recado('Não achei essa pessoa. Peça para ela mandar o link de novo.');
  if (amizade(u) === 'amigo') return recado(`Você e ${nickDe(u)} já são amigos.`);
  dialogo(`<h2>Ser amigo de ${nomeHtml(nickDe(u) || 'Alguém', u)}?</h2><p>Vocês jogam os jogos um do outro e entram juntos nas salas.</p><div class="linha"><button class="cheio" value="ok">Adicionar</button><button value="cancelar">Agora não</button></div>`, () => { fechar(); mudarAmizade(u, true); });
}
$('a-convite').onclick = async () => {
  if (!apelido) return abrirPerfil(() => $('a-convite').click());
  const url = location.href.split('#')[0] + '#amigo-' + eu;
  if (navigator.share) try { return await navigator.share({ text: `Seja meu amigo no Gameparty. Meu nome lá é ${apelido}.`, url }); } catch (e) { if (e?.name === 'AbortError') return; }
  copiar(url, 'Link copiado. Mande para seu amigo.');
};
// Conta aos amigos em que jogo e sala estou. Só grava quem tem amigos e deixou a opção ligada.
function marcarOnde(sala) {
  if (sala !== undefined) salaAtual = sala;
  clearTimeout(tOnde); tOnde = setTimeout(gravarOnde, 1200);
}
function gravarOnde() {
  if (!db || !eu || !podeGravar || !jogadoresProntos) return;
  const mostrar = visivel && !document.hidden && pessoas('amigo').length > 0;
  const agora = mostrar ? { jogo: vista === 'jogo' && jogo && !jogo.procurando ? jogo.id : '', sala: salaAtual } : null, chave = JSON.stringify(agora);
  if (!mostrar && (ultimoOnde === 'null' || !ultimoOnde)) return;
  ultimoOnde = chave;
  const d = db.doc('online/' + eu);
  filaOnde = filaOnde.then(() => agora ? d.set({ ...agora, at: Date.now() }) : d.delete()).catch(() => {});
}
setInterval(() => { if (!document.hidden) gravarOnde(); }, 120000);
document.addEventListener('visibilitychange', () => { gravarOnde(); if (!document.hidden) buscarOnde(); });
let buscandoOnde = false, tRenovar = 0;
async function buscarOnde() {
  if (vista !== 'amigos' || !db || document.hidden || buscandoOnde) return;
  buscandoOnde = true;
  // No site, a lista de jogadores só se renova de cinco em cinco minutos; aqui, a cada minuto.
  if (db.renovar && Date.now() - tRenovar > 60000) { tRenovar = Date.now(); await db.renovar('play')?.catch(() => {}); }
  const novo = {};
  await Promise.all(pessoas('amigo').slice(0, 60).map(async u => {
    try { const o = (await db.doc('online/' + u).get()).data(); if (o && Math.abs(Date.now() - Number(o.at)) < VIVO) novo[u] = { jogo: txt(o.jogo, 20), sala: /^[A-Z0-9]{3,6}$/.test(o.sala) ? o.sala : '' }; } catch (_) { /* aparece como desconectado */ }
  }));
  buscandoOnde = false; ondeEstao = novo; desenharAmigos();
}
setInterval(buscarOnde, 15000);
function desenharAmigos() {
  if (vista !== 'amigos') return;
  const pode = !!(db && eu && podeGravar), motivo = conectando || (pode && !jogadoresProntos) ? 'Carregando os jogadores' : !pode ? (noClaude ? 'Para ter amigos aqui, sua conta precisa poder salvar dados nesta página. Peça ao dono um convite.' : 'As amizades funcionam onde os jogadores estão conectados. Esta versão está sem servidor.') : '';
  $('a-aviso').textContent = motivo; $('a-aviso').hidden = !motivo; $('a-tudo').hidden = !!motivo; if (motivo) return;
  $('a-visivel').checked = visivel; $('a-convite').hidden = !temRede;
  const linha = (u, estado, botoes, dela = []) => `<div class="pessoa"><div><strong>${nomeHtml(nickDe(u) || 'Alguém', u)}</strong>${estado ? `<span class="miudo">${estado}</span>` : ''}</div><div class="linha">${botoes}</div>${dela.length ? `<div class="dela">${dela.map(g => `<a class="cartao" href="#jogo-${g.id}">${fotoHtml(g)}<strong>${esc(g.title)}</strong>${precoHtml(g)}${g.so ? '<span class="miudo so">Só para amigos</span>' : ''}</a>`).join('')}</div>` : ''}</div>`;
  const b = (acao, u, t, cheio) => `<button data-${acao}="${esc(u)}"${cheio ? ' class="cheio"' : ''}>${t}</button>`;
  const pedidos = pessoas('pedido'), jogos = catalogo();
  $('a-pedidos').hidden = !pedidos.length;
  trocar($('a-pedidos-lista'), pedidos.map(u => linha(u, 'Quer ser seu amigo', b('sim', u, 'Aceitar', true) + b('nao', u, 'Recusar'))).join(''));
  const amigos = pessoas('amigo').sort((x, y) => !!ondeEstao[y] - !!ondeEstao[x] || nickDe(x).localeCompare(nickDe(y)));
  trocar($('a-lista'), amigos.map(u => {
    const o = ondeEstao[u], g = o?.jogo && jogos.find(g => g.id === o.jogo);
    const estado = !o ? 'Desconectado' : g ? (o.sala ? `Em uma sala do ${esc(g.title)}` : `Jogando ${esc(g.title)}`) : 'Conectado';
    return linha(u, `<i class="ponto${o ? ' on' : ''}"></i>${estado}`, (g ? (o.sala ? b('entrar', u, 'Entrar na sala', true) : b('abrir', u, 'Abrir o jogo')) : '') + b('tirar', u, 'Desfazer amizade'), jogos.filter(g => g.uid === u));
  }).join('') || '<p>Você ainda não tem amigos aqui. Busque um nome abaixo.</p>');
  const q = $('a-busca').value.trim().toLowerCase(), outros = Object.keys(partidas).filter(u => u !== eu && nickDe(u) && ['', 'enviado'].includes(amizade(u)) && (nickDe(u) + ' ' + tagDe(u)).toLowerCase().includes(q)).sort((x, y) => nickDe(x).localeCompare(nickDe(y)));
  const vezes = {}; outros.forEach(u => { const n = nickDe(u); vezes[n] = (vezes[n] || 0) + 1; });
  trocar($('a-outros'), outros.slice(0, 40).map(u => linha(u, [vezes[nickDe(u)] > 1 ? 'Final ' + esc(u.slice(-4)) : '', amizade(u) === 'enviado' ? 'Pedido enviado' : ''].filter(Boolean).join('. '), amizade(u) === 'enviado' ? b('cancelar', u, 'Cancelar pedido') : b('pedir', u, 'Adicionar'))).join('')
    + (outros.length > 40 ? '<p class="miudo">Busque pelo nome para ver mais.</p>' : '') || `<p>${q ? 'Ninguém com esse nome.' : 'Ainda não há outros jogadores com nome.'}</p>`);
}
$('a-busca').oninput = desenharAmigos;
$('a-visivel').onchange = e => { visivel = e.target.checked; guardar('visivel', visivel); gravarOnde(); };
$('v-amigos').onclick = e => {
  const d = e.target.closest('button')?.dataset; if (!d) return;
  if (d.sim || d.pedir) return mudarAmizade(d.sim || d.pedir, true);
  if (d.nao || d.cancelar) return mudarAmizade(d.nao || d.cancelar, false);
  if (d.tirar) return dialogo(`<h2>Desfazer a amizade com ${esc(nickDe(d.tirar) || 'Alguém')}?</h2><p>Vocês deixam de ver onde o outro está jogando.</p><div class="linha"><button class="cheio" value="ok">Desfazer</button><button value="cancelar">Cancelar</button></div>`, () => { fechar(); mudarAmizade(d.tirar, false); });
  const o = ondeEstao[d.entrar || d.abrir]; if (!o) return;
  salaPedida = d.entrar ? o.sala : ''; location.hash = 'jogo-' + o.jogo;
};

// ---------- estúdio ----------
let atual = null, palcoE = null, editor = null, erroAtual = null, desfazer = [], pedindo = null, tSalvar = null, tNuvem = null, carregando = false;
const lerCodigo = () => editor ? editor.getValue() : $('editor').value;
function porCodigo(c, rolar) {
  carregando = true;
  if (editor) { editor.setValue(c); if (rolar) editor.scrollIntoView({ line: editor.lastLine(), ch: 0 }); } else $('editor').value = c;
  carregando = false;
}
function prepararEditor() {
  if (editor || !window.CodeMirror) return;
  editor = CodeMirror.fromTextArea($('editor'), { mode: 'javascript', lineNumbers: true, tabSize: 2, autoCloseBrackets: true, matchBrackets: true, lineWrapping: true, extraKeys: { 'Ctrl-Enter': rodar, 'Cmd-Enter': rodar, Tab: cm => cm.somethingSelected() ? cm.indentSelection('add') : cm.replaceSelection('  '), Esc: cm => cm.getInputField().blur() } });
  editor.on('change', () => { if (!carregando) mudou(); });
}
$('editor').oninput = () => mudou();
function salvarRascunho(r) {
  r.at = Date.now(); rascunhos[r.id] = r;
  const ok = guardar('rascunhos', rascunhos);
  $('e-salvo').textContent = ok ? 'Salvo' : 'Sem espaço para salvar neste navegador';
  if (noClaude && db && eu && podeGravar) { clearTimeout(tNuvem); tNuvem = setTimeout(() => db.doc(`data/users/${eu}/${r.id}`).set(JSON.parse(JSON.stringify(r))).catch(() => {}), 2500); }
}
function salvarJa() { clearTimeout(tSalvar); if (!atual || pedindo) return; atual.code = lerCodigo(); atual.title = $('e-titulo').value.trim(); salvarRascunho(atual); }
function mudou() { if (!atual) return; $('e-salvo').textContent = 'Salvando'; clearTimeout(tSalvar); tSalvar = setTimeout(salvarJa, 500); }
$('e-titulo').oninput = mudou;
addEventListener('pagehide', () => { if (vista === 'estudio' && atual && !pedindo) salvarJa(); });

function abrirNovo(codigo, aba) {
  const id = novoId();
  salvarRascunho({ id, title: '', desc: '', controls: '', code: codigo ?? MODELO, cover: null, from: '', chat: [], novo: codigo === undefined });
  abrirRascunho(id, aba);
}
// ---------- montar sem IA ----------
function escolherComo() {
  dialogo(`<h2>Criar jogo</h2><div class="caminhos"><button type="button" id="d-montar" class="cheio"><b>Montar sem IA</b><span>Escolha as peças e o jogo sai pronto. Não precisa de conta.</span></button>
    <button type="button" id="d-claude"><b>Pedir ao Claude</b><span>${noClaude ? 'Conte a ideia e o Claude programa.' : 'Conte a ideia, copie o pedido e cole no claude.ai. Lá precisa de conta.'}</span></button>
    <button type="button" id="d-programar"><b>Programar</b><span>Escreva o código a partir de um exemplo.</span></button></div><div class="linha"><button>Cancelar</button></div>`);
  $('d-montar').onclick = () => abrirMontar();
  $('d-claude').onclick = () => { fechar(); abrirNovo(); };
  $('d-programar').onclick = () => { fechar(); abrirNovo(MODELO, 'codigo'); };
}
const cenaSvg = c => `<svg viewBox="0 0 60 40" aria-hidden="true"><rect width="60" height="40" rx="5" fill="${c.ceu}"/><circle cx="46" cy="11" r="6" fill="${c.astro}"/><path d="M0 32Q14 12 30 26T60 20V34H0Z" fill="${c.longe}"/><path d="M0 34Q20 20 36 30T60 28V36H0Z" fill="${c.perto}"/><path d="M0 33H60V35a5 5 0 0 1-5 5H5a5 5 0 0 1-5-5Z" fill="${c.chao}"/><path d="M0 32H60V34H0Z" fill="${c.grama}"/></svg>`;
// Sem "r", cria um jogo; com ele, troca as peças de um jogo montado aqui.
function abrirMontar(r) {
  const e = escolhasValidas(r?.montar), sorte = l => l[Math.floor(Math.random() * l.length)];
  if (!r) for (const p of ['heroi', 'item', 'inimigo', 'cena']) e[p] = sorte(Object.keys(PECAS[p]));
  const mexido = r && lerCodigo() !== montarJogo(r.montar).code;
  const grupo = (nome, titulo, opcoes) => `<fieldset class="escolhas pecas"><legend>${titulo}</legend>${opcoes.map(([v, n, d]) => `<label><input type="radio" name="${nome}" value="${v}"${e[nome] === v ? ' checked' : ''}>${d}<span>${n}</span></label>`).join('')}</fieldset>`;
  const artes = { ...e.arte }, arte = p => [...Object.entries(PECAS[p]).map(([v, [n, l]]) => [v, n, pixelSvg(l)]), ['meu', 'Meu desenho', artes[p] ? pixelSvg(artes[p]) : '']];
  const desenhar = p => `<button type="button" class="desenhar" data-desenhar="${p}"></button>`;
  dialogo(`<h2>${r ? 'Mudar as peças' : 'Montar um jogo'}</h2>${mexido ? '<p class="aviso">Você ou o Claude mudaram o código deste jogo. Se trocar as peças, essas mudanças se perdem.</p>' : ''}
    ${grupo('tipo', 'Que jogo é?', Object.entries(TIPOS_DE_JOGO).map(([v, [n, d]]) => [v, n, `<span class="miudo">${d}</span>`])).replace('pecas', 'pecas tipos')}
    ${grupo('heroi', 'Quem é o personagem?', arte('heroi'))}${desenhar('heroi')}${grupo('item', 'O que ele pega?', arte('item'))}${desenhar('item')}${grupo('inimigo', 'De quem ele foge?', arte('inimigo'))}${desenhar('inimigo')}
    ${grupo('cena', 'Onde acontece?', Object.entries(PECAS.cena).map(([v, [n, c]]) => [v, n, cenaSvg(c)]))}${grupo('dificuldade', 'Dificuldade', Object.entries(PECAS.dificuldade).map(([v, [n]]) => [v, n, '']))}
    ${r ? '' : '<label>Nome do jogo, se quiser<input id="d-titulo" maxlength="60" autocomplete="off"></label>'}
    <div class="linha fim-montar"><button class="cheio" value="ok">${r ? 'Trocar peças' : 'Criar jogo'}</button><button type="button" id="d-sorte">Sortear</button><button value="cancelar" formnovalidate>Cancelar</button></div>`, f => {
    const escolha = escolhasValidas({ ...Object.fromEntries(new FormData(f)), arte: artes }), novo = montarJogo(escolha), nome = $('d-titulo')?.value.trim();
    fechar();
    if (r) {
      const velho = montarJogo(r.montar);
      if ($('e-titulo').value.trim() === velho.title) $('e-titulo').value = novo.title;
      if (r.desc === velho.desc) r.desc = novo.desc;
      if (r.controls === velho.controls) r.controls = novo.controls;
      r.montar = escolha; porCodigo(novo.code); return rodar();
    }
    const id = novoId(), naOficina = location.hash === '#estudio', jogar = () => { if (atual?.id === id) rodar(); };
    if (!naOficina) addEventListener('hashchange', jogar, { once: true });
    salvarRascunho({ id, ...novo, title: nome || novo.title, cover: null, from: '', chat: [], montar: escolha });
    abrirRascunho(id); if (naOficina) jogar();
  });
  $('dlg').scrollTop = 0;
  const TITULOS = { heroi: 'Desenhe o personagem', item: 'Desenhe o que ele pega', inimigo: 'Desenhe de quem ele foge' };
  $('dlg-corpo').querySelectorAll('[data-desenhar]').forEach(b => {
    const p = b.dataset.desenhar, meu = $('dlg-corpo').querySelector(`[name=${p}][value=meu]`), caixa = meu.closest('label');
    const ver = () => { caixa.hidden = !artes[p]; b.textContent = artes[p] ? 'Mudar meu desenho' : 'Desenhar o meu'; };
    ver();
    b.onclick = () => {
      // Começa do meu desenho ou do que está escolhido; Limpar tudo deixa a folha em branco.
      const v = $('dlg-corpo').querySelector(`[name=${p}]:checked`).value;
      abrirDesenho(TITULOS[p], artes[p] || PECAS[p][v][1], l => { artes[p] = l; caixa.querySelector('svg')?.remove(); meu.insertAdjacentHTML('afterend', pixelSvg(l)); meu.checked = true; ver(); }, artes[p] ? 0 : folhaPreferida());
    };
  });
  $('d-sorte').onclick = () => $('dlg-corpo').querySelectorAll('.pecas').forEach(g => { if (g.querySelector('[name=dificuldade]')) return; sorte([...g.querySelectorAll('input:not([value=meu])')]).checked = true; });
}
// Desenhos em pixel do jogo aberto, qualquer que seja o jeito como ele foi feito.
// Desenho novo começa em 16 por 16 ou no último tamanho que a pessoa escolheu.
const folhaPreferida = () => { const n = lembrar('folha', 16); return Object.hasOwn(FOLHAS, n) ? +n : 16; };
const NOMES_DESENHO = { HEROI: ['heroi', 'Personagem'], ITEM: ['item', 'O que ele pega'], INIMIGO: ['inimigo', 'De quem ele foge'], VIDA: ['', 'Vida'] };
$('e-desenhos').onclick = () => {
  if (!atual || pedindo) return;
  salvarJa();
  const r = atual, l = desenhosDoCodigo(r.code), nome = d => r.montar && NOMES_DESENHO[d.nome]?.[1] || d.nome || 'Desenho';
  if (!l.length) return dialogo('<h2>Desenhos do jogo</h2><p>Este jogo não tem desenhos em quadradinhos para mudar. Os jogos feitos em <b>Montar sem IA</b> têm. Nos outros, peça ao Claude para fazer os personagens com <b>pixel()</b>.</p><div class="linha"><button class="cheio">Entendi</button></div>');
  dialogo(`<h2>Desenhos do jogo</h2><p>Toque em um para mudar.</p><div class="desenhos">${l.map((d, i) => `<button type="button" data-i="${i}">${pixelSvg(d.linhas)}<span>${esc(nome(d))}</span></button>`).join('')}</div><div class="linha"><button>Fechar</button></div>`);
  $('dlg-corpo').querySelectorAll('[data-i]').forEach(b => { b.onclick = () => {
    const d = l[b.dataset.i], peca = r.montar && NOMES_DESENHO[d.nome]?.[0];
    abrirDesenho(nome(d), d.linhas, novo => {
      if (atual !== r) return;
      // Em jogo montado, o desenho vira a peça escolhida; assim ele continua lá ao mudar as outras.
      const inteiro = peca && r.code === montarJogo(r.montar).code;
      if (inteiro) { r.montar = escolhasValidas({ ...r.montar, [peca]: 'meu', arte: { ...r.montar.arte, [peca]: novo } }); porCodigo(montarJogo(r.montar).code); }
      else {
        const code = r.code.slice(0, d.inicio) + escreverDesenho(novo) + r.code.slice(d.fim), certo = manterTamanho(code, d.nome, d.linhas[0].length, novo[0].length);
        porCodigo(certo || code);
        if (!certo) { fechar(); rodar(); return recado('Desenho salvo. Como você mudou os quadradinhos, ele pode aparecer maior ou menor neste jogo.'); }
      }
      fechar(); rodar(); recado('Desenho salvo.');
    }, peca && r.montar[peca] !== 'meu' ? folhaPreferida() : 0);
  }; });
};
$('e-montar').onclick = () => { if (atual?.montar && !pedindo) abrirMontar(atual); };
function abrirRascunho(id, aba) {
  if (pedindo) pedindo.abort();
  atual = rascunhos[id]; if (!atual) return;
  guardar('aberto', { id, aba: aba || (atual.chat?.length || atual.novo ? 'claude' : 'codigo') });
  montarEstudio.feito = null;
  if (location.hash === '#estudio') rotear(); else location.hash = 'estudio';
}
function montarEstudio() {
  const a = lembrar('aberto', {}); atual = rascunhos[a.id];
  if (!atual) { location.hash = 'meus-jogos'; return; }
  if (montarEstudio.feito === atual.id) return;
  montarEstudio.feito = atual.id;
  prepararEditor();
  desfazer = []; erroAtual = null; mostrarErro();
  $('e-titulo').value = atual.title || ''; $('e-salvo').textContent = ''; $('e-montar').hidden = !atual.montar;
  porCodigo(atual.code); editor?.clearHistory();
  palcoE?.fim();
  palcoE = criarPalco($('e-palco'), {
    controles: () => ctlValido(atual?.ctl),
    pronto() { mostrarErro(); },
    erro(msg, linha) { erroAtual = { msg, linha }; mostrarErro(); },
    log(m) { const l = $('e-log'); l.hidden = false; l.textContent = (l.textContent + m + '\n').slice(-4000); l.scrollTop = l.scrollHeight; }
  });
  palcoE.espera('<button type="button" id="e-rodar2">Rodar o jogo</button>'); $('e-rodar2').onclick = rodar;
  $('e-log').hidden = true; $('e-log').textContent = '';
  irAba(a.aba || 'claude'); mostrarConversa();
}
function irAba(n) {
  document.querySelectorAll('.abas button').forEach(b => b.setAttribute('aria-selected', b.dataset.aba === n));
  for (const x of ['claude', 'codigo', 'comandos']) $('aba-' + x).hidden = x !== n;
  if (n === 'codigo') editor?.refresh();
  if (atual) guardar('aberto', { id: atual.id, aba: n });
}
document.querySelector('.abas').onclick = e => { const n = e.target.dataset.aba; if (n) irAba(n); };
$('aba-comandos').innerHTML = COMANDOS.map(([t, l]) => `<h3>${t}</h3><dl>${l.map(([c, d]) => `<dt>${esc(c)}</dt><dd>${esc(d)}</dd>`).join('')}</dl>`).join('');

let marca = null;
function mostrarErro() {
  $('e-erro').hidden = !erroAtual;
  if (marca !== null) { editor?.removeLineClass(marca, 'background', 'linha-erro'); marca = null; }
  if (!erroAtual) return;
  $('e-erro').firstElementChild.textContent = (erroAtual.linha ? 'Erro na linha ' + erroAtual.linha + ': ' : 'Erro: ') + erroAtual.msg;
  if (editor && erroAtual.linha) marca = editor.addLineClass(erroAtual.linha - 1, 'background', 'linha-erro');
}
function rodar() {
  if (!atual || pedindo) return;
  erroAtual = null; mostrarErro(); $('e-log').textContent = ''; $('e-log').hidden = true;
  salvarJa(); palcoE.rodar(atual.code);
}
$('e-rodar').onclick = rodar;

// Controles do jogo aberto no estúdio. Fica no rascunho; vai para os jogadores ao publicar.
$('e-controles').onclick = () => {
  if (!atual || pedindo) return;
  salvarJa();
  const r = atual, uso = usoDoCodigo(r.code), c = ctlValido(r.ctl) || { teclas: {}, dir: '', acao: '', rotulo: '' };
  const publicado = (estantes[eu]?.items || []).some(g => g.id === r.id), usaToque = /\btoque\b/.test(r.code);
  const nomes = uso.nomes, comBotao = c.acao ? c.acao === 'sim' : uso.acao || (uso.le && !uso.dir);
  const DIRS = { '': ['Cada um escolhe', 'O que o jogador usa nas Configurações'], joystick: ['Joystick', ''], setas: ['Setas', ''], nada: ['Só tocar na tela', 'Sem joystick nem setas'] };
  dialogo(`<h2>Controles do jogo</h2><p>Quem entrar no jogo vê um aviso com o que você mudou.</p>
    <fieldset class="escolhas"><legend>Direções no celular</legend>${Object.entries(DIRS).map(([v, [n, d]]) => `<label><input type="radio" name="dir" value="${v}"${c.dir === v ? ' checked' : ''}>${CONTROLES[v]?.[1] || ''}<span>${n}</span>${d ? `<span class="miudo">${d}</span>` : ''}</label>`).join('')}</fieldset>
    <label class="marcar"><input type="checkbox" id="d-acao"${comBotao ? ' checked' : ''}><span>Mostrar o botão de ação no celular</span></label>
    <label>Nome do botão de ação<input id="d-rotulo" maxlength="10" autocomplete="off" placeholder="Ação" value="${esc(c.rotulo)}"></label>
    <fieldset class="lista"><legend>Teclas no computador</legend>${nomes.length ? nomes.map(n => `<label class="tecla"><span>${esc(NOME_ACAO[n] || 'Comando ' + n.toUpperCase())}</span><select data-tecla="${n}"><option value="">Normal: ${esc(juntar(comunsDe(n)))}</option>${Object.entries(TECLAS).map(([t, m]) => `<option value="${esc(t)}"${c.teclas[n] === t ? ' selected' : ''}>${esc(m)}</option>`).join('')}</select></label>`).join('') : '<p>Este jogo não usa teclas, só o toque ou o mouse.</p>'}</fieldset>
    <label>Como jogar<input id="d-controles" maxlength="300" value="${esc(r.controls)}"></label><p class="miudo">Confira se esse texto combina com os controles que você escolheu.</p>
    <p id="d-erro" role="alert"></p><div class="linha"><button class="cheio" value="ok">Salvar</button><button type="button" id="d-normal">Voltar ao normal</button><button value="cancelar">Cancelar</button></div>`, f => {
    const teclas = {}, erro = m => { $('d-erro').textContent = m; };
    f.querySelectorAll('[data-tecla]').forEach(s => { if (s.value) teclas[s.dataset.tecla] = s.value; });
    const rotulo = $('d-rotulo').value.trim(), nome = n => nomeDaAcao(n, { rotulo });
    const dois = nomes.filter(n => teclas[n] && nomes.some(o => o !== n && teclas[o] === teclas[n]));
    if (dois.length) return erro(`${TECLAS[teclas[dois[0]]]} está em dois lugares: ${nome(dois[0])} e ${nome(dois[1])}. Escolha teclas diferentes.`);
    const sem = nomes.find(n => !teclasDe(n, teclas).length);
    if (sem) return erro(`${nome(sem)} ficou sem tecla, porque você usou a dela em outro lugar. Escolha uma para ele também.`);
    const auto = uso.acao || (uso.le && !uso.dir), quer = $('d-acao').checked;
    let dir = f.querySelector('[name=dir]:checked').value;
    if (dir === 'nada' && !uso.dir && !(uso.le && !uso.acao)) dir = '';
    if (!usaToque && uso.le && (dir === 'nada' || (uso.acao && !quer)) && f.dataset.certeza !== '1') { f.dataset.certeza = '1'; return erro('Atenção: este jogo não usa o toque na tela. Sem esses botões, talvez não dê para jogar no celular. Toque em Salvar de novo se quiser assim mesmo.'); }
    r.ctl = ctlValido({ teclas, dir, acao: quer === auto ? '' : quer ? 'sim' : 'nada', rotulo });
    r.controls = $('d-controles').value.trim();
    salvarRascunho(r); fechar(); atualizarListas(); rodar();
    recado(publicado ? 'Controles salvos. Toque em Publicar para valer para todos.' : 'Controles salvos.');
  });
  delete $('dlg-corpo').dataset.certeza;
  $('d-normal').onclick = () => {
    $('dlg-corpo').querySelectorAll('[data-tecla]').forEach(s => { s.value = ''; });
    $('dlg-corpo').querySelector('[name=dir][value=""]').checked = true;
    $('d-rotulo').value = ''; $('d-acao').checked = uso.acao || (uso.le && !uso.dir);
  };
};

// ---------- Claude ----------
const REGRAS = () => `Você programa jogos 2D para o Gameparty, uma plataforma em que qualquer pessoa cria jogos. Escreva JavaScript puro para o motor descrito aqui. Os textos do jogo e os comentários ficam em português do Brasil, a não ser que a pessoa peça outra língua.

MOTOR (as funções abaixo já existem; não as redefina):
${COMANDOS.map(([t, l]) => t + '\n' + l.map(([c, d]) => '- ' + c + ': ' + d).join('\n')).join('\n')}

REGRAS TÉCNICAS
- Defina function iniciar(), function atualizar(dt) e function desenhar() no nível global. iniciar() recria TODO o estado, pois roda de novo a cada partida; declare as variáveis com let no topo.
- O motor já mostra a tela de início e a de fim de jogo e cuida de recomeçar. Não faça telas de menu.
- Não há internet, imagens externas, bibliotecas, DOM, localStorage nem alert. Desenhe tudo com as funções do motor, pixel() ou ctx. Não use emojis nos desenhos.
- Não chame requestAnimationFrame nem setInterval. Não declare variáveis globais chamadas top, name, parent, window ou document. Nunca faça laços que possam não terminar.
- Multiplique movimentos por dt. O jogo precisa funcionar com teclado E com toque (toque.x, toque.apertou); no celular há um joystick para as direções e um botão 'acao'.
- Para direções e ação, leia sempre os nomes ('esquerda', 'direita', 'cima', 'baixo', 'acao'), nunca letras. A pessoa troca teclas e botões pelo botão Controles do estúdio, fora do código; se ela pedir só isso, conte onde fica em RESPOSTA e devolva o código igual.
- Todo jogo também roda em sala online, com até 10 jogadores (o autor escolhe o máximo ao publicar). Quando fizer sentido, mostre os outros: chame compartilhar({ x, y }) em atualizar() e desenhe jogadores() em desenhar(), com o.cor e o.nome. O jogo continua completo para uma pessoa só. Os dados dos outros podem faltar ou chegar atrasados: confira antes de usar. Se a pessoa pedir um jogo de vários jogadores, faça a disputa ou a ajuda entre eles com esses comandos.
- Em jogos novos, comece o código com // tela larga, calcule tudo a partir de LARGURA dentro das funções e desenhe o cenário até LARGURA.

QUALIDADE
- O jogo é divertido desde o primeiro segundo, começa fácil e fica mais difícil aos poucos, e tem um jeito claro de perder ou ganhar.
- Capriche no visual: cenário com camadas, personagens reconhecíveis, cores combinando, faíscas, sons e tremor nos momentos certos. Mostre os pontos na tela com bom contraste.
- Conteúdo adequado para todas as idades. Se o pedido for impróprio, faça uma versão adequada e avise em RESPOSTA.
- Confira colisões, limites da tela e listas que crescem antes de responder. De preferência até 350 linhas.

FORMATO DA RESPOSTA, exatamente assim, sem mais nada:
TITULO: nome curto do jogo
DESCRICAO: uma frase para a vitrine
CONTROLES: como jogar, em uma frase
RESPOSTA: uma ou duas frases contando o que você fez
\`\`\`js
o código completo do jogo, nunca só um pedaço
\`\`\``;
function montarPedido(texto) {
  const conversa = (atual.chat || []).filter(m => m.q === 'eu').slice(-6, -1).map(m => '- ' + m.t).join('\n');
  const codigo = lerCodigo();
  return REGRAS() + (atual.novo ? '\n\nA pessoa quer um jogo NOVO.' : `\n\nA pessoa já tem este jogo${atual.title ? ' ("' + atual.title + '")' : ''}. Mude o que ela pedir e preserve o resto:\n\`\`\`js\n${codigo.slice(0, 120000)}\n\`\`\``)
    + (conversa && !atual.novo ? '\n\nPedidos anteriores, já atendidos:\n' + conversa : '') + '\n\nPEDIDO DA PESSOA:\n' + texto;
}
function lerResposta(t) {
  const campo = n => (t.match(new RegExp('^\\**' + n + ':\\**\\s*(.+)$', 'mi')) || [])[1]?.trim() || '';
  const ini = t.match(/```(?:js|javascript)?[ \t]*\n/);
  let code = '', fechado = false;
  if (ini) { code = t.slice(ini.index + ini[0].length); const f = code.search(/\n```/); if (f >= 0) { code = code.slice(0, f) + '\n'; fechado = true; } }
  return { title: campo('TITULO').slice(0, 60), desc: campo('DESCRICAO').slice(0, 300), controls: campo('CONTROLES').slice(0, 300), fala: campo('RESPOSTA'), code, fechado };
}
const FALHAS = {
  rate_limited: 'Muitos pedidos agora, ou seu limite de uso do Claude acabou. Espere um pouco e tente de novo.',
  not_granted: 'Você não autorizou o Claude nesta página. Atualize a página para escolher de novo, ou continue pela aba Código.',
  sampling_disabled: 'O Claude não está liberado para a sua conta aqui. Você ainda pode programar pela aba Código.',
  session_expired: 'Sua sessão terminou. Entre de novo na sua conta Claude.',
  refused: 'O Claude não quis fazer este pedido. Tente descrever de outro jeito.',
  prompt_too_large: 'O jogo ficou grande demais para enviar ao Claude.'
};
function mostrarConversa(andamento) {
  const c = $('conversa');
  const l = (atual.chat || []).map(m => `<div class="fala ${m.q === 'eu' ? 'eu' : 'claude'}">${esc(m.t)}</div>`);
  if (!l.length) l.push(`<div class="fala claude">${atual.novo ? 'Me conte o jogo que você imaginou: quem é o personagem, o que ele faz e como se perde.' : 'O que você quer mudar neste jogo?'}</div>`);
  if (andamento) l.push(`<div class="fala claude" id="andamento">${esc(andamento)}</div>`);
  c.innerHTML = l.join(''); c.scrollTop = c.scrollHeight;
  $('pedido').placeholder = atual.novo ? 'Um sapo que atravessa o rio pulando em vitórias-régias' : 'Deixe mais rápido e coloque um chefão';
  $('p-desfazer').hidden = !desfazer.length || !!pedindo;
  $('p-parar').hidden = !pedindo; $('p-enviar').disabled = $('e-rodar').disabled = $('e-montar').disabled = $('e-desenhos').disabled = $('e-controles').disabled = $('e-publicar').disabled = !!pedindo;
  editor?.setOption('readOnly', !!pedindo); $('editor').readOnly = !!pedindo;
}
const falar = (q, t) => { atual.chat = [...(atual.chat || []), { q, t: t.slice(0, 4000) }].slice(-30); };
function aplicar(r, novo, eraNovo) {
  r.code = novo.code; r.novo = false;
  if (!r.title || eraNovo) r.title = novo.title || r.title;
  r.desc = novo.desc || r.desc; r.controls = novo.controls || r.controls;
}
$('p-colar').onclick = () => dialogo('<h2>Colar resposta do Claude</h2><label>Cole a resposta inteira<textarea id="d-resposta" rows="8"></textarea></label><p id="d-erro" role="alert"></p><div class="linha"><button class="cheio" value="ok">Montar o jogo</button><button value="cancelar">Cancelar</button></div>', () => {
  const t = $('d-resposta').value, p = lerResposta(t);
  // Quem copia só o bloco de código também consegue.
  if (!p.code && /function\s+desenhar\s*\(/.test(t)) Object.assign(p, { code: t, fechado: true });
  if (!p.code.trim() || !p.fechado) { $('d-erro').textContent = 'Não achei o código completo. Copie a resposta inteira do Claude.'; return; }
  desfazer.push({ code: lerCodigo(), title: $('e-titulo').value.trim(), desc: atual.desc, controls: atual.controls, novo: atual.novo });
  aplicar(atual, p, atual.novo); falar('claude', p.fala || 'Jogo montado.');
  porCodigo(atual.code); $('e-titulo').value = atual.title; $('pedido').value = '';
  fechar(); mostrarConversa(); rodar();
});
async function pedir(texto) {
  texto = texto.trim(); if (!texto || pedindo || !atual) return;
  clearTimeout(tSalvar);
  const r = atual, antes = { code: lerCodigo(), title: $('e-titulo').value.trim(), desc: r.desc, controls: r.controls, novo: r.novo };
  r.code = antes.code; r.title = antes.title;
  const ctl = pedindo = new AbortController(), [nomeModelo, , model, modelTier] = MODELOS[modeloEscolhido];
  falar('eu', texto); $('pedido').value = ''; irAba('claude'); mostrarConversa('Pensando no jogo. Costuma levar até um ou dois minutos.');
  const prompt = montarPedido(texto);
  // Se a pessoa abrir outro jogo no meio, esta resposta não mexe mais na tela.
  const aqui = () => atual === r && pedindo === ctl;
  let fala, novo = null;
  try {
    const sample = noClaude ? await window.claude.use('sample').catch(() => null) : null;
    if (!sample) throw { code: 'sem_claude' };
    const { text, truncated, modelApplied } = await sample(prompt, { model, modelTier, cache: false, signal: ctl.signal, onText({ text }) {
      if (!aqui()) return;
      const p = lerResposta(text), a = $('andamento');
      if (a) a.textContent = p.code ? `Escrevendo o código: ${p.code.split('\n').length} linhas` : 'Planejando o jogo';
      if (p.code) porCodigo(p.code, true);
    } });
    const p = lerResposta(text);
    if (!p.code.trim() || !p.fechado || truncated) fala = p.code ? 'A resposta veio cortada, então deixei o jogo como estava. Peça algo menor, uma parte por vez.' : (text.trim().slice(0, 1500) || 'Não saiu nenhum código. Tente de novo.');
    else { novo = p; fala = (p.fala || 'Pronto! Aperte para jogar.') + (modelApplied ? '' : `\n\nAviso: o ${nomeModelo} não estava disponível para a sua conta agora, então outro modelo do Claude fez esta versão.`); }
  } catch (e) {
    fala = e?.code === 'cancelled' ? 'Parei. O jogo ficou como estava.'
      : e?.code === 'sem_claude' ? `Neste site eu não respondo direto. Toque em Copiar pedido, cole em uma conversa em claude.ai com o ${nomeModelo} escolhido, copie a resposta inteira e toque em Colar resposta. Se não tiver conta no Claude, toque em Criar jogo e escolha Montar sem IA.`
      : FALHAS[e?.code] || 'A conexão com o Claude caiu. O jogo ficou como estava; tente de novo.';
    if (aqui()) { if (e?.code === 'sem_claude') { $('p-copiar').hidden = $('p-colar').hidden = false; $('p-copiar').onclick = () => copiar(prompt, 'Pedido copiado.'); } if (e?.code !== 'cancelled' || !$('pedido').value) $('pedido').value = texto; }
  }
  const visivel = aqui();
  if (pedindo === ctl) pedindo = null;
  if (!rascunhos[r.id]) return;
  if (novo) { if (visivel) desfazer.push(antes); aplicar(r, novo, antes.novo); }
  r.chat = [...r.chat, { q: 'claude', t: fala }].slice(-30);
  if (visivel) { porCodigo(r.code); $('e-titulo').value = r.title; }
  salvarRascunho(r);
  if (visivel) { mostrarConversa(); if (novo && vista === 'estudio') rodar(); }
}
$('f-pedido').onsubmit = e => { e.preventDefault(); pedir($('pedido').value); };
$('pedido').onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); pedir($('pedido').value); } };
$('p-parar').onclick = () => pedindo?.abort();
$('p-desfazer').onclick = () => {
  const a = desfazer.pop(); if (!a) return;
  Object.assign(atual, a); porCodigo(a.code); $('e-titulo').value = a.title || '';
  falar('claude', 'Voltei para a versão anterior.'); mostrarConversa(); rodar();
};
$('e-consertar').onclick = () => { if (erroAtual) pedir('O jogo parou com este erro' + (erroAtual.linha ? ' na linha ' + erroAtual.linha : '') + ': ' + erroAtual.msg + '. Conserte sem mudar o resto.'); };

// ---------- publicar ----------
$('e-publicar').onclick = async () => {
  salvarJa();
  if (erroAtual) return recado('Conserte o erro antes de publicar.');
  const r = atual, capa = await palcoE.foto();
  if (!capa && !r.cover) return recado('Rode o jogo primeiro: a imagem dele vira a capa.');
  if (capa && !(r.capaMinha && r.cover)) r.cover = capa;
  salvarRascunho(r);
  if (!(db && eu && podeGravar)) return dialogo('<h2>Ainda não deu para publicar</h2><p>' + (db && noClaude ? 'Sua conta pode jogar aqui, mas só quem o dono da página convidou como editor publica.' : 'Não há conexão com a festa agora. Seu jogo está salvo neste aparelho. Tente de novo daqui a pouco.') + '</p><div class="linha"><button class="cheio" value="cancelar">Entendi</button></div>');
  const n = pessoas('amigo').length, agora = meuPublicado(r.id);
  dialogo(`<h2>Quem vai poder jogar?</h2>${agora ? `<p>Agora: ${agora.so ? 'só seus amigos' : 'todo mundo'}.</p>` : ''}<div class="caminhos"><button type="button" id="d-online" class="cheio"><b>Todo mundo</b><span>O jogo aparece na lista do Gameparty.</span></button>
    <button type="button" id="d-amigos"><b>Só meus amigos</b><span>${n ? `Aparece só para ${n === 1 ? 'seu amigo' : `seus ${n} amigos`} do Gameparty.` : 'Você ainda não tem amigos aqui.'} Quem virar seu amigo depois também vai ver.</span></button></div><div class="linha"><button>Cancelar</button></div>`);
  $('d-online').onclick = () => publicarOnline(r, false);
  $('d-amigos').onclick = () => publicarOnline(r, true);
};
function publicarOnline(r, so) {
  const ja = !!meuPublicado(r.id);
  dialogo(`<h2>${ja ? 'Atualizar o jogo' : so ? 'Publicar só para amigos' : 'Publicar para todo mundo'}</h2><span class="foto"><img src="${esc(r.cover)}" alt="Capa do jogo"></span>
    <label>Nome do jogo<input id="d-titulo" maxlength="60" required value="${esc(r.title)}"></label>
    <label>Descrição<textarea id="d-desc" maxlength="300" rows="2">${esc(r.desc)}</textarea></label>
    <label>Como jogar<input id="d-controles" maxlength="300" value="${esc(r.controls)}"></label>
    ${campoMax(r.max)}${campoPreco(r.preco)}
    <label>Seu nome de usuário<input id="d-apelido" maxlength="24" required value="${esc(apelido)}"></label>
    <p class="miudo">${so ? 'Só os seus amigos vão ver.' : 'Todos vão ver.'} Se for grátis, quem joga também pode copiar o jogo para fazer outra versão.</p><p id="d-erro" role="alert"></p>
    <div class="linha"><button class="cheio" value="ok">${ja ? 'Atualizar' : 'Publicar'}</button><button value="cancelar">Cancelar</button></div>`, async (f, b) => {
    r.title = $('d-titulo').value.trim(); r.desc = $('d-desc').value.trim(); r.controls = $('d-controles').value.trim(); const nick = $('d-apelido').value.trim(), preco = lerPreco();
    if (preco === null) return $('d-preco').focus();
    r.preco = preco; r.max = lerMax();
    if (!r.title || !nick) { $('d-erro').textContent = 'Preencha o nome do jogo e o seu nome de usuário.'; return; }
    if (nomeUsado(nick)) { $('d-erro').textContent = 'Esse nome de usuário já é de outra pessoa. Escolha outro.'; return; }
    const novoNome = nick !== apelido; apelido = nick;
    guardar('apelido', apelido); $('e-titulo').value = r.title; salvarRascunho(r);
    b.disabled = true; b.textContent = 'Publicando';
    try {
      if (novoNome) await gravarPartida({});
      const d = db.doc('games/' + eu), corpo = (await d.get()).data() || {}, itens = corpo.items || [], velho = itens.find(g => g.id === r.id);
      const item = { id: r.id, title: r.title, desc: r.desc || '', controls: r.controls || '', from: r.from || '', nick: apelido, cover: temRede ? await capinha(r.cover).catch(() => r.cover) : r.cover, ...(so ? { so: true } : {}), ...(preco ? { preco } : {}), max: r.max, at: velho?.at || Date.now(), mod: Date.now(), ...(ctlValido(r.ctl) ? { ctl: ctlValido(r.ctl) } : {}) };
      const novo = { nick: apelido, items: [item, ...itens.filter(g => g.id !== r.id)] };
      if (!temRede && JSON.stringify(novo).length > 240000 || novo.items.length > 60) throw { cheio: true };
      await db.doc(`games/${eu}/code/${r.id}`).set({ code: r.code, ...(temRede && so ? { so: true } : {}) });
      await d.set(novo); estantes[eu] = novo; atualizarListas();
      r.pub = marcaDe(r); r.mod = item.mod; salvarRascunho(r);
      fechar(); recado(ja ? 'Jogo atualizado.' : so ? 'Pronto! Seus amigos já veem o jogo em Amigos.' : 'Publicado! Agora é só chamar a galera.'); location.hash = 'jogo-' + r.id;
    } catch (e) {
      b.disabled = false; b.textContent = 'Tentar de novo';
      if (e?.code === 'invalid_argument') podeGravar = false;
      $('d-erro').textContent = e?.grande ? 'Este jogo é grande demais para ficar online. Ele continua salvo neste aparelho.' : e?.cheio ? 'Sua estante está cheia. Apague um jogo antigo para publicar este.' : e?.code === 'quota_exceeded' ? 'O espaço da festa acabou. O dono da página precisa retirar alguns jogos.' : e?.code === 'invalid_argument' ? 'Sua conta não pode publicar aqui.' : 'Não deu para publicar agora. Seu jogo está salvo.';
    }
  });
  ligarPreco();
}

// ---------- navegação ----------
let vista = '';
function rotear() {
  const h = location.hash.slice(1), [, id = null, codigoSala = ''] = h.match(/^jogo-([^.]+)(?:\.([A-Z]{4}))?$/) || [];
  const antes = vista, convite = h.match(/^amigo-([0-9a-f]{64})$/)?.[1];
  if (convite) { convitePedido = convite; abrirConvite.ate = Date.now() + 12000; setTimeout(abrirConvite, 12100); }
  vista = id ? 'jogo' : h === 'estudio' ? 'estudio' : h === 'meus-jogos' ? 'meus' : h === 'amigos' || convite ? 'amigos' : 'inicio';
  if ($('dlg-desenho').open) $('dlg-desenho').close();
  if ($('dlg').open) fechar();
  if (antes === 'estudio' && vista !== 'estudio' && atual) { salvarJa(); palcoE?.fim(); palcoE = null; montarEstudio.feito = null; if (pedindo) pedindo.abort(); }
  sairDaSala(false); if (antes === 'jogo') guardarOuro();
  if (palcoJogo) { palcoJogo.fim(); palcoJogo = null; } jogo = null;
  for (const v of ['inicio', 'meus', 'amigos', 'jogo', 'estudio']) $('v-' + v).hidden = v !== vista;
  document.querySelectorAll('[data-nav]').forEach(a => { if (a.dataset.nav === (vista === 'meus' ? 'meus-jogos' : vista)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (vista !== 'jogo') salaPedida = ''; else if (codigoSala) salaPedida = codigoSala;
  marcarOnde('');
  if (vista === 'jogo') abrirJogo(id);
  if (vista === 'estudio') montarEstudio();
  atualizarListas(); buscarOnde(); abrirConvite();
  scrollTo(0, 0);
}
addEventListener('hashchange', rotear);
$('btn-novo').onclick = escolherComo;
$('btn-montar').onclick = () => abrirMontar();
// No site o Claude não responde direto; o caminho sem conta vem primeiro.
if (!noClaude) { $('btn-montar').classList.add('cheio'); $('f-ideia').querySelector('button:not([type])').classList.remove('cheio'); }
$('btn-programar').onclick = () => abrirNovo(MODELO, 'codigo');
$('f-ideia').onsubmit = e => {
  e.preventDefault(); const t = $('ideia').value.trim();
  if (!t) { $('ideia').focus(); return recado('Conte primeiro como é o jogo.'); }
  abrirNovo(); $('ideia').value = ''; guardar('ideia', '');
  // O estúdio monta no hashchange; o pedido sai logo depois.
  addEventListener('hashchange', () => pedir(t), { once: true });
};
$('ideia').value = lembrar('ideia', ''); $('ideia').oninput = () => guardar('ideia', $('ideia').value);

// Bandeirinhas do topo.
{
  const cores = ['#ffd23f', '#ff8fb1', '#ffffff', '#1f3fd6', '#38b765', '#ff8a1f'], n = 26, l = 1300;
  const fio = (y0, queda, dx, k) => {
    const y = x => y0 + Math.sin((x + dx) / l * Math.PI * 3) ** 2 * queda;
    let p = '', f = '';
    for (let x = -20; x <= l + 20; x += 20) p += (p ? 'L' : 'M') + x + ' ' + y(x).toFixed(1);
    for (let i = 0; i < n; i++) { const a = i * l / n + 6, b = a + 34, t = y(a), u = y(b); f += `<path d="M${a} ${t}L${b} ${u}V${u + 42}L${a + 17} ${(t + u) / 2 + 30}L${a} ${t + 42}Z" fill="${cores[(i * 5 + k) % 6]}"/>`; }
    return f + `<path d="${p}" fill="none" stroke="#fff" stroke-width="2"/>`;
  };
  $('varal').innerHTML = `<svg viewBox="0 0 ${l} 112" preserveAspectRatio="xMidYMin slice">${fio(-14, 14, 200, 2)}${fio(26, 34, 0, 0)}</svg>`;
}
rotear();
conectar().finally(() => { conectando = conectando && !!db; desenharAmigos(); });
window.gamepartyPronto = true; // index.html confere
}
