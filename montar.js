// Montar um jogo sem programar nem usar IA: cada escolha vira um pedaço do código, que a pessoa ainda pode mudar no estúdio.
const PECAS = {
  heroi: {
    gato: ['Gato', ['LL......LL', 'LRL....LRL', 'LLLLLLLLLL', 'LLPLLLLPLL', 'LLPLLLLPLL', 'LLLLRRLLLL', 'BLLPLLPLLB', '.LLLPPLLL.', '.LLLLLLLL.', '.LL....LL.']],
    robo: ['Robô', ['....VV....', '....KK....', '.KKKKKKKK.', '.KCCKKCCK.', '.KCPKKCPK.', '.KKKKKKKK.', 'ZKPBPBPBKZ', 'Z.KKKKKK.Z', '..KZZZZK..', '..KK..KK..']],
    sapo: ['Sapo', ['.GG....GG.', 'GBBG..GBBG', 'GBPG..GBPG', 'GGGGGGGGGG', 'GGGGGGGGGG', 'GPGGGGGGPG', 'GGPPPPPPGG', '.GGAAAAGG.', 'GGGAAAAGGG', 'GG.G..G.GG']],
    crianca: ['Criança', ['...VVVV...', '..VVVVVV..', '..MNNNNM..', '..NPNNPN..', '..NNNNNN..', '...NVVN...', '..ZZZZZZ..', '.NZZZZZZN.', '..ZZ..ZZ..', '..MM..MM..']],
    dino: ['Dinossauro', ['...XXXXXX.', '...XPXXXX.', '...XXXXXX.', '...XXXBBB.', 'X..XXXX...', 'XX.XXXAAX.', 'XXXXXAAA..', '.XXXXAAA..', '..XXXXX...', '..XX.XX...']],
    astro: ['Astronauta', ['..KKKKKK..', '.KBCCCCBK.', '.KCPCCPCK.', '.KCCCCCCK.', '.KBCCCCBK.', '..KKKKKK..', '.KBVBBZBK.', 'KKBBBBBBKK', '..KBBBBK..', '..KK..KK..']]
  },
  item: {
    estrela: ['Estrelas', ['...AA...', '...AA...', 'AAAAAAAA', '.AAAAAA.', '..AAAA..', '.AAAAAA.', '.AA..AA.', '.A....A.']],
    moeda: ['Moedas', ['..LLLL..', '.LAAAAL.', 'LAABBAAL', 'LAABLAAL', 'LAABLAAL', 'LAALLAAL', '.LAAAAL.', '..LLLL..']],
    cereja: ['Cerejas', ['....GG..', '...G.G..', '..G...G.', '.VV..VV.', 'VVBVVVBV', 'VVVVVVVV', '.VV..VV.', '........']],
    coracao: ['Corações', ['.VV..VV.', 'VBVVVVVV', 'VBVVVVVV', 'VVVVVVVV', '.VVVVVV.', '..VVVV..', '...VV...', '........']],
    peixe: ['Peixes', ['........', '.ZZZZ..Z', 'ZZZZZZZZ', 'ZBZZCZZZ', 'ZZZZZZZZ', '.ZZZZ..Z', '........', '........']],
    diamante: ['Diamantes', ['.CCCCCC.', 'CBBCCCCC', 'CCCCCCCC', '.CBCCCC.', '..CCCC..', '...CC...', '........', '........']]
  },
  inimigo: {
    fantasma: ['Fantasmas', ['..KKKK..', '.KBBBBK.', 'KPPBBPPK', 'KPPBBPPK', 'KBBBBBBK', 'KBBPPBBK', 'KBBBBBBK', 'K.KK.KK.']],
    gosma: ['Gosmas', ['........', '..XXXX..', '.XXXXXX.', 'XBPXXBPX', 'XXXXXXXX', 'XXPPPPXX', 'XXXXXXXX', 'XXXXXXXX']],
    cacto: ['Cactos', ['...GG...', 'G..GG...', 'G.PGGP.G', 'GGGGG..G', '...GGGGG', '..GPPG..', '...GG...', '...GG...']],
    abelha: ['Abelhas', ['..CC.CC.', '..CCCCC.', '.AAPAAP.', 'APAPAAPA', 'AAAPAAPP', 'AAAPAAPA', '.AAPAAP.', '........']],
    monstro: ['Monstros', ['V......V', 'VV.VV.VV', '.VVVVVV.', 'VBBVVBBV', 'VBPVVPBV', 'VVVVVVVV', 'VBPBPBPV', '.VV..VV.']],
    robomau: ['Robôs maus', ['K..VV..K', '.KKKKKK.', '.KVKKVK.', '.KKKKKK.', '.KPPPPK.', 'KKKKKKKK', 'K.KKKK.K', '..K..K..']]
  },
  // céu, lua ou sol, morros de longe e de perto, chão, estrelas, e o enfeite que se repete
  cena: {
    floresta: ['Floresta', { ceu: '#bfe8f7', astro: '#fff2a8', longe: '#9fd8a4', perto: '#5fae6b', chao: '#7a4526', grama: '#3f8f4e', noite: false }, "retangulo(x - 6, 270, 12, 64, '#7a4526'); circulo(x, 250, 34, '#3f8f4e'); circulo(x - 20, 268, 22, '#4fa05c'); circulo(x + 20, 268, 22, '#4fa05c');"],
    espaco: ['Espaço', { ceu: '#1b1740', astro: '#ff8a5c', longe: '#2f2a63', perto: '#453d86', chao: '#6a62a8', grama: '#8d85cc', noite: true }, "circulo(x, 240, 16, '#7ad3f0'); linha(x - 28, 246, x + 28, 234, '#ffe3a8', 4);"],
    praia: ['Praia', { ceu: '#9fe3f5', astro: '#ffd23f', longe: '#4fb8dc', perto: '#2f97c4', chao: '#e8c27a', grama: '#f7dfa3', noite: false }, "linha(x, 334, x + 14, 236, '#8a5a34', 10); for (const d of [-40, -18, 18, 40]) linha(x + 14, 236, x + 14 + d, 236 + Math.abs(d) * 0.7 - 12, '#3f8f4e', 9);"],
    cidade: ['Cidade à noite', { ceu: '#2b2350', astro: '#ffe3a8', longe: '#3d3270', perto: '#52438f', chao: '#2a2438', grama: '#b9b0d9', noite: true }, "retangulo(x - 30, 190, 60, 144, '#3a2f66'); for (let j = 0; j < 8; j++) retangulo(x - 20 + (j % 2) * 24, 204 + Math.floor(j / 2) * 30, 14, 16, j % 3 ? '#ffd23f' : '#524680');"],
    doce: ['Terra dos doces', { ceu: '#ffd9ec', astro: '#ffffff', longe: '#ffb3d4', perto: '#f58ab8', chao: '#8a4b3a', grama: '#fff3f8', noite: false }, "linha(x, 334, x, 262, '#ffffff', 7); circulo(x, 246, 26, '#c22c6b'); circulo(x, 246, 17, '#ffd23f'); circulo(x, 246, 8, '#c22c6b');"],
    neve: ['Neve', { ceu: '#d3e6f5', astro: '#ffffff', longe: '#aecbe2', perto: '#8fb3d1', chao: '#7f9fbd', grama: '#ffffff', noite: false }, "retangulo(x - 5, 308, 10, 26, '#6b4a33'); poligono([[x - 34, 312], [x, 250], [x + 34, 312]], '#2f7a5c'); poligono([[x - 26, 276], [x, 222], [x + 26, 276]], '#3b8f6d'); poligono([[x - 11, 244], [x, 222], [x + 11, 244]], '#ffffff');"]
  },
  dificuldade: { facil: ['Fácil', 0.8, 5], medio: ['Média', 1, 3], dificil: ['Difícil', 1.3, 2] }
};

const BASE_MONTADA = `
let vidas, protegido, relogio;

// O fundo: "andou" é o quanto o cenário já passou.
function cenario(andou) {
  limpar(CENA.ceu);
  if (CENA.noite) for (let i = 0; i < 50; i++) circulo((i * 0.618 % 1) * LARGURA, (i * i * 0.137 % 1) * 260, 1 + i % 3 * 0.5, 'rgba(255,255,255,.7)');
  circulo(LARGURA * 0.8, 76, 34, CENA.astro);
  for (let i = -1; i * 220 < LARGURA + 440; i++) circulo(i * 220 - andou * 0.15 % 220, 380, 150, CENA.longe);
  for (let i = -1; i * 170 < LARGURA + 340; i++) circulo(i * 170 - andou * 0.35 % 170, 420, 130, CENA.perto);
  for (let i = -1; i * 230 < LARGURA + 460; i++) enfeite(i * 230 + 90 - andou * 0.6 % 230);
  retangulo(0, CHAO, LARGURA, 400 - CHAO, CENA.chao);
  retangulo(0, CHAO, LARGURA, 10, CENA.grama);
}

function painel() {
  retangulo(12, 10, 128, 34, 'rgba(29,26,38,.75)', 10);
  texto('Pontos ' + pontos(), 24, 28, 18, '#ffffff');
  for (let i = 0; i < vidas; i++) pixel(VIDA, LARGURA - 34 - i * 28, 14, 3);
}

// Quem está na mesma sala aparece meio transparente.
function outrosJogadores(dx, dy) {
  for (const o of jogadores()) {
    if (!o.jogando || !Number.isFinite(o.dados.x) || !Number.isFinite(o.dados.y)) continue;
    ctx.globalAlpha = 0.5;
    pixel(HEROI, o.dados.x + (dx || 0), o.dados.y + (dy || 0), 4);
    ctx.globalAlpha = 1;
    texto(o.nome, o.dados.x + 20 + (dx || 0), o.dados.y - 10 + (dy || 0), 13, o.cor, 'centro');
  }
}

function desenharHeroi(x, y, tam, virado) {
  if (protegido > 0 && Math.floor(relogio * 12) % 2) return;
  pixel(HEROI, x, y, tam, virado);
}

function machucar(x, y) {
  if (protegido > 0) return;
  vidas--; protegido = 1.5;
  som('batida'); tremer(12); faiscas(x, y, '#e8402a', 16);
  if (vidas <= 0) fimDeJogo(false);
}

function pegar(x, y, quanto) {
  pontuar(quanto); som('moeda'); faiscas(x, y, '#ffd23f', 10);
}
`;

const TIPOS_DE_JOGO = {
corrida: ['Corrida', 'Corra e pule os inimigos', 'Espaço, seta para cima, botão de ação ou toque para pular. Dá para pular duas vezes.', `
let heroi, inimigos, itens, velocidade, andou, faltaInimigo, faltaItem;

function iniciar() {
  vidas = VIDAS; protegido = 0; relogio = 0;
  heroi = { x: 90, y: CHAO - 40, l: 40, a: 40, vy: 0, pulos: 0 };
  inimigos = []; itens = []; velocidade = 230 * RITMO; andou = 0; faltaInimigo = 500; faltaItem = 260;
}

function atualizar(dt) {
  relogio += dt; protegido -= dt;
  velocidade += 5 * RITMO * dt;
  const passo = velocidade * dt;
  andou += passo;

  if ((apertou('acao') || apertou('cima') || toque.apertou) && heroi.pulos < 2) { heroi.vy = -560; heroi.pulos++; som('pulo'); }
  heroi.vy += 1500 * dt; heroi.y += heroi.vy * dt;
  if (heroi.y >= CHAO - 40) { heroi.y = CHAO - 40; heroi.vy = 0; heroi.pulos = 0; }

  faltaInimigo -= passo;
  if (faltaInimigo <= 0) { inimigos.push({ x: LARGURA + 40, y: CHAO - 40, l: 40, a: 40 }); faltaInimigo = aleatorio(330, 620) + velocidade * 0.25; }
  faltaItem -= passo;
  if (faltaItem <= 0) { itens.push({ x: LARGURA + 40, y: CHAO - sortear([40, 110, 160]), l: 24, a: 24 }); faltaItem = aleatorio(150, 380); }

  for (const i of inimigos) {
    i.x -= passo;
    if (colide({ x: heroi.x + 7, y: heroi.y + 7, l: 26, a: 30 }, { x: i.x + 7, y: i.y + 8, l: 26, a: 32 })) machucar(heroi.x + 20, heroi.y + 20);
    if (!i.passou && i.x < heroi.x - 40) { i.passou = true; pontuar(1); }
  }
  for (const i of itens) { i.x -= passo; if (colide(heroi, i)) { i.pego = true; pegar(i.x + 12, i.y + 12, 3); } }
  inimigos = inimigos.filter(i => i.x > -60);
  itens = itens.filter(i => i.x > -60 && !i.pego);
  compartilhar({ x: heroi.x, y: heroi.y });
}

function desenhar() {
  cenario(andou);
  for (const i of itens) pixel(ITEM, i.x, i.y + Math.sin(relogio * 5 + i.x * 0.01) * 4, 3);
  for (const i of inimigos) pixel(INIMIGO, i.x, i.y, 5);
  outrosJogadores();
  const noChao = heroi.y >= CHAO - 40;
  desenharHeroi(heroi.x, heroi.y - (noChao ? Math.abs(Math.sin(relogio * 14)) * 4 : 0), 4);
  painel();
}
`],
chuva: ['Chuva', 'Pegue o que cai e fuja do resto', 'Setas, joystick ou o dedo na tela para andar.', `
let heroi, coisas, falta, nivel;

function iniciar() {
  vidas = VIDAS; protegido = 0; relogio = 0;
  heroi = { x: LARGURA / 2 - 25, y: CHAO - 50, l: 50, a: 50, virado: false };
  coisas = []; falta = 0.4; nivel = 0;
}

function atualizar(dt) {
  relogio += dt; protegido -= dt; nivel += dt * 0.03 * RITMO;
  let lado = (tecla('direita') ? 1 : 0) - (tecla('esquerda') ? 1 : 0);
  if (!lado && toque.ativo && Math.abs(toque.x - heroi.x - 25) > 8) lado = Math.sign(toque.x - heroi.x - 25);
  if (lado) heroi.virado = lado < 0;
  heroi.x = limitar(heroi.x + lado * 420 * dt, 0, LARGURA - 50);

  falta -= dt;
  if (falta <= 0) {
    const mau = Math.random() < Math.min(0.6, 0.3 + nivel * 0.1);
    const t = mau ? 40 : 32;
    coisas.push({ x: aleatorio(10, LARGURA - 50), y: -40, l: t, a: t, mau, v: aleatorio(120, 190) * RITMO * (1 + nivel * 0.35) });
    falta = Math.max(0.22, 0.85 / RITMO - nivel * 0.12);
  }
  for (const c of coisas) {
    c.y += c.v * dt;
    if (!colide({ x: heroi.x + 6, y: heroi.y + 6, l: 38, a: 44 }, { x: c.x + 5, y: c.y + 5, l: c.l - 10, a: c.a - 10 })) continue;
    c.pego = true;
    if (c.mau) machucar(heroi.x + 25, heroi.y + 20); else pegar(c.x + 16, c.y + 16, 1);
  }
  coisas = coisas.filter(c => c.y < CHAO - 10 && !c.pego);
  compartilhar({ x: heroi.x, y: heroi.y + 10 });
}

function desenhar() {
  cenario(0);
  for (const c of coisas) pixel(c.mau ? INIMIGO : ITEM, c.x, c.y, c.l / 8);
  outrosJogadores();
  desenharHeroi(heroi.x, heroi.y, 5, heroi.virado);
  painel();
}
`],
labirinto: ['Labirinto', 'Pegue tudo sem ser pego', 'Setas, joystick ou segure o dedo na direção para onde quer ir.', `
const C = 40, LINHAS = 9, ALTO = 40;
let mapa, colunas, margem, heroi, inimigos, itens, fase;

const livre = (c, l) => l >= 0 && l < LINHAS && c >= 0 && c < colunas && !mapa[l][c];
const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function iniciar() {
  vidas = VIDAS; protegido = 0; relogio = 0; fase = 1;
  montarFase();
}

function montarFase() {
  colunas = Math.floor(LARGURA / C); if (colunas % 2 === 0) colunas--;
  margem = (LARGURA - colunas * C) / 2;
  mapa = Array.from({ length: LINHAS }, () => Array(colunas).fill(true));
  // Cava os corredores a partir do canto, sem deixar nenhum lugar fechado.
  const pilha = [[1, 1]]; mapa[1][1] = false;
  while (pilha.length) {
    const [c, l] = pilha[pilha.length - 1];
    const op = LADOS.filter(([x, y]) => { const a = c + x * 2, b = l + y * 2; return a > 0 && a < colunas - 1 && b > 0 && b < LINHAS - 1 && mapa[b][a]; });
    if (!op.length) { pilha.pop(); continue; }
    const [x, y] = sortear(op);
    mapa[l + y][c + x] = false; mapa[l + y * 2][c + x * 2] = false;
    pilha.push([c + x * 2, l + y * 2]);
  }
  // Abre algumas paredes a mais, para dar para fugir.
  for (let i = 0; i < colunas; i++) {
    const c = inteiro(1, colunas - 2), l = inteiro(1, LINHAS - 2);
    if (mapa[l][c] && (c % 2 !== l % 2)) mapa[l][c] = false;
  }
  const vagas = [];
  for (let l = 1; l < LINHAS; l++) for (let c = 1; c < colunas; c++) if (livre(c, l) && c + l > 5) vagas.push([c, l]);
  const tirar = () => vagas.splice(inteiro(0, vagas.length - 1), 1)[0];
  const novo = (c, l, v) => ({ c, l, dc: c, dl: l, x: c * C, y: l * C, v, virado: false, ant: [0, 0] });
  heroi = novo(1, 1, 170);
  itens = Array.from({ length: 8 }, () => { const [c, l] = tirar(); return { c, l }; });
  inimigos = [];
  for (let i = 0; i < Math.min(6, 1 + Math.round(RITMO * 1.2) + Math.floor(fase / 2)); i++) {
    const longe = vagas.filter(([c]) => c > colunas / 2), [c, l] = sortear(longe);
    inimigos.push(novo(c, l, Math.min(150, (70 + fase * 8) * RITMO)));
  }
}

// Anda até o centro da próxima casa. Devolve true quando chegou.
function andar(b, dt) {
  const ax = b.dc * C, ay = b.dl * C, d = Math.hypot(ax - b.x, ay - b.y), p = b.v * dt;
  if (d <= p) { b.x = ax; b.y = ay; b.c = b.dc; b.l = b.dl; return true; }
  b.x += (ax - b.x) / d * p; b.y += (ay - b.y) / d * p;
  return false;
}
function ir(b, [x, y]) {
  if (!livre(b.c + x, b.l + y)) return false;
  b.dc = b.c + x; b.dl = b.l + y; b.ant = [x, y]; if (x) b.virado = x < 0;
  return true;
}

function atualizar(dt) {
  relogio += dt; protegido -= dt;
  const quer = [];
  if (tecla('direita')) quer.push([1, 0]);
  if (tecla('esquerda')) quer.push([-1, 0]);
  if (tecla('baixo')) quer.push([0, 1]);
  if (tecla('cima')) quer.push([0, -1]);
  if (!quer.length && toque.ativo) {
    const x = toque.x - margem - heroi.x - C / 2, y = toque.y - ALTO - heroi.y - C / 2;
    const h = [Math.sign(x), 0], v = [0, Math.sign(y)];
    if (Math.hypot(x, y) > 16) quer.push(...(Math.abs(x) > Math.abs(y) ? [h, v] : [v, h]));
  }
  if (andar(heroi, dt)) {
    // Com duas direções apertadas, prefere virar a seguir reto.
    quer.sort((a, b) => (a[0] === heroi.ant[0] && a[1] === heroi.ant[1]) - (b[0] === heroi.ant[0] && b[1] === heroi.ant[1]));
    quer.filter(q => q[0] || q[1]).some(q => ir(heroi, q));
  }
  for (const i of inimigos) {
    if (andar(i, dt)) {
      let op = LADOS.filter(([x, y]) => livre(i.c + x, i.l + y));
      const semVoltar = op.filter(([x, y]) => x !== -i.ant[0] || y !== -i.ant[1]);
      if (semVoltar.length) op = semVoltar;
      if (Math.random() < 0.28 * RITMO) op.sort((a, b) => Math.hypot(i.c + a[0] - heroi.c, i.l + a[1] - heroi.l) - Math.hypot(i.c + b[0] - heroi.c, i.l + b[1] - heroi.l));
      else op = [sortear(op)];
      ir(i, op[0]);
    }
    if (Math.hypot(i.x - heroi.x, i.y - heroi.y) < 26) machucar(margem + heroi.x + 20, ALTO + heroi.y + 20);
  }
  itens = itens.filter(i => {
    if (Math.hypot(i.c * C - heroi.x, i.l * C - heroi.y) > 22) return true;
    pegar(margem + i.c * C + 20, ALTO + i.l * C + 20, 2); return false;
  });
  if (!itens.length) { fase++; pontuar(10); som('vitoria'); montarFase(); protegido = 1.5; }
}

function desenhar() {
  limpar(CENA.ceu);
  retangulo(margem, ALTO, colunas * C, LINHAS * C, CENA.noite ? '#120f2b' : CENA.grama);
  for (let l = 0; l < LINHAS; l++) for (let c = 0; c < colunas; c++) if (mapa[l][c]) {
    const x = margem + c * C, y = ALTO + l * C;
    retangulo(x, y, C, C, CENA.chao);
    retangulo(x + 2, y + 2, C - 4, C - 10, CENA.perto, 6);
  }
  for (const i of itens) pixel(ITEM, margem + i.c * C + 8, ALTO + i.l * C + 8 + Math.sin(relogio * 5 + i.c) * 2, 3);
  for (const i of inimigos) pixel(INIMIGO, margem + i.x + 4, ALTO + i.y + 4, 4, i.virado);
  desenharHeroi(margem + heroi.x + 5, ALTO + heroi.y + 5, 3, heroi.virado);
  painel();
  texto('Fase ' + fase, LARGURA / 2, 24, 20, CENA.noite ? '#ffffff' : '#1d1a26', 'centro');
}
`],
tiro: ['Defesa', 'Atire antes que cheguem', 'Setas, joystick ou dedo para andar; segure Espaço, o botão de ação ou o dedo na tela para atirar.', `
let heroi, tiros, inimigos, itens, falta, recarga, nivel;

function iniciar() {
  vidas = VIDAS; protegido = 0; relogio = 0;
  heroi = { x: LARGURA / 2 - 20, y: CHAO - 40, l: 40, a: 40 };
  tiros = []; inimigos = []; itens = []; falta = 0.6; recarga = 0; nivel = 0;
}

function atualizar(dt) {
  relogio += dt; protegido -= dt; recarga -= dt; nivel += dt * 0.03 * RITMO;
  let lado = (tecla('direita') ? 1 : 0) - (tecla('esquerda') ? 1 : 0);
  if (!lado && toque.ativo && Math.abs(toque.x - heroi.x - 20) > 8) lado = Math.sign(toque.x - heroi.x - 20);
  heroi.x = limitar(heroi.x + lado * 400 * dt, 0, LARGURA - 40);
  if ((tecla('acao') || toque.ativo) && recarga <= 0) {
    recarga = 0.28; tiros.push({ x: heroi.x + 16, y: heroi.y - 14, l: 8, a: 16 }); som('tiro');
  }
  falta -= dt;
  if (falta <= 0) {
    inimigos.push({ x: aleatorio(60, LARGURA - 100), y: -40, l: 40, a: 40, meio: 0, f: aleatorio(0, 6), v: aleatorio(45, 75) * RITMO * (1 + nivel * 0.4) });
    falta = Math.max(0.35, 1.3 / RITMO - nivel * 0.2);
  }
  for (const t of tiros) t.y -= 520 * dt;
  for (const i of inimigos) {
    i.y += i.v * dt; i.x = limitar(i.x + Math.sin(relogio * 2 + i.f) * 60 * dt, 0, LARGURA - 40);
    const t = tiros.find(t => !t.fim && colide(t, i));
    if (t) {
      t.fim = i.fim = true; pontuar(1); som('estouro'); faiscas(i.x + 20, i.y + 20, '#ff8a1f', 14);
      if (Math.random() < 0.3) itens.push({ x: i.x + 8, y: i.y + 8, l: 24, a: 24 });
    } else if (i.y > CHAO - 34 || colide({ x: heroi.x + 6, y: heroi.y + 6, l: 28, a: 34 }, i)) {
      i.fim = true; protegido = Math.min(protegido, 0); machucar(i.x + 20, i.y + 20); protegido = 0.4;
    }
  }
  for (const i of itens) { i.y = Math.min(CHAO - 24, i.y + 150 * dt); i.t = (i.t || 0) + dt; if (colide(heroi, i)) { i.fim = true; pegar(i.x + 12, i.y + 12, 3); } }
  tiros = tiros.filter(t => !t.fim && t.y > -20);
  inimigos = inimigos.filter(i => !i.fim);
  itens = itens.filter(i => !i.fim && i.t < 6);
  compartilhar({ x: heroi.x, y: heroi.y });
}

function desenhar() {
  cenario(0);
  for (const t of tiros) { retangulo(t.x, t.y, t.l, t.a, '#e8402a', 4); retangulo(t.x + 2, t.y + 2, 4, 8, '#ffd23f', 2); }
  for (const i of itens) pixel(ITEM, i.x, i.y, 3);
  for (const i of inimigos) pixel(INIMIGO, i.x, i.y, 5);
  outrosJogadores();
  desenharHeroi(heroi.x, heroi.y, 4);
  painel();
}
`],
subida: ['Subida', 'Pule cada vez mais alto', 'Setas, joystick ou o dedo na tela para ir para os lados. O pulo é sozinho.', `
let heroi, degraus, itens, inimigos, camera, proximo, ultimoX, recorde;

function iniciar() {
  vidas = VIDAS; protegido = 0; relogio = 0; camera = 0; recorde = 0;
  heroi = { x: LARGURA / 2 - 20, y: CHAO - 60, vy: -560, virado: false };
  degraus = [{ x: LARGURA / 2 - 160, y: CHAO, l: 320 }]; itens = []; inimigos = [];
  proximo = CHAO - 75; ultimoX = LARGURA / 2 - 45;
  criarDegraus();
}

function criarDegraus() {
  while (proximo > camera - 80) {
    const alto = (CHAO - proximo) / 1000, l = Math.max(56, 100 - alto * 8 * RITMO);
    // Cada degrau fica ao alcance do anterior.
    const x = limitar(ultimoX + aleatorio(-190, 190), 10, LARGURA - l - 10);
    degraus.push({ x, y: proximo, l, anda: alto > 0.8 && Math.random() < 0.25 * RITMO ? 50 : 0, x0: x });
    if (Math.random() < 0.45) itens.push({ x: x + l / 2 - 12, y: proximo - 34 });
    else if (alto > 0.4 && Math.random() < 0.18 * RITMO) inimigos.push({ x: limitar(x + sortear([-110, 110]), 0, LARGURA - 40), y: proximo - 50 });
    ultimoX = x; proximo -= Math.min(100, 70 + alto * 6);
  }
}

function atualizar(dt) {
  relogio += dt; protegido -= dt;
  let lado = (tecla('direita') ? 1 : 0) - (tecla('esquerda') ? 1 : 0);
  if (!lado && toque.ativo && Math.abs(toque.x - heroi.x - 20) > 10) lado = Math.sign(toque.x - heroi.x - 20);
  if (lado) heroi.virado = lado < 0;
  heroi.x = limitar(heroi.x + lado * 340 * dt, 0, LARGURA - 40);
  const antes = heroi.y;
  heroi.vy += 1150 * dt; heroi.y += heroi.vy * dt;
  for (const d of degraus) {
    if (d.anda) d.x = limitar(d.x0 + Math.sin(relogio * 1.5 + d.y) * d.anda, 0, LARGURA - d.l);
    if (heroi.vy > 0 && antes + 40 <= d.y + 1 && heroi.y + 40 >= d.y && heroi.x + 32 > d.x && heroi.x + 8 < d.x + d.l) { heroi.y = d.y - 40; heroi.vy = -560; som('pulo'); }
  }
  camera = Math.min(camera, heroi.y - 170);
  const altura = Math.floor(-camera / 50);
  if (altura > recorde) { pontuar(altura - recorde); recorde = altura; }
  criarDegraus();
  itens = itens.filter(i => {
    if (!colide({ x: heroi.x, y: heroi.y, l: 40, a: 40 }, { x: i.x, y: i.y, l: 24, a: 24 })) return i.y < camera + 440;
    pegar(i.x + 12, i.y - camera + 12, 3); return false;
  });
  for (const i of inimigos) if (colide({ x: heroi.x + 8, y: heroi.y + 8, l: 24, a: 26 }, { x: i.x + 6, y: i.y + 6, l: 28, a: 28 })) machucar(heroi.x + 20, heroi.y - camera + 20);
  inimigos = inimigos.filter(i => i.y < camera + 440);
  degraus = degraus.filter(d => d.y < camera + 440);
  if (heroi.y > camera + 420) {
    // Caiu: perde uma vida e volta no degrau mais baixo da tela.
    protegido = 0; machucar(heroi.x + 20, 380);
    const d = degraus.filter(d => d.y < camera + 370).sort((a, b) => b.y - a.y)[0];
    if (d) { heroi.x = d.x + d.l / 2 - 20; heroi.y = d.y - 42; heroi.vy = -560; }
  }
  compartilhar({ x: heroi.x, y: heroi.y });
}

function desenhar() {
  cenario(-camera * 0.2);
  retangulo(0, CHAO, LARGURA, 400 - CHAO, CENA.perto);
  for (const d of degraus) { retangulo(d.x, d.y - camera, d.l, 16, CENA.chao, 8); retangulo(d.x, d.y - camera, d.l, 7, CENA.grama, 4); }
  for (const i of itens) pixel(ITEM, i.x, i.y - camera + Math.sin(relogio * 5 + i.x) * 2, 3);
  for (const i of inimigos) pixel(INIMIGO, i.x, i.y - camera + Math.sin(relogio * 3 + i.x) * 5, 5);
  outrosJogadores(0, -camera);
  desenharHeroi(heroi.x, heroi.y - camera, 4, heroi.virado);
  painel();
}
`]
};

// Só aceita escolhas que existem; o que faltar fica com a primeira opção.
function escolhasValidas(o) {
  const e = { tipo: Object.hasOwn(TIPOS_DE_JOGO, o?.tipo) ? o.tipo : 'corrida' };
  // Desenhos da própria pessoa: só entram quadrados, num tamanho de folha que existe, e as letras das cores.
  e.arte = {};
  for (const p of ['heroi', 'item', 'inimigo']) { const l = o?.arte?.[p], n = l?.length; if (Array.isArray(l) && Object.hasOwn(FOLHAS, n) && l.every(s => typeof s === 'string' && s.length === n && /^[.PBVRLAGCZMNKX]+$/.test(s))) e.arte[p] = l; }
  for (const p in PECAS) e[p] = o?.[p] === 'meu' && e.arte[p] ? 'meu' : Object.hasOwn(PECAS[p], o?.[p]) ? o[p] : p === 'dificuldade' ? 'medio' : Object.keys(PECAS[p])[0];
  return e;
}
function montarJogo(o) {
  const e = escolhasValidas(o), [, desc, controls, regras] = TIPOS_DE_JOGO[e.tipo];
  const MEUS = { heroi: 'Meu herói', item: 'Prêmios', inimigo: 'Inimigos' };
  const p = n => e[n] === 'meu' ? [MEUS[n], e.arte[n]] : PECAS[n][e[n]], arte = l => '[\n  ' + l.map(x => "'" + x + "'").join(',\n  ') + '\n]';
  const [, ritmo, vidas] = p('dificuldade'), nome = p('heroi')[0];
  let code = `// tela larga
// Jogo montado no Gameparty, sem IA. Mude os números, as cores e os desenhos à vontade.
const RITMO = ${ritmo}; // mais alto, mais difícil
const VIDAS = ${vidas};
const CHAO = 334;
const CENA = ${JSON.stringify(p('cena')[1]).replace(/"(\w+)":/g, ' $1: ').replace(/"/g, "'").replace(/}$/, ' }')};

// Cada letra é uma cor: P preto, B branco, V vermelho, R rosa, L laranja, A amarelo, G verde,
// C céu, Z azul, M marrom, N pele, K cinza, X roxo. Ponto é vazio.
const HEROI = ${arte(p('heroi')[1])};
const ITEM = ${arte(p('item')[1])};
const INIMIGO = ${arte(p('inimigo')[1])};
const VIDA = ${arte(PECAS.item.coracao[1])};

function enfeite(x) {
  ${p('cena')[2]}
}
${BASE_MONTADA}${regras}`;
  // As peças prontas têm 10 quadradinhos (personagem) ou 8 (o resto); as desenhadas em outra folha ocupam o mesmo espaço.
  const lado = n => p(n)[1].length;
  if (lado('item') !== 8 || lado('inimigo') !== 8) code = code.replace('pixel(c.mau ? INIMIGO : ITEM, c.x, c.y, c.l / 8)', 'if (c.mau) pixel(INIMIGO, c.x, c.y, c.l / 8); else pixel(ITEM, c.x, c.y, c.l / 8)');
  for (const [n, base] of [['heroi', 10], ['item', 8], ['inimigo', 8]]) code = manterTamanho(code, n.toUpperCase(), base, lado(n)) || code;
  return { title: `${nome}: ${TIPOS_DE_JOGO[e.tipo][0].toLowerCase()}`, desc: `${desc}: ${nome.toLowerCase()}, ${p('item')[0].toLowerCase()} e ${p('inimigo')[0].toLowerCase()}.`, controls, code };
}
