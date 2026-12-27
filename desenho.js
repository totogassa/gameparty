// Editor de pixel art: um desenho é uma lista de linhas de texto, uma letra por cor e ponto para vazio, como o motor usa em pixel().
const CORES_PIXEL = { P: '#1d1a26', B: '#ffffff', V: '#e8402a', R: '#ff8fb1', L: '#ff8a1f', A: '#ffd23f', G: '#2fa84f', C: '#7ad3f0', Z: '#1f3fd6', M: '#7a4526', N: '#f3c79b', K: '#8b8794', X: '#7b3fc4' };
const NOMES_CORES = { P: 'Preto', B: 'Branco', V: 'Vermelho', R: 'Rosa', L: 'Laranja', A: 'Amarelo', G: 'Verde', C: 'Azul-claro', Z: 'Azul', M: 'Marrom', N: 'Pele', K: 'Cinza', X: 'Roxo' };
const pixelSvg = l => `<svg viewBox="0 0 ${l[0].length} ${l.length}" shape-rendering="crispEdges" aria-hidden="true">${l.map((s, y) => [...s].map((c, x) => CORES_PIXEL[c] ? `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${CORES_PIXEL[c]}"/>` : '').join('')).join('')}</svg>`;

// Abre o editor por cima da janela atual e chama aoSalvar(linhas).
function abrirDesenho(titulo, linhas, aoSalvar) {
  const dlg = document.getElementById('dlg-desenho'), f = dlg.firstElementChild;
  const larg = Math.max(...linhas.map(l => l.length)), alt = linhas.length;
  let g = linhas.map(l => [...l.padEnd(larg, '.')].map(c => CORES_PIXEL[c] ? c : '.')), cor = 'V', modo = 'lapis', espelho = false, voltar = [], mexeu = false, ultimo = null;
  const botao = (id, nome) => `<button type="button" data-f="${id}">${nome}</button>`;
  f.innerHTML = `<h2></h2><div class="folha"><canvas width="${larg * 32}" height="${alt * 32}" style="aspect-ratio:${larg}/${alt}" role="img" aria-label="Folha de desenho"></canvas><div class="mini" aria-hidden="true"></div></div>
    <div class="tintas" role="group" aria-label="Cores">${Object.entries(CORES_PIXEL).map(([c, h]) => `<button type="button" data-cor="${c}" title="${NOMES_CORES[c]}" aria-label="${NOMES_CORES[c]}" style="background:${h}"></button>`).join('')}</div>
    <div class="linha ferramentas">${botao('lapis', 'Lápis')}${botao('balde', 'Balde')}${botao('borracha', 'Borracha')}${botao('espelho', 'Dois lados iguais')}${botao('desfazer', 'Desfazer')}${botao('limpar', 'Limpar tudo')}</div>
    <p role="alert"></p><div class="linha"><button class="cheio" value="ok">Salvar desenho</button><button value="cancelar">Cancelar</button></div>`;
  f.querySelector('h2').textContent = titulo;
  const tela = f.querySelector('canvas'), x = tela.getContext('2d'), alerta = f.querySelector('[role=alert]');
  const texto = () => g.map(l => l.join(''));
  function mostrar() {
    for (let l = 0; l < alt; l++) for (let c = 0; c < larg; c++) {
      const h = CORES_PIXEL[g[l][c]];
      x.fillStyle = h || '#f4eef0'; x.fillRect(c * 32, l * 32, 32, 32);
      if (!h) { x.fillStyle = '#e2d6da'; x.fillRect(c * 32, l * 32, 16, 16); x.fillRect(c * 32 + 16, l * 32 + 16, 16, 16); }
      x.strokeStyle = 'rgba(29,26,38,.22)'; x.lineWidth = 1; x.strokeRect(c * 32 + .5, l * 32 + .5, 31, 31);
    }
    if (espelho) { x.fillStyle = '#1f3fd6'; x.fillRect(larg * 16 - 1.5, 0, 3, alt * 32); }
    f.querySelector('.mini').innerHTML = pixelSvg(texto());
    f.querySelectorAll('[data-cor]').forEach(b => b.setAttribute('aria-pressed', modo !== 'borracha' && b.dataset.cor === cor));
    f.querySelectorAll('[data-f]').forEach(b => { const k = b.dataset.f; if (k === 'espelho') b.setAttribute('aria-pressed', espelho); else if (['lapis', 'balde', 'borracha'].includes(k)) b.setAttribute('aria-pressed', modo === k); });
    f.querySelector('[data-f=desfazer]').disabled = !voltar.length;
  }
  const lembrarPasso = () => { voltar.push(texto()); voltar = voltar.slice(-60); mexeu = true; alerta.textContent = ''; };
  const tinta = () => modo === 'borracha' ? '.' : cor;
  const pintar = (c, l) => { if (c < 0 || l < 0 || c >= larg || l >= alt) return; g[l][c] = tinta(); if (espelho) g[l][larg - 1 - c] = tinta(); };
  function encher(c, l) {
    const de = g[l][c], para = tinta(), fila = [[c, l]];
    if (de === para) return;
    while (fila.length) { const [a, b] = fila.pop(); if (a < 0 || b < 0 || a >= larg || b >= alt || g[b][a] !== de) continue; g[b][a] = para; fila.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
  }
  const casa = e => { const r = tela.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * larg), Math.floor((e.clientY - r.top) / r.height * alt)]; };
  tela.onpointerdown = e => {
    e.preventDefault(); if (ultimo) return;
    try { tela.setPointerCapture(e.pointerId); } catch (_) { /* segue sem captura */ }
    const [c, l] = casa(e); if (c < 0 || l < 0 || c >= larg || l >= alt) return;
    lembrarPasso();
    if (modo === 'balde') { encher(c, l); if (espelho) encher(larg - 1 - c, l); } else { pintar(c, l); ultimo = { id: e.pointerId, c, l }; }
    mostrar();
  };
  tela.onpointermove = e => {
    if (!ultimo || ultimo.id !== e.pointerId) return;
    // Liga os pontos: o dedo rápido pula quadradinhos.
    const [c, l] = casa(e), n = Math.max(Math.abs(c - ultimo.c), Math.abs(l - ultimo.l)); if (!n) return;
    for (let i = 1; i <= n; i++) pintar(Math.round(ultimo.c + (c - ultimo.c) * i / n), Math.round(ultimo.l + (l - ultimo.l) * i / n));
    ultimo.c = c; ultimo.l = l; mostrar();
  };
  tela.onpointerup = tela.onpointercancel = tela.onlostpointercapture = e => { if (ultimo?.id === e.pointerId) ultimo = null; };
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.cor) { cor = b.dataset.cor; if (modo === 'borracha') modo = 'lapis'; }
    else if (b.dataset.f === 'espelho') espelho = !espelho;
    else if (b.dataset.f === 'desfazer') { const a = voltar.pop(); if (a) g = a.map(l => [...l]); }
    else if (b.dataset.f === 'limpar') { lembrarPasso(); g = g.map(l => l.map(() => '.')); }
    else if (b.dataset.f) modo = b.dataset.f;
    else return;
    mostrar();
  };
  f.onsubmit = e => {
    e.preventDefault();
    if (e.submitter?.value !== 'ok') return dlg.close();
    if (g.every(l => l.every(c => c === '.'))) { alerta.textContent = 'A folha está vazia. Desenhe alguma coisa primeiro.'; return; }
    dlg.close(); aoSalvar(texto());
  };
  // O botão Voltar do celular não joga o desenho fora sem querer.
  dlg.oncancel = e => { if (mexeu) { e.preventDefault(); mexeu = false; alerta.textContent = 'Seu desenho ainda não foi salvo. Toque em Salvar desenho ou em Cancelar.'; } };
  mostrar(); dlg.showModal(); dlg.scrollTop = 0;
}

// Acha os desenhos escritos no código: listas de textos do mesmo tamanho, só com as letras das cores.
function desenhosDoCodigo(codigo) {
  const l = [];
  for (const m of codigo.matchAll(/\[\s*(?:(?:'[.PBVRLAGCZMNKX]+'|"[.PBVRLAGCZMNKX]+")\s*,?\s*){3,64}\]/g)) {
    const linhas = [...m[0].matchAll(/['"]([.PBVRLAGCZMNKX]+)['"]/g)].map(a => a[1]), larg = Math.max(...linhas.map(a => a.length));
    if (larg < 3 || larg > 64 || linhas.some(a => a.length !== larg)) continue;
    const nome = codigo.slice(Math.max(0, m.index - 60), m.index).match(/([\p{L}_$][\p{L}\d_$]*)\s*[:=]\s*$/u);
    l.push({ nome: nome ? nome[1] : '', linhas, inicio: m.index, fim: m.index + m[0].length });
  }
  return l;
}
const escreverDesenho = l => '[\n  ' + l.map(a => `'${a}'`).join(',\n  ') + '\n]';
