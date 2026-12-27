// Motor do Gameparty. Esta função é convertida em texto e roda DENTRO de um iframe
// isolado (sandbox), junto com o código do jogo. Ela não enxerga nada desta página.
function MOTOR(codigo, trocas) {
  // W muda só nos jogos com o comentário "// tela larga", e só entre partidas. sx e sy são o que sobra
  // da tela em volta da área do jogo; o fundo se estende até lá, para não haver faixas pretas.
  const H = 400, larga = /^\s*\/\/ *tela larga/mi.test(codigo);
  let W = 640, sx = 0, sy = 0, fundo = '#1d1a26';
  // Sala online: a página conta quem está nela. Todos usam a mesma largura, os mesmos sorteios e o mesmo
  // passo de tempo, então os obstáculos saem iguais para todo mundo.
  const acaso = Math.random, PASSO = 1 / 60;
  let sala = null, sorteio = acaso, sobra = 0, contagem = 0, meusDados = {}, ultimoEnvio = 0, enviado = '';
  const gente = new Map();
  const semente = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const comSorteio = f => { if (!sala) return f(); Math.random = sorteio; try { f(); } finally { Math.random = acaso; } };
  const tela = document.getElementById('tela'), x = tela.getContext('2d');
  function medir(podeMudar) {
    const r = Math.max(0.2, innerWidth / innerHeight || 1.6);
    if (podeMudar) window.LARGURA = W = larga ? sala ? 800 : Math.round(Math.max(640, Math.min(1100, H * r))) : 640;
    const vl = Math.max(W, H * r), va = Math.max(H, W / r);
    sx = vl - W < 4 ? 0 : (vl - W) / 2; sy = va - H < 4 ? 0 : (va - H) / 2;
    const l = Math.round((W + sx * 2) * 2), a = Math.round((H + sy * 2) * 2);
    if (tela.width !== l) tela.width = l;
    if (tela.height !== a) tela.height = a;
  }
  const base = () => x.setTransform(2, 0, 0, 2, sx * 2, sy * 2);
  // Um retângulo que cobre a tela de lado a lado (fundo, chão) continua até a borda de verdade.
  function esticar(a, b, l, h) {
    let c = a + l, d = b + h;
    const deitado = a <= 0 && c >= W, empe = b <= 0 && d >= H;
    if (deitado || empe) {
      if (deitado && empe && x.globalAlpha === 1 && /^#/.test(x.fillStyle)) fundo = x.fillStyle;
      if (sx) { if (a <= 0) a = -sx - 30; if (c >= W) c = W + sx + 30; }
      if (sy) { if (b <= 0) b = -sy - 30; if (d >= H) d = H + sy + 30; }
    }
    return [a, b, c - a, d - b];
  }
  const encher = x.fillRect.bind(x);
  x.fillRect = (a, b, l, h) => encher(...esticar(a, b, l, h));
  const avisar = m => parent.postMessage(Object.assign({ gp: 1 }, m), '*');

  let estado = 'pronto', placar = 0, fim = null, tempoFim = 0, ultimo = 0, tremor = 0, faiscas = [], audio;

  // ---------- controles ----------
  const NOMES = { ArrowLeft: 'esquerda', ArrowRight: 'direita', ArrowUp: 'cima', ArrowDown: 'baixo', ' ': 'acao', Enter: 'acao' };
  const LETRAS = { a: 'esquerda', d: 'direita', w: 'cima', s: 'baixo' };
  const presas = new Set(), novas = new Set();
  const toque = { x: W / 2, y: H / 2, ativo: false, apertou: false };
  const apertar = n => { if (!presas.has(n)) novas.add(n); presas.add(n); };
  const nomes = e => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    // Teclas escolhidas pelo dono do jogo ({ acao: 'z' }): valem no lugar das comuns.
    const escolhidos = Object.keys(trocas).filter(n => trocas[n] === k);
    return escolhidos.length ? escolhidos : [NOMES[e.key], LETRAS[k], k].filter(n => n && !Object.hasOwn(trocas, n));
  };
  // Conta à página que a pessoa está jogando, para o ouro (no máximo um aviso a cada 3 segundos).
  let ultimoAviso = 0;
  for (const n of ['pointerdown', 'pointermove', 'keydown']) addEventListener(n, () => { if (Date.now() - ultimoAviso > 3000) { ultimoAviso = Date.now(); avisar({ t: 'mexeu' }); } }, true);
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey) return;
    if (NOMES[e.key]) e.preventDefault();
    if (e.repeat) return;
    if (!comecar()) nomes(e).forEach(apertar);
  });
  addEventListener('keyup', e => nomes(e).forEach(n => presas.delete(n)));
  addEventListener('blur', () => { presas.clear(); toque.ativo = false; });
  const mover = e => {
    const r = tela.getBoundingClientRect();
    toque.x = (e.clientX - r.left) / r.width * (W + sx * 2) - sx;
    toque.y = (e.clientY - r.top) / r.height * (H + sy * 2) - sy;
    toque.x = Math.max(0, Math.min(W, toque.x)); toque.y = Math.max(0, Math.min(H, toque.y));
  };
  tela.addEventListener('pointerdown', e => { mover(e); if (!comecar()) { toque.ativo = true; toque.apertou = true; } });
  addEventListener('pointermove', mover);
  addEventListener('pointerup', () => { toque.ativo = false; });
  addEventListener('pointercancel', () => { toque.ativo = false; });
  addEventListener('message', e => {
    if (e.source !== parent || !e.data) return;
    const m = e.data;
    if (m.gp === 'tecla') { if (!m.ativo) presas.delete(m.nome); else if (!comecar()) apertar(m.nome); }
    if (m.gp === 'foto') foto();
    if (m.gp === 'sala') entrar(m);
    if (m.gp === 'partida' && sala && estado !== 'erro') { sorteio = semente(m.semente); iniciarTudo(); sobra = 0; contagem = 3; estado = 'contagem'; }
  });

  function entrar(m) {
    const nova = !sala; sala = m.sala;
    if (nova && estado === 'pronto') iniciarTudo();
    const vivos = new Set();
    for (const o of m.outros) {
      vivos.add(o.id);
      const g = gente.get(o.id) || { dados: {} }, antes = g.dados, d = o.dados || {};
      // x e y deslizam até o valor novo, para o movimento dos outros não andar aos trancos.
      g.alvo = { x: d.x, y: d.y };
      for (const k of ['x', 'y']) if (Number.isFinite(d[k]) && Number.isFinite(antes[k]) && Math.abs(d[k] - antes[k]) < 250) d[k] = antes[k];
      Object.assign(g, { nome: o.nome, cor: o.cor, numero: o.numero, pontos: o.pontos, jogando: o.jogando, dados: d });
      gente.set(o.id, g);
    }
    for (const id of gente.keys()) if (!vivos.has(id)) gente.delete(id);
  }

  // ---------- funções que o jogo usa ----------
  const PALETA = { P: '#1d1a26', B: '#ffffff', V: '#e8402a', R: '#ff8fb1', L: '#ff8a1f', A: '#ffd23f', G: '#2fa84f', C: '#7ad3f0', Z: '#1f3fd6', M: '#7a4526', N: '#f3c79b', K: '#8b8794', X: '#7b3fc4' };
  const nota = (freq, dur, tipo, vol) => {
    try {
      audio = audio || new AudioContext();
      const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
      dur = dur || 0.12;
      o.type = tipo || 'square'; o.frequency.value = freq;
      g.gain.setValueAtTime((vol || 1) * 0.06, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
    } catch (_) { /* sem som */ }
  };
  const tocar = (lista, passo, tipo) => lista.forEach((f, i) => setTimeout(() => nota(f, passo * 1.6, tipo), i * passo * 1000));
  const SONS = {
    pulo: () => tocar([330, 520], 0.05), moeda: () => tocar([880, 1320], 0.06), batida: () => nota(110, 0.18, 'sawtooth'),
    tiro: () => tocar([900, 600, 300], 0.03), estouro: () => tocar([200, 120, 70], 0.05, 'sawtooth'),
    vitoria: () => tocar([523, 659, 784, 1047], 0.1), derrota: () => tocar([392, 330, 262, 196], 0.12), clique: () => nota(600, 0.05)
  };
  const API = {
    LARGURA: W, ALTURA: H, ctx: x, toque,
    limpar(cor) { x.fillStyle = cor || '#fff'; x.fillRect(-20, -20, W + 40, H + 40); },
    retangulo(a, b, l, h, cor, raio) {
      x.fillStyle = cor || '#000';
      if (raio) { x.beginPath(); x.roundRect(...esticar(a, b, l, h), raio); x.fill(); } else x.fillRect(a, b, l, h);
    },
    circulo(a, b, r, cor) { x.fillStyle = cor || '#000'; x.beginPath(); x.arc(a, b, Math.max(0, r), 0, 7); x.fill(); },
    linha(a, b, c, d, cor, grossura) { x.strokeStyle = cor || '#000'; x.lineWidth = grossura || 2; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); },
    poligono(pts, cor) { x.fillStyle = cor || '#000'; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); },
    texto(t, a, b, tam, cor, alinhar) {
      x.font = '800 ' + (tam || 20) + 'px "Trebuchet MS", system-ui, sans-serif';
      x.textAlign = { esquerda: 'left', centro: 'center', direita: 'right' }[alinhar] || 'left';
      x.textBaseline = 'middle'; x.fillStyle = cor || '#000'; x.fillText(String(t), a, b);
    },
    pixel(linhas, a, b, tam, espelhar, paleta) {
      const p = paleta ? Object.assign({}, PALETA, paleta) : PALETA; tam = tam || 4;
      linhas.forEach((l, j) => {
        // Quadradinhos vizinhos da mesma cor saem de uma vez só: desenho grande não pesa no celular.
        for (let i = 0, n; i < l.length; i += n) {
          for (n = 1; l[i + n] === l[i];) n++;
          const cor = p[l[i]]; if (!cor) continue;
          x.fillStyle = cor; x.fillRect(a + (espelhar ? l.length - n - i : i) * tam, b + j * tam, n * tam + 0.4, tam + 0.4);
        }
      });
    },
    tecla: n => presas.has(n), apertou: n => novas.has(n),
    aleatorio: (a, b) => a + Math.random() * (b - a),
    inteiro: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
    sortear: l => l[Math.floor(Math.random() * l.length)],
    limitar: (v, a, b) => Math.max(a, Math.min(b, v)),
    distancia: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    colide: (a, b) => a.x < b.x + b.l && a.x + a.l > b.x && a.y < b.y + b.a && a.y + a.a > b.y,
    pontuar(n) { placar += n === undefined ? 1 : n; }, pontos: () => placar,
    som(n) { if (SONS[n]) SONS[n](); }, nota,
    tremer(n) { tremor = Math.max(tremor, n || 8); },
    faiscas(a, b, cor, n) {
      for (let i = 0; i < Math.min(n || 12, 80); i++) {
        const g = acaso() * 7, v = 40 + acaso() * 180;
        faiscas.push({ x: a, y: b, vx: Math.cos(g) * v, vy: Math.sin(g) * v - 60, t: 0.6, cor: cor || '#ffd23f' });
      }
      if (faiscas.length > 600) faiscas = faiscas.slice(-600);
    },
    naSala: () => !!sala, jogadores: () => [...gente.values()],
    meuNumero: () => sala ? sala.numero : 0, minhaCor: () => sala ? sala.cor : '#e8402a',
    compartilhar(d) { if (d && typeof d === 'object') Object.assign(meusDados, d); },
    fimDeJogo(ganhou, mensagem) {
      if (estado !== 'jogando') return;
      estado = 'fim'; tempoFim = performance.now(); fim = { ganhou: !!ganhou, mensagem };
      SONS[ganhou ? 'vitoria' : 'derrota']();
      avisar({ t: 'fim', pontos: placar });
    }
  };
  Object.assign(window, API);

  // ---------- andamento ----------
  const chamar = (nome, arg) => { if (typeof window[nome] === 'function') window[nome](arg); };
  function erro(msg, linha) {
    if (estado === 'erro') return;
    estado = 'erro'; avisar({ t: 'erro', msg: String(msg), linha: linha || 0 });
    base(); API.limpar('#1d1a26');
    API.texto('O jogo parou por causa de um erro', W / 2, H / 2 - 14, 22, '#fff', 'centro');
    API.texto(String(msg).slice(0, 70), W / 2, H / 2 + 18, 14, '#ff8fb1', 'centro');
  }
  addEventListener('error', e => { erro(e.message, e.lineno); });
  addEventListener('unhandledrejection', e => erro(e.reason && e.reason.message || e.reason));
  for (const k of ['log', 'warn', 'error']) {
    const antigo = console[k];
    console[k] = (...a) => { antigo(...a); avisar({ t: 'log', msg: a.map(v => { try { return typeof v === 'string' ? v : JSON.stringify(v); } catch (_) { return String(v); } }).join(' ').slice(0, 400) }); };
  }
  function iniciarTudo() { medir(true); placar = 0; fim = null; faiscas = []; tremor = 0; meusDados = {}; novas.clear(); presas.clear(); toque.apertou = false; comSorteio(() => chamar('iniciar')); }
  // Devolve true quando a tecla/toque serviu para começar (e não deve chegar ao jogo).
  function comecar() {
    if (estado === 'jogando') return false;
    if (estado === 'erro' || (estado === 'fim' && performance.now() - tempoFim < 700)) return true;
    // Na sala, quem começa é a página, para todos juntos.
    if (sala) { if (estado !== 'contagem') avisar({ t: 'quero' }); return true; }
    iniciarTudo(); estado = 'jogando'; ultimo = performance.now();
    avisar({ t: 'comecou' }); return true;
  }
  function desenharJogo() {
    base(); x.globalAlpha = 1;
    if (sx || sy) { x.fillStyle = fundo; encher(-sx, -sy, W + sx * 2, H + sy * 2); }
    if (tremor > 0.5) x.translate((acaso() - 0.5) * tremor, (acaso() - 0.5) * tremor);
    chamar('desenhar');
    for (const f of faiscas) { x.globalAlpha = Math.max(0, f.t / 0.6); x.fillStyle = f.cor; x.fillRect(f.x - 3, f.y - 3, 6, 6); }
    base(); x.globalAlpha = 1;
  }
  function cartaz(titulo, ...linhas) {
    x.fillStyle = 'rgba(29,26,38,.62)'; x.fillRect(0, 0, W, H);
    API.texto(titulo, W / 2, H / 2 - 18, 38, '#fff', 'centro');
    linhas.filter(Boolean).forEach((l, i) => API.texto(l, W / 2, H / 2 + 28 + i * 30, 20, '#ffd9d0', 'centro'));
  }
  function foto() {
    let dados = null;
    try {
      if (estado !== 'erro') desenharJogo();
      const m = document.createElement('canvas'); m.width = 320; m.height = 200;
      m.getContext('2d').drawImage(tela, (sx + W / 2 - 320) * 2, sy * 2, 1280, 800, 0, 0, 320, 200); dados = m.toDataURL('image/jpeg', 0.6);
    } catch (_) { /* sem capa */ }
    avisar({ t: 'foto', dados });
  }
  function quadro(agora) {
    if (estado === 'erro') return;
    requestAnimationFrame(quadro);
    const passou = (agora - ultimo) / 1000, dt = Math.min(0.033, Math.max(0, passou)); ultimo = agora;
    const soltar = () => { novas.clear(); toque.apertou = false; };
    if (sala && estado === 'jogando') {
      // Passos iguais em qualquer tela; um toque fica guardado até o próximo passo.
      for (sobra = Math.min(0.25, sobra + Math.max(0, passou)); sobra >= PASSO && estado === 'jogando'; sobra -= PASSO) { comSorteio(() => chamar('atualizar', PASSO)); soltar(); }
    } else { if (estado === 'jogando') chamar('atualizar', dt); soltar(); }
    if (estado === 'contagem' && (contagem -= Math.max(0, passou)) <= 0) { estado = 'jogando'; soltar(); avisar({ t: 'comecou' }); }
    for (const g of gente.values()) for (const k of ['x', 'y']) if (Number.isFinite(g.alvo[k]) && Number.isFinite(g.dados[k])) g.dados[k] += (g.alvo[k] - g.dados[k]) * Math.min(1, dt * 16);
    if (sala && (estado === 'jogando' || estado === 'fim') && agora - ultimoEnvio > 50) {
      const d = JSON.stringify(meusDados), novo = placar + d;
      if (novo !== enviado) { enviado = novo; ultimoEnvio = agora; if (d.length <= 2000) avisar({ t: 'estado', pontos: placar, dados: JSON.parse(d) }); else console.warn('compartilhar() passou do limite de 2000 letras'); }
    }
    tremor *= 0.88;
    for (const f of faiscas) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 400 * dt; }
    faiscas = faiscas.filter(f => f.t > 0);
    desenharJogo();
    if (estado === 'contagem') API.texto(Math.ceil(contagem), W / 2, H / 2, 120, 'rgba(29,26,38,.8)', 'centro');
    if (estado === 'pronto') { if (sala) cartaz('Sala ' + sala.codigo, ...sala.avisos); else cartaz('Pronto?', 'Toque aqui ou aperte uma tecla'); }
    if (estado === 'fim') cartaz(fim.mensagem || (fim.ganhou ? 'Você ganhou!' : 'Fim de jogo'), ...(sala ? ['Pontos: ' + placar, ...sala.avisos] : [(placar ? 'Pontos: ' + placar + '   ' : '') + 'Toque para jogar de novo']));
  }

  addEventListener('resize', () => { if (estado === 'pronto') iniciarTudo(); else { medir(false); if (estado === 'erro') { base(); x.fillStyle = '#1d1a26'; x.fillRect(0, 0, W, H); } } });
  medir(true);

  const s = document.createElement('script'); s.textContent = codigo; document.body.append(s);
  if (estado !== 'erro') {
    if (typeof window.desenhar !== 'function') erro('Falta a função desenhar()');
    else { iniciarTudo(); requestAnimationFrame(quadro); avisar({ t: 'pronto' }); }
  }
}

// Monta a página que vai no iframe. O CSP impede o jogo de falar com a internet.
function paginaDoJogo(codigo, trocas) {
  const texto = [codigo, trocas || {}].map(v => JSON.stringify(v)).join(', ').replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">'
    + '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; media-src data: blob:">'
    + '<style>html,body{margin:0;height:100%;background:#1d1a26;overflow:hidden}body{display:grid;place-items:center}'
    + 'canvas{display:block;width:100vw;height:100vh;touch-action:none;user-select:none;-webkit-user-select:none}</style>'
    + '</head><body><canvas id="tela"></canvas><script>(' + MOTOR + ')(' + texto + ')</scr' + 'ipt></body></html>';
}

// Lista de comandos: aparece na aba Comandos e vai no pedido feito ao Claude.
const COMANDOS = [
  ['Partes do jogo', [
    ['iniciar()', 'você escreve: prepara tudo; roda a cada nova partida'],
    ['atualizar(dt)', 'você escreve: roda a cada quadro; dt é o tempo em segundos'],
    ['desenhar()', 'você escreve: pinta a tela, sem mudar o jogo'],
    ['LARGURA, ALTURA', 'tamanho da tela. ALTURA é sempre 400; LARGURA é 640, ou mais nos jogos com tela larga']]],
  ['Desenhar', [
    ['// tela larga', 'este comentário na primeira linha faz LARGURA ir de 640 a 1100 e encher telas compridas. Use LARGURA nas contas, dentro das funções, no lugar de 640 ou 320'],
    ['limpar(cor)', 'pinta o fundo inteiro'],
    ['retangulo(x, y, l, a, cor, raio)', 'l é largura, a é altura; raio é opcional'],
    ['circulo(x, y, r, cor)', 'x e y são o centro'],
    ['linha(x1, y1, x2, y2, cor, grossura)', 'uma linha reta'],
    ['poligono([[x, y], ...], cor)', 'qualquer forma com pontas'],
    ['texto(t, x, y, tamanho, cor, alinhar)', "alinhar: 'esquerda', 'centro' ou 'direita'"],
    ['pixel(linhas, x, y, tamanho, espelhar)', "pixel art: ['.VV.', 'VBBV']. P preto, B branco, V vermelho, R rosa, L laranja, A amarelo, G verde, C céu, Z azul, M marrom, N pele, K cinza, X roxo, ponto vazio"],
    ['ctx', 'o contexto 2D do canvas, para desenhos avançados']]],
  ['Controles', [
    ['tecla(nome)', "verdadeiro enquanto segura: 'esquerda', 'direita', 'cima', 'baixo', 'acao' (espaço) ou uma letra"],
    ['apertou(nome)', 'verdadeiro só no quadro em que apertou'],
    ['toque.x, toque.y', 'onde está o dedo ou o mouse'],
    ['toque.ativo, toque.apertou', 'segurando; acabou de tocar']]],
  ['Regras', [
    ['pontuar(n)', 'soma pontos'], ['pontos()', 'quantos pontos tem agora'],
    ['fimDeJogo(ganhou, mensagem)', 'termina a partida; a tela final aparece sozinha'],
    ['colide(a, b)', 'dois objetos {x, y, l, a} se encostam?'],
    ['distancia(a, b)', 'distância entre dois objetos {x, y}'],
    ['aleatorio(a, b), inteiro(a, b)', 'número sorteado, quebrado ou inteiro'],
    ['sortear(lista), limitar(v, min, max)', 'um item da lista; prende um valor']]],
  ['Salas online', [
    ['(sem comando)', 'todo jogo já funciona em sala: todos começam juntos, com os mesmos sorteios, e vence quem fizer mais pontos. Os comandos abaixo servem para um ver e disputar com o outro na tela'],
    ['compartilhar({ x, y, ... })', 'mostra dados seus aos outros da sala; chame em atualizar(). Números, textos e listas curtas'],
    ['jogadores()', 'lista dos OUTROS da sala, vazia fora de sala. Cada um tem nome, cor, numero, pontos, jogando e dados (o que ele compartilhou; no começo vem vazio)'],
    ['naSala()', 'verdadeiro dentro de uma sala'],
    ['meuNumero(), minhaCor()', 'seu número, a partir de 0, e sua cor na sala; bons para escolher onde cada um começa']]],
  ['Efeitos', [
    ['som(nome)', "'pulo', 'moeda', 'batida', 'tiro', 'estouro', 'vitoria', 'derrota', 'clique'"],
    ['nota(frequencia, segundos)', 'toca uma nota'],
    ['faiscas(x, y, cor, quantas)', 'solta partículas'], ['tremer(força)', 'balança a tela'],
    ['console.log(valor)', 'mostra um valor embaixo do jogo']]]
];
