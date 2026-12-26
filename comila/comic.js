// Comila: as histórias em quadrinhos do começo da partida, da vitória dos macacos e da vitória do gorila. Cada quadro é uma cena 3D fotografada
// uma vez, com contorno a nanquim e retícula, estrelando quem está na sala.
const Comic = (() => {
  const $ = id => document.getElementById(id), T3 = window.THREE, S = Sim, at = Art.at, SIZE = 620, TAU = Math.PI * 2;
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  // Quando cada quadro entra (segundos) e suas bordas na página, em %: [cima esq., cima dir., baixo esq., baixo dir.]
  const AT = [0, 4.4, 8.6, 13, 17, 21.8], CUT = [[0, 35.4, 0, 31.4], [36.4, 65, 32.4, 69], [66, 100, 70, 100], [0, 29, 0, 34], [30, 67, 35, 63], [68, 100, 64, 100]];
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a.at(-1);
  const TEXT = [
    n => `<p class="cap">${list(n.length > 3 ? [...n.slice(0, 2), 'a turma'] : n)} foram passear na floresta.</p><p class="say" style="right:7%;top:35%;--t:26%">Sigam-me! Eu sei o caminho!</p>`,
    () => `<p class="cap" style="left:11%">Três horas depois…</p><p class="say" style="left:9%;top:17%;--t:62%">Já passamos por esta árvore!</p><p class="say b" style="right:9%;top:37%;--t:66%">Estamos PERDIDOS!</p>`,
    () => `<p class="cap">Até que a barriga roncou… e a floresta respondeu.</p><p class="pow" style="left:7%;top:29%">BANANAS!</p>`,
    () => `<p class="cap">Só que aquele lugar já tinha dono.</p><p class="pow red" style="left:14%;top:52%">GRRRR!</p>`,
    () => `<p class="say" style="left:12%;top:5%;--t:45%">É tudo MEU! Não divido nem a casca!</p><p class="cap low" style="right:12%">E o gorila não quis nem conversa.</p>`,
    () => `<p class="cap" style="left:11%">Se ele não divide, a turma come tudo!</p><p class="pow" style="right:8%;top:27%">COMILA!</p><p class="cap low">Mas cuidado: um de vocês vai virar o gorila…</p>`
  ];

  // Epílogo: os macacos ganharam, mas gastaram toda a comida como munição.
  const TALE = {
    AT: [0, 4.2, 8, 12, 16], CUT: [[0, 35.4, 0, 31.4], [36.4, 68, 32.4, 64], [69, 100, 65, 100], [0, 37, 0, 41], [38, 100, 42, 100]], TEXT: [
      n => `<p class="cap">${list(n.length > 3 ? [...n.slice(0, 2), 'a turma'] : n)} ${n.length > 1 ? 'jogaram' : 'jogou'} TODAS as bananas no gorila!</p><p class="pow" style="left:9%;top:50%">SPLAFT!</p>`,
      (n, b) => `<p class="cap" style="left:12%">E ${b} caiu durinho no chão.</p><p class="pow red" style="right:12%;top:24%">POF!</p>`,
      () => `<p class="cap" style="left:11%">Hora de comer! Só que…</p><p class="say" style="left:14%;top:19%;--t:55%">Cadê as bananas?</p><p class="cap low">Só sobrou casca.</p>`,
      n => `<p class="say" style="left:8%;top:5%;max-width:84%;--t:50%">Gastamos TUDO no gorila!</p><p class="pow" style="left:12%;top:30%">RONC!</p><p class="cap low" style="right:14%">E ${n.length > 1 ? 'continuaram' : 'continuou'} com fome…</p>`,
      n => `<p class="cap" style="left:7%">Mas o que importa é que…</p><p class="say" style="left:22%;top:15%;--t:48%">DERROTAMOS O GORILA!</p><p class="cap low">Com fome, sim. Mas ${n.length > 1 ? 'campeões' : 'com a vitória'}!</p>`
    ]
  }, OPEN = { AT, CUT, TEXT };
  // Epílogo do gorila: o primeiro quadro conta como ele venceu (jaulas, tempo esgotado ou caçada).
  const FEAST = {
    AT: [0, 4.2, 8, 12, 16], CUT: [[0, 40, 0, 36], [41, 70, 37, 66], [71, 100, 67, 100], [0, 40, 0, 36], [41, 100, 37, 100]], TEXT: [
      (n, b, y) => y === 'cage' ? `<p class="cap">${b} prendeu ${n.length > 1 ? 'a turma toda' : n[0]}!</p><p class="pow" style="left:9%;bottom:1%">CLANC!</p>`
        : y === 'time' ? `<p class="cap">O sol se pôs, e ainda sobravam bananas!</p><p class="pow red" style="left:12%;top:58%">ACABOU!</p>`
        : `<p class="cap">A turma atirou o que tinha… e ${b} nem balançou!</p><p class="pow red" style="left:9%;top:58%">HA HA HA!</p>`,
      (n, b) => `<p class="cap" style="left:11%">E ${b} foi direto para o banquete.</p><p class="pow" style="right:14%;bottom:10%">NHAC!</p>`,
      (n, b, y) => `<p class="say" style="left:14%;top:5%;--t:50%">Dá só uminha?</p><p class="pow" style="right:9%;top:27%">RONC!</p><p class="cap low">${n.length > 1 ? 'Os macacos ficaram' : n[0] + ' ficou'} só olhando…</p>`,
      () => `<p class="say" style="left:9%;top:5%;max-width:80%;--t:52%">Tá bom… toma uma CASCA!</p>`,
      (n, b) => `<p class="cap" style="left:7%">E ${b} continuou sendo…</p><p class="pow" style="left:7%;top:23%">O REI DA<br>FLORESTA!</p><p class="cap low">Mas ${n.length > 1 ? 'a turma' : n[0]} já planeja a revanche!</p>`
    ]
  };

  let geo = null;
  function props() { // árvores e moitas feitas uma vez só
    const th = Art.THEMES[0]; return geo ||= { palm: Art.pick(th, 0, .5, 26), kapok: Art.pick(th, 4, .3, 26), palm2: Art.pick(th, 1, .8, 26), bush: th.bush(.3, 60), rock: Art.rock(.4, 32, th.rock), tuft: Art.tuft, flower: Art.flower, floor: new T3.CircleGeometry(1500, 40).rotateX(-Math.PI / 2), path: new T3.CircleGeometry(1, 40).rotateX(-Math.PI / 2), pile: Art.merge([[Art.ball, '#e0a812', at(0, 0, 0, 40, 30, 40)]]) };
  }
  const flat = c => new T3.MeshBasicMaterial({ color: c, fog: false });

  // Monta a cena do quadro i: macacos no eixo x, câmera olhando de frente (z positivo).
  function scene(i, cast, boss, why) {
    const g = props(), sc = new T3.Scene(), cam = new T3.PerspectiveCamera(34, 1, 5, 4000), dusk = i === 1, red = i === 3 || i === 4, sunset = i === 12 || i === 13 || i === 22 || i === 23 || (i === 20 && why === 'time');
    const [sky, base, path, sunC, sunP, amb] = dusk ? ['#2c3f7d', '#1f5a4a', '#4d6350', '#9db4ff', 1.7, 1.15] : sunset ? ['#f7a35c', '#5f8a45', '#c99a5e', '#ffd2a0', 2.3, 1.3] : i === 10 || i === 20 ? ['#ff6a3a', '#4a7a30', '#b98a4a', '#ffe0b0', 2.6, 1.5] : i === 3 ? ['#e8532a', '#3c5a2a', '#7a5a34', '#ffb070', 2.3, 1.2] : red ? ['#ffb02e', '#4a7a30', '#b98a4a', '#ffe0b0', 2.5, 1.4] : i === 5 || i === 14 || i === 21 || i === 24 ? ['#ffd84a', '#3f9a46', '#d8a862', '#fff3d0', 2.6, 1.5] : ['#8fdcf5', '#4fae4e', '#d8a862', '#fff3d0', 2.6, 1.5];
    sc.background = new T3.Color(sky); sc.fog = new T3.Fog(sky, 520, 1500);
    const sun = new T3.DirectionalLight(sunC, sunP); sun.position.set(-160, 340, 230); sun.castShadow = true; sun.shadow.mapSize.setScalar(1024); sun.shadow.normalBias = 1.5; Object.assign(sun.shadow.camera, { left: -330, right: 330, top: 330, bottom: -330, near: 20, far: 1000 }); sc.add(sun, new T3.HemisphereLight('#e8f6ff', '#4a7a3a', amb));
    const add = (q, x, z, s = 1, y = 0, ry = 0, m = Art.MAT.leaf) => { const o = Art.mesh(q, m); o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = ry; o.receiveShadow = true; sc.add(o); return o; };
    const solid = Art.MAT.solid, toon = c => new T3.MeshToonMaterial({ color: c });
    const fl = add(g.floor, 0, 0, 1, 0, 0, toon(base)); fl.castShadow = false; const pa = add(g.path, 0, 30, 1, .6, 0, toon(path)); pa.scale.set(i === 0 ? 900 : 230, 1, i === 0 ? 70 : 120); pa.castShadow = false;
    const mk = (k, x, z, ry, o, s = 1) => { const c = cast[k % cast.length], a = Art.monkey(c.c, c.k); Art.pose(a, { t: k * .37, ...o }); a.g.position.set(x, 0, z); a.g.rotation.y = ry; a.g.scale.setScalar(s); sc.add(a.g); return a; };
    const n = Math.min(cast.length, 5), F = -Math.PI / 2; // F: de frente para a câmera
    const trees = l => l.forEach(([q, x, z, s, r = 0]) => add(g[q], x, z, s, 0, r)), grass = (l, q = 'tuft') => l.forEach(([x, z, s = 1.4]) => add(g[q], x, z, s));
    if (i === 0) {
      trees([['kapok', -150, -170, .9], ['palm', 95, -130, .95], ['palm2', 250, -260, 1], ['kapok', 330, -420, 1], ['palm', -330, -330, 1], ['palm2', -20, -380, 1], ['bush', 160, -60, .5], ['bush', -120, -70, .45]]); grass([[-70, 95], [20, 110], [90, 90], [130, -20]]); grass([[-40, 105, 1.6], [70, 112, 1.6], [110, 60, 1.6]], 'flower');
      for (let k = Math.min(n, 4) - 1; k >= 0; k--) { const a = mk(k, 62 - k * 47, 30 + (k % 2) * 12 - k * 5, -.5, { mv: 1, t: .1 + k * .13 }); if (!k) a.aR.rotation.set(.25, 0, 2.3); }
      cam.position.set(10, 66, 330); cam.lookAt(-4, 74, 0);
    }
    if (i === 1) {
      trees([['kapok', -95, -70, 1.05], ['kapok', 125, -95, 1.1], ['palm2', 20, -210, 1.1], ['kapok', -240, -230, 1.2], ['palm', 260, -260, 1.2], ['kapok', 40, -400, 1.3], ['bush', -110, 20, .5], ['bush', 118, 10, .55]]); grass([[-60, 100], [60, 108], [0, 118], [-95, 70]]);
      for (const [x, y, z, s] of [[-108, 42, 62, 4.4], [106, 40, 58, 4.6], [36, 62, -150, 7], [-62, 72, -130, 6]]) for (const d of [-1, 1]) { const e = add(Art.ball, x + d * s * 1.7, z, s, y, 0, flat('#ffe14a')), p = add(Art.ball, x + d * s * 1.7, z + s * .8, s * .42, y, 0, flat('#14100c')); e.castShadow = p.castShadow = false; }
      const m = Math.min(n, 3); for (let k = 0; k < m; k++) mk(k, (k - (m - 1) / 2) * 56, 28 + (k === 1 ? 14 : 0), F + (k - (m - 1) / 2) * .4, { sad: 1 });
      cam.position.set(0, 74, 320); cam.lookAt(0, 72, 0);
    }
    if (i === 2) {
      trees([['palm', -140, -110, 1], ['palm2', 140, -130, 1], ['palm', 10, -300, 1.1], ['kapok', -290, -330, 1.1], ['kapok', 300, -340, 1.1]]);
      for (let k = 0; k < 46; k++) { const r = 118 * Math.sqrt(1 - k / 46), a = k * 2.4; add(Art.bunch, Math.cos(a) * r, -62 + Math.sin(a) * r * .5, 1.7, 10 + k * 1.75, a, solid); } { const p = add(g.pile, 0, -62, 2.2, 0, 0, solid); p.scale.set(2.4, 2.3, 1.2); }
      for (const [x, z] of [[-92, 62], [88, 74], [-36, 104], [46, 108], [120, 30]]) add(Art.bunch, x, z, 1.5, 9, x, solid);
      for (let k = 0; k < n; k++) mk(k, (k - (n - 1) / 2) * (n > 3 ? 40 : 54), 44 + (k % 2) * 18, F + (k - (n - 1) / 2) * .22, { cheer: 1, t: .2 + k * .21 });
      cam.position.set(0, 88, 345); cam.lookAt(0, 82, 0);
    }
    if (i === 3) {
      trees([['kapok', -190, -150, 1.2], ['palm2', 190, -160, 1.2], ['kapok', 270, -330, 1.3], ['palm', -300, -340, 1.3]]);
      const o = Art.gorilla(0); Art.pose(o, { rage: 1, t: .05 }); o.g.scale.setScalar(1.75); o.g.position.set(0, 0, -110); o.g.rotation.y = F; sc.add(o.g);
      const m = Math.min(n, 3); for (let k = 0; k < m; k++) mk(k, (k - (m - 1) / 2) * 52, 82, -F + (k - (m - 1) / 2) * .3, { cheer: 0, sad: 1, hop: .12 }, .82);
      sun.position.set(60, 300, -200); sc.add(new T3.DirectionalLight('#ffca90', .9)); cam.position.set(0, 46, 370); cam.lookAt(0, 112, 0);
    }
    if (i === 4) {
      trees([['bush', -200, -90, .8], ['bush', 200, -100, .8], ['palm', -170, -230, 1.1], ['palm2', 180, -240, 1.1]]);
      const o = Art.gorilla(0); Art.pose(o, {}); o.g.rotation.y = F + .12; o.aL.rotation.set(.35, 0, 1.15); o.aR.rotation.set(-.35, 0, 1.15); o.head.rotation.z = -.05; sc.add(o.g);
      for (let k = 0; k < 40; k++) { const r = 84 * Math.sqrt(1 - k / 40), a = k * 2.4; add(Art.bunch, Math.cos(a) * r, 74 + Math.sin(a) * r * .32, 1.5, 6 + k * 1.05, a, solid); }
      cam.position.set(0, 96, 330); cam.lookAt(0, 92, 0);
    }
    if (i === 5) {
      trees([['palm', -170, -150, 1], ['palm2', 170, -160, 1], ['bush', -130, -40, .55], ['bush', 130, -45, .55]]); grass([[-90, 100], [84, 104]]);
      for (let k = n - 1; k >= 0; k--) { const q = k ? Math.ceil(k / 2) * (k % 2 ? 1 : -1) : 0, a = mk(k, q * 43, 62 - Math.abs(q) * 26, F - q * .12, { hold: cast[k].w }); a.aR.rotation.set(.3, 0, 2.5); a.aL.rotation.set(-.55, 0, .5); }
      cam.position.set(0, 40, 300); cam.lookAt(0, 72, 0);
    }
    // ---- Epílogo (quadros 10 a 14)
    const loose = (w, x, y, z, s, r) => { const o = Art.weapon(w); o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.set(...r); sc.add(o); return o; };
    const peels = l => l.forEach(([x, z, s = 1.3], k) => loose(1, x, 4, z, s, [0, k * 1.7, 0]));
    if (i === 10) {
      trees([['kapok', -190, -170, 1.2], ['palm2', 190, -180, 1.2], ['palm', -300, -340, 1.3]]);
      const o = Art.gorilla(boss); Art.pose(o, { hurt: 0, t: .3 }); o.aL.rotation.set(-.6, 0, 2.2); o.aR.rotation.set(.6, 0, 2.2); o.b.rotation.z = .2; o.head.rotation.z = .2; o.g.scale.setScalar(1.5); o.g.position.set(0, 0, -100); o.g.rotation.y = F; sc.add(o.g);
      for (const [x, y, z, s, r] of [[-58, 150, -20, 1.7, 1], [48, 168, -30, 1.7, 2.4], [6, 118, 0, 1.6, 4], [-26, 196, -40, 1.6, 5], [78, 112, 10, 1.7, .4], [-84, 104, 20, 1.6, 3], [34, 88, 40, 1.4, 5.6]]) loose(0, x, y, z, s, [r, r * 1.7, r * .6]);
      for (const [x, y] of [[-24, 92], [30, 74], [8, 128]]) loose(1, x, y, -34, 1.3, [1.3, 0, x]);
      const m = Math.min(n, 3); for (let k = 0; k < m; k++) mk(k, (k - (m - 1) / 2) * 44, 92 - (k % 2) * 16, -F + (k - (m - 1) / 2) * .3, { hold: 0, swing: .9 - k * .25, hop: k % 2 * .3 }, .82);
      cam.position.set(0, 60, 370); cam.lookAt(0, 104, 0);
    }
    if (i === 11) {
      trees([['palm', -150, -170, 1.1], ['palm2', 160, -190, 1.1], ['kapok', 20, -330, 1.2]]); grass([[-110, 80], [120, 70]]);
      const o = Art.gorilla(boss); Art.pose(o, { stun: 1, t: .4 }); o.b.rotation.set(0, 0, 1.45); o.b.position.set(46, 24, 0); o.aL.rotation.set(-1.3, 0, .6); o.aR.rotation.set(1.3, 0, .6); o.stars.visible = false; o.g.rotation.y = -.32; o.g.position.set(16, 0, 0); sc.add(o.g);
      for (let k = 0; k < 5; k++) { const a = k * TAU / 5, e = add(Art.cone, -58 + Math.cos(a) * 32, 6 + Math.sin(a) * 24, 1, 100 + Math.sin(a) * 5, 0, flat('#ffe14a')); e.scale.set(7, 12, 7); e.castShadow = false; }
      peels([[-96, 76], [-40, 92, 1.5], [24, 78], [76, 96, 1.4], [112, 40], [-130, 20], [90, -40]]);
      cam.position.set(0, 120, 320); cam.lookAt(0, 62, 0);
    }
    if (i === 12) {
      trees([['palm', -150, -150, 1], ['palm2', 160, -170, 1], ['kapok', 0, -340, 1.1]]);
      const m = Math.min(n, 3); for (let k = 0; k < m; k++) { const a = mk(k, (k - (m - 1) / 2) * 60, 20 + (k === 1 ? 12 : 0), F + (k - (m - 1) / 2) * .5, {}); a.aL.rotation.set(.55, 0, .9); a.aR.rotation.set(-.55, 0, .9); a.head.rotation.x = k % 2 ? -.25 : .2; }
      peels([[-84, 76], [-30, 100, 1.5], [36, 84], [80, 104, 1.4], [112, 40], [-116, 26], [4, 62, 1.1], [60, -40], [-50, -50]]);
      cam.position.set(0, 92, 320); cam.lookAt(0, 62, 0);
    }
    if (i === 13) {
      trees([['bush', -130, -70, .7], ['bush', 130, -80, .7], ['palm', -120, -230, 1.1]]);
      const m = Math.min(n, 2); for (let k = 0; k < m; k++) { const a = mk(k, (k - (m - 1) / 2) * 66, 40, F + (k - (m - 1) / 2) * .5, {}); a.aL.rotation.set(-.5, 0, .95); a.aR.rotation.set(.5, 0, .95); a.head.rotation.z = -.28; a.b.rotation.z = -.08; }
      peels([[-54, 88], [58, 92], [0, 96, 1.1]]);
      cam.position.set(0, 66, 270); cam.lookAt(0, 62, 0);
    }
    if (i === 14) {
      trees([['palm', -230, -190, 1.1], ['palm2', 240, -200, 1.1], ['kapok', -330, -330, 1.2], ['bush', -200, -60, .6], ['bush', 205, -70, .6]]); grass([[-170, 90], [170, 96], [-60, 112], [70, 110]]); grass([[-140, 100, 1.6], [130, 70, 1.6]], 'flower');
      const o = Art.gorilla(boss); Art.pose(o, { stun: 1, t: .4 }); o.b.rotation.set(0, 0, 1.45); o.b.position.set(46, 24, 0); o.stars.visible = false; o.g.scale.setScalar(1.15); o.g.position.set(0, 0, -62); sc.add(o.g);
      for (let k = n - 1; k >= 0; k--) { const q = k ? Math.ceil(k / 2) * (k % 2 ? 1 : -1) : 0; mk(k, q * 56, 46 - Math.abs(q) * 8, F - q * .1, { cheer: 1, t: .2 + k * .21 }); }
      peels([[-120, 60], [116, 40], [-30, 92], [40, 96]]);
      cam.position.set(0, 80, 395); cam.lookAt(0, 84, 0);
    }
    // ---- Epílogo do gorila (quadros 20 a 24)
    const heap = (x, z, w, h, c) => { for (let k = 0; k < c; k++) { const r = w * Math.sqrt(1 - k / c), a = k * 2.4; add(Art.bunch, x + Math.cos(a) * r, z + Math.sin(a) * r * .5, 1.7, 9 + k * h / c, a, solid); } const p = add(g.pile, x, z, 1, 0, 0, solid); p.scale.set(w / 50, h / 36, w / 95); };
    const king = (x, z, s, ry, y = 0) => { const o = Art.gorilla(boss); Art.pose(o, { t: .3 }); o.g.scale.setScalar(s); o.g.position.set(x, y, z); o.g.rotation.y = ry; sc.add(o.g); return o; };
    if (i === 20) {
      trees([['kapok', -210, -170, 1.2], ['palm2', 210, -180, 1.2], ['palm', -320, -340, 1.3], ['kapok', 330, -330, 1.3]]);
      const o = king(0, -90, 1.5, F), m = Math.min(n, why === 'cage' ? 2 : 3); Art.pose(o, { rage: 1, t: .05 });
      if (why === 'cage') for (let k = 0; k < m; k++) { const x = (k - (m - 1) / 2) * 118, z = 50 + (k % 2) * 10, a = mk(k, x, z, F, { sad: 1 }, .9); a.g.position.y = 5; add(Art.cage(), x, z, .92, 0, -.3, solid); }
      else if (why === 'time') { heap(-128, -50, 52, 62, 22); heap(132, -56, 46, 52, 18); for (let k = 0; k < m; k++) mk(k, (k - (m - 1) / 2) * 62, 74, F + (k - (m - 1) / 2) * .3, { sad: 1 }, .9); }
      else { for (const [x, y, z, r] of [[-112, 150, -40, 1], [108, 170, -40, 2.4], [-94, 72, -10, 4], [100, 88, 0, 5]]) loose(0, x, y, z, 1.7, [r, r * 1.7, r * .6]); for (let k = 0; k < m; k++) mk(k, (k - (m - 1) / 2) * 56, 90, -F + (k - (m - 1) / 2) * .3, { sad: 1 }, .82); }
      cam.position.set(0, 74, 385); cam.lookAt(0, 98, 0);
    }
    if (i === 21) {
      trees([['palm', -170, -170, 1.1], ['palm2', 180, -190, 1.1], ['kapok', 0, -350, 1.2]]);
      const o = king(0, -20, 1.05, F); o.aL.rotation.set(.35, 0, 1.2); o.aR.rotation.set(-.6, 0, 2.05); o.head.rotation.z = .12;
      heap(0, 62, 98, 34, 44); loose(0, 12, 92, 44, 2, [.4, .5, .3]); peels([[-92, 112, 1.5], [70, 118, 1.4], [-20, 128, 1.3]]);
      cam.position.set(0, 100, 330); cam.lookAt(0, 72, 0);
    }
    if (i === 22) {
      const cage = why === 'cage', m = Math.min(n, cage ? 2 : 3); trees([['kapok', -150, -170, 1.1], ['palm', 160, -190, 1.1], ['palm2', 0, -350, 1.1]]);
      for (let k = 0; k < m; k++) { const x = (k - (m - 1) / 2) * (cage ? 98 : 60), z = 10 + (k === 1 ? 12 : 0), a = mk(k, x, z, F - (k - (m - 1) / 2) * .3, {}); a.head.rotation.z = -.2; a.aL.rotation.set(-.5, 0, .95); a.aR.rotation.set(.2, 0, k ? .95 : 1.6); if (cage) { a.g.position.y = 5; add(Art.cage(), x, z, 1, 0, -.3, solid); } }
      if (!cage) { trees([['bush', -112, 62, .42], ['bush', 112, 60, .42]]); peels([[-40, 92], [44, 98, 1.4]]); }
      cam.position.set(0, 84, 330); cam.lookAt(0, 72, 0);
    }
    if (i === 23) {
      trees([['palm', -190, -190, 1.1], ['palm2', 200, -200, 1.1]]);
      const o = king(-54, -40, 1.05, F + .45); o.aR.rotation.set(.2, 0, .2); o.aL.rotation.set(-.5, 0, 1.75); o.head.rotation.z = -.15; const a = mk(0, 50, 50, F - .9, { sad: 1 }, .95); a.head.rotation.z = .3;
      loose(1, 58, 116, 30, 1.6, [.9, .4, .5]); heap(-112, -70, 48, 50, 18); cam.position.set(0, 82, 365); cam.lookAt(0, 82, 0);
    }
    if (i === 24) {
      trees([['palm', -260, -190, 1.1], ['palm2', 265, -200, 1.1], ['kapok', -360, -330, 1.2]]); heap(70, -30, 130, 58, 56);
      const o = king(70, -28, 1.2, F, 56); o.aL.rotation.set(-.4, 0, 2.5); o.aR.rotation.set(.4, 0, 2.5); o.head.rotation.z = .15; const m = Math.min(n, 3);
      for (let k = 0; k < m; k++) mk(k, -138 + k * 46, 84 - k * 12, F + .6, { sad: 1 }, .85);
      cam.position.set(0, 96, 430); cam.lookAt(0, 112, 0);
    }
    return { sc, cam };
  }

  // Cores chapadas, retícula de pontos nas sombras e contorno onde a superfície muda de direção.
  function ink(c, col, nor) {
    const d = col.data, n = nor.data, w = col.width, h = col.height;
    for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p += 4) {
      let r = d[p], g = d[p + 1], b = d[p + 2]; const l = r * .3 + g * .59 + b * .11, u = (x + y) % 7 - 3, v = (x - y + 7000) % 7 - 3, dot = u * u + v * v;
      r = l + (r - l) * 1.22; g = l + (g - l) * 1.22; b = l + (b - l) * 1.22; const k = l < 70 ? dot < 9 ? .62 : 1.05 : l < 125 ? dot < 4 ? .72 : 1.06 : 1.06; r *= k; g *= k; b *= k;
      const q = p + (x < w - 2 ? 8 : 0), s = p + (y < h - 2 ? w * 8 : 0), e = Math.max(Math.abs(n[p] - n[q]) + Math.abs(n[p + 1] - n[q + 1]) + Math.abs(n[p + 2] - n[q + 2]), Math.abs(n[p] - n[s]) + Math.abs(n[p + 1] - n[s + 1]) + Math.abs(n[p + 2] - n[s + 2]));
      if (e > 95) { const f = Math.max(.12, 1 - (e - 95) / 90); r *= f; g *= f; b *= f; }
      d[p] = r; d[p + 1] = g; d[p + 2] = b;
    }
    c.getContext('2d').putImageData(col, 0, 0);
  }
  const nm = T3 && new T3.MeshNormalMaterial({ side: T3.DoubleSide });
  function draw(i, cast, c, ar, boss, why) {
    const { sc, cam } = scene(i, cast, boss, why), bg = sc.background, shots = [], a = Math.min(1.8, Math.max(.5, ar || 1)), w = Math.round(SIZE * a);
    // Quadro estreito: abre a lente para ninguém ficar de fora.
    cam.aspect = a; cam.fov = Math.atan(Math.tan(17 * Math.PI / 180) * Math.max(1, .9 / a)) * 360 / Math.PI; cam.updateProjectionMatrix(); c.width = w; c.height = SIZE;
    View.photo(w, SIZE, (R, grab) => { R.render(sc, cam); shots.push(grab()); sc.overrideMaterial = nm; sc.background = new T3.Color('#7fff7f'); R.render(sc, cam); shots.push(grab()); });
    sc.background = bg; ink(c, ...shots); sc.traverse(o => { if (o.isLight) o.dispose?.(); });
  }

  let key = '', ready = 0, shown = -1, cast = [], wait = 0, B = OPEN, boss = null;
  // Mostra a história no segundo t; com foe ({ n, j, w, y }: o gorila, quem venceu e como) é o epílogo. Devolve o número do quadro quando um novo acaba de entrar, senão -1.
  function play(k, t, who, foe) {
    if (key !== k) {
      key = k; ready = 0; shown = -1; wait = 0; cast = who; boss = foe; B = foe ? foe.w === 'g' ? FEAST : TALE : OPEN; const names = who.map(p => `<b>${esc(p.n)}</b>`);
      $('pages').innerHTML = [0, 3].map(a => `<div class="page" hidden>${[a, a + 1, a + 2].filter(i => i < B.AT.length).map(i => { const [p, q, r, s] = B.CUT[i], L = Math.min(p, r), W = Math.max(q, s) - L, f = v => ((v - L) / W * 100).toFixed(2) + '%'; return `<article class="pn" hidden style="left:${L}%;width:${W}%;--cut:polygon(${f(p)} 0,${f(q)} 0,${f(s)} 100%,${f(r)} 100%)"><div><canvas aria-hidden="true"></canvas></div>${B.TEXT[i](names, foe && `<b>${esc(foe.n)}</b>`, foe?.y)}</article>`; }).join('')}</div>`).join('');
      return -1;
    }
    const P = $('pages').querySelectorAll('.pn'), N = B.AT.length;
    // Um desenho por vez, para não travar a tela; antes do seu horário.
    if (ready < N && ++wait % 3 === 0) { try { const [p, q, r, s] = B.CUT[ready], g = $('pages'); draw(ready + (boss ? boss.w === 'g' ? 20 : 10 : 0), cast, P[ready].querySelector('canvas'), (Math.max(q, s) - Math.min(p, r)) / 100 * g.clientWidth / g.clientHeight, boss?.j, boss?.y); } catch (e) { console.error(e); } ready++; }
    let i = N - 1; while (i > 0 && t < B.AT[i]) i--; i = Math.min(i, ready - 1); if (i <= shown) return -1;
    shown = i; [...$('pages').children].forEach((p, j) => p.hidden = j !== (i > 2 ? 1 : 0)); P.forEach((p, j) => p.hidden = j > i); return i;
  }
  return { play, get at() { return shown; } };
})();
