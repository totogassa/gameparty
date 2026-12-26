// Comila: regras do jogo. Sem DOM e sem rede, para poder testar no Node.
const Sim = (() => {
  const W = 3200, H = 2266, CX = W / 2, CY = H / 2, CAGE = 34, FREE_R = 105, MAXP = 10;
  const B = { gs: 140, gn: 11, b0: 8, bn: 7, hp: [0, 85, 180, 400, 630, 850, 1060, 1230, 1380, 1500], grab: 1 }; // equilíbrio
  const T = { story: 27, draw: 6, hide: 6, play: 210, hunt: 75, end: 13, tale: 21, free: 2.2 };
  const CLIMB = .9, SHAKE = 85; // segundos para chegar ao alto da árvore; alcance do gorila para balançar
  const EAT = [.5, 1, 2, 3]; // segundos para pegar uma banana; G.bt aponta a escolha da sala
  // Duração da partida: fração das bananas, segundos de coleta e de caçada. G.du aponta a escolha da sala.
  const DUR = [{ n: 'Rápida', b: .6, play: 145, hunt: 75 }, { n: 'Normal', b: 1, play: 230, hunt: 95 }, { n: 'Longa', b: 1.3, play: 305, hunt: 115 }];
  // Achados: aparecem pelo mapa e valem na hora. fx é o efeito em curso de cada um e ft quanto falta; 5 e 6 são só do gorila.
  const ITEMS = [null, { n: 'Pé de Vento', d: 'Corre mais por 7 segundos', c: '#5fd8ff', t: 7 }, { n: 'Camuflagem', d: 'O gorila não vê você por 8 segundos', c: '#7ddc5a', t: 8 }, { n: 'Casca Dura', d: 'Aguenta um agarrão do gorila', c: '#ffb02e', t: 30 }, { n: 'Chave-mestra', d: 'Abre uma jaula de qualquer lugar', c: '#ff8ad0', t: 0 },
    { n: 'Faro', d: 'Você vê todos os macacos por 6 segundos', c: '#ff6a4a', t: 6 }, { n: 'Fúria', d: 'Mais rápido por 5 segundos', c: '#ff3a1f', t: 5 }];
  const ROAR = { cd: 20, see: 640, near: 270, t: 4 }; // rugido: revela quem está perto e deixa zonzo quem está colado
  // Reviravoltas: uma na coleta e outra na caçada, cada mapa com a sua. WX: segundos no total, sendo os 4 primeiros de aviso.
  const WX = 28, WARN = 4, CALM = WX - WARN;
  const TWISTS = [
    { n: 'Temporal', w: 'Um temporal está chegando!', d: 'O vento derrubou as bananas das árvores: pegue do chão' },
    { n: 'Maré Alta', w: 'A maré está subindo!', d: 'As lagoas cresceram e seguram quem entra' },
    { n: 'Erupção', w: 'O vulcão acordou!', d: 'Fuja dos círculos: as pedras derrubam qualquer um' },
    { n: 'Nevasca', w: 'Vem aí uma nevasca!', d: 'Ninguém enxerga longe, nem o gorila' },
    { n: 'Lua Cheia', w: 'A lua cheia está nascendo!', d: 'As jaulas abrem duas vezes mais rápido' },
    { n: 'Ventania', w: 'Tempestade de areia!', d: 'A favor do vento você corre mais; contra ele, menos' },
    { n: 'Chuva de Doces', w: 'Vai chover doce!', d: 'Poderes caem por todo lado: corra para pegar' },
    { n: 'Sem Peso', w: 'A gravidade sumiu!', d: 'O impulso recarrega três vezes mais rápido' }
  ];
  const WEAPONS = [
    { n: 'Banana', d: 'Reta e confiável. Já vem com você.', cost: 0, dmg: 9, sp: 560, life: .85, cd: .45 },
    { n: 'Casca', d: 'Fica no chão. O gorila escorrega e cai.', cost: 50, dmg: 8, sp: 0, life: 40, cd: .7 },
    { n: 'Bumerangue', d: 'Vai e volta. Pode acertar duas vezes.', cost: 90, dmg: 9, sp: 540, life: 1.4, cd: .7 },
    { n: 'Cacho triplo', d: 'Três bananas em leque de uma vez.', cost: 140, dmg: 6, sp: 540, life: .7, cd: .7 },
    { n: 'Banana-bomba', d: 'Explode e acerta em área.', cost: 220, dmg: 20, sp: 430, life: .95, cd: 1 },
    { n: 'Banana dourada', d: 'Rápida, longa e muito dolorida.', cost: 0, box: 1, r: 3, dmg: 26, sp: 820, life: .9, cd: .9 },
    { n: 'Coco', d: 'Pesado. Deixa o gorila lento por um tempo.', cost: 110, dmg: 13, sp: 480, life: .8, cd: .8, slow: 1.6 },
    { n: 'Pote de Mel', d: 'Gruda no gorila e segura ele bastante.', cost: 170, dmg: 9, sp: 500, life: .9, cd: .8, slow: 3.2 },
    { n: 'Abacaxi', d: 'Estoura e solta espinhos para todo lado.', cost: 260, dmg: 13, sp: 470, life: .85, cd: .95 },
    { n: 'Melancia', d: 'Rola longe e atravessa árvores e pedras.', cost: 320, dmg: 20, sp: 400, life: 2, cd: 1.1 },
    { n: 'Banana Teleguiada', d: 'Faz curva sozinha atrás do gorila.', cost: 0, box: 1, r: 2, dmg: 19, sp: 430, life: 1.9, cd: 1 }
  ];
  // Visuais: só aparência, não mudam força nem velocidade.
  const SKM = [
    { n: 'Clássico', d: 'O macaco de sempre.', cost: 0 },
    { n: 'Pirata', d: 'Tapa-olho, chapéu e camisa listrada.', cost: 60 },
    { n: 'Ninja', d: 'Pelo escuro, faixa e espada nas costas.', cost: 90 },
    { n: 'Mago', d: 'Chapéu pontudo cheio de estrelas.', cost: 120 },
    { n: 'Astronauta', d: 'Traje branco com mochila de oxigênio.', cost: 160 },
    { n: 'Robô', d: 'Lata, parafusos e olhos acesos.', cost: 210 },
    { n: 'Rei Dourado', d: 'Pelo de ouro, coroa e capa.', cost: 0, box: 1, r: 3 },
    { n: 'Cozinheiro', d: 'Chapéu alto e avental branquinho.', cost: 50 },
    { n: 'Cowboy', d: 'Chapéu de aba larga e estrela de xerife.', cost: 80 },
    { n: 'Vampiro', d: 'Capa preta, gola vermelha e presas.', cost: 140 },
    { n: 'Dinossauro', d: 'Fantasia verde com espinhos nas costas.', cost: 0, box: 1, r: 1 },
    { n: 'Super-herói', d: 'Máscara, capa e raio no peito.', cost: 260 },
    { n: 'Unicórnio', d: 'Chifre dourado e crina de arco-íris.', cost: 0, box: 1, r: 2 },
    { n: 'Craque', d: 'Camisa 10 e a bola na cabeça.', cost: 70 },
    { n: 'Explorador', d: 'Chapéu de safári e mochila cheia.', cost: 100 },
    { n: 'Abelha', d: 'Listras, asinhas e ferrão.', cost: 130 },
    { n: 'Múmia', d: 'Enrolado em faixas de mil anos.', cost: 150 },
    { n: 'Pinguim', d: 'Bico laranja e protetor de orelha.', cost: 180 },
    { n: 'Alienígena', d: 'Verde, de olhos enormes e antenas.', cost: 240 },
    { n: 'Samurai', d: 'Armadura vermelha e elmo de chifres.', cost: 0, box: 1, r: 2 },
    { n: 'Fênix', d: 'Asas e crista feitas de fogo.', cost: 0, box: 1, r: 3 }
  ];
  const SKG = [
    { n: 'Clássico', d: 'O dono da floresta.', cost: 0 },
    { n: 'Lutador', d: 'Máscara vermelha e cinturão de campeão.', cost: 80 },
    { n: 'Das Neves', d: 'Pelo branco e chifres de gelo.', cost: 120 },
    { n: 'Vulcânico', d: 'Pedra negra com lava por dentro.', cost: 180 },
    { n: 'Mecânico', d: 'Aço, rebites e um reator no peito.', cost: 240 },
    { n: 'Rei da Selva', d: 'Coroa, capa e corrente de ouro.', cost: 0, box: 1, r: 3 },
    { n: 'Viking', d: 'Capacete com chifres e barba ruiva.', cost: 100 },
    { n: 'Zumbi', d: 'Verde, costurado e de cérebro à mostra.', cost: 150 },
    { n: 'DJ', d: 'Fone gigante, óculos neon e disco no peito.', cost: 210 },
    { n: 'Cristal', d: 'Coberto de cristais que brilham.', cost: 0, box: 1, r: 2 },
    { n: 'Capitão', d: 'Chapéu de pirata, casaco e tapa-olho.', cost: 110 },
    { n: 'Algodão-Doce', d: 'Rosa, fofinho e cheio de balas.', cost: 140 },
    { n: 'Faraó', d: 'Manto listrado de ouro e azul.', cost: 190 },
    { n: 'Astronauta', d: 'Traje espacial tamanho família.', cost: 260 },
    { n: 'Dragão', d: 'Asas, chifres e escamas de fogo.', cost: 0, box: 1, r: 3 }
  ];
  // Comemorações: tocam no pódio quando a pessoa vence, de macaco ou de gorila.
  const FESTS = [
    { n: 'Pulinhos', d: 'Braços para cima e alegria.', cost: 0 },
    { n: 'Requebrado', d: 'Gingado de um lado para o outro.', cost: 40 },
    { n: 'Pião', d: 'Gira sem parar, de braços abertos.', cost: 70 },
    { n: 'Mortal', d: 'Pirueta para trás, bem no alto.', cost: 110 },
    { n: 'Robozinho', d: 'Dança travada, peça por peça.', cost: 150 },
    { n: 'Chuva de Moedas', d: 'Joga moedas de ouro para o ar.', cost: 200 },
    { n: 'Fogos', d: 'Fogos de artifício em cima de você.', cost: 270 },
    { n: 'Foguete', d: 'Decola do pódio soltando fogo.', cost: 380 },
    { n: 'Batida no Peito', d: 'Tambor no peito, estilo gorila.', cost: 30 },
    { n: 'Guitarra Invisível', d: 'Solo de rock sem guitarra nenhuma.', cost: 90 },
    { n: 'Corações', d: 'Manda corações para a torcida.', cost: 130 },
    { n: 'Bolhas', d: 'Dança no meio de bolhas de sabão.', cost: 170 },
    { n: 'Zen', d: 'Medita flutuando, cercado de luz.', cost: 230 },
    { n: 'Gigante', d: 'Cresce, cresce e treme o pódio.', cost: 320 },
    { n: 'Malabarismo', d: 'Três bananas no ar sem deixar cair.', cost: 0, box: 1, r: 1 },
    { n: 'Soneca', d: 'Senta e ronca no meio da festa.', cost: 0, box: 1, r: 1 },
    { n: 'Caranguejo', d: 'Anda de lado com as garras no ar.', cost: 0, box: 1, r: 1 },
    { n: 'Discoteca', d: 'Passos de discoteca e pista de luzes.', cost: 0, box: 1, r: 2 },
    { n: 'Tornado', d: 'Gira até virar um furacão.', cost: 0, box: 1, r: 2 },
    { n: 'Arco-íris', d: 'Pula e pinta um arco-íris no céu.', cost: 0, box: 1, r: 2 },
    { n: 'Disco Voador', d: 'Uma nave aparece e puxa você.', cost: 0, box: 1, r: 3 },
    { n: 'Supernova', d: 'Junta energia e explode em luz.', cost: 0, box: 1, r: 3 }
  ];
  // Raridade (r): 0 comum, 1 raro, 2 épico, 3 lendário. Nos itens de moedas ela segue o preço.
  const RAR = ['Comum', 'Raro', 'Épico', 'Lendário'];
  for (const w of [...WEAPONS, ...SKM, ...SKG, ...FESTS]) w.r ??= w.cost < 100 ? 0 : w.cost < 200 ? 1 : w.cost < 350 ? 2 : 3;
  // Baús: só trazem itens exclusivos (box: 1) e nunca repetem. odds: chance (%) de vir só moedas, raro, épico e lendário; f: só comemorações; m: moedas quando não vem item; c: moedas quando não falta mais nada.
  const CHESTS = [
    { n: 'Baú de Madeira', d: 'Pode trazer qualquer exclusivo.', odds: [65, 25, 8, 2], m: 40, c: 100 },
    { n: 'Baú da Festa', d: 'O item é sempre uma comemoração.', odds: [52, 32, 12, 4], m: 50, f: 1, c: 120 },
    { n: 'Baú de Ouro', d: 'Mais chance de épico.', odds: [32, 35, 25, 8], m: 80, c: 180 },
    { n: 'Baú Real', d: 'A maior chance de lendário.', odds: [25, 0, 50, 25], m: 120, c: 300 }
  ];
  // Missões: três por vez; cada uma completa vale um baú (b). k: o que conta.
  const MISSIONS = [
    { k: 'eat', b: 0, n: 25, d: 'Coma 25 bananas' }, { k: 'high', b: 0, n: 6, d: 'Pegue 6 bananas no alto das árvores' }, { k: 'free', b: 1, n: 4, d: 'Solte 4 macacos presos' },
    { k: 'dmg', b: 1, n: 150, d: 'Cause 150 de dano no gorila' }, { k: 'winm', b: 2, n: 2, d: 'Vença 2 partidas como macaco' }, { k: 'catch', b: 1, n: 5, d: 'Prenda 5 macacos como gorila' },
    { k: 'wing', b: 2, n: 1, d: 'Vença 1 partida como gorila' }, { k: 'play', b: 0, n: 4, d: 'Jogue 4 partidas até o fim' }, { k: 'safe', b: 1, n: 2, d: 'Termine 2 partidas de macaco sem estar preso' },
    { k: 'climb', b: 0, n: 10, d: 'Suba em árvores 10 vezes' }, { k: 'item', b: 0, n: 8, d: 'Pegue 8 achados pelo mapa' }, { k: 'combo', b: 2, n: 3, d: 'Faça 3 comilanças de 4 bananas seguidas' }, { k: 'roar', b: 1, n: 8, d: 'Assuste 8 macacos com o rugido' }, { k: 'coin', b: 0, n: 120, d: 'Ganhe 120 moedas em partidas' },
    { k: 'play', b: 3, n: 15, d: 'Jogue 15 partidas até o fim' }, { k: 'winm', b: 3, n: 7, d: 'Vença 7 partidas como macaco' }
  ];
  // q: quantos lagos, árvores, pedras e moitas; pr: tamanho dos lagos; w: velocidade dentro da água. O desenho de cada um está em LAY.
  const MAPS = [
    { n: 'Floresta', d: 'Um riacho com três pontes de madeira corta a mata.', q: [2, 66, 18, 32], pr: [120, 150], w: .6 },
    { n: 'Praia', d: 'O mar tem píeres e ilhotas com bananas.', q: [1, 42, 20, 26], pr: [80, 105], w: .6 },
    { n: 'Vulcão', d: 'Rios de lava se cruzam. Passe pelas pontes de pedra.', q: [4, 40, 28, 24], pr: [80, 112], w: .45 },
    { n: 'Montanha Nevada', d: 'O rio congelado é uma pista: nele todos correm mais.', q: [2, 66, 16, 28], pr: [150, 190], w: 1.3 },
    { n: 'Templo Perdido', d: 'Um canal cerca o templo, com quatro pontes e muros.', q: [2, 66, 6, 32], pr: [95, 120], w: .6 },
    { n: 'Deserto', d: 'Paredões de pedra formam um cânion em volta do oásis.', q: [1, 44, 14, 24], pr: [190, 215], w: .6 },
    { n: 'Reino Doce', d: 'Dois rios de chocolate com pontes de biscoito.', q: [2, 58, 18, 30], pr: [90, 115], w: .5 },
    { n: 'Base Lunar', d: 'Crateras enormes cercadas de pedras, cheias de bananas.', q: [3, 46, 16, 24], pr: [85, 115], w: .55 }
  ];
  // Desenho de cada mapa. s: lado sorteado (1 ou -1); f: variação de 0 a 1; k: ferramentas para riacho, ponte, ilha, muro e cratera.
  const LAY = [
    (k, s, f) => { const o = k.river(t => [CX + s * (560 + 150 * Math.sin(t * 7 + f * 6)), -400 + t * (H + 800)], 54); k.bridge(o, .3); k.bridge(o, .5); k.bridge(o, .7); },
    (k, s, f) => { const y = t => H + 120 + 46 * Math.sin(t * 13 + f * 6), o = k.river(t => [-500 + t * (W + 1000), y(t)], 500); o.sea = 1; for (const x of [CX - s * 620, CX + s * 380]) k.span(x, H - 230, Math.PI / 2, 190, 40); k.isle(CX - s * 1120, H - 170, 92); k.isle(CX - s * 130, H - 160, 78); k.isle(CX + s * 940, H - 175, 96); },
    (k, s, f) => { const a = k.river(t => [CX - s * (640 + 110 * Math.sin(t * 6 + f * 5)), -400 + t * (H + 800)], 48), b = k.river(t => [-400 + t * (W + 800), CY + 610 + 80 * Math.sin(t * 9 + f * 6)], 46); k.bridge(a, .27); k.bridge(a, .5); const x = s > 0 ? [.44, .58, .8] : [.2, .42, .56]; x.forEach(t => k.bridge(b, t)); },
    (k, s, f) => { const o = k.river(t => [-400 + t * (W + 800), CY + s * 90 + 640 + 120 * Math.sin(t * 7 + f * 6)], 96); k.bridge(o, .5); },
    k => { const X = 640, Y = 560, n = 72, o = k.river(t => { const a = t * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), q = v => Math.sign(v) * Math.pow(Math.abs(v), .42); return [CX + X * q(c), CY + Y * q(d)]; }, 46, n); k.span(CX, CY - Y, Math.PI / 2, 74, 40); k.span(CX, CY + Y, Math.PI / 2, 74, 40); k.span(CX - X, CY, 0, 74, 40); k.span(CX + X, CY, 0, 74, 40);
      for (const [x, y, a] of [[-1080, -300, Math.PI / 2], [1080, -300, Math.PI / 2], [-1080, 380, Math.PI / 2], [1080, 380, Math.PI / 2], [-420, -860, 0], [420, -860, 0], [-420, 860, 0], [420, 860, 0]]) k.wall(CX + x, CY + y, a, 4, 36); },
    (k, s, f) => { for (let i = 0; i < 5; i++) { const t = (i - 2) / 2; k.wall(CX + s * (720 + 90 * Math.cos(t * 2 + f)), CY + t * 850, Math.PI / 2 + t * .35, 3, 42); if (i % 4) k.wall(CX - s * (560 + 160 * Math.cos(t * 2.4)), CY + t * 850, Math.PI / 2 - t * .4, 3, 42); } k.wall(CX + s * 1160, CY - 420, 0, 3, 46); k.wall(CX - s * 1160, CY + 420, 0, 3, 46); },
    (k, s, f) => { const a = k.river(t => [-400 + t * (W + 800), CY - 660 + 60 * Math.sin(t * 9 + f * 6)], 50), b = k.river(t => [-400 + t * (W + 800), CY + 560 + 130 * Math.sin(t * 8 + f * 4)], 54); for (const t of [.27, .5, .73]) { k.bridge(a, t); k.bridge(b, t + (t < .5 ? -.03 : t > .5 ? .03 : 0)); } },
    (k, s, f) => { k.crater(CX - s * 1010, CY - 560, 215, f); k.crater(CX + s * 1000, CY - 480, 190, f + 2); k.crater(CX - s * 800, CY + 640, 190, f + 4); k.crater(CX + s * 780, CY + 620, 220, f + 1); }
  ];
  const botSkin = i => ({ k: (i * 2 + 1) % SKM.length, j: (i + 1) % SKG.length, fs: (i * 3 + 1) % FESTS.length });
  const BOTS = ['Tico', 'Nanica', 'Juba', 'Pipoca', 'Zeca', 'Mico', 'Lola', 'Caju', 'Fubá', 'Kiki'];
  const live = G => G.ph === 'play' || G.ph === 'hunt'; // 'play': coletar; 'hunt': caçada, só aqui se atira
  const hyp = Math.hypot, num = v => Number.isFinite(+v) ? +v : 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function rng(a) {
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  // Distância de um ponto ao meio do riacho.
  function off(o, x, y) { let b = 1e9; const p = o.p; for (let i = 1; i < p.length; i++) { const [x0, y0] = p[i - 1], dx = p[i][0] - x0, dy = p[i][1] - y0, u = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = hyp(x0 + dx * u - x, y0 + dy * u - y); if (d < b) b = d; } return b; }
  const inRiver = (m, x, y, pad = 0) => m.rivers.some(o => off(o, x, y) < o.r + pad);
  // Quanto o piso está acima do chão: ponte ou píer (com um arco leve) e ilhota. 0 = chão comum.
  function lift(m, x, y) {
    for (const b of m.bridges) { const dx = x - b.x, dy = y - b.y, u = Math.abs(dx * Math.cos(b.a) + dy * Math.sin(b.a)) / b.l, v = Math.abs(dy * Math.cos(b.a) - dx * Math.sin(b.a)); if (u < 1 && v < b.w) return 6 + 14 * (1 - u * u); }
    for (const o of m.isles) { const d = hyp(o.x - x, o.y - y) / o.r; if (d < 1) return 2 + 7 * Math.min(1, (1 - d) * 3); }
    return 0;
  }
  // Dentro da água, do gelo ou da lava? Quem está na ponte ou na ilhota não está.
  const wade = (G, x, y) => { const m = G.map; return (m.ponds.some(o => hyp(o.x - x, o.y - y) < pondR(G, o)) || inRiver(m, x, y, twist(G) === 1 ? TIDE : 0)) && !lift(m, x, y); };
  const TIDE = 110; // quanto o mar avança na Maré Alta

  // O mapa inteiro nasce da semente: todos os jogadores geram o mesmo.
  function makeMap(seed, mp = 0) {
    const M = MAPS[mp], r = rng(seed), band = { x: CX, y: CY - 335, r: 88 }, all = [band], m = { band, w: M.w, trees: [], rocks: [], bushes: [], ponds: [], food: [], spots: [], rivers: [], bridges: [], isles: [], craters: [] }, treat = [];
    const add = (list, x, y, R, more) => { const o = { x: Math.round(x), y: Math.round(y), r: Math.round(R), v: r(), ...more }; list.push(o); all.push(o); return o; };
    const span = (x, y, a, l, w) => { m.bridges.push({ x: Math.round(x), y: Math.round(y), a, l, w }); for (const u of [-1, -.4, .4, 1]) all.push({ x: x + Math.cos(a) * u * l, y: y + Math.sin(a) * u * l, r: w + 14, free: 1 }); treat.push([x, y]); };
    const river = (f, R, n = 60) => { const o = { r: R, p: Array.from({ length: n + 1 }, (_, i) => f(i / n).map(Math.round)) }; m.rivers.push(o); return o; };
    const bridge = (o, t) => { const i = clamp(Math.round(t * (o.p.length - 1)), 1, o.p.length - 2), [x, y] = o.p[i]; span(x, y, Math.atan2(o.p[i + 1][1] - o.p[i - 1][1], o.p[i + 1][0] - o.p[i - 1][0]) + Math.PI / 2, o.r + 30, 38); };
    const isle = (x, y, R) => { m.isles.push({ x: Math.round(x), y: Math.round(y), r: R }); treat.push([x - R * .35, y], [x + R * .4, y + 8]); };
    const wall = (x, y, a, n, R) => { for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * R * 1.7; add(m.rocks, x + Math.cos(a) * u, y + Math.sin(a) * u, R, { wall: a }); } };
    const crater = (x, y, R, f) => { for (let i = 0; i < 12; i++) if (i % 4) { const a = f + i / 12 * Math.PI * 2; add(m.rocks, x + Math.cos(a) * R, y + Math.sin(a) * R, 34); } all.push({ x, y, r: R - 40, free: 1 }); m.craters.push({ x: Math.round(x), y: Math.round(y), r: R }); for (let i = 0; i < 3; i++) treat.push([x + Math.cos(f + i * 2.1) * 75, y + Math.sin(f + i * 2.1) * 75]); };
    LAY[mp]({ river, bridge, span, isle, wall, crater }, r() < .5 ? -1 : 1, r());
    const put = (list, n, rad, gap, center, more) => {
      for (let i = 0, tries = 0; i < n && tries < 5000; tries++) {
        const R = rad[0] + r() * (rad[1] - rad[0]), x = 90 + r() * (W - 180), y = 100 + r() * (H - 190);
        if (hyp(x - CX, y - CY) < center + R || all.some(o => hyp(o.x - x, o.y - y) < o.r + R + gap) || inRiver(m, x, y, R + 16)) continue;
        add(list, x, y, R, more); i++;
      }
    };
    put(m.rocks, 2, [66, 66], 80, 420, { big: 1 }); // construção típica do mapa
    put(m.ponds, M.q[0], M.pr, 60, 300);
    put(m.trees, M.q[1], [22, 30], 85, 230);
    put(m.rocks, M.q[2], [26, 38], 60, 230);
    put(m.bushes, M.q[3], [52, 66], 30, 260);
    put(m.food, 84, [12, 12], 26, 210);
    // Uma em cada quatro bananas fica no alto de uma árvore (t = número da árvore + 1).
    const up = m.trees.map((_, i) => i).filter(i => mp !== 4 || i % 5 > 2); for (let i = up.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [up[i], up[j]] = [up[j], up[i]]; }
    m.food = m.food.flatMap((f, i) => i % 3 === 2 && up.length ? [f, up.pop()] : [f]).map(f => typeof f === 'number' ? { x: m.trees[f].x, y: m.trees[f].y, r: 12, v: .5, t: f + 1 } : f);
    treat.forEach(([x, y], i) => m.food.splice(1 + i * 3, 0, { x: Math.round(x), y: Math.round(y), r: 12, v: .5 })); // pontes, ilhotas e crateras sempre têm banana
    m.food = m.food.slice(0, 84);
    put(m.spots, 14, [18, 18], 24, 250); // onde os achados aparecem
    m.solid = [...m.trees, ...m.rocks, band];
    return m;
  }

  const newGame = () => ({ e: 0, k: 0, ph: 'lobby', tl: 0, sd: 7, r: 0, bn: 0, ea: [], hp: 1, hm: 1, gid: '', lg: '', win: '', why: '', nb: 3, pl: [], pr: [], ev: [], en: 0, mp: 0, mq: 0, bt: 1, du: 1, wt: 0, wn: 0, it: [], nx: 0, fu: 0, map: makeMap(7) });

  const gorilla = G => G.pl.find(p => p.id === G.gid);
  const monkeys = G => G.pl.filter(p => p.id !== G.gid);
  // Cada macaco preso fica numa jaula própria, no lugar onde foi pego. A jaula é sólida.
  const solids = G => { const c = G.pl.filter(p => p.cg); return c.length ? [...G.map.solid, ...c.map(p => ({ x: p.x, y: p.y, r: CAGE, id: p.id }))] : G.map.solid; };
  function settle(G, m) { // afasta a jaula de árvores, pedras, palco e outras jaulas
    for (let k = 0; k < 6; k++) for (const o of solids(G)) {
      if (o.id === m.id) continue; const dx = m.x - o.x, dy = m.y - o.y, d = hyp(dx, dy), R = o.r + CAGE + 6;
      if (d < R) { const a = d < 1 ? k + 1 : Math.atan2(dy, dx); m.x = o.x + Math.cos(a) * R; m.y = o.y + Math.sin(a) * R; }
      m.x = clamp(m.x, 80, W - 80); m.y = clamp(m.y, 90, H - 80);
    }
    m.x = Math.round(m.x); m.y = Math.round(m.y);
  }
  // Árvore que dá para escalar daqui (número + 1) ou 0. p.tr: árvore em que está; p.z: altura, de 0 a 1; p.cu: subindo.
  const climbable = (G, p) => { if (p.id === G.gid || p.cg || p.tr || p.tc > 0) return 0; let b = 0, bd = 44; G.map.trees.forEach((t, i) => { const d = hyp(t.x - p.x, t.y - p.y) - t.r; if (d < bd) { bd = d; b = i + 1; } }); return b; };
  const ground = (p, wait) => { p.tr = p.z = p.cu = 0; p.tc = wait; };
  const inBush = (G, p) => !p.tr && G.map.bushes.some(b => hyp(b.x - p.x, b.y - p.y) < b.r);
  const twist = G => live(G) && G.wt > 0 && G.wt <= CALM ? G.mp : -1; // reviravolta valendo agora, ou -1
  const windA = G => G.sd % 628 / 100; // para onde sopra a tempestade de areia
  const pondR = (G, o) => o.r * (twist(G) === 1 ? 1.45 : 1);
  // Banana do alto que o temporal derrubou: dá para pegar ao pé da árvore.
  const fell = (G, f) => f.t && twist(G) === 0;
  function ev(G, t, a, b, x, y) { G.ev.push([++G.en, t, a || '', b || '', Math.round(x || 0), Math.round(y || 0)]); if (G.ev.length > 8) G.ev.shift(); }

  function start(G, humans, rand = Math.random) {
    G.r++; G.sd = 1 + Math.floor(rand() * 1e6); 
    // mq: escolha no lobby (0 = surpresa, sem repetir o último); mp: mapa em jogo.
    G.mp = G.mq ? G.mq - 1 : (G.mp + 1 + Math.floor(rand() * (MAPS.length - 1))) % MAPS.length; G.map = makeMap(G.sd, G.mp);
    const list = humans.slice(0, MAXP).map(h => ({ id: h.id, c: num(h.c), w: clamp(num(h.w) | 0, 0, WEAPONS.length - 1), k: clamp(num(h.k) | 0, 0, SKM.length - 1), j: clamp(num(h.j) | 0, 0, SKG.length - 1), fs: clamp(num(h.fs) | 0, 0, FESTS.length - 1), bot: 0 }));
    let bots = Math.min(G.nb, MAXP - list.length);
    if (list.length + bots < 2) bots = 1;
    for (let i = 0; i < bots; i++) list.push({ id: 'b' + i, c: (list.length * 3 + 1) % 8, w: [0, 1, 2, 3, 4, 6, 7, 8, 9][Math.floor(rand() * 9)], ...botSkin(i), bot: 1 });
    // Sorteio do gorila; quem acabou de ser não repete se houver outra pessoa.
    const pool = list.filter(p => p.id !== G.lg);
    G.gid = G.lg = (pool.length ? pool : list)[Math.floor(rand() * (pool.length || list.length))].id;
    let i = 0; const n = list.length - 1;
    G.pl = list.map(p => {
      const g = p.id === G.gid, a = i / n * Math.PI * 2; if (!g) i++;
      return { ...p, x: g ? CX : CX + Math.cos(a) * 170, y: g ? CY + 125 : CY + Math.sin(a) * 170, f: 1, cg: 0, tr: 0, z: 0, cu: 0, tc: 0, mv: 0, am: 0, $: 0, tp: G.r * 100, inv: 0, st: 0, sl: 0, atk: 0, ep: 0, ate: 0, cd: 0, dT: 0, dC: 0, fx: 0, ft: 0, rd: 0, rv: 0, sg: 0, cb: 0, cm: 0, fr: 0, dm: 0 };
    });
    G.bn = Math.min(G.map.food.length, Math.round((B.b0 + B.bn * n - (n < 3 ? 4 : 0)) * DUR[G.du].b)); G.wt = G.wn = G.fu = 0; G.it = []; G.nx = 14; G.mt = []; G.ea = Array(G.bn).fill(0);
    G.hm = G.hp = B.hp[Math.min(n, 9)]; G.pr = []; G.win = G.why = ''; G.ph = 'story'; G.tl = T.story;
  }

  // Movimento com colisão. Cada pessoa simula o próprio boneco; o anfitrião simula os bots.
  function move(G, p, inp, dt) {
    const g = p.id === G.gid;
    p.dC = Math.max(0, (p.dC || 0) - dt * (twist(G) === 7 ? 3 : 1)); p.dT = Math.max(0, (p.dT || 0) - dt); p.tc = Math.max(0, (p.tc || 0) - dt);
    p.mv = 0;
    if (p.cg || p.st > 0 || !(live(G) || (G.ph === 'hide' && !g))) return;
    if (inp.climb && !p.tr) { const n = climbable(G, p); if (n) { p.tr = n; p.z = 0; p.cu = 1; p.dT = 0; inp.climb = 0; } }
    if (p.tr) {
      const t = G.map.trees[p.tr - 1];
      if (!t || inp.dash) ground(p, .4); // pula da árvore, com impulso se estiver pronto
      else {
        if (inp.climb) p.cu = p.cu ? 0 : 1;
        const a = Math.atan2(p.y - t.y, p.x - t.x), z = p.z; p.x = t.x + Math.cos(a) * (t.r + 18); p.y = t.y + Math.sin(a) * (t.r + 18);
        p.z = clamp(p.z + (p.cu ? dt : -dt * 1.5) / CLIMB, 0, 1); p.mv = p.z !== z ? 1 : 0; if (p.z <= 0 && !p.cu) ground(p, .4); return;
      }
    }
    let { mx, my } = inp; const l = hyp(mx, my);
    if (l > 1) { mx /= l; my /= l; }
    if (inp.dash && p.dC <= 0 && l > .1) { p.dT = g ? .34 : .24; p.dC = g ? 6 : 4; p.dx = mx / Math.max(l > 1 ? 1 : l, .01); p.dy = my / Math.max(l > 1 ? 1 : l, .01); p.dashed = 1; }
    let sp = g ? (B.gs + B.gn * Math.min(7, G.pl.length - 1)) * (G.pl.length < 3 ? .8 : G.pl.length < 4 ? .88 : 1) : 200;
    if (p.sl > 0 && p.fx !== 6) sp *= .55;
    if (wade(G, p.x, p.y)) sp *= G.map.w;
    if (p.fx === 1) sp *= g ? 1.18 : 1.3; if (p.fx === 6) sp *= 1.2;
    if (p.bot) sp *= .93;
    if (p.dT > 0) { mx = p.dx; my = p.dy; sp *= 2.7; }
    if (hyp(mx, my) > .08) { p.mv = 1; if (Math.abs(mx) > .12) p.f = mx > 0 ? 1 : -1; }
    if (twist(G) === 5) { const a = windA(G), v = hyp(mx, my) || 1; sp *= 1 + .3 * (mx * Math.cos(a) + my * Math.sin(a)) / v; }
    p.x += mx * sp * dt; p.y += my * sp * dt;
    const R = g ? 30 : 18;
    for (const o of solids(G)) {
      const dx = p.x - o.x, dy = p.y - o.y, d = hyp(dx, dy) || 1, m = o.r + R;
      if (d < m) { p.x = o.x + dx / d * m; p.y = o.y + dy / d * m; }
    }
    p.x = clamp(p.x, 40, W - 40); p.y = clamp(p.y, 50, H - 40);
  }

  function finish(G, win, why) {
    if (!live(G)) return;
    G.ph = 'end'; G.tl = T.end + T.tale; G.win = win; G.why = why;
    for (const p of G.pl) if ((p.id === G.gid) === (win === 'g')) p.$ += 30;
  }
  // Depois do lance final (1,4 s) e antes do pódio, passa o epílogo em quadrinhos de quem venceu.
  const tale = G => G.ph === 'end' && G.tl < T.end + T.tale - 1.4 && G.tl >= T.end - 1.4;
  function hurt(G, d, owner, slip, slow = .45) {
    const g = gorilla(G), o = G.pl.find(p => p.id === owner);
    if (!g || G.ph !== 'hunt') return;
    G.hp = Math.max(0, G.hp - d); g.sl = Math.max(g.sl, slow); if (slip && g.fx !== 6) g.st = 1.6;
    if (o) { o.$ += Math.ceil(d / 4); o.dm += d; }
    ev(G, slip ? 'slip' : 'hit', owner, d, g.x, g.y);
    if (G.hp <= 0) return finish(G, 'm', 'hp');
    if (G.fu < 2 && G.hp <= G.hm * [.5, .2][G.fu]) { G.fu++; g.fx = 6; g.ft = ITEMS[6].t; g.st = g.sl = 0; ev(G, 'fury', g.id, G.fu, g.x, g.y); } // o gorila machucado fica furioso
  }
  // Botão especial: o gorila ruge; o macaco preso sacode a jaula, que abre mais rápido com um amigo perto.
  function special(G, p) {
    if (!live(G)) return;
    if (p.id !== G.gid) { if (p.cg) p.sg = .7; return; }
    if (p.rd > 0 || p.st > 0) return; p.rd = ROAR.cd; let n = 0;
    for (const m of monkeys(G)) { if (m.cg) continue; const d = hyp(m.x - p.x, m.y - p.y); if (d < ROAR.see && m.fx !== 2) { m.rv = ROAR.t; n++; } if (d < ROAR.near && !m.tr && !(m.inv > 0)) m.sl = Math.max(m.sl, 1.1); }
    ev(G, 'roar', p.id, n, p.x, p.y);
  }
  function act(G, p, ang) {
    if (!live(G) || p.cg || p.st > 0 || p.cd > 0) return;
    if (Math.abs(Math.cos(ang)) > .1) p.f = Math.cos(ang) > 0 ? 1 : -1;
    if (p.id === G.gid) {
      p.cd = B.grab; p.atk++;
      for (const m of monkeys(G)) {
        if (m.cg || m.inv > 0) continue;
        const t = m.tr && m.z > .3 && G.map.trees[m.tr - 1];
        if (t) { // No alto ninguém alcança, mas o gorila balança a árvore e o macaco cai do outro lado.
          if (hyp(t.x - p.x, t.y - p.y) < t.r + SHAKE) { const a = Math.atan2(t.y - p.y, t.x - p.x); m.x = Math.round(t.x + Math.cos(a) * (t.r + 26)); m.y = Math.round(t.y + Math.sin(a) * (t.r + 26)); ground(m, 4); m.ep = 0; m.tp++; m.inv = 1.2; ev(G, 'shake', p.id, m.id, t.x, t.y); }
          continue;
        }
        const dx = m.x - p.x, dy = m.y - p.y, d = hyp(dx, dy);
        if ((d < 62 || (d < 112 && (dx * Math.cos(ang) + dy * Math.sin(ang)) / d > .35)) && m.fx === 3) { m.fx = m.ft = 0; m.inv = 1.6; p.st = Math.max(p.st, .8); ev(G, 'block', m.id, p.id, m.x, m.y); continue; }
        if (d < 62 || (d < 112 && (dx * Math.cos(ang) + dy * Math.sin(ang)) / d > .35)) {
          p.fr++; ev(G, 'catch', p.id, m.id, m.x, m.y);
          ground(m, 0); m.cg = 1; m.fx = m.ft = 0; m.tp++; m.ep = 0; m.mv = 0; p.$ += 12;
          settle(G, m);
        }
      }
      return;
    }
    if (G.ph !== 'hunt' || p.am <= 0) return; // macaco só atira depois da última banana
    const w = WEAPONS[p.w]; p.am--; p.cd = w.cd; p.atk++;
    const shot = a => { if (G.pr.length < 24) G.pr.push({ i: G.sn = (G.sn || 0) % 9999 + 1, t: p.w, x: p.x + Math.cos(a) * (p.tr && p.w === 1 ? 75 : 20), y: p.y + Math.sin(a) * (p.tr && p.w === 1 ? 75 : 20), u: p.tr ? 1 : 0, vx: Math.cos(a) * w.sp, vy: Math.sin(a) * w.sp, l: w.life, o: p.id, h: 0 }); };
    if (p.w === 3) [-.2, 0, .2].forEach(d => shot(ang + d)); else shot(ang);
  }

  function shots(G, dt) {
    const g = gorilla(G), more = [];
    G.pr = G.pr.filter(b => {
      const w = WEAPONS[b.t]; b.l -= dt;
      if (b.t === 10 && g) { // teleguiada: vira aos poucos para o gorila
        const a = Math.atan2(b.vy, b.vx), t = Math.atan2(g.y - b.y, g.x - b.x), c = a + clamp(Math.atan2(Math.sin(t - a), Math.cos(t - a)), -3.2 * dt, 3.2 * dt); b.vx = Math.cos(c) * w.sp; b.vy = Math.sin(c) * w.sp;
      } b.x += b.vx * dt; b.y += b.vy * dt;
      const boom = () => { ev(G, 'boom', b.o, '', b.x, b.y); if (g && hyp(g.x - b.x, g.y - b.y) < 125) hurt(G, w.dmg, b.o); return false; };
      // Abacaxi: vira seis espinhos (h = 9), que voam pouco e ferem pouco.
      const thorns = () => { ev(G, 'thorn', b.o, '', b.x, b.y); for (let i = 0; i < 6 && G.pr.length + more.length < 40; i++) { const a = i / 6 * Math.PI * 2 + Math.atan2(b.vy, b.vx); more.push({ i: G.sn = (G.sn || 0) % 9999 + 1, t: 8, x: b.x, y: b.y, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, l: .38, o: b.o, h: 9, u: 1 }); } return false; };
      if (b.t === 2 && b.l < w.life / 2 && b.h < 2) { b.h = 2; b.vx = -b.vx; b.vy = -b.vy; }
      if (b.l <= 0) return b.t === 4 ? boom() : b.t === 8 && b.h !== 9 ? thorns() : false;
      if (b.t !== 1 && b.t !== 9 && !b.u && G.map.solid.some(o => hyp(o.x - b.x, o.y - b.y) < o.r)) return b.t === 4 ? boom() : b.t === 8 ? thorns() : false;
      if (g && hyp(g.x - b.x, g.y - b.y) < (b.t === 1 ? 36 : b.t === 9 ? 52 : 44)) {
        if (b.t === 8) { if (b.h === 9) { if (b.l > .3) return true; hurt(G, 3, b.o); return false; } hurt(G, w.dmg, b.o); return thorns(); }
        if (b.t === 4) return boom();
        if (b.t === 2) { if (b.h === 0) { b.h = 1; hurt(G, w.dmg, b.o); } else if (b.h === 2) { b.h = 3; hurt(G, w.dmg, b.o); } return true; }
        hurt(G, w.dmg, b.o, b.t === 1, w.slow); return false;
      }
      return true;
    }); if (G.ph === 'hunt') G.pr.push(...more);
  }

  function steer(G, p, tx, ty) {
    let dx = tx - p.x, dy = ty - p.y; const d = hyp(dx, dy) || 1; dx /= d; dy /= d;
    for (const o of solids(G)) {
      const ox = o.x - p.x, oy = o.y - p.y, od = hyp(ox, oy), near = o.r + 75;
      if (od < near && ox * dx + oy * dy > 0 && hyp(tx - o.x, ty - o.y) > o.r + 32) {
        const s = dx * oy - dy * ox > 0 ? 1 : -1, k = 1.5 * (1 - (od - o.r) / 75);
        dx += oy / od * s * k; dy -= ox / od * s * k;
      }
    }
    return { mx: dx, my: dy };
  }
  // Caminho dos bots: se há água lenta no meio, compensa procurar uma ponte. A escolha vale por um instante.
  function route(G, p, tx, ty) {
    const m = G.map; if (!m.bridges.length || m.w >= 1) return steer(G, p, tx, ty);
    if ((p.rk = (p.rk || 0) - 1) <= 0) {
      p.rk = 8; p.via = null; const D = hyp(tx - p.x, ty - p.y), n = Math.ceil(D / 45); let wet = 0;
      for (let i = 1; i < n; i++) { const x = p.x + (tx - p.x) * i / n, y = p.y + (ty - p.y) * i / n; if (inRiver(m, x, y) && !lift(m, x, y)) wet++; }
      if (wet) { let best = D + wet * 45 * (1 / m.w - 1) + 60; for (const b of m.bridges) for (const s of [1, -1]) { const e = b.l + 26, ux = Math.cos(b.a) * s * e, uy = Math.sin(b.a) * s * e, d = hyp(b.x - ux - p.x, b.y - uy - p.y), t = d + 2 * e + hyp(tx - b.x - ux, ty - b.y - uy); if (t < best) { best = t; p.via = [b.x - ux, b.y - uy, b.x + ux, b.y + uy]; } } }
      if (lift(m, p.x, p.y) && p.go && hyp(p.go[2] - p.x, p.go[3] - p.y) > 30 && wet) p.via = p.go; // já está atravessando
      p.go = p.via;
    }
    const v = p.via; if (!v) return steer(G, p, tx, ty);
    if (!p.on && hyp(v[0] - p.x, v[1] - p.y) < 34) p.on = 1; if (p.on && !lift(m, p.x, p.y) && hyp(v[0] - p.x, v[1] - p.y) > 60) p.on = 0;
    return p.on ? steer(G, p, v[2], v[3]) : steer(G, p, v[0], v[1]);
  }
  // Bot que empurra e não anda (canto entre pedras) dá a volta por um lado e, se não der, pelo outro.
  function unjam(p, inp, dt) {
    if (p.dv > 0) { p.dv -= dt; const a = p.ds * 1.7, c = Math.cos(a), s = Math.sin(a); return { ...inp, mx: inp.mx * c - inp.my * s, my: inp.mx * s + inp.my * c }; }
    if (p.cg || p.tr || p.st > 0 || hyp(inp.mx, inp.my) < .3) { p.jt = 0; return inp; }
    if (!p.jt) { p.jx = p.x; p.jy = p.y; } p.jt = (p.jt || 0) + dt;
    if (p.jt > .7) { if (hyp(p.x - p.jx, p.y - p.jy) < 34) { p.dv = .65; p.ds = p.ds > 0 ? -1 : 1; } p.jt = 0; }
    return inp;
  }
  // Bots macacos se afastam dos outros macacos, para não andarem grudados.
  function spread(G, p, inp, R) {
    let { mx, my } = inp; const l = hyp(mx, my); if (l > 1) { mx /= l; my /= l; }
    for (const o of monkeys(G)) {
      if (o === p || o.cg) continue;
      let dx = p.x - o.x, dy = p.y - o.y, d = hyp(dx, dy); if (d >= R) continue;
      if (d < 1) { const a = G.pl.indexOf(p) * 2.4; dx = Math.cos(a); dy = Math.sin(a); d = 1; }
      const k = 1.3 * (1 - d / R); mx += dx / d * k; my += dy / d * k;
    }
    return { ...inp, mx, my };
  }
  function apart(G, p) {
    for (const o of monkeys(G)) {
      if (o === p || o.cg) continue;
      const dx = p.x - o.x, dy = p.y - o.y, d = hyp(dx, dy);
      if (d < 46) { const a = d < 1 ? G.pl.indexOf(p) * 2.4 : Math.atan2(dy, dx), k = Math.min(4, 46 - d); p.x = clamp(p.x + Math.cos(a) * k, 40, W - 40); p.y = clamp(p.y + Math.sin(a) * k, 50, H - 40); }
    }
  }
  const loot = (G, p, R) => { let b = null; for (const i of G.it) { const s = G.map.spots[i[0]], d = s ? hyp(s.x - p.x, s.y - p.y) : 1e9; if (d < R) { R = d; b = s; } } return b; };
  function bot(G, p, dt, rand) {
    const g = gorilla(G); let inp = { mx: 0, my: 0 };
    p.think = (p.think || 0) - dt;
    if (p === g) {
      let best = null, bd = twist(G) === 3 ? 320 : 560;
      for (const m of monkeys(G)) { const d = hyp(m.x - p.x, m.y - p.y); if (!m.cg && (d < bd || (p.fx === 5 && !best)) && (d < 130 || ((m.rv > 0 || !inBush(G, m)) && m.fx !== 2))) { best = m; bd = d; } }
      if (p.rd <= 0 && (best ? bd < 230 : p.think < 3) && rand() < dt * .5) special(G, p);
      const near = loot(G, p, best ? 110 : 420);
      if (near && !(best && bd < 200)) return route(G, p, near.x, near.y);
      if (best) {
        inp = route(G, p, best.x, best.y);
        if (bd < (best.tr ? 135 : 88) && p.cd <= 0 && rand() < dt * 5) act(G, p, Math.atan2(best.y - p.y, best.x - p.x));
        inp.dash = bd > 110 && bd < 260 && rand() < dt * 1.2; p.gx = best.x; p.gy = best.y;
      } else {
        if (p.think <= 0 || p.gx == null || hyp(p.gx - p.x, p.gy - p.y) < 90) {
          const left = G.map.food.slice(0, G.bn).filter((_, i) => !G.ea[i]), f = left[Math.floor(rand() * left.length)] || { x: CX, y: CY + 150 };
          p.gx = f.x; p.gy = f.y; p.think = 7;
        }
        inp = route(G, p, p.gx, p.gy);
      }
      return inp;
    }
    if (p.cg) return inp;
    const gd = g ? hyp(g.x - p.x, g.y - p.y) : 9999;
    if (p.tr) { // No alto: fica até comer, e pula fora se o gorila chegar perto.
      if (live(G) && gd < 190) return { mx: (p.x - g.x) / gd, my: (p.y - g.y) / gd, dash: 1 };
      if (G.ph === 'hunt' || !G.map.food.some((f, i) => i < G.bn && !G.ea[i] && f.t === p.tr)) return { mx: 0, my: 0, dash: p.z < .5, climb: p.cu };
      p.cu = 1; return inp;
    }
    if (G.ph === 'hunt' && p.am > 0 && gd < 400 && p.cd <= 0 && rand() < dt * 1.1 && g)
      act(G, p, p.w === 1 ? 0 : Math.atan2(g.y - p.y, g.x - p.x) + (rand() - .5) * .3);
    if (gd < (G.ph === 'hunt' ? 210 : 235) && live(G)) {
      let ax = (p.x - g.x) / gd, ay = (p.y - g.y) / gd;
      if (p.x < 200) ax += 1.1; if (p.x > W - 200) ax -= 1.1; if (p.y < 200) ay += 1.1; if (p.y > H - 200) ay -= 1.1;
      inp = spread(G, p, steer(G, p, p.x + ax * 200, p.y + ay * 200), 130); inp.dash = gd < 135; return inp;
    }
    if (live(G) && g) { // Resgate: para cada jaula longe do gorila, vai o bot livre mais próximo.
      const bots = monkeys(G).filter(m => !m.cg && m.bot); let go = null, gb = 1e9;
      for (const c of monkeys(G)) {
        if (!c.cg || hyp(g.x - c.x, g.y - c.y) < 330) continue; const d = hyp(p.x - c.x, p.y - c.y);
        if (d < gb && !bots.some(o => o !== p && hyp(o.x - c.x, o.y - c.y) < d)) { go = c; gb = d; }
      }
      if (go) { p.bf = -1; return gb < 80 ? inp : route(G, p, go.x + (p.x - go.x) / gb * 70, go.y + (p.y - go.y) / gb * 70); }
    }
    if (G.ph === 'hunt') { // Mantém distância de tiro e circula em volta do gorila.
      const s = G.r % 2 ? 1 : -1, k = gd > 340 ? 1 : gd < 270 ? -1 : 0, ux = (g.x - p.x) / gd, uy = (g.y - p.y) / gd;
      return spread(G, p, steer(G, p, p.x + (ux * k - uy * s * .8) * 200, p.y + (uy * k + ux * s * .8) * 200), 170);
    }
    { const s = gd > 380 ? loot(G, p, 260) : null; if (s && !monkeys(G).some(o => o !== p && !o.cg && hyp(o.x - s.x, o.y - s.y) < hyp(p.x - s.x, p.y - s.y))) { p.bf = -1; return spread(G, p, route(G, p, s.x, s.y), 90); } }
    let bd = 1e9, bf = null, bi = -1;
    G.map.food.slice(0, G.bn).forEach((f, i) => {
      if (G.ea[i]) return;
      let d = hyp(f.x - p.x, f.y - p.y); if (g && hyp(f.x - g.x, f.y - g.y) < 300) d += 600;
      if (G.pl.some(o => o !== p && o !== g && !o.cg && hyp(o.x - f.x, o.y - f.y) < 50)) d += 300;
      // Banana já escolhida por outro bot (ou vizinha dela) fica para depois.
      if (G.pl.some(o => o !== p && o !== g && o.bot && !o.cg && o.bf >= 0 && !G.ea[o.bf] && hyp(G.map.food[o.bf].x - f.x, G.map.food[o.bf].y - f.y) < 110)) d += 450;
      if (i === p.bf) d -= 60; if (f.t) d += p.tc > 0 ? 700 : 120; // subir demora
      if (d < bd) { bd = d; bf = f; bi = i; }
    });
    p.bf = bi;
    if (bf && bf.t && !fell(G, bf)) { const t = G.map.trees[bf.t - 1]; return hyp(t.x - p.x, t.y - p.y) < t.r + 38 ? { ...inp, climb: climbable(G, p) === bf.t } : spread(G, p, route(G, p, bf.x, bf.y), 90); }
    return bf && hyp(bf.x - p.x, bf.y - p.y) > (bf.t ? 62 : 24) ? spread(G, p, route(G, p, bf.x, bf.y), 90) : inp;
  }

  function tick(G, dt, rand = Math.random) {
    G.k = (G.k + 1) % 1e6;
    if (G.ph === 'lobby') return;
    G.tl -= dt;
    if (G.tl <= 0) {
      if (G.ph === 'story') { G.ph = 'draw'; G.tl = T.draw; }
      else if (G.ph === 'draw') { G.ph = 'hide'; G.tl = T.hide; }
      else if (G.ph === 'hide') { G.ph = 'play'; G.tl = DUR[G.du].play; ev(G, 'go'); }
      else if (live(G)) { G.tl = 0; finish(G, 'g', G.ph === 'hunt' ? 'hunt' : 'time'); }
      else { G.ph = 'lobby'; G.tl = 0; G.pl = []; G.pr = []; return; }
    }
    if (G.ph !== 'hide' && !live(G)) return;
    for (const p of G.pl) {
      for (const f of ['cd', 'inv', 'st', 'sl', 'rd', 'rv', 'sg', 'cm', 'ft']) p[f] = Math.max(0, (p[f] || 0) - dt);
      if (!p.ft) p.fx = 0;
      if (p.bot) { move(G, p, unjam(p, bot(G, p, dt, rand), dt), dt); if (p.id !== G.gid && !p.cg && !p.tr && p.mv) apart(G, p); }
    }
    if (live(G)) world(G, dt, rand); if (G.ph === 'hunt') shots(G, dt);
    const ms = monkeys(G), g = gorilla(G);
    for (const p of ms) {
      if (p.cg) continue;
      if (G.ph === 'hunt') { p.ep = 0; if (p.am < 6 && (p.rc = (p.rc || 0) + dt) > 1.6) { p.rc = 0; p.am++; } continue; }
      // Banana debaixo de uma jaula: dá para pegar de mais longe, senão ficaria presa.
      const i = G.map.food.findIndex((f, i) => i < G.bn && !G.ea[i] && (fell(G, f) && !p.tr ? hyp(f.x - p.x, f.y - p.y) < G.map.trees[f.t - 1].r + 48 : f.t || p.tr ? f.t === p.tr && p.z > .85 : hyp(f.x - p.x, f.y - p.y) < (ms.some(c => c.cg && hyp(c.x - f.x, c.y - f.y) < CAGE + 12) ? 70 : 44)));
      if (i < 0) { p.ep = 0; continue; }
      p.ep += dt / EAT[G.bt];
      if (p.ep >= 1) { p.ep = 0; G.ea[i] = 1; p.am = Math.min(20, p.am + 1); p.cb = p.cm > 0 ? p.cb + 1 : 1; p.cm = 11; p.$ += 3 + (p.cb > 2 ? 1 : 0); p.ate++; ev(G, 'eat', p.id, p.cb, G.map.food[i].x, G.map.food[i].y); }
    }
    if (!live(G)) return;
    for (const c of ms) { // Quem está preso: ep é o quanto a jaula dele já abriu.
      if (!c.cg) continue; const saver = ms.find(p => !p.cg && !p.tr && hyp(p.x - c.x, p.y - c.y) < FREE_R);
      const k = (c.sg > 0 ? 1.6 : 1) * (twist(G) === 4 ? 2 : 1); c.ep = saver ? c.ep + dt / T.free * k : c.sg > 0 ? Math.max(c.ep - dt / T.free, Math.min(.45, c.ep + dt * .12)) : Math.max(0, c.ep - dt / T.free * .5);
      if (c.ep >= 1) { c.cg = 0; c.ep = 0; c.tp++; c.inv = 3; saver.$ += 10; saver.fr++; ev(G, 'free', saver.id, c.id, c.x, c.y); }
    }
    if (ms.every(p => p.cg)) finish(G, 'g', 'cage');
    else if (G.ph === 'play' && G.ea.every(x => x)) { // Acabaram as bananas: armas liberadas.
      G.ph = 'hunt'; G.tl = DUR[G.du].hunt; G.wt = 0; ev(G, 'hunt');
      for (const p of ms) p.am = Math.min(20, p.am + 6);
    }
  }

  // Achados, reviravoltas e pedras do vulcão.
  function world(G, dt, rand) {
    const ms = monkeys(G), g = gorilla(G), rain = twist(G) === 6; if (rain) G.nx = Math.min(G.nx, 2.5);
    if ((G.nx -= dt) <= 0) {
      G.nx = G.ph === 'hunt' ? 11 : 15; const free = G.map.spots.map((_, i) => i).filter(i => !G.it.some(o => o[0] === i) && !G.pl.some(p => hyp(p.x - G.map.spots[i].x, p.y - G.map.spots[i].y) < 150));
      if (free.length && G.it.length < (rain ? 4 : 3)) { const jail = ms.some(p => p.cg) && !G.it.some(o => o[1] === 4), t = jail && rand() < .4 ? 4 : 1 + Math.floor(rand() * 3), i = free[Math.floor(rand() * free.length)]; G.it.push([i, t]); ev(G, 'item', '', t, G.map.spots[i].x, G.map.spots[i].y); }
    }
    G.it = G.it.filter(o => {
      const s = G.map.spots[o[0]], p = s && G.pl.find(p => !p.cg && !p.tr && !(p.st > 0) && hyp(p.x - s.x, p.y - s.y) < (p === g ? 58 : 46)); if (!p) return !!s;
      let t = p === g ? o[1] === 1 ? 1 : 5 : o[1];
      if (t === 4) { const c = ms.filter(m => m.cg).sort((a, b) => hyp(g.x - b.x, g.y - b.y) - hyp(g.x - a.x, g.y - a.y))[0]; if (c) { c.cg = c.ep = 0; c.tp++; c.inv = 3; p.$ += 10; p.fr++; ev(G, 'free', p.id, c.id, c.x, c.y); } else t = 1; }
      if (t !== 4) { p.fx = t; p.ft = ITEMS[t].t; } p.$ += 2; ev(G, 'take', p.id, t, s.x, s.y); return false;
    });
    // Começa na metade da coleta (por tempo ou por bananas) e de novo no meio da caçada.
    if (G.wt > 0) G.wt = Math.max(0, G.wt - dt);
    else if (G.ph === 'play' ? G.wn < 1 && (G.tl < DUR[G.du].play * .55 || G.ea.filter(Boolean).length > G.bn * .4) : G.wn < 2 && G.tl < DUR[G.du].hunt * .7) { G.wn = G.ph === 'play' ? 1 : 2; G.wt = WX; ev(G, 'warn', '', G.mp); }
    if (twist(G) === 2 && (G.mx = (G.mx || 0) - dt) <= 0) { // pedra: marca o chão e cai 1,5 s depois, perto de alguém
      G.mx = .9; const l = G.pl.filter(p => !p.cg), p = l[Math.floor(rand() * l.length)], a = rand() * 6.28, d = 30 + rand() * 190; if (p) { const x = clamp(p.x + Math.cos(a) * d, 60, W - 60), y = clamp(p.y + Math.sin(a) * d, 70, H - 60); G.mt.push([x, y, 1.5]); ev(G, 'rock', '', '', x, y); }
    }
    G.mt = (G.mt || []).filter(o => { if ((o[2] -= dt) > 0) return true; for (const p of G.pl) if (!p.cg && !p.tr && !(p.inv > 0) && p.fx !== 6 && hyp(p.x - o[0], p.y - o[1]) < 88) { if (p.fx === 3) { p.fx = p.ft = 0; p.inv = 1; } else { p.st = Math.max(p.st, 1); p.inv = Math.max(p.inv, 1.8); } } return false; });
  }

  const r1 = v => Math.round(v * 10) / 10;
  const pack = G => ({
    e: G.e, k: G.k, ph: G.ph, tl: r1(G.tl), sd: G.sd, r: G.r, bn: G.bn, ea: G.ea.join(''), hp: G.hp, hm: G.hm, gid: G.gid, lg: G.lg, win: G.win, why: G.why, nb: G.nb, mp: G.mp, mq: G.mq, bt: G.bt, du: G.du, wt: r1(G.wt), wn: G.wn, it: G.it, en: G.en,
    pl: G.pl.map(p => [p.id, (p.cg ? 1 : 0) | (p.bot ? 2 : 0) | (p.mv ? 4 : 0), Math.round(p.x), Math.round(p.y), p.f, p.am, p.$, p.w, p.tp, r1(p.inv), r1(p.st), r1(p.sl), p.atk, p.c, Math.round(p.ep * 100) / 100, p.ate, (p.k || 0) * 100 + (p.j || 0), p.fs || 0, p.tr || 0, Math.round((p.z || 0) * 100) / 100, p.fx || 0, r1(p.ft || 0), p.fr || 0, p.dm || 0, p.id === G.gid ? Math.ceil(p.rd || 0) : 0]),
    pr: G.pr.map(b => [b.i, b.t, Math.round(b.x), Math.round(b.y), Math.round(b.vx), Math.round(b.vy), Math.round(b.l * 100) / 100, b.o, b.h, b.u || 0]), ev: G.ev
  });
  // Aplica um retrato recebido. Tudo vem de outra pessoa: força tipos e limites.
  function unpack(G, s, me) {
    const mp = clamp(num(s.mp) | 0, 0, MAPS.length - 1); G.mq = clamp(num(s.mq) | 0, 0, MAPS.length); G.bt = clamp(num(s.bt ?? 1) | 0, 0, EAT.length - 1); G.du = clamp(num(s.du ?? 1) | 0, 0, DUR.length - 1); G.wt = clamp(num(s.wt), 0, WX); G.wn = clamp(num(s.wn) | 0, 0, 2); G.nx = 8; G.mt = []; // o necessário para assumir a sala se o anfitrião sair
    if (num(s.sd) !== G.sd || mp !== G.mp) { G.sd = num(s.sd); G.mp = mp; G.map = makeMap(G.sd, mp); }
    for (const f of ['e', 'k', 'tl', 'r', 'hp', 'nb', 'en']) G[f] = num(s[f]);
    for (const f of ['ph', 'gid', 'lg', 'win', 'why']) G[f] = String(s[f] || '');
    G.hm = Math.max(1, num(s.hm)); G.fu = G.hp <= G.hm * .2 ? 2 : G.hp <= G.hm * .5 ? 1 : 0; G.bn = clamp(num(s.bn), 0, G.map.food.length); G.ea = [...String(s.ea || '')].slice(0, G.bn).map(Number);
    G.it = (Array.isArray(s.it) ? s.it : []).slice(0, 4).filter(Array.isArray).map(a => [num(a[0]) | 0, clamp(num(a[1]) | 0, 1, 4)]).filter(a => G.map.spots[a[0]]);
    const old = new Map(G.pl.map(p => [p.id, p]));
    G.pl = (Array.isArray(s.pl) ? s.pl : []).slice(0, MAXP).filter(Array.isArray).map(a => {
      const id = String(a[0]), had = old.get(id), p = had || { id, cd: 0, dT: 0, dC: 0 }, n = a.map(num);
      const mine = id === me && had && p.tp === n[8];
      if (!mine) { if (id === me && had && p.tr && !n[18]) p.tc = 4; p.tr = clamp(num(n[18]) | 0, 0, G.map.trees.length); p.z = p.tr ? clamp(num(n[19]), 0, 1) : 0; if (id !== me || !had) p.cu = p.tr ? 1 : 0; else if (!p.tr) p.cu = 0; p.x = n[2]; p.y = n[3]; p.f = n[4] < 0 ? -1 : 1; p.mv = n[1] & 4 ? 1 : 0; }
      Object.assign(p, { cg: n[1] & 1, bot: n[1] & 2 ? 1 : 0, am: n[5], $: n[6], w: clamp(n[7] | 0, 0, WEAPONS.length - 1), tp: n[8], inv: n[9], st: n[10], sl: n[11], atk: n[12], c: clamp(n[13] | 0, 0, 7), ep: n[14], ate: n[15], k: clamp(Math.floor(num(n[16]) / 100), 0, SKM.length - 1), j: clamp(num(n[16]) % 100 | 0, 0, SKG.length - 1), fs: clamp(num(n[17]) | 0, 0, FESTS.length - 1), fx: clamp(num(n[20]) | 0, 0, ITEMS.length - 1), ft: num(n[21]), fr: num(n[22]), dm: num(n[23]), rd: num(n[24]) });
      return p;
    });
    G.pr = (Array.isArray(s.pr) ? s.pr : []).slice(0, 40).filter(Array.isArray).map(a => { const n = a.map(num); return { i: n[0], t: clamp(n[1] | 0, 0, WEAPONS.length - 1), x: n[2], y: n[3], vx: n[4], vy: n[5], l: n[6], o: String(a[7]), h: n[8], u: n[9] ? 1 : 0 }; });
    G.ev = (Array.isArray(s.ev) ? s.ev : []).slice(-8).filter(Array.isArray).map(a => [num(a[0]), String(a[1]), String(a[2]), String(a[3]), num(a[4]), num(a[5])]);
  }
  return { DUR, ITEMS, ROAR, TWISTS, WX, WARN, CALM, twist, windA, pondR, TIDE, wade, lift, inRiver, fell, special, tale, B, EAT, W, H, CX, CY, CAGE, FREE_R, MAXP, T, WEAPONS, SKM, SKG, FESTS, RAR, CHESTS, MISSIONS, MAPS, botSkin, BOTS, hyp, num, clamp, rng, makeMap, newGame, climbable, solids, gorilla, monkeys, inBush, live, start, move, act, tick, pack, unpack };
})();
if (typeof module !== 'undefined') module.exports = Sim;
