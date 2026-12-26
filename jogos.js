// Modelo inicial para quem vai programar e os jogos da casa.
const MODELO = `// tela larga
// Um ponto de partida: mova o quadrado e pegue as moedas.
// Mude os números e aperte Rodar para ver o que acontece!

let jogador, moeda, tempo;

function iniciar() {
  jogador = { x: 300, y: 180, l: 36, a: 36 };
  moeda = { x: 100, y: 100, l: 20, a: 20 };
  tempo = 20;
}

function atualizar(dt) {
  const velocidade = 260;
  if (tecla('esquerda')) jogador.x -= velocidade * dt;
  if (tecla('direita')) jogador.x += velocidade * dt;
  if (tecla('cima')) jogador.y -= velocidade * dt;
  if (tecla('baixo')) jogador.y += velocidade * dt;
  jogador.x = limitar(jogador.x, 0, LARGURA - jogador.l);
  jogador.y = limitar(jogador.y, 0, ALTURA - jogador.a);

  if (colide(jogador, moeda)) {
    pontuar(1);
    som('moeda');
    faiscas(moeda.x + 10, moeda.y + 10, '#ffd23f');
    moeda.x = aleatorio(20, LARGURA - 40);
    moeda.y = aleatorio(60, ALTURA - 40);
  }

  // Em uma sala online, os outros veem onde você está.
  compartilhar({ x: jogador.x, y: jogador.y });

  tempo -= dt;
  if (tempo <= 0) fimDeJogo(true, 'Acabou o tempo!');
}

function desenhar() {
  limpar('#bfe6d8');
  circulo(moeda.x + 10, moeda.y + 10, 12, '#ffb300');
  circulo(moeda.x + 10, moeda.y + 10, 8, '#ffd23f');
  for (const o of jogadores()) {
    if (!o.jogando || o.dados.x === undefined) continue;
    retangulo(o.dados.x, o.dados.y, 36, 36, o.cor, 8);
    texto(o.nome, o.dados.x + 18, o.dados.y - 10, 14, '#1d1a26', 'centro');
  }
  retangulo(jogador.x, jogador.y, jogador.l, jogador.a, minhaCor(), 8);
  circulo(jogador.x + 11, jogador.y + 14, 4, '#fff');
  circulo(jogador.x + 25, jogador.y + 14, 4, '#fff');
  texto('Moedas: ' + pontos(), 16, 24, 20, '#1d1a26');
  texto(Math.ceil(tempo) + ' s', LARGURA - 16, 24, 20, '#1d1a26', 'direita');
}
`;

// "fora" é um jogo com página própria: "site" é o caminho dele aqui no repositório; "copia", o que vai junto na página do claude.ai;
// "claude", a página própria dele lá.
const JOGOS_DA_CASA = [
{ id: 'comila', title: 'Comila', desc: 'Macacos perdidos em uma floresta de bananas em 3D, e um gorila que não divide nada. Jogue com amigos ou treine com bots.', controls: 'No computador, WASD anda, o mouse gira a câmera e clique ataca. No celular, deite o aparelho: o lado esquerdo anda e o direito gira a câmera.', fora: { site: 'comila/index.html', copia: 'comila/index.html', claude: 'https://claude.ai/artifact/63pbVSDnnmH7Thm6z3ZMt4' } },
{ id: 'corrida', title: 'Corrida do balão', desc: 'O balãozinho fugiu da festa. Pule os cactos e pegue as estrelas.', controls: 'Espaço, seta para cima ou toque para pular. Dá para pular duas vezes.', code: `// tela larga
const CHAO = 330;
let j, cactos, estrelas, vel, prox, proxEstrela, tempo;

function iniciar() {
  j = { x: 90, y: CHAO - 44, l: 34, a: 44, vy: 0, pulos: 0 };
  cactos = []; estrelas = [];
  vel = 260; prox = 1.4; proxEstrela = 2; tempo = 0;
}

function atualizar(dt) {
  tempo += dt;
  vel += 7 * dt;

  if ((apertou('acao') || apertou('cima') || toque.apertou) && j.pulos < 2) {
    j.vy = j.pulos ? -440 : -540;
    j.pulos++;
    som('pulo');
    faiscas(j.x + 17, j.y + 44, '#ffffff', 6);
  }
  j.vy += 1400 * dt;
  j.y += j.vy * dt;
  if (j.y > CHAO - j.a) { j.y = CHAO - j.a; j.vy = 0; j.pulos = 0; }

  prox -= dt;
  if (prox <= 0) {
    const a = inteiro(34, 62);
    cactos.push({ x: LARGURA + 20, y: CHAO - a, l: 24, a: a });
    prox = aleatorio(0.9, 1.8) * 260 / vel + 0.35;
  }
  proxEstrela -= dt;
  if (proxEstrela <= 0) {
    estrelas.push({ x: LARGURA + 20, y: aleatorio(150, 270), l: 26, a: 26 });
    proxEstrela = aleatorio(1, 2.4);
  }

  for (const c of cactos) {
    c.x -= vel * dt;
    if (!c.passou && c.x < j.x) { c.passou = true; pontuar(1); }
    if (colide({ x: j.x + 6, y: j.y + 6, l: 22, a: 36 }, c)) {
      tremer(14); faiscas(j.x + 17, j.y + 20, '#e8402a', 30);
      som('estouro');
      fimDeJogo(false, 'Estourou!');
    }
  }
  for (const e of estrelas) {
    e.x -= vel * dt;
    if (colide(j, e)) { e.pega = true; pontuar(5); som('moeda'); faiscas(e.x + 13, e.y + 13); }
  }
  cactos = cactos.filter(c => c.x > -40);
  estrelas = estrelas.filter(e => e.x > -40 && !e.pega);
  compartilhar({ y: j.y });
}

function balao(x, y, cor, luz) {
  linha(x + 17, y + 36, x + 8 + Math.sin(tempo * 12) * 5, y + 58, '#ffffff', 2);
  circulo(x + 17, y + 18, 19, luz ? '#c22c1b' : cor);
  circulo(x + 18, y + 16, 17, cor);
  circulo(x + 24, y + 9, 4, luz || 'rgba(255,255,255,.6)');
  circulo(x + 17, y + 18, 3, '#1d1a26');
  circulo(x + 28, y + 18, 3, '#1d1a26');
}

function estrela(x, y, r, cor) {
  const p = [];
  for (let i = 0; i < 10; i++) {
    const g = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? r * 0.45 : r;
    p.push([x + Math.cos(g) * d, y + Math.sin(g) * d]);
  }
  poligono(p, cor);
}

function desenhar() {
  limpar('#ffb487');
  circulo(LARGURA - 140, 170, 70, '#ffe3b8');
  for (let i = -1; i * 220 < LARGURA + 220; i++) {
    const x = i * 220 - (tempo * 30) % 220;
    poligono([[x, CHAO], [x + 60, 230], [x + 150, 220], [x + 230, CHAO]], '#e98a6c');
  }
  for (let i = -1; i * 160 < LARGURA + 160; i++) {
    const x = i * 160 - (tempo * 70) % 160;
    poligono([[x, CHAO], [x + 80, 282], [x + 170, CHAO]], '#cf6350');
  }
  retangulo(0, CHAO, LARGURA, 80, '#8d3a3f');
  for (let i = 0; i * 54 < LARGURA + 108; i++) retangulo((i * 54 - tempo * vel % 54), CHAO + 18, 26, 5, '#a9504e', 2);

  for (const c of cactos) {
    retangulo(c.x + 5, c.y, 14, c.a, '#1f7a52', 7);
    retangulo(c.x - 3, c.y + 12, 8, 16, '#1f7a52', 4);
    retangulo(c.x + 19, c.y + 8, 8, 16, '#1f7a52', 4);
    retangulo(c.x + 8, c.y + 4, 3, c.a - 6, '#46a877', 2);
  }
  for (const e of estrelas) {
    estrela(e.x + 13, e.y + 13 + Math.sin(tempo * 5 + e.x / 60) * 4, 15, '#fff2a8');
  }

  // Os outros da sala correm um pouco atrás de você, na mesma pista.
  let atras = 0;
  for (const o of jogadores()) {
    if (!o.jogando || o.dados.y === undefined) continue;
    const x = j.x - 24 - (atras++ % 3) * 20;
    ctx.globalAlpha = 0.6;
    balao(x, o.dados.y, o.cor);
    ctx.globalAlpha = 1;
    texto(o.nome, x + 17, o.dados.y - 14, 13, '#7a2a2c', 'centro');
  }
  if (naSala()) balao(j.x, j.y, minhaCor());
  else balao(j.x, j.y, '#f0503a', '#ffb3a4');
  texto(pontos(), 20, 32, 32, '#7a2a2c');
}
` },
{ id: 'cobrinha', title: 'Cobrinha do brigadeiro', desc: 'Coma os brigadeiros, cresça e não morda o próprio rabo.', controls: 'Setas ou WASD. No celular, use os botões ou toque no lado para onde quer ir. Em sala, não encoste nas outras cobrinhas.', code: `// tela larga
const T = 32, LINS = 12, TOPO = 16, SAIDAS = [6, 3, 9, 1, 11, 5, 8, 0];
let COLS, cobra, dir, fila, doce, relogio, doces, comidos;

function iniciar() {
  COLS = Math.floor(LARGURA / T);
  const y = SAIDAS[meuNumero() % 8];
  cobra = [{ x: 6, y }, { x: 5, y }, { x: 4, y }];
  // Na sala todos disputam os mesmos brigadeiros, nesta ordem.
  doces = []; comidos = 0;
  if (naSala()) for (let i = 0; i < 300; i++) doces.push({ x: inteiro(i ? 0 : 10, COLS - 1), y: inteiro(0, LINS - 1) });
  dir = { x: 1, y: 0 };
  fila = [];
  relogio = 0;
  novoDoce();
}

function novoDoce() {
  if (naSala()) { doce = doces[comidos % 300]; return; }
  do { doce = { x: inteiro(0, COLS - 1), y: inteiro(0, LINS - 1) }; }
  while (cobra.some(p => p.x === doce.x && p.y === doce.y));
}

// O corpo viaja como um texto curto: duas letras por pedaço.
const escrever = c => c.map(p => String.fromCharCode(48 + p.x, 48 + p.y)).join('');
function ler(t) {
  const c = [];
  for (let i = 0; i + 1 < String(t || '').length; i += 2) c.push({ x: t.charCodeAt(i) - 48, y: t.charCodeAt(i + 1) - 48 });
  return c;
}

function virar(x, y) {
  const d = fila[fila.length - 1] || dir;
  if (fila.length < 2 && (d.x !== -x || d.y !== -y) && (d.x !== x || d.y !== y)) fila.push({ x, y });
}

function atualizar(dt) {
  if (apertou('esquerda')) virar(-1, 0);
  if (apertou('direita')) virar(1, 0);
  if (apertou('cima')) virar(0, -1);
  if (apertou('baixo')) virar(0, 1);
  if (toque.apertou) {
    const dx = toque.x - (cobra[0].x + 0.5) * T, dy = toque.y - TOPO - (cobra[0].y + 0.5) * T;
    if (dir.x) virar(0, dy > 0 ? 1 : -1); else virar(dx > 0 ? 1 : -1, 0);
  }

  const outras = jogadores().filter(o => o.jogando);
  for (const o of outras) if (o.dados.comidos > comidos) { comidos = o.dados.comidos; novoDoce(); }
  compartilhar({ corpo: escrever(cobra), comidos });

  relogio += dt;
  const passo = Math.max(0.07, 0.15 - cobra.length * 0.002);
  if (relogio < passo) return;
  relogio = 0;
  if (fila.length) dir = fila.shift();

  const c = { x: cobra[0].x + dir.x, y: cobra[0].y + dir.y };
  const comeu = c.x === doce.x && c.y === doce.y;
  const corpo = comeu ? cobra : cobra.slice(0, -1);
  if (c.x < 0 || c.y < 0 || c.x >= COLS || c.y >= LINS || corpo.some(p => p.x === c.x && p.y === c.y)
    || outras.some(o => ler(o.dados.corpo).some(p => p.x === c.x && p.y === c.y))) {
    tremer(10);
    return fimDeJogo(false, 'Ai, que mordida!');
  }
  cobra.unshift(c);
  if (comeu) {
    pontuar(1); som('moeda');
    faiscas((c.x + 0.5) * T, TOPO + (c.y + 0.5) * T, '#7a4526', 14);
    comidos++; novoDoce();
  } else cobra.pop();
}

function desenhar() {
  limpar('#ffc9d6');
  for (let y = 0; y < LINS; y++) for (let x = 0; x < COLS; x++)
    if ((x + y) % 2) retangulo(x * T, TOPO + y * T, T, T, '#ffbccc');

  const dx = (doce.x + 0.5) * T, dy = TOPO + (doce.y + 0.5) * T;
  poligono([[dx - 14, dy + 2], [dx + 14, dy + 2], [dx + 10, dy + 15], [dx - 10, dy + 15]], '#ffffff');
  circulo(dx, dy - 1, 12, '#5a2f18');
  for (const p of [[-5, -5], [3, -7], [6, 0], [-1, 1], [-7, 1]]) retangulo(dx + p[0], dy + p[1], 4, 2, '#c98a55');

  for (const o of jogadores()) {
    const c = ler(o.dados.corpo);
    if (!o.jogando || c.length < 2) continue;
    desenharCobra(c, { x: c[0].x - c[1].x, y: c[0].y - c[1].y }, o.cor, 'rgba(255,255,255,.5)');
    texto(o.nome, (c[0].x + 0.5) * T, TOPO + c[0].y * T - 8, 13, '#7a2440', 'centro');
  }
  desenharCobra(cobra, dir, naSala() ? minhaCor() : '#1f7a52', naSala() ? 'rgba(255,255,255,.5)' : '#8fd694');
  texto(pontos(), LARGURA - 16, 30, 30, '#b8385f', 'direita');
}

function desenharCobra(corpo, dir, cor, clara) {
  for (let i = corpo.length - 1; i >= 0; i--) {
    const x = (corpo[i].x + 0.5) * T, y = TOPO + (corpo[i].y + 0.5) * T;
    const n = corpo[i - 1];
    if (n) linha(x, y, (n.x + 0.5) * T, TOPO + (n.y + 0.5) * T, cor, 24);
    else circulo(x, y, 16, cor);
    if (i % 2) circulo(x, y, 6, clara);
  }
  const h = corpo[0], hx = (h.x + 0.5) * T, hy = TOPO + (h.y + 0.5) * T;
  for (const s of [-1, 1]) {
    const ox = hx + dir.x * 5 + dir.y * 7 * s, oy = hy + dir.y * 5 + dir.x * 7 * s;
    circulo(ox, oy, 5, '#ffffff');
    circulo(ox + dir.x * 2, oy + dir.y * 2, 2.5, '#1d1a26');
  }
}
` },
{ id: 'baloes', title: 'Estoura balão', desc: 'Trinta segundos para estourar tudo. Cuidado com os balões de tinta.', controls: 'Clique ou toque nos balões. Os azuis com gota tiram pontos. Em sala, o balão é de quem estourar primeiro.', code: `// tela larga
const CORES = ['#e8402a', '#ffb300', '#2fa84f', '#ff6f9f', '#ff8a1f'];
let baloes, prox, tempo, combo, avisos, conta, pegos;

function iniciar() {
  baloes = []; avisos = [];
  prox = 0; tempo = 30; combo = 0;
  conta = 0; pegos = [];
}

function atualizar(dt) {
  tempo -= dt;
  if (tempo <= 0) return fimDeJogo(true, 'Festa encerrada!');

  prox -= dt;
  if (prox <= 0) {
    const tinta = Math.random() < 0.2;
    baloes.push({
      id: conta++, x: aleatorio(40, LARGURA - 40), y: ALTURA + 50, r: aleatorio(20, 34),
      v: aleatorio(80, 130) + (30 - tempo) * 4, fase: aleatorio(0, 6),
      cor: tinta ? '#1f3fd6' : sortear(CORES), tinta: tinta
    });
    prox = 0.5 - (30 - tempo) * 0.009;
  }

  for (const b of baloes) {
    b.y -= b.v * dt;
    b.x += Math.sin(tempo * 3 + b.fase) * 30 * dt;
  }

  // Na sala, o balão é de quem estourar primeiro.
  for (const o of jogadores()) for (const id of o.dados.pegos || []) {
    const b = baloes.find(b => b.id === id && !b.fora);
    if (b) { b.fora = true; faiscas(b.x, b.y, o.cor, 14); avisos.push({ x: b.x, y: b.y, t: 0.8, s: o.nome }); }
  }
  baloes = baloes.filter(b => !b.fora);

  if (toque.apertou) {
    const b = baloes.slice().reverse().find(b => distancia(b, toque) < b.r + 10);
    if (!b) combo = 0;
    else {
      b.fora = true;
      pegos.push(b.id); compartilhar({ pegos: pegos.slice(-40) });
      faiscas(b.x, b.y, b.cor, 22);
      som('estouro');
      if (b.tinta) {
        combo = 0; tremer(12);
        pontuar(-Math.min(5, pontos()));
        avisos.push({ x: b.x, y: b.y, t: 0.8, s: '-5' });
      } else {
        combo++;
        const n = 1 + Math.floor(combo / 5);
        pontuar(n);
        avisos.push({ x: b.x, y: b.y, t: 0.8, s: '+' + n });
      }
    }
  }
  for (const a of avisos) { a.t -= dt; a.y -= 50 * dt; }
  avisos = avisos.filter(a => a.t > 0);
  baloes = baloes.filter(b => !b.fora && b.y > -60);
}

function desenhar() {
  limpar('#8ed6ee');
  for (const n of [[110, 90, 1], [420, 60, 1.3], [560, 190, 0.8], [250, 230, 0.9], [740, 110, 1.1], [900, 210, 0.9], [1050, 70, 1.2]]) {
    circulo(n[0], n[1], 26 * n[2], '#d3f1fa');
    circulo(n[0] + 30 * n[2], n[1] + 6, 20 * n[2], '#d3f1fa');
    circulo(n[0] - 28 * n[2], n[1] + 8, 18 * n[2], '#d3f1fa');
  }
  for (let i = 0; i * 74 < LARGURA + 8; i++) {
    const a = 40 + (i * 37) % 60;
    retangulo(i * 74 - 8, ALTURA - a, 66, a + 900, '#5fb6d6');
    for (let k = 0; k < 2; k++) retangulo(i * 74 + 8 + k * 24, ALTURA - a + 12, 12, 14, '#ffe9a6');
  }

  for (const b of baloes) {
    linha(b.x, b.y + b.r, b.x + Math.sin(b.y / 20) * 6, b.y + b.r + 34, '#ffffff', 2);
    poligono([[b.x, b.y + b.r - 2], [b.x - 6, b.y + b.r + 8], [b.x + 6, b.y + b.r + 8]], b.cor);
    ctx.fillStyle = b.cor;
    ctx.beginPath(); ctx.ellipse(b.x, b.y, b.r * 0.9, b.r * 1.08, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.ellipse(b.x - b.r * 0.35, b.y - b.r * 0.45, b.r * 0.14, b.r * 0.28, 0.5, 0, 7); ctx.fill();
    if (b.tinta) {
      circulo(b.x, b.y + 5, 8, '#ffffff');
      poligono([[b.x, b.y - 13], [b.x - 7, b.y + 2], [b.x + 7, b.y + 2]], '#ffffff');
    }
  }
  for (const a of avisos) texto(a.s, a.x, a.y, 26, a.s[0] === '-' ? '#1f3fd6' : '#ffffff', 'centro');

  texto(pontos(), 20, 32, 32, '#0f4a63');
  retangulo(LARGURA - 180, 22, 160, 16, '#5fb6d6', 8);
  retangulo(LARGURA - 180, 22, Math.max(0, 160 * tempo / 30), 16, '#ffffff', 8);
  if (combo >= 5) texto('Sequência de ' + combo, LARGURA / 2, 30, 20, '#0f4a63', 'centro');
}
` },
{ id: 'doces', title: 'Chuva de doces', desc: 'A piñata abriu! Pegue os doces com a cesta e fuja das pimentas.', controls: 'Setas, mouse ou dedo para mover a cesta. Em sala, todos disputam os mesmos doces.', code: `// tela larga
let cesta, coisas, prox, vidas, tempo, alvo, ultimoX, conta, pegos;
const BALA = ['.V....V.', 'VVRRRRVV', '.VRBRRV.', '.VRRRRV.', 'VVRRRRVV', '.V....V.'];
const PIRULITO = ['.AAAA.', 'ALLLLA', 'ALAALA', 'ALLALA', '.AAAA.', '..BB..', '..BB..', '..BB..'];
const PIMENTA = ['...GG...', '..GVV...', '..VVVV..', '..VBVV..', '...VVV..', '...VVV..', '....VV..', '.....V..'];

function iniciar() {
  cesta = { x: LARGURA / 2 - 50, y: 338, l: 100, a: 44 };
  coisas = []; prox = 0.5; vidas = 3; tempo = 0;
  alvo = null; ultimoX = toque.x;
  conta = 0; pegos = [];
}

function atualizar(dt) {
  tempo += dt;
  if (tecla('esquerda')) cesta.x -= 480 * dt;
  if (tecla('direita')) cesta.x += 480 * dt;
  if (toque.x !== ultimoX) { alvo = toque.x - cesta.l / 2; ultimoX = toque.x; }
  if (tecla('esquerda') || tecla('direita')) alvo = null;
  if (alvo !== null) cesta.x += (alvo - cesta.x) * Math.min(1, 16 * dt);
  cesta.x = limitar(cesta.x, 0, LARGURA - cesta.l);

  prox -= dt;
  if (prox <= 0) {
    const tipo = Math.random() < 0.25 + Math.min(0.2, tempo / 200) ? 'pimenta' : sortear(['bala', 'pirulito']);
    coisas.push({ id: conta++, x: aleatorio(20, LARGURA - 60), y: -40, l: 32, a: 32, v: aleatorio(130, 190) + tempo * 3, tipo: tipo });
    prox = Math.max(0.28, 0.8 - tempo * 0.01);
  }

  // Na sala, o doce é de quem pegar primeiro.
  for (const o of jogadores()) for (const id of o.dados.pegos || []) {
    const c = coisas.find(c => c.id === id);
    if (c) { c.fora = true; faiscas(c.x + 16, cesta.y, o.cor, 6); }
  }
  coisas = coisas.filter(c => !c.fora);

  for (const c of coisas) {
    c.y += c.v * dt;
    if (c.y + c.a > cesta.y + 6 && c.y < cesta.y + 20 && c.x + 26 > cesta.x && c.x + 6 < cesta.x + cesta.l) {
      c.fora = true; pegos.push(c.id);
      if (c.tipo === 'pimenta') { perder(); faiscas(c.x + 16, cesta.y, '#e8402a', 24); }
      else { pontuar(c.tipo === 'bala' ? 1 : 3); som('moeda'); faiscas(c.x + 16, cesta.y, '#ffd23f', 10); }
    }
  }
  coisas = coisas.filter(c => !c.fora && c.y < ALTURA + 40);
  compartilhar({ x: cesta.x, pegos: pegos.slice(-40) });
}

function desenharCesta(x, y, borda) {
  poligono([[x, y], [x + 100, y], [x + 84, y + 48], [x + 16, y + 48]], '#b8743a');
  for (let i = 0; i < 5; i++) linha(x + 16 + i * 17, y + 14, x + 22 + i * 14, y + 42, '#8a5226', 4);
  retangulo(x - 6, y - 4, 112, 14, borda, 7);
}

function perder() {
  vidas--;
  tremer(14); som('batida');
  if (vidas <= 0) fimDeJogo(false, 'Ardeu demais!');
}

function desenhar() {
  const m = LARGURA / 2;
  limpar('#14746f');
  for (let i = 0; i < 12; i++) {
    const g = i * Math.PI / 6 + tempo * 0.05;
    poligono([[m, 40], [m + Math.cos(g) * 1200, 40 + Math.sin(g) * 1200], [m + Math.cos(g + 0.26) * 1200, 40 + Math.sin(g + 0.26) * 1200]], '#17807a');
  }
  linha(-10, 14, LARGURA + 10, 14, '#ffffff', 2);
  for (let i = 0; i * 40 < LARGURA + 40; i++) {
    const x = i * 40, cor = ['#ffd23f', '#ff6f9f', '#ffffff', '#ff8a1f'][i % 4];
    poligono([[x, 14], [x + 32, 14], [x + 32, 48], [x + 16, 38], [x, 48]], cor);
  }
  for (const c of coisas) {
    if (c.tipo === 'bala') pixel(BALA, c.x, c.y, 4);
    if (c.tipo === 'pirulito') pixel(PIRULITO, c.x, c.y, 5);
    if (c.tipo === 'pimenta') pixel(PIMENTA, c.x, c.y, 4.5);
  }
  retangulo(0, 384, LARGURA, 20, '#0d4f4c');
  for (const o of jogadores()) {
    if (!o.jogando || o.dados.x === undefined) continue;
    ctx.globalAlpha = 0.55;
    desenharCesta(o.dados.x, cesta.y, o.cor);
    ctx.globalAlpha = 1;
    texto(o.nome, o.dados.x + 50, cesta.y - 16, 14, '#ffffff', 'centro');
  }
  desenharCesta(cesta.x, cesta.y, naSala() ? minhaCor() : '#d99a5b');
  texto(pontos(), 20, 76, 32, '#ffffff');
  for (let i = 0; i < 3; i++) {
    const x = LARGURA - 36 - i * 34, cor = i < vidas ? '#ff6f9f' : '#0d4f4c';
    circulo(x - 6, 70, 8, cor); circulo(x + 6, 70, 8, cor);
    poligono([[x - 14, 73], [x + 14, 73], [x, 90]], cor);
  }
}
` },
{ id: 'bolo', title: 'Quebra-bolo', desc: 'Derrube o bolo inteiro, camada por camada, com uma cereja.', controls: 'Setas, mouse ou dedo para mover a bandeja. Espaço ou toque solta a cereja. Em sala, todos derrubam o mesmo bolo.', code: `// tela larga
const CAMADAS = ['#fff4e2', '#ff8fb1', '#fff4e2', '#7a4526', '#ffd23f'];
let base, bola, blocos, vidas, presa, mouseX, quebrados;

function iniciar() {
  base = { x: LARGURA / 2 - 60, y: 364, l: 120, a: 14 };
  vidas = 3; mouseX = toque.x; quebrados = [];
  montar(); prender();
}

function montar() {
  blocos = [];
  for (let l = 0; l < 5; l++) {
    const n = 6 + l, larg = 52;
    for (let c = 0; c < n; c++)
      blocos.push({ id: l * 20 + c, x: LARGURA / 2 - n * larg / 2 + c * larg, y: 62 + l * 26, l: larg - 3, a: 23, cor: CAMADAS[l] });
  }
}

function prender() {
  presa = true;
  bola = { x: 0, y: 0, r: 9, vx: aleatorio(-120, 120), vy: -330 };
}

function atualizar(dt) {
  if (tecla('esquerda')) base.x -= 520 * dt;
  if (tecla('direita')) base.x += 520 * dt;
  if (toque.x !== mouseX) { base.x = toque.x - base.l / 2; mouseX = toque.x; }
  base.x = limitar(base.x, 0, LARGURA - base.l);

  // Na sala o bolo é um só: ganha quem derrubar mais pedaços.
  for (const o of jogadores()) for (const id of o.dados.quebrados || []) {
    const b = blocos.find(b => b.id === id);
    if (b) { blocos = blocos.filter(o => o !== b); faiscas(b.x + b.l / 2, b.y + 12, o.cor, 8); }
  }
  if (!blocos.length) return fimDeJogo(true, 'Não sobrou nem migalha!');
  compartilhar({ x: bola.x, y: bola.y, base: base.x, quebrados });

  if (presa) {
    bola.x = base.x + base.l / 2; bola.y = base.y - bola.r;
    if (apertou('acao') || apertou('cima') || toque.apertou) { presa = false; som('pulo'); }
    return;
  }

  // Quatro passos pequenos por quadro: a cereja nunca atravessa um bloco.
  for (let i = 0; i < 4; i++) passo(dt / 4);
}

function passo(dt) {
  if (presa) return;
  bola.x += bola.vx * dt; bola.y += bola.vy * dt;
  if (bola.x < bola.r) { bola.x = bola.r; bola.vx = Math.abs(bola.vx); }
  if (bola.x > LARGURA - bola.r) { bola.x = LARGURA - bola.r; bola.vx = -Math.abs(bola.vx); }
  if (bola.y < bola.r) { bola.y = bola.r; bola.vy = Math.abs(bola.vy); }

  const caixa = { x: bola.x - bola.r, y: bola.y - bola.r, l: bola.r * 2, a: bola.r * 2 };
  if (bola.vy > 0 && colide(caixa, base)) {
    const v = Math.min(560, Math.hypot(bola.vx, bola.vy) + 8);
    const g = (bola.x - base.x - base.l / 2) / (base.l / 2) * 1.05;
    bola.vx = Math.sin(g) * v; bola.vy = -Math.cos(g) * v;
    som('clique');
  }

  const b = blocos.find(b => colide(caixa, b));
  if (b) {
    const dx = (bola.x - b.x - b.l / 2) / b.l, dy = (bola.y - b.y - b.a / 2) / b.a;
    if (Math.abs(dx) > Math.abs(dy)) bola.vx = Math.abs(bola.vx) * Math.sign(dx || 1);
    else bola.vy = Math.abs(bola.vy) * Math.sign(dy || 1);
    blocos = blocos.filter(o => o !== b);
    quebrados.push(b.id); compartilhar({ quebrados });
    pontuar(1); som('moeda'); faiscas(b.x + b.l / 2, b.y + 12, b.cor, 10);
    if (!blocos.length) return fimDeJogo(true, 'Não sobrou nem migalha!');
  }

  if (bola.y > ALTURA + 20) {
    vidas--; tremer(12); som('batida');
    if (vidas <= 0) fimDeJogo(false, 'Acabaram as cerejas');
    else prender();
  }
}

function cereja(x, y, r) {
  linha(x, y - r + 2, x + 6, y - r - 8, '#2fa84f', 2.5);
  circulo(x, y, r, '#b3122e');
  circulo(x - r * 0.3, y - r * 0.3, r * 0.3, '#ff8a9b');
}

function desenhar() {
  limpar('#3a63e0');
  for (let i = 0; i < 40; i++) retangulo((i * 97) % LARGURA, (i * 53) % ALTURA, 7, 7, i % 2 ? '#4a72ea' : '#5f85f3', 2);
  for (const b of blocos) {
    retangulo(b.x, b.y, b.l, b.a, b.cor, 5);
    retangulo(b.x, b.y + b.a - 6, b.l, 6, 'rgba(29,26,38,.14)', 3);
  }
  for (const o of jogadores()) {
    if (!o.jogando || o.dados.base === undefined) continue;
    ctx.globalAlpha = 0.55;
    retangulo(o.dados.base, base.y, base.l, base.a, o.cor, 7);
    circulo(o.dados.x, o.dados.y, bola.r, o.cor);
    ctx.globalAlpha = 1;
    texto(o.nome, o.dados.base + base.l / 2, base.y + 26, 13, '#ffffff', 'centro');
  }
  retangulo(base.x, base.y, base.l, base.a, '#ffffff', 7);
  retangulo(base.x + 10, base.y + 9, base.l - 20, 5, '#c3cff5', 3);
  cereja(bola.x, bola.y, bola.r);
  texto(pontos(), 20, 30, 30, '#ffffff');
  for (let i = 0; i < vidas; i++) cereja(LARGURA - 24 - i * 30, 32, 8);
}
` }
];
