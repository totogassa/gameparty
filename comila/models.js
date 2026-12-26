// Comila: modelos 3D (macacos, gorila, armas, árvores, jaula) montados por código com three.js.
// Convenção: o personagem olha para +x, y é para cima, origem nos pés.
const Art = (() => {
  const T3 = THREE, TAU = Math.PI * 2;
  const lite = matchMedia('(pointer: coarse)').matches; // celular: menos pontas e menos leituras de textura
  const COLORS = ['#ff5a36', '#ffd21f', '#35b6ff', '#ff7ac0', '#ffffff', '#a873ff', '#ff9f1c', '#3fe0c5'];
  const ramp = new T3.DataTexture(new Uint8Array([95, 170, 225, 255].flatMap(v => [v, v, v, 255])), 4, 1); ramp.needsUpdate = true;
  const toon = (o = {}) => new T3.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, ...o });
  // Relógio, vento e cor do contorno de luz, comuns a todos os materiais; a cena acerta os valores a cada quadro.
  const FX = { uT: { value: 0 }, uWind: { value: 1 }, uRim: { value: new T3.Color('#fff0c8') }, uRimK: { value: .5 }, uNoise: { value: null } };
  // Ruído que se repete sem emenda. r e g: nuvens suaves; b: riscos de grama; a fica cheio.
  FX.uNoise.value = (() => {
    const n = 256, d = new Uint8Array(n * n * 4), R = Sim.rng(77), H = Array.from({ length: 2 }, () => Float32Array.from({ length: 4096 }, R)), s = t => t * t * (3 - 2 * t);
    const oct = (h, x, y, f) => { const u = x / n * f, v = y / n * f, i = Math.floor(u), j = Math.floor(v), a = s(u - i), b = s(v - j), q = (k, l) => h[((l % f) * 64 + (k % f)) % 4096]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
    for (let y = 0, p = 0; y < n; y++) for (let x = 0; x < n; x++, p += 4) { for (let k = 0; k < 2; k++) d[p + k] = 255 * (oct(H[k], x, y, 4) * .5 + oct(H[k], x, y, 8) * .25 + oct(H[k], x, y, 16) * .15 + oct(H[k], x, y, 32) * .1); d[p + 2] = 118; d[p + 3] = 255; }
    for (let i = 0; i < 2600; i++) { let x = R() * n, y = R() * n; const v = R() < .5 ? 60 + R() * 40 : 150 + R() * 100, l = 5 + R() * 9, a = -1.57 + (R() - .5) * 1.3; for (let k = 0; k < l; k++) { const q = ((Math.floor(y) + n) % n * n + (Math.floor(x) + n) % n) * 4 + 2; d[q] = d[q] * .3 + v * .7; x += Math.cos(a); y += Math.sin(a); } }
    const t = new T3.DataTexture(d, n, n); t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  })();
  // Materiais do cenário. r: rachaduras; g: grão fino; b: pedrinhas (distância até a mais próxima).
  FX.uTex = { value: (() => {
    const n = 256, d = new Uint8Array(n * n * 4), R = Sim.rng(41), H = Float32Array.from({ length: 4096 }, R), s = t => t * t * (3 - 2 * t), c = 16, X = Float32Array.from({ length: c * c * 2 }, R);
    const oct = (x, y, f) => { const u = x / n * f, v = y / n * f, i = Math.floor(u), j = Math.floor(v), a = s(u - i), b = s(v - j), q = (k, l) => H[((l % f) * 64 + (k % f)) % 4096]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
    for (let y = 0, p = 0; y < n; y++) for (let x = 0; x < n; x++, p += 4) {
      let r = 0, w = .5; for (const f of [6, 12, 24, 48]) { r += w * (1 - Math.abs(oct(x, y, f) * 2 - 1)); w *= .5; } d[p] = 255 * Math.min(1, r * r * 1.15);
      d[p + 1] = 255 * (oct(x, y, 32) * .4 + oct(x, y, 64) * .35 + R() * .25);
      const u = x / n * c, v = y / n * c, i = Math.floor(u), j = Math.floor(v); let m = 9; for (let l = -1; l < 2; l++) for (let k = -1; k < 2; k++) { const e = ((j + l + c) % c * c + (i + k + c) % c) * 2; m = Math.min(m, Math.hypot(i + k + X[e] - u, j + l + X[e + 1] - v)); } d[p + 2] = 255 * Math.min(1, m); d[p + 3] = 255; }
    const t = new T3.DataTexture(d, n, n); t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  })() };
  // Ramo cheio de folhas, em cinza (a cor vem da árvore), com fundo transparente.
  FX.uLeaf = { value: (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), R = Sim.rng(9);
    for (let i = 0; i < 74; i++) { const u = 1 - i / 74, a = i * 2.4 + R(), d = 98 * Math.sqrt(u) * (.8 + R() * .25), l = 21 + R() * 13, g = Math.round(110 + (1 - u) * 90 + R() * 45); x.save(); x.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); x.rotate(a + (R() - .5) * 1.3);
      for (const [k, o] of [[1, 0], [-1, 26]]) { const q = Math.max(0, g - o); x.fillStyle = `rgb(${q},${q},${q})`; x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(-l * .1, k * l * .62, l, 0); x.fill(); } x.strokeStyle = `rgba(255,255,255,.35)`; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-l, 0); x.lineTo(l, 0); x.stroke(); x.restore(); }
    const t = new T3.CanvasTexture(c); t.anisotropy = 4; return t;
  })() };
  // Encaixa trechos de shader num material pronto. o: { v, f, vh, fh, u }
  // o pode ser função de L (acabamento econômico): esses materiais trocam de versão quando light() muda.
  let L0 = lite; const both = new Set();
  function light(v) { if (v === L0) return; L0 = v; for (const m of both) m.needsUpdate = true; }
  function patch(m, key, o0) { const dual = typeof o0 === 'function'; if (dual) { both.add(m); m.addEventListener('dispose', () => both.delete(m)); } m.onBeforeCompile = s => { const o = dual ? o0(L0) : o0; Object.assign(s.uniforms, FX, o.u); s.vertexShader = (o.vh || '') + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.v || '')); s.fragmentShader = (o.fh || '') + s.fragmentShader; for (const [a, b] of o.f || []) s.fragmentShader = s.fragmentShader.replace(a, b); }; m.customProgramCacheKey = () => key + (dual && L0 ? 'L' : ''); return m; }
  // kind 'solid' (gente e coisas), 'leaf' (árvores e moitas ao vento), 'grass' (capim) e 'gloss' (banana lustrosa).
  function lit(m, kind) {
    const leaf = kind === 'leaf', grass = kind === 'grass';
    return patch(m, 'comila-' + kind, {
      vh: 'uniform float uT, uWind; varying float vHi;\n', fh: 'uniform vec3 uRim; uniform float uRimK; varying float vHi;\n',
      v: `vHi = position.y; ${leaf || grass ? `vec4 b0 = modelMatrix * ${grass ? 'instanceMatrix * ' : ''}vec4(0., 0., 0., 1.); float w0 = b0.x * .011 + b0.z * .008;` : ''}
        ${leaf ? 'float k0 = smoothstep(26., 125., length(position.xz)) * uWind; transformed.y += (sin(uT * 2.1 + w0 + position.x * .045 + position.z * .06) * 5.5 + sin(uT * 4.7 + position.x * .11) * 1.4) * k0; transformed.x += sin(uT * 1.1 + w0) * 5. * k0;' : ''}
        ${grass ? 'float k0 = clamp(position.y / 13., 0., 1.); transformed.x += (sin(uT * 2.3 + w0 * 2.) * 2.6 + sin(uT * 5.1 + b0.x) * .8 + 1.) * k0 * k0 * uWind;' : ''}`,
      f: [['#include <opaque_fragment>', `
        ${leaf ? 'outgoingLight *= mix(.66, 1.06, smoothstep(0., 95., vHi));' : grass ? 'outgoingLight *= mix(.62, 1.2, clamp(vHi / 13., 0., 1.));' : 'outgoingLight *= mix(.86, 1., smoothstep(0., 16., vHi));'}
        vec3 eye0 = normalize(vViewPosition); float rim0 = pow(1. - abs(dot(normal, eye0)), ${leaf ? '3.5' : '2.6'}); vec3 up0 = (viewMatrix * vec4(0., 1., 0., 0.)).xyz;
        ${grass ? '' : `outgoingLight += uRim * uRimK * rim0 * (.35 + .65 * clamp(dot(normal, up0) + .35, 0., 1.)) * ${leaf ? '.3' : '(.35 + diffuseColor.rgb)'};`}
        ${kind === 'gloss' ? 'outgoingLight += vec3(1., .97, .8) * smoothstep(.945, .975, dot(normal, normalize(eye0 + up0 * 1.3 + vec3(-.35, 0., .2)))) * .6;' : ''}
        #include <opaque_fragment>`]]
    });
  }
  // Curva de filme: claros suaves e sombras fundas. Só no cenário; os personagens continuam com as cores de desenho.
  const FILM = ['#include <tonemapping_fragment>', 'gl_FragColor.rgb = clamp(gl_FragColor.rgb * 1.12 + .012, 0., 20.); gl_FragColor.rgb = gl_FragColor.rgb * (2.51 * gl_FragColor.rgb + .03) / (gl_FragColor.rgb * (2.43 * gl_FragColor.rgb + .59) + .14);'];
  const BUMP = `vec3 bump0(vec3 n, vec3 p, float h, float fd) { vec3 dx = dFdx(p), dy = dFdy(p), r1 = cross(dy, n), r2 = cross(n, dx); float dt = dot(dx, r1) * fd; vec3 g = sign(dt) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(dt) * n - g + n * 1e-5); }\n`;
  // Tipo de superfície de cada peça: 0 lisa, 1 casca, 2 palma, 3 samambaia, 4 ramo de folhas, 5 agulhas, 6 pedra, 7 e 8 madeira (veio em z e em x), 9 neve, 10 brilhante, 11 fofa, 12 arenito.
  const CUT = `int k0 = int(vK + .5); float lf = 0.;
    if (k0 == 2 || k0 == 3) { float s0 = abs(vU.y), c0 = vU.x * (k0 == 2 ? 30. : 17.) - s0 * (k0 == 2 ? 3.4 : 1.6), a0 = min(1., fwidth(c0) * 1.3); lf = abs(fract(c0) - .5) * 2.; if (s0 > .07 && lf > mix(1.02, k0 == 2 ? .3 : .42, s0) + a0) discard; }
    else if (k0 == 4) { vec4 l0 = texture2D(uLeaf, vU); if (l0.a < .42) discard; lf = l0.r; }
    else if (k0 == 5 || k0 == 9) { float c0 = vU.x * 22., a0 = min(1., fwidth(c0) * 1.2); lf = abs(fract(c0 + sin(vU.x * 60.) * .2) - .5) * 2.; if (vU.y > .55 && lf > mix(1.5, k0 == 9 ? .7 : .25, (vU.y - .55) / .45) + a0) discard; }\n`;
  function real(o, key, sway) {
    return patch(new T3.MeshLambertMaterial({ vertexColors: true, ...o }), 'comila-real' + key, L => ({
      vh: 'uniform float uT, uWind; attribute float aK; attribute vec2 aU; varying float vK; varying vec2 vU; varying vec3 vO, vON, vWN;\n',
      v: `vK = aK; vU = aU; vO = position; vON = normal; mat4 mm = modelMatrix;
        #ifdef USE_INSTANCING
          mm = mm * instanceMatrix;
        #endif
        vWN = mat3(mm) * normal; ${sway ? 'float w0 = mm[3].x * .011 + mm[3].z * .008, k1 = smoothstep(20., 125., length(position.xz)) * uWind; transformed.y += (sin(uT * 1.7 + w0 + position.x * .045 + position.z * .06) * 4. + sin(uT * 4.1 + position.x * .11 + position.z * .07) * 1.3) * k1; transformed.x += (sin(uT * .9 + w0) * 5. + sin(uT * 3.3 + position.y * .1) * .8) * k1;' : ''}`,
      fh: `uniform sampler2D uNoise, uTex, uLeaf; varying float vK; varying vec2 vU; varying vec3 vO, vON, vWN;\n${BUMP}
        vec4 tri0(sampler2D t, vec3 p, vec3 n) { vec3 w = abs(n); ${L ? 'vec3 q = p; return texture2D(t, w.y > .75 ? q.xz : vec2(q.x + q.z, q.y));' : ''} w = w * w * w; w /= w.x + w.y + w.z + 1e-4; return texture2D(t, p.zy) * w.x + texture2D(t, p.xz) * w.y + texture2D(t, p.xy) * w.z; }\n`,
      f: [['#include <map_fragment>', `${CUT} float hh = 0., gg = 0., thin = 0., near = smoothstep(1500., 300., length(vViewPosition)); vec3 N0 = normalize(vON + 1e-5); vec4 big = k0 == 4 || k0 == 5 ? vec4(.5) : k0 == 2 || k0 == 3 ? texture2D(uNoise, vO.xz * .0045 + .13) : ${L ? 'texture2D(uNoise, vec2(vO.x + vO.z, vO.y + vO.z * .3) * .0045)' : 'tri0(uNoise, vO * .0045 + .13, N0)'};
        if (k0 == 1) { vec4 a = tri0(uTex, vO * vec3(.016, .0035, .016), N0), b = ${L ? 'a.grba' : 'tri0(uTex, vO * vec3(.05, .014, .05), N0)'}; hh = -(a.r * 3.2 + b.r * 1.4) + b.g * .8; diffuseColor.rgb *= 1.62 - a.r * .85 - b.r * .3 + (b.g - .5) * .3; }
        else if (k0 == 2 || k0 == 3) { diffuseColor.rgb *= (1.12 - lf * .5) * (.72 + .5 * vU.x); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.7, 1.5, .8), smoothstep(.09, .03, abs(vU.y)) * .6 + big.r * smoothstep(.75, 1., vU.x) * .5); thin = 1.; gg = .22; }
        else if (k0 == 4) { diffuseColor.rgb *= .55 + lf * 1.25; thin = 1.; gg = .1; }
        else if (k0 == 5) { diffuseColor.rgb *= (.6 + .75 * vU.y) * (1.2 - lf * .5); thin = .5; }
        else if (k0 == 6 || k0 == 12) { vec4 a = tri0(uTex, vO * .009, N0), b = ${L ? 'a.grba' : 'tri0(uTex, vO * .034, N0)'}; float st = k0 == 12 ? sin(vO.y * .3 + big.r * 5.) * .5 + .5 : .5; hh = (b.g - .5) * 1.6 - a.r * (k0 == 12 ? 1.4 : 3.) - b.r * (k0 == 12 ? .4 : .9) + st * (k0 == 12 ? .5 : 0.); diffuseColor.rgb *= 1.2 - a.r * .5 - b.r * .22 + (b.g - .5) * .5 + (st - .5) * (k0 == 12 ? .3 : 0.); gg = .05; }
        else if (k0 == 7 || k0 == 8) { vec3 p = k0 == 7 ? vO.zyx : vO; vec4 a = tri0(uTex, vec3(p.x * .003, p.y * .03, p.z * .03) + floor(p.y * .05) * .1, k0 == 7 ? N0.zyx : N0); hh = -a.r * 1.5 + a.g * .5; diffuseColor.rgb *= 1.25 - a.r * .62 + (a.g - .5) * .35; }
        else if (k0 == 9) { vec4 b = tri0(uTex, vO * .02, N0); hh = b.g * 1.2; diffuseColor.rgb *= .94 + (b.g - .5) * .14; diffuseColor.rgb += step(.93, b.g) * .25 * near; }
        else if (k0 == 10) { gg = .9; diffuseColor.rgb *= .92 + (big.r - .5) * .3; }
        else if (k0 == 11) { vec4 a = tri0(uNoise, vO * .017, N0), b = ${L ? 'a' : 'tri0(uTex, vO * .03, N0)'}; hh = a.r * 9. + b.g * 1.6; diffuseColor.rgb *= .7 + a.r * .55 + (b.g - .5) * .2; }
        else { vec4 b = tri0(uTex, vO * .02, N0); hh = (b.g - .5) * .9; diffuseColor.rgb *= .97 + (b.g - .5) * .24 + (big.r - .5) * .3; gg = .06; }
        diffuseColor.rgb *= .86 + big.g * .3; hh *= near;`],
      ['#include <normal_fragment_maps>', `if (k0 == 4) normal = normalize(vNormal); ${L ? '' : 'else if (hh != 0.) normal = bump0(normal, -vViewPosition, hh, faceDirection);'}`],
      ['#include <opaque_fragment>', `${sway ? 'outgoingLight *= mix(.72, 1., smoothstep(0., 60., vO.y));' : 'outgoingLight *= mix(.62, 1., smoothstep(-2., 20., vO.y));'}
        #if NUM_DIR_LIGHTS > 0
          vec3 sl = directionalLights[0].direction, ev = normalize(vViewPosition); outgoingLight += diffuseColor.rgb * directionalLights[0].color * vec3(1., 1.05, .5) * thin * (pow(max(0., dot(-ev, sl)), 3.) * .3 + .035);
          outgoingLight += directionalLights[0].color * gg * pow(max(0., dot(normal, normalize(sl + ev))), gg > .5 ? 60. : 22.) * .32; if (gg > .5) outgoingLight += ambientLightColor * .0 + diffuseColor.rgb * pow(1. - abs(dot(normal, ev)), 3.) * .9;
        #endif
        #include <opaque_fragment>`], FILM]
    }));
  }
  // A sombra respeita o recorte das folhas.
  const leafDepth = patch(new T3.MeshDepthMaterial({ depthPacking: T3.RGBADepthPacking, side: T3.DoubleSide }), 'comila-sombra', { vh: 'attribute float aK; attribute vec2 aU; varying float vK; varying vec2 vU;\n', v: 'vK = aK; vU = aU;', fh: 'uniform sampler2D uLeaf; varying float vK; varying vec2 vU;\n', f: [['#include <map_fragment>', CUT]] });
  const MAT = { solid: lit(toon(), 'solid'), leaf: real({ side: T3.DoubleSide }, 'f', 1), real: real({}, 's', 0), grass: lit(toon({ side: T3.DoubleSide }), 'grass'), gloss: lit(toon(), 'gloss'), veil: lit(toon({ transparent: true, opacity: .38 }), 'solid'), ghost: real({ side: T3.DoubleSide, transparent: true, opacity: .22, depthWrite: false }, 'f', 1), hurt: toon({ color: '#ff6a50', emissive: '#a01000' }) };
  const col = new T3.Color(), mtx = new T3.Matrix4(), qt = new T3.Quaternion(), eu = new T3.Euler(), v1 = new T3.Vector3(), v2 = new T3.Vector3();

  // Junta várias peças coloridas numa só geometria (uma chamada de desenho).
  // k: tipo de superfície do cenário (a peça pode trazer o dela em quarto lugar; cor nula usa as cores da própria peça).
  // Bola pequena não precisa de tantas pontas: olhos, cocos e enfeites usam bolas mais simples. low: versão simples para o que só se vê de longe.
  let lo = false; const low = f => { lo = true; try { return f(); } finally { lo = false; } };
  const fit = (g, m) => { if (g !== ball) return g; const e = m ? m.elements : null, s = e ? Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])) : 1; return s < 2.6 || (lo && s < 6) ? ball0 : s < 5 || lo ? ball1 : ball; };
  function merge(parts, k) {
    const P = [], N = [], C = [], I = [], K = [], U = [];
    for (const [g, c, m, q] of parts) {
      const geo = fit(g, m).clone(); if (m) geo.applyMatrix4(m); const p = geo.attributes.position, n = geo.attributes.normal, w = geo.attributes.color, u = geo.attributes.uv, off = P.length / 3; if (c) col.set(c);
      for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); if (c) C.push(col.r, col.g, col.b); else C.push(w.getX(i), w.getY(i), w.getZ(i)); if (k !== undefined) { K.push(q ?? k); U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); } }
      if (geo.index) for (const i of geo.index.array) I.push(i + off); else for (let i = 0; i < p.count; i++) I.push(i + off);
    }
    const o = new T3.BufferGeometry(), F = (a, n) => new T3.Float32BufferAttribute(a, n); o.setAttribute('position', F(P, 3)); o.setAttribute('normal', F(N, 3)); o.setAttribute('color', F(C, 3)); if (k !== undefined) { o.setAttribute('aK', F(K, 1)); o.setAttribute('aU', F(U, 2)); } o.setIndex(I); return o;
  }
  const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new T3.Matrix4().compose(v1.set(x, y, z), qt.setFromEuler(eu.set(rx, ry, rz)), v2.set(sx, sy, sz));
  const ball = new T3.SphereGeometry(1, 14, 10), ball1 = new T3.SphereGeometry(1, 9, 7), ball0 = new T3.SphereGeometry(1, 6, 5), cone = new T3.ConeGeometry(1, 1, 8), cyl = new T3.CylinderGeometry(1, 1, 1, 10), blob = new T3.IcosahedronGeometry(1, 1), bud = new T3.IcosahedronGeometry(1, 0), blade = new T3.ConeGeometry(1, 1, 4, 1, true);
  const E = (x, y, z, rx, ry, rz, c, rot = 0) => [ball, c, at(x, y, z, rx, ry, rz, 0, 0, rot)];

  // Tubo ao longo de uma curva plana (x, y): bananas, rabo, troncos.
  function tube(fn, rad, seg = 10, n = 8) {
    if (lo) { seg = Math.ceil(seg / 2); n = Math.max(4, n - 3); }
    const P = [], N = [], I = [];
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, [x, y] = fn(t), [a, b] = fn(Math.min(1, t + .02)), [d, e] = fn(Math.max(0, t - .02)); let tx = a - d, ty = b - e; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      for (let j = 0; j < n; j++) { const k = j / n * TAU, u = Math.cos(k), w = Math.sin(k), r = rad(t); P.push(x - ty * u * r, y + tx * u * r, w * r); N.push(-ty * u, tx * u, w); }
      if (i < seg) for (let j = 0; j < n; j++) { const A = i * n + j, B = i * n + (j + 1) % n; I.push(A, B, A + n, B, B + n, A + n); }
    }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
  }
  // Folha arqueada com nervura.
  function leaf(len, w, rise, droop, seg = 5) {
    if (lo) seg = Math.max(2, Math.ceil(seg / 2));
    const P = [], I = [], U = [], pt = t => [len * t, rise * t - droop * t * t];
    for (let i = 0; i <= seg; i++) { const t = i / seg, [x, y] = pt(t), k = w * Math.sin(Math.PI * Math.pow(t, .75)) + (i ? 0 : 1.5); P.push(x, y - k * .35, -k, x, y, 0, x, y - k * .35, k); U.push(t, -1, t, 0, t, 1); if (i < seg) { const a = i * 3; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); } }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }

  // ---- Bananas e armas
  const arc = (r, a0, a1) => t => [Math.cos(a0 + (a1 - a0) * t) * r, Math.sin(a0 + (a1 - a0) * t) * r];
  function bananaParts(c = '#ffd91f', m = at(0, 0, 0)) {
    const mk = (g, k) => [g, k, m], L = -2.75, R = -.4;
    return [mk(tube(t => { const [x, y] = arc(13, L, R)(t); return [x, y + 9]; }, t => .5 + 4.6 * Math.pow(Math.sin(Math.PI * (.06 + t * .86)), .6), 12, 7), c),
      mk(tube(t => { const [x, y] = arc(13, R, R + .38)(t); return [x, y + 9]; }, () => 1.7, 3, 6), '#6b4310'), [ball, '#5a3a10', m.clone().multiply(at(-12, 4, 0, 1.5))]];
  }
  const cacho = () => merge([-1, 0, 1].flatMap(i => bananaParts(i ? '#ffd21f' : '#ffe14a', at(i * 1.5, Math.abs(i) * -2, i * 6, 1.15, 1.15, 1.15, i * .5, 0, 0)))), bunch = cacho(), bunchL = low(cacho);
  const peel = () => [...[0, 1, 2, 3].map(i => [leaf(19, 5.5, 8, 14), i % 2 ? '#ffd21f' : '#ffe14a', at(0, 3, 0, 1, 1, 1, 0, i * TAU / 4, 0)]), [cone, '#ffd21f', at(0, 7, 0, 4, 10, 4)], [cyl, '#6b4310', at(0, 13, 0, 1.5, 5, 1.5)]];
  const RY = Math.PI / 2, tor = (r, t) => new T3.TorusGeometry(r, t, 7, 22), box = new T3.BoxGeometry(1, 1, 1);
  const W = [
    merge(bananaParts()), merge(peel()),
    merge([[tube(t => t < .5 ? [-15 + 30 * t, 26 * t - 6] : [-15 + 30 * t, 26 * (1 - t) - 6], () => 3.4, 12, 7), '#ffd21f'], E(0, 6.5, 0, 5, 4.4, 4.4, '#ff5a36'), E(-14, -6, 0, 3.6, 3.6, 3.6, '#ff5a36'), E(14, -6, 0, 3.6, 3.6, 3.6, '#ff5a36')]),
    merge([-1, 0, 1].flatMap(i => bananaParts(i ? '#ffd21f' : '#ffe14a', at(0, i * 2, i * 7, .95, .95, .95, i * .45, 0, 0)))),
    merge([...bananaParts('#ffb01f', at(0, 0, 0, 1.35)), E(0, -5, 0, 4, 8.2, 8.2, '#2a1a12'), [cyl, '#ffffff', at(17, 11, 0, .9, 8, .9, 0, 0, -.6)], E(20, 15, 0, 3.6, 3.6, 3.6, '#ff3a1f')]),
    merge([...bananaParts('#ffb300', at(0, 0, 0, 1.25)), ...[0, 1, 2, 3].map(i => [cone, '#fff6b0', at([-20, 19, 4, -8][i], [10, 14, 22, -14][i], [6, -6, 4, -6][i], 1.8, 7, 1.8)])]),
    merge([E(0, 0, 0, 11, 11.5, 11, '#6b4024'), E(-2, 2, 0, 10, 10.6, 10.4, '#83522e'), ...[[5, 0], [-3, 4], [-3, -4]].map(([y, z]) => E(10, y * .7 + 1, z * .8, 1.6, 1.8, 1.8, '#2b1408'))]),
    merge([[cyl, '#d9822b', at(0, -2, 0, 10, 15, 10)], E(0, -9, 0, 10, 4, 10, '#c26d1c'), [cyl, '#ffc21a', at(0, 6.5, 0, 11, 4, 11)], [cyl, '#8a5a2a', at(0, 10, 0, 8, 3, 8)], E(9, 1.5, 3, 2.6, 6, 3.4, '#ffd84a'), E(8.5, 3, -5, 2.4, 4, 2.8, '#ffd84a'), [box, '#fff6d6', at(9.6, -4, 0, 1.6, 6, 9)]]),
    merge([E(0, -2, 0, 9, 12, 9, '#f0a01e'), ...Array.from({ length: 18 }, (_, i) => { const y = -9 + (i % 6) * 3, a = i * 2.4, r = 9 * Math.sqrt(Math.max(.1, 1 - ((y + 2) / 12) ** 2)); return [bud, '#b8660c', at(Math.cos(a) * r, y, Math.sin(a) * r, 1.8)]; }), ...Array.from({ length: 6 }, (_, i) => [cone, i % 2 ? '#2f9a48' : '#58c45a', at(Math.cos(i * 1.05) * 4, 14, Math.sin(i * 1.05) * 4, 2.6, 14, 2.6, Math.sin(i * 1.05) * .5, 0, -Math.cos(i * 1.05) * .5)])]),
    merge([E(0, 0, 0, 15, 14, 14, '#2f9a48'), ...Array.from({ length: 6 }, (_, i) => [tor(14.2, 1), '#14572a', at(0, 0, 0, 1, 1, 1.02, 0, i * Math.PI / 6, 0)]), E(0, 14, 0, 2, 2, 2, '#6b4310')]),
    merge([...bananaParts('#ffd21f', at(0, 0, 0, 1.15)), [cone, '#e8431f', at(19, 11, 0, 4.4, 9, 4.4, 0, 0, -.7)], [box, '#e8431f', at(-12, 5, 7, 8, 1.6, 8, .4)], [box, '#e8431f', at(-12, 5, -7, 8, 1.6, 8, -.4)], E(1, -4, 5, 4, 4, 2, '#ffffff'), E(2, -4, 6.4, 1.9, 2, 1.2, '#1c6bff')])
  ];
  const mesh = (g, m = MAT.solid, sh = 1) => { const o = new T3.Mesh(g, m); o.castShadow = !!sh; if (m === MAT.leaf) o.customDepthMaterial = leafDepth; return o; };
  const weapon = t => mesh(W[t], t === 1 ? MAT.leaf : MAT.solid);

  // ---- Personagens: grupos com juntas (cabeça, braços, pernas, rabo)
  const F = '#8f4c24', D = '#5f3015', L = '#f8d2a4', K = '#241008', cache = {};
  const once = (k, f) => cache[k] || (cache[k] = merge(f()));
  const joint = (par, geo, x, y, z) => { const j = new T3.Group(); j.position.set(x, y, z); j.add(mesh(geo)); par.add(j); return j; };
  const crown = (x, y, z, r, h) => [[cyl, '#ffc21a', at(x, y, z, r, h, r)], ...Array.from({ length: 7 }, (_, i) => [cone, i % 2 ? '#ffd84a' : '#ffc21a', at(x + Math.cos(i / 7 * TAU) * r * .84, y + h * .95, z + Math.sin(i / 7 * TAU) * r * .84, r * .27, h * 1.3, r * .27)]), E(x + r, y, z, r * .16, h * .32, r * .2, '#e8204a'), E(x + r * .7, y, z + r * .72, r * .14, h * .26, r * .16, '#2aa8ff'), E(x + r * .7, y, z - r * .72, r * .14, h * .26, r * .16, '#2aa8ff')];
  // Visuais do macaco. F pelo, D membros, L pele, hF pelo da cabeça; h e b são enfeites da cabeça e do corpo.
  const MK = [
    { tuft: 1 },
    { b: () => [18, 12].map(y => [tor(11, 1.9), y === 18 ? '#e8303a' : '#ffffff', at(-.2, y, 0, 1, 1.02, 1, RY)]).concat([[tor(10.4, 1.9), '#ffffff', at(0, 24, 0, 1, 1, 1, RY)]]),
      h: () => [[cyl, '#191622', at(0, 22.5, 0, 17, 2.6, 25)], E(-1, 26, 0, 14, 9, 17, '#262233'), [tor(15.5, 1.1), '#ffc21a', at(-.5, 25, 0, .95, 1.12, 1, RY)], E(13, 29, 0, 2.2, 3.4, 3.4, '#ffffff'), E(14, 25.6, 0, 1.8, 1.3, 2.2, '#ffffff'), E(16.6, 16, 5.6, 1.8, 5, 4.6, '#120d18')] },
    { F: '#33364d', D: '#1b1d2e', b: () => [[tor(11, 1.7), '#c92038', at(0, 12, 0, 1, 1.05, 1, RY)], [cyl, '#cfd8e6', at(-13, 24, 2, 1.1, 42, 1.1, .75)], [cyl, '#c92038', at(-13, 36, 13, 1.7, 11, 1.7, .75)]],
      h: () => [[tor(15.6, 2.3), '#e8303a', at(0, 22, 0, .98, 1.04, 1.2, RY)], E(-16, 21, 3, 5, 2, 3, '#e8303a'), E(-20, 16, 5, 2, 7, 2.4, '#e8303a', -.4), E(11.6, 6.5, 0, 9.2, 7, 11, '#1b1d2e')] },
    { D: '#6a3a1c', b: () => [E(-7, 17, 0, 9, 16, 14, '#4b2aa8'), E(12.5, 13, 0, 1.4, 2.4, 2.4, '#ffd21f')],
      h: () => [[cyl, '#5a35c4', at(0, 23, 0, 23, 2.2, 23)], [cone, '#4b2aa8', at(-1, 41, 0, 15.5, 37, 15.5, 0, 0, .12)], [tor(14.6, 1.8), '#ffd21f', at(0, 25.4, 0, 1, 1, 1, RY)], ...[[10.5, 33, 4], [8, 42, -3], [-8, 35, 10], [-9, 36, -9], [-3, 32, -13]].map(q => [bud, '#ffe14a', at(...q, 2.3)]), E(-4, 60, 0, 3, 3, 3, '#ffe14a')] },
    { F: '#f3f6fb', D: '#c9d2e0', hF: F, b: () => [[box, '#aeb9ca', at(-15, 22, 0, 10, 22, 20)], [cyl, '#ff7a1a', at(-20, 21, 5, 3, 16, 3)], [cyl, '#ff7a1a', at(-20, 21, -5, 3, 16, 3)], [box, '#2f79ff', at(11.6, 21, 0, 3, 6, 9)], E(13.5, 22, 2.4, 1, 1.4, 1.4, '#ff3a3a'), E(13.5, 22, -2.4, 1, 1.4, 1.4, '#5dff8a')],
      h: () => [E(-6, 14, 0, 18, 19.5, 23, '#ffffff'), [tor(20.5, 2.9), '#dfe6f0', at(6, 14, 0, 1, .98, 1, 0, RY)], [tor(18, 1.2), '#ff7a1a', at(8, 14, 0, 1.05, .98, 1, 0, RY)], [cyl, '#aeb9ca', at(-4, 37, 12, .9, 13, .9)], E(-4, 44, 12, 2.4, 2.4, 2.4, '#ff3a3a')], ears: 0 },
    { F: '#9db1c6', D: '#5a6c82', L: '#dce8f2', b: () => [[box, '#5a6c82', at(9.5, 20, 0, 5, 12, 14)], ...[-4, 0, 4].map((z, i) => E(12.6, 22, z, 1.2, 1.7, 1.7, ['#ff4a3a', '#ffd21f', '#4aff9a'][i])), [box, '#22303f', at(12, 17, 0, 1, 2.4, 10)]],
      h: () => [...[1, -1].flatMap(s => [E(16.4, 16, 5.4 * s, 2.4, 4.6, 4, '#28e8ff'), E(18, 17.6, 4.8 * s, 1, 1.4, 1.3, '#ffffff'), [cyl, '#5a6c82', at(0, 15, 17 * s, 5, 5, 5, RY)], E(0, 15, 20 * s, 3, 3, 1.6, '#ffd21f')]), [cyl, '#5a6c82', at(0, 32, 0, 1.2, 12, 1.2)], E(0, 39, 0, 3.4, 3.4, 3.4, '#ff4a3a'), [box, '#5a6c82', at(0, 27, 0, 14, 2.4, 8)]], ears: 0 },
    { F: '#f2b01e', D: '#b9770c', L: '#fff0c4', b: () => [E(-7, 17, 0, 9, 17, 15, '#c4162f'), [tor(11.4, 2.6), '#ffffff', at(-1, 28, 0, 1, 1.05, 1, RY)], E(12, 25, 0, 2, 3, 3, '#2aa8ff')], h: () => crown(-1, 29, 0, 11, 7) },
    { b: () => [E(3, 18, 0, 10, 12, 11.8, '#ffffff'), [tor(9.4, 2.2), '#e8303a', at(0, 28.5, 0, 1, 1, 1, RY)], ...[23, 18, 13].map(y => E(13, y, 3.5, 1, 1.3, 1.3, '#e8303a'))],
      h: () => [[cyl, '#ffffff', at(-1, 28, 0, 13.6, 11, 14)], [tor(13.6, 1.5), '#dfe6f0', at(-1, 24, 0, 1, 1.03, 1, RY)], ...Array.from({ length: 6 }, (_, i) => E(-1 + Math.cos(i * 1.05) * 9, 37, Math.sin(i * 1.05) * 9, 8, 7.5, 8, '#ffffff')), E(-1, 41, 0, 10, 8, 10, '#ffffff'), E(17.6, 8.4, 3.4, 1.6, 1.4, 3.8, '#3a2214', .2), E(17.6, 8.4, -3.4, 1.6, 1.4, 3.8, '#3a2214', .2)] },
    { b: () => [E(-1, 20, 7, 11.4, 11, 6.4, '#7a4a24'), E(-1, 20, -7, 11.4, 11, 6.4, '#7a4a24'), [tor(11, 1.8), '#3b1d08', at(0, 12, 0, 1, 1.05, 1, RY)], E(11.4, 12, 0, 1.6, 2.8, 3.2, '#ffc21a'), ...[0, 1, 2, 3, 4].map(i => [cone, '#ffd21f', at(10.4, 23 + Math.cos(i * TAU / 5) * 2, 7 + Math.sin(i * TAU / 5) * 2, 1.4, 4, 1.2, i * TAU / 5)])],
      h: () => [[cyl, '#8a5226', at(0, 24, 0, 23, 2, 21)], E(0, 24.5, 20, 20, 2.4, 6, '#9c6030'), E(0, 24.5, -20, 20, 2.4, 6, '#9c6030'), E(-1, 30, 0, 14, 11, 12.5, '#8a5226'), E(-1, 40, 0, 9, 2, 3.5, '#6b3c18'), [tor(13.6, 1.7), '#e8303a', at(-1, 26.5, 0, 1, .95, 1, RY)]] },
    { F: '#7d7f9c', D: '#3a3c54', L: '#ece4f2', b: () => [E(-8, 17, 0, 8, 17, 16, '#17131f'), E(-10, 32, 0, 5, 10, 17, '#17131f'), E(-7, 32, 0, 4.6, 9, 15.4, '#d3182f'), E(10.4, 21, 0, 3, 8, 6, '#ffffff'), E(12.6, 27, 2.6, 1.6, 2, 2.8, '#d3182f'), E(12.6, 27, -2.6, 1.6, 2, 2.8, '#d3182f')],
      h: () => [E(-2, 23, 0, 14, 8, 15.4, '#17131f'), [cone, '#17131f', at(13, 23, 0, 2.4, 8, 6, Math.PI, 0, .25)], ...[1, -1].flatMap(s => [[cone, '#ffffff', at(19, 2, 3 * s, 1.2, 5.4, 1.2, Math.PI)], E(17.9, 15.6, 5.2 * s, .8, 1.8, 1.4, '#ff3048')])] },
    { F: '#4fb84a', D: '#2f8a3a', b: () => [E(5, 18, 0, 8, 10.5, 9, '#d8f29a'), ...[28, 20, 12].map(y => [cone, '#ff9a2a', at(-13, y, 0, 3.6, 9, 3.2, 0, 0, 1.3)])],
      h: () => [E(-5, 16, 0, 16, 18.5, 19.5, '#4fb84a'), E(8, 30, 0, 15, 6, 14, '#4fb84a'), ...[1, -1].flatMap(s => [E(9, 36, 8 * s, 4.6, 5, 4.6, '#ffffff'), E(12.6, 36.6, 8 * s, 1.6, 2.6, 2.2, K), E(21.5, 32, 3.4 * s, 1.2, 1.2, 1.2, '#1f5a28')]), ...[-9, -4.5, 0, 4.5, 9].map(z => [cone, '#ffffff', at(19 - Math.abs(z) * .35, 25.4, z, 1.8, 5, 1.8, Math.PI)]), ...[[-6, 36, .3], [-16, 29, .8], [-21, 19, 1.3], [-20, 9, 1.7]].map(([x, y, a]) => [cone, '#ff9a2a', at(x, y, 0, 4.4, 10, 3.4, 0, 0, a)])], ears: 0 },
    { F: '#2a62e0', D: '#d3182f', hF: F, b: () => [E(-9, 15, 0, 6, 19, 15, '#d3182f'), E(10, 21, 0, 2.4, 6, 6.6, '#ffd21f'), [box, '#d3182f', at(12.4, 22.6, 1, 1, 5, 2, .5)], [box, '#d3182f', at(12.4, 19.4, -1, 1, 5, 2, .5)], [tor(11, 1.8), '#ffd21f', at(0, 11, 0, 1, 1.05, 1, RY)]],
      h: () => [E(13.4, 16, 6, 3.4, 5.6, 7, '#d3182f'), E(13.4, 16, -6, 3.4, 5.6, 7, '#d3182f'), [tor(15.6, 1.5), '#d3182f', at(0, 17, 0, .94, 1.03, 1.1, RY)], ...[1, -1].flatMap(s => [E(16.8, 16, 5.4 * s, 1, 3.8, 3.4, '#ffffff'), E(17.7, 16, 4.8 * s, .7, 2, 1.7, K)]), E(9, 28, 2, 6, 4, 4, D, .6)], tuft: 1 },
    { F: '#fbf4ff', D: '#ffb3da', L: '#ffe3ee', b: () => [E(-10, 20, 0, 3, 10, 5, '#ff7ac0'), [tor(11, 1.6), '#ffd84a', at(0, 12, 0, 1, 1.05, 1, RY)]],
      h: () => [[cone, '#ffc21a', at(12, 37, 0, 4, 24, 4, 0, 0, -.35)], [tor(3.4, .8), '#fff0a0', at(11, 32, 0, 1, 1, 1, RY, 0, 0)], ...['#ff5a5a', '#ff9f1c', '#ffd21f', '#4fd06a', '#35b6ff', '#a873ff'].map((c, i) => { const a = .9 + i * .42; return E(Math.cos(a) * 18.5 - 1, 14 + Math.sin(a) * 18, 0, 7.4, 7.4, 7, c); })] },
    { b: () => [E(.4, 21, 0, 12, 11.4, 12.4, '#ffd21f'), E(0, 11.5, 0, 11.8, 6, 12.2, '#2f62d8'), [tor(11.6, 1.2), '#1f9a4a', at(0, 28, 0, 1, 1, 1, RY)], [box, '#1f9a4a', at(12.6, 20.5, 2.6, 1.2, 7, 1.7)], ...[[-2.2, 23.6, 4], [-2.2, 17.4, 4]].map(q => [box, '#1f9a4a', at(12.6, q[1], q[0], 1.2, 1.4, q[2])]), ...[-.8, -3.8].map(z => [box, '#1f9a4a', at(12.6, 20.5, z, 1.2, 7, 1.4)])],
      h: () => [[tor(15.4, 2), '#1f9a4a', at(0, 21.6, 0, .98, 1.04, 1.1, RY)], E(0, 36.4, 0, 9.4, 9.4, 9.4, '#ffffff'), ...[[0, 1, 0], [.86, .3, .4], [-.86, .3, .4], [0, .3, -.95], [.6, -.45, -.65], [-.6, -.45, -.65], [.1, -.4, .9]].map(([x, y, z]) => E(x * 8.2, 36.4 + y * 8.2, z * 8.2, 2.7, 2.7, 2.7, '#1b1d2e'))] },
    { b: () => [E(-.5, 20, 0, 11.8, 12, 12.2, '#c9a868'), E(5, 20, 0, 8, 10, 6, '#fff3dc'), [box, '#6b7a3a', at(-15, 22, 0, 11, 21, 19)], [cyl, '#a8583a', at(-15, 35, 0, 4.6, 22, 4.6, RY)], [tor(11.2, 1.8), '#5f3819', at(0, 11.6, 0, 1, 1.05, 1, RY)], E(11.8, 11.6, 0, 1.6, 2.6, 3, '#ffc21a'), ...[7.6, -7.6].map(z => [box, '#a8884a', at(9, 19, z, 3, 5, 5)])],
      h: () => [[cyl, '#e0c48a', at(0, 23.4, 0, 23, 2.2, 22)], E(-1, 25, 0, 14.6, 13, 14.6, '#e8d09a'), [tor(14.4, 1.7), '#7a4a24', at(-1, 26, 0, 1, 1, 1, RY)], E(-1, 38, 0, 2.4, 1.8, 2.4, '#c9a868')] },
    { F: '#ffc928', D: '#2b2118', L: '#ffeeb8', hF: '#ffc928', b: () => [...[26, 19, 12].map(y => [tor(10.6, 2.3), '#2b2118', at(-.6, y, 0, 1, 1.05, 1, RY)]), [cone, '#2b2118', at(-15, 13, 0, 3, 12, 3, 0, 0, 1.75)], ...[1, -1].flatMap(s => [[ball, '#dff6ff', at(-15, 33, 14 * s, 1.4, 14, 8, .85 * s)], [ball, '#bfe8ff', at(-14, 21, 13 * s, 1.4, 9, 5.6, 1.35 * s)]])],
      h: () => [...[1, -1].flatMap(s => [[cyl, '#2b2118', at(4, 33, 6 * s, 1.1, 15, 1.1, .35 * s, 0, -.2)], E(6, 41, 9 * s, 3.4, 3.4, 3.4, '#2b2118'), E(16.6, 9.4, 8.4 * s, 1.4, 1.8, 2.2, '#ff9a8a')])] },
    { F: '#eee3c6', D: '#cdbd94', L: '#b8a884', hF: '#eee3c6', b: () => [27, 22, 17, 12].map((y, i) => [tor(10.8, 1.5), i % 2 ? '#fff9e6' : '#c4b386', at(-.2, y, 0, 1, 1.05, 1, RY + (i % 2 ? .22 : -.2))]).concat([[box, '#fff9e6', at(-13, 12, 6, 1.2, 17, 4, .3, 0, -.4)]]),
      h: () => [[tor(12.6, 1.9), '#fff9e6', at(0, 22, 0, .98, 1.02, 1.3, RY - .16)], [tor(16, 1.8), '#c4b386', at(-1, 5, 0, .9, .98, 1.3, RY + .12)], [tor(8, 1.7), '#c4b386', at(-1, 25.4, 0, 1, 1, 1.2, RY + .22)], [box, '#fff9e6', at(17.8, 9.4, 0, 1.6, 2.6, 13, .16)], ...[1, -1].map(s => E(17, 16, 5.3 * s, 1, 2.2, 2, '#6affc0')), [box, '#fff9e6', at(-17, 16, 7, 1.2, 16, 4.4, .2, 0, -.5)]], ears: 0 },
    { F: '#26344f', D: '#26344f', foot: '#ff9a2a', L: '#ffffff', hF: '#26344f', b: () => [E(5.4, 18, 0, 7.8, 11, 9.6, '#ffffff'), ...[1, -1].map(s => E(-1, 20, 12 * s, 4, 9, 2.4, '#1b2740'))],
      h: () => [[cone, '#ff9a2a', at(23, 9.4, 0, 4, 13, 5.6, 0, 0, -RY)], [cone, '#e87a12', at(21, 6, 0, 2.6, 9, 4.4, 0, 0, -RY)], [tor(18.4, 1.8), '#ff5a8a', at(-1, 15, 0, 1, 1, 1, 0, RY)], ...[1, -1].flatMap(s => [E(-1, 14, 18 * s, 6, 7, 4.2, '#ff8ab0'), E(16, 10, 9 * s, 1.4, 2, 2.4, '#ffb3c8')])], ears: 0 },
    { F: '#7ddc5a', D: '#3f9a3a', L: '#c9f59a', hF: '#7ddc5a', b: () => [E(0, 18.5, 0, 11.7, 11.4, 12.1, '#b9c5da'), [tor(11.3, 1.6), '#5a6c82', at(0, 11.6, 0, 1, 1.05, 1, RY)], E(11.4, 21, 0, 2, 4.4, 4.4, '#b45cff'), E(12.9, 21, 0, 1.2, 2.2, 2.2, '#ffffff'), ...[1, -1].map(s => E(0, 28, 11 * s, 5.6, 3.6, 4.4, '#8d9ab2'))],
      h: () => [E(-3, 19.5, 0, 16, 14, 18, '#7ddc5a'), ...[1, -1].flatMap(s => [[ball, '#10151f', at(15.6, 16.6, 6.6 * s, 3, 6.6, 4.8, -.35 * s)], E(18, 19.4, 5.8 * s, 1, 1.9, 1.5, '#ffffff'), [cyl, '#3f9a3a', at(0, 38, 7 * s, 1.1, 13, 1.1, .3 * s)], E(0, 45, 9.4 * s, 3.6, 3.6, 3.6, '#e07dff')])], ears: 0 },
    { D: '#6a3a1c', b: () => [E(.4, 20, 0, 12, 12, 12.4, '#b3122c'), ...[25, 19, 13].map(y => [tor(11.4, 1.3), '#ffc21a', at(.2, y, 0, 1, 1.05, 1, RY)]), ...[1, -1].flatMap(s => [[box, '#b3122c', at(0, 28, 14 * s, 13, 3.4, 9, .5 * s)], [box, '#ffc21a', at(0, 25.4, 17.4 * s, 13.4, 1.6, 2.4, .5 * s)]]), [cyl, '#20182a', at(-13, 24, 2, 1.4, 42, 1.4, .75)], [cyl, '#ffc21a', at(-13, 35, 12.4, 3, 1.4, 3, .75)]],
      h: () => [E(-1.4, 22.5, 0, 16.6, 11.6, 18, '#2c1f38'), [cyl, '#b3122c', at(-5, 20, 0, 21, 2.4, 22)], [cyl, '#2c1f38', at(-8, 15, 0, 18.4, 2.2, 21)], [tor(16, 1.4), '#ffc21a', at(-1, 23.4, 0, 1, 1.06, 1, RY)], E(14.6, 26.6, 0, 2.2, 4, 4, '#ffc21a'), ...[1, -1].flatMap(s => [[cone, '#ffd84a', at(13, 35, 8 * s, 2.2, 17, 3.4, .62 * s)], [cone, '#ffd84a', at(13, 44, 11.6 * s, 1.6, 9, 2.4, -.05 * s)]])], ears: 0 },
    { F: '#ff7a1f', D: '#c4201a', L: '#ffe6a8', hF: '#ff7a1f', b: () => [E(8, 19, 0, 5.4, 9, 7.6, '#ffd24a'), ...[1, -1].flatMap(s => [0, 1, 2, 3].map(i => [ball, ['#ffe27a', '#ffb02e', '#ff7a1a', '#d8301a'][i], at(-13 - i * .8, 38 - i * 6.4, (15 + (i === 1 ? 6 : i === 2 ? 5 : 0)) * s, 2, 17 - i * 2.4, 5, (.55 + i * .3) * s)])), ...[-1, 0, 1].map(i => [cone, i ? '#ff9a2a' : '#ffe27a', at(-18, 8, i * 5, 3, 20, 3, i * .3, 0, 2.1)])],
      h: () => [...[[4, 33, 0, 20, -.35], [-3, 35, 0, 24, .05], [-10, 31, 0, 20, .5], [-1, 31, 7, 15, .1], [-1, 31, -7, 15, .1]].map(([x, y, z, h, a], i) => [cone, ['#ffe27a', '#ff5a1a', '#d8301a', '#ffb02e', '#ffb02e'][i], at(x, y, z, 4.2, h, 4.2, z * .06, 0, a)]), ...[1, -1].map(s => [cone, '#d8301a', at(14, 23.4, 7 * s, 2, 9, 3, .9 * s, 0, -.4)])], ears: 0 }
  ];
  function monkey(c, sk = 0) {
    const K0 = MK[sk] || MK[0], F1 = K0.F || F, D1 = K0.D || D, L1 = K0.L || L, H1 = K0.hF || F1, HD = K0.hF ? D : D1;
    const g = new T3.Group(), k = COLORS[c], b = new T3.Group(); g.add(b);
    b.add(mesh(once('mb' + c + '_' + sk, () => [E(0, 20, 0, 11, 13, 11.5, F1), ...(sk === 4 ? [] : [E(4.5, 19, 0, 8, 10, 8.5, L1)]), [new T3.TorusGeometry(8.6, 3, 8, 16), k, at(0, 31, 0, 1, 1, 1, Math.PI / 2, 0, 0)], [cone, k, at(9.5, 25, 0, 2.6, 12, 7, Math.PI, 0, .2)], ...(K0.b ? K0.b() : [])])));
    const head = joint(b, once('mh' + sk, () => [E(0, 13, 0, 15, 14.5, 16, H1), E(9, 15.5, 5.5, 7, 7.5, 6.6, L1), E(9, 15.5, -5.5, 7, 7.5, 6.6, L1), E(11, 7.5, 0, 8.4, 6.6, 10, L1),
      ...[1, -1].flatMap(s => [E(15.2, 16, 5.4 * s, 1.9, 4, 3, K), E(16.8, 17.8, 4.6 * s, .8, 1.3, 1.1, '#fff'), E(18.6, 10, 1.6 * s, .8, .8, .7, D), ...(K0.ears === 0 ? [] : [E(-1, 15, 17.5 * s, 3.6, 7.5, 6.5, HD), E(1.4, 15, 17.8 * s, 2.4, 5, 4.3, L1)])]),
      E(17.6, 5, 0, 2, 2.6, 5, '#5a1410'), E(18.6, 3.9, 0, 1.4, 1.2, 3, '#ff6a5a'), ...(K0.tuft ? [[cone, D, at(1, 29, 0, 3, 9, 3, 0, 0, -.5)], [cone, D, at(-3, 28, 3, 2.6, 8, 2.6, .3, 0, .2)], [cone, D, at(-3, 28, -3, 2.6, 8, 2.6, -.3, 0, .2)]] : []), ...(K0.h ? K0.h() : [])]), 0, 31, 0);
    const armG = once('ma' + sk, () => [E(0, -7, 0, 3.7, 10, 3.7, F1), E(0, -17, 0, 4.4, 4.4, 4.4, L1)]), legG = once('ml' + sk, () => [E(0, -4, 0, 4.5, 7.5, 4.5, D1), E(2.5, -9.4, 0, 6.8, 3, 4.6, K0.foot || (sk === 4 ? '#ff7a1a' : L1))]);
    const aL = joint(b, armG, 0, 29, -11), aR = joint(b, armG, 0, 29, 11), lL = joint(b, legG, 0, 12, -5.6), lR = joint(b, legG, 0, 12, 5.6);
    const tail = joint(b, once('mt' + sk, () => [[tube(t => [-26 * Math.sin(t * 2.2), t * 30 - 6 * Math.sin(t * 6)], t => 2.6 - t * .8, 14, 7), D1]]), -9, 13, 0);
    const hand = new T3.Group(); hand.position.set(6, -19, 0); hand.scale.setScalar(.72); aR.add(hand);
    return { kind: 'm', c, sk, g, b, head, aL, aR, lL, lR, tail, hand, held: -1 };
  }
  // Visuais do gorila. F pelo, D escuro, S costas, L pele, C peito, H cabeça, e olhos.
  const GK = [
    {},
    { H: '#d8203a', b: () => [[tor(28, 5), '#1d2f7a', at(-3, 33, 0, .92, 1.08, 1.3, RY)], E(23, 34, 0, 4, 10, 14, '#ffc21a'), E(26, 34, 0, 2.4, 6, 8, '#fff0a0'), E(26.5, 34, 0, 2.4, 3.2, 3.2, '#d8203a')],
      h: () => [...[1, -1].flatMap(s => [E(19.6, 11, 7 * s, 4.4, 7.4, 6.8, '#ffffff'), [cone, '#ffc21a', at(16, 27, 7 * s, 3, 13, 5, .5 * s, 0, -.5)]]), E(13, 27, 0, 7, 11, 3.4, '#ffc21a'), E(-13, 12, 0, 5, 14, 3, '#ffffff')] },
    { F: '#e6f1fa', D: '#a9c6de', S: '#ffffff', L: '#5f8fb8', C: '#cfe3f3', eye: '#1c6bff', b: () => [0, 1, 2, 3, 4].map(i => [cone, '#ffffff', at(17 - i * 2, 40 - Math.abs(i - 2) * 3, (i - 2) * 9, 5, 17, 5, Math.PI, 0, .2)]),
      h: () => [1, -1].flatMap(s => [[cone, '#8fe0ff', at(0, 32, 19 * s, 5.4, 26, 5.4, .75 * s)], [cone, '#e2f9ff', at(0, 42, 27 * s, 3, 13, 3, .3 * s)], [cone, '#ffffff', at(22, -13, 6 * s, 4, 15, 4, Math.PI)]]) },
    { F: '#33262b', D: '#1a1216', S: '#4a2a28', L: '#5b3a36', C: '#4b2f30', eye: '#ffe14a', b: () => [...[[19, 66, 9, .6], [24, 58, 1, -.5], [25, 49, -7, .7], [22, 63, -13, -.7], [23, 47, 11, -.4]].map(([x, y, z, a]) => [ball, '#ff7a1a', at(x + 4, y, z, 3, 8, 2.4, a)]), ...[0, 1, 2, 3].map(i => [cone, i % 2 ? '#ff9a2a' : '#ff5a1a', at(-31 + Math.abs(i - 1.5) * 2, 82 - i * 11, (i % 2 ? 9 : -9), 7, 24, 7, 0, 0, 1)])],
      h: () => [...[1, -1].map(s => [cone, '#ff7a1a', at(3, 31, 13 * s, 5, 25, 5, .45 * s)]), E(-4, 37, 0, 9, 4, 5, '#ff5a1a'), E(23, 22, 0, 3, 1.4, 9, '#ff7a1a')] },
    { F: '#8b9ab0', D: '#4a566b', S: '#c3cedd', L: '#66758c', C: '#a9b7ca', eye: '#28e8ff', b: () => [[cyl, '#2a3444', at(29, 55, 0, 11, 6, 11, 0, 0, RY)], [cyl, '#28e8ff', at(31.5, 55, 0, 7.5, 4, 7.5, 0, 0, RY)], [cyl, '#ffffff', at(33, 55, 0, 3.4, 3, 3.4, 0, 0, RY)], ...[1, -1].flatMap(s => [[tor(16, 2.6), '#ffc21a', at(2, 79, 34 * s, 1, 1, 1, RY - .5 * s)], [cyl, '#4a566b', at(-26, 88, 14 * s, 5, 26, 5)], E(-26, 101, 14 * s, 5, 3, 5, '#ff7a1a')])],
      h: () => [...[1, -1].flatMap(s => [[cyl, '#4a566b', at(2, 10, 19 * s, 6, 6, 6, RY)], E(2, 10, 23 * s, 3, 3, 2, '#ff4a3a')]), [cyl, '#4a566b', at(-4, 43, 0, 1.6, 14, 1.6)], E(-4, 51, 0, 4, 4, 4, '#ff4a3a'), [box, '#4a566b', at(27, -5, 0, 7, 9, 17)]] },
    { F: '#4a2d1e', D: '#2c190f', S: '#6b4630', L: '#a5745a', C: '#6b4630', b: () => [E(-20, 48, 0, 20, 42, 37, '#b3122c'), E(-15, 80, 0, 20, 8, 34, '#fff3da'), [tor(20, 3), '#ffc21a', at(17, 62, 0, 1, 1.15, 1, 0, RY, .0)], E(33, 40, 0, 4, 8, 8, '#ffc21a'), E(36, 40, 0, 2, 4, 4, '#2fd06a')], h: () => crown(-1, 34, 0, 14, 10) },
    { F: '#5a4032', D: '#33231b', S: '#8a6a50', L: '#d09a78', C: '#7a5a44', b: () => [E(-4, 79, 0, 27, 9, 38, '#e8dcc4'), E(-22, 48, 0, 12, 34, 32, '#7a2a22'), [tor(30, 4), '#3b1d08', at(-3, 32, 0, .92, 1.08, 1, RY)], E(25, 33, 0, 4, 8, 9, '#ffc21a')],
      h: () => [E(-1, 27, 0, 20, 15, 19, '#8a93a3'), [tor(19, 2.6), '#ffc21a', at(0, 24, 0, 1, 1.05, 1, RY)], [box, '#ffc21a', at(1, 38, 0, 34, 6, 3.4)], ...[1, -1].flatMap(s => [E(-1, 28, 20 * s, 5, 5, 5, '#ffc21a'), [cone, '#fff6e0', at(-1, 34, 27 * s, 5, 16, 5, .9 * s)], [cone, '#fff6e0', at(-1, 46, 32 * s, 3.6, 16, 3.6, .1 * s)]]), E(22, -13, 0, 9, 13, 14, '#d8641e'), [cone, '#d8641e', at(24, -26, 5, 5, 16, 5, Math.PI)], [cone, '#d8641e', at(24, -26, -5, 5, 16, 5, Math.PI)]] },
    { F: '#5f8a4a', D: '#36502f', S: '#7da65c', L: '#a8c878', C: '#8db867', eye: '#ffe14a', b: () => [E(-1, 36, 0, 28, 14, 32, '#4a3a6a'), ...[-10, 6].flatMap(z => [[box, '#2b1408', at(29, 62 + z * .5, z, 2, 16, 2, .4)], ...[-4, 0, 4].map(y => [box, '#2b1408', at(29.4, 62 + z * .5 + y, z, 2, 1.8, 8, .4)])]), E(4, 82, 33, 12, 5, 9, '#c23a4a')],
      h: () => [E(-3, 36, 0, 12, 8, 11, '#ff9ab8'), ...[-6, 0, 6].map(z => E(-3, 41, z, 10, 4, 2.8, '#ff7aa0')), [tor(12, 2), '#36502f', at(-3, 32, 0, 1, .95, 1, RY)], [box, '#2b1408', at(26, 26, -6, 3, 2, 12, .2)], ...[-9, -5, -1].map(z => [box, '#2b1408', at(26.6, 26, z, 2.4, 6, 1.6, .2)])] },
    { F: '#4a3470', D: '#2a1c48', S: '#7a5ab0', L: '#c79ad0', C: '#6a4a9a', eye: '#28e8ff', b: () => [[tor(21, 2.6), '#ffc21a', at(16, 64, 0, 1, 1.15, 1, 0, RY)], [cyl, '#17131f', at(33, 45, 0, 14, 2.4, 14, 0, 0, RY)], [cyl, '#ff3a9a', at(34, 45, 0, 5.5, 2.6, 5.5, 0, 0, RY)], [cyl, '#ffffff', at(35, 45, 0, 1.6, 2.8, 1.6, 0, 0, RY)]],
      h: () => [[tor(24, 3.4), '#28e8ff', at(0, 16, 0, 1, 1, 1, 0, RY)], ...[1, -1].flatMap(s => [[cyl, '#17131f', at(1, 10, 23 * s, 11, 8, 11, RY)], [cyl, '#ff3a9a', at(1, 10, 27.4 * s, 7, 2, 7, RY)], [box, '#ff3a9a', at(27, 12, 7.4 * s, 3, 10, 13)], [box, '#28e8ff', at(28.4, 13.4, 7.4 * s, 1.6, 3, 11)]]), [box, '#17131f', at(27, 14, 0, 2.6, 2.6, 5)]] },
    { F: '#4a4fc8', D: '#2a2a7a', S: '#7a8cff', L: '#8fb8ff', C: '#5f78e8', eye: '#7dffe0', b: () => [[-22, 88, 0, 9, 34, .5], [-26, 78, 17, 7, 28, .7], [-26, 78, -17, 7, 28, .7], [-34, 60, 8, 7, 26, 1.1], [-34, 58, -10, 6, 24, 1.1], [0, 96, 34, 6, 22, 0], [0, 96, -34, 6, 22, 0], [-8, 94, 26, 4, 15, .3], [-8, 94, -26, 4, 15, .3]].map(([x, y, z, r, h, a], i) => [blade, i % 2 ? '#7dffe0' : '#b8f4ff', at(x, y, z, r, h, r, z * .012, 0, a)]).concat([[bud, '#7dffe0', at(29, 56, 0, 6, 11, 8)], [bud, '#ffffff', at(33, 58, 0, 3, 5, 4)]]),
      h: () => [[0, 38, 0, 6, 26, 0], [-6, 34, 10, 5, 20, .1], [-6, 34, -10, 5, 20, .1], [8, 32, 6, 3.4, 12, -.2], [8, 32, -6, 3.4, 12, -.2]].map(([x, y, z, r, h, a], i) => [blade, i % 2 ? '#7dffe0' : '#e2fdff', at(x, y, z, r, h, r, z * .05, 0, a)]) },
    { F: '#3d3440', D: '#241d28', S: '#8a1c2c', L: '#a5745a', C: '#f3ead8', b: () => [E(-6, 55, 0, 28, 33, 37, '#8a1c2c'), E(-3, 78, 0, 26, 8, 37, '#6d1220'), [tor(29, 4.4), '#2b1408', at(-3, 34, 0, .92, 1.1, 1, RY)], E(25, 34, 0, 4, 9, 10, '#ffc21a'), ...[1, -1].flatMap(s => [[tor(12, 3), '#ffc21a', at(1, 88, 33 * s, 1, 1, 1, RY)], ...[66, 56, 46].map(y => E(25, y, 15 * s, 2.4, 2.8, 2.8, '#ffc21a'))])],
      h: () => [[cyl, '#17131f', at(-1, 27, 0, 22, 3.6, 34)], E(-2, 33, 0, 17, 15, 25, '#201a2a'), [tor(21, 1.5), '#ffc21a', at(-1, 30, 0, .95, 1.5, 1, RY)], E(16, 37, 0, 3, 5.4, 5.4, '#ffffff'), E(17.4, 31.6, 0, 2.4, 2.4, 3.6, '#ffffff'), ...[1, -1].map(s => E(18.4, 37.4, 2.1 * s, 1.4, 1.6, 1.4, '#17131f')), E(25.4, 11.6, 6, 2.2, 5.6, 5.4, '#120d18'), [box, '#120d18', at(20, 18, 2, 14, 2, 22, .5)]] },
    { F: '#ff9ad0', D: '#e870b4', S: '#ffd6ee', L: '#ffe8f4', C: '#ffc6e6', eye: '#7a3cff', b: () => [...[[-22, 84, 0, 17], [-26, 66, 16, 16], [-26, 66, -16, 16], [0, 88, 32, 15], [0, 88, -32, 15]].map(([x, y, z, r], i) => [blob, i % 2 ? '#ffe4f4' : '#ffb8de', at(x, y, z, r)]), ...[[27, 66, 12, '#ff4a6a'], [30, 57, -9, '#35b6ff'], [28, 47, 8, '#ffd21f'], [23, 72, -10, '#4fd06a'], [25, 40, -10, '#a873ff']].map(([x, y, z, c]) => E(x, y, z, 4, 5, 5, c)), [cyl, '#ffffff', at(-34, 84, 8, 2.4, 60, 2.4, .35)], [cyl, '#ff4a6a', at(-34, 116, 19, 17, 6, 17, .35, 0, RY)], [cyl, '#ffffff', at(-34, 116, 19, 11, 6.6, 11, .35, 0, RY)], [cyl, '#ff4a6a', at(-34, 116, 19, 5, 7.2, 5, .35, 0, RY)]],
      h: () => [...[[-4, 32, 0, 15], [4, 32, 12, 11], [4, 32, -12, 11], [-14, 30, 8, 11], [-14, 30, -8, 11]].map(([x, y, z, r], i) => [blob, i % 2 ? '#ffe4f4' : '#ffb8de', at(x, y, z, r)]), E(-3, 49, 0, 6, 6, 6, '#e8203a'), [cyl, '#4fa84a', at(-3, 56, 1, .9, 9, .9, .2)]] },
    { F: '#6a4a36', D: '#3f2a1d', S: '#8a6448', L: '#c08c64', C: '#8a6448', eye: '#28b8ff', b: () => [[tor(22, 7), '#ffc21a', at(2, 80, 0, 1, 1.35, .7, RY)], [tor(27, 5), '#1f5ad8', at(1, 74, 0, 1, 1.25, .7, RY)], [tor(30, 4), '#ffc21a', at(0, 68, 0, 1, 1.18, .7, RY)], E(-3, 35, 0, 27, 13, 32, '#fff6e0'), [tor(28, 3.6), '#ffc21a', at(-3, 43, 0, .94, 1.12, 1, RY)], [box, '#1f5ad8', at(26, 30, 0, 3, 24, 11)], E(29, 66, 0, 3.4, 5, 6.6, '#e8203a')],
      h: () => [E(-6, 15, 0, 20.5, 23, 23, '#ffc21a'), ...[-.5, .05, .6, 1.1].map(a => [tor(21, 2.1), '#1f5ad8', at(-6, 15 + Math.sin(a) * 16, 0, Math.cos(a) * .99, Math.cos(a) * 1.12, 1.2, RY)]), ...[1, -1].flatMap(s => [[box, '#ffc21a', at(6, -9, 21 * s, 9, 27, 8, .1 * s)], ...[-1, -8, -15].map(y => [box, '#1f5ad8', at(6, y, 21 * s, 9.6, 3, 8.6, .1 * s)])]), [cyl, '#ffc21a', at(15, 32, 0, 2.6, 13, 2.6)], E(18, 39, 0, 5, 3.6, 3.6, '#ffc21a'), [cyl, '#1f5ad8', at(27, -20, 0, 3.2, 17, 3.2, 0, 0, .15)]] },
    { F: '#eef2f8', D: '#b4c0d2', S: '#ffffff', L: '#7d6769', C: '#dfe6f0', b: () => [[box, '#aeb9ca', at(-34, 64, 0, 20, 46, 44)], ...[1, -1].flatMap(s => [[cyl, '#ff7a1a', at(-46, 62, 12 * s, 7, 38, 7)], [tor(14.5, 3), '#ff7a1a', at(1, 78, 35 * s, 1, 1, 1, RY - .5 * s)]]), [box, '#2f79ff', at(29, 58, 0, 6, 18, 26)], ...[[63, 7, '#ff3a3a'], [63, 0, '#ffd21f'], [63, -7, '#5dff8a']].map(([y, z, c]) => E(33, y, z, 2, 2.8, 2.8, c)), [box, '#0f2a5a', at(32, 53, 0, 2, 5, 18)], [tor(21, 4), '#aeb9ca', at(9, 78, 0, 1, 1.1, 1, RY)]],
      h: () => [E(-6, 13, 0, 24, 27, 28, '#ffffff'), [tor(26, 4), '#ff7a1a', at(8, 12, 0, 1, 1, 1, 0, RY)], [cyl, '#aeb9ca', at(-6, 45, 15, 1.4, 18, 1.4)], E(-6, 55, 15, 4, 4, 4, '#ff3a3a')] },
    { F: '#c4261c', D: '#7a1212', S: '#e8502a', L: '#ffb84a', C: '#ffd06a', eye: '#ffe14a', b: () => [...[80, 68, 56, 44].map((y, i) => [cone, '#ffc21a', at(-36 + i * 1.5, y + 6, 0, 6, 19, 5, 0, 0, 1.1)]), ...[1, -1].flatMap(s => [[ball, '#a01a14', at(-32, 90, 44 * s, 3, 12, 34, -.55 * s)], [ball, '#ff8a2a', at(-31, 82, 39 * s, 2, 18, 23, -.4 * s)], [ball, '#ffb84a', at(-31, 74, 40 * s, 2, 13, 18, -.25 * s)], [cone, '#ffe9b0', at(-32, 112, 73 * s, 3.4, 15, 3.4, .3 * s)]]), ...[66, 57, 48].map(y => [box, '#e89a2a', at(29.6, y, 0, 2, 2.2, 26)])],
      h: () => [...[1, -1].flatMap(s => [[cone, '#ffe9b0', at(-2, 35, 13 * s, 5, 24, 5, .5 * s, 0, .5)], [cone, '#ff8a2a', at(-8, 10, 21 * s, 6, 17, 3, 1.35 * s)]]), ...[[6, 35], [-6, 37], [-16, 30]].map(([x, y], i) => [cone, '#ffc21a', at(x, y, 0, 4.4, 14, 3.6, 0, 0, i * .45)]), ...[1, -1].map(s => E(31, 6, 4 * s, 2.4, 2.2, 2.4, '#7a1212'))] }
  ];
  function gorilla(sk = 0) {
    const K0 = GK[sk] || GK[0], GF = K0.F || '#34313f', GD = K0.D || '#1f1c28', GS = K0.S || '#9aa0b8', GL = K0.L || '#7d6769', GH = K0.H || GF;
    const g = new T3.Group(), b = new T3.Group(); g.add(b);
    b.add(mesh(once('gb' + sk, () => [E(-2, 54, 0, 29, 33, 35, GF), E(13, 57, 0, 18, 22, 27, K0.C || '#575269'), E(-17, 63, 0, 18, 23, 29, GS), E(0, 76, 32, 18, 16, 16, GF), E(0, 76, -32, 18, 16, 16, GF), E(-6, 34, 0, 23, 18, 28, GD), ...(K0.b ? K0.b() : [])])));
    const head = joint(b, once('gh' + sk, () => [E(3, 10, 0, 19, 19, 18, GH), E(-4, 26, 0, 13, 12, 10, K0.H || GD), E(15, 8, 0, 9, 12, 14, K0.H || GL), E(20, 18, 0, 6.5, 4.2, 14.5, K0.H || GD, -.2), E(20, -1, 0, 11, 10, 14.5, GL),
      ...[1, -1].flatMap(s => [E(22.6, 11.5, 6 * s, 2.8, 3.6, 4.2, '#fff'), E(24.8, 11.2, 5.4 * s, 1.2, 2.5, 2.1, K0.eye || '#d81e05'), E(2, 9, 18 * s, 4, 6, 3.4, GL), E(29.4, 3, 3 * s, 1.4, 1.5, 1.8, GD), [cone, '#fff', at(30, -5, 5 * s, 1.7, 6, 1.7, Math.PI, 0, 0)], [cone, '#fff', at(29.5, -9.5, 7.5 * s, 1.5, 5, 1.5)]]), E(27.5, -6.5, 0, 3, 4, 9.5, '#3a0c0c'), ...(K0.h ? K0.h() : [])]), 14, 82, 0);
    const armG = once('ga' + sk, () => [E(2, -20, 0, 13, 29, 13, GF), E(6, -48, 0, 14, 22, 14, GD), E(9, -66, 0, 13, 10.5, 12.5, GL)]), legG = once('gl' + sk, () => [E(0, -10, 0, 15, 20, 14, GD), E(8, -25, 0, 17, 7, 12, GL)]);
    const aL = joint(b, armG, 4, 76, -38), aR = joint(b, armG, 4, 76, 38), lL = joint(b, legG, -10, 31, -17), lR = joint(b, legG, -10, 31, 17);
    const stars = new T3.Group(); for (let i = 0; i < 4; i++) { const m = mesh(W[0], MAT.solid, 0); m.position.set(Math.cos(i * TAU / 4) * 30, 0, Math.sin(i * TAU / 4) * 30); m.scale.setScalar(.7); stars.add(m); } stars.position.y = 138; stars.visible = false; g.add(stars);
    return { kind: 'g', sk, g, b, head, aL, aR, lL, lR, stars, red: false };
  }
  // Comemorações compradas. k: tamanho do corpo (macaco 1, gorila maior). Escreve por cima da pose de vitória.
  const ROBO = [[1.6, 0, .25, .3], [1.6, 1.6, 0, -.3], [2.9, .4, -.25, .3], [0, 2.9, 0, -.3], [1.6, 2.9, .25, 0], [2.9, 1.6, -.25, 0]];
  // Objetos das comemorações exclusivas: um grupo por boneco, trocado quando a comemoração muda. As formas são feitas uma vez só.
  const PG = {}, shape = (k, f) => PG[k] ||= merge(f()), beamM = new T3.MeshBasicMaterial({ color: '#8affc8', transparent: true, opacity: .28, depthWrite: false, side: T3.DoubleSide });
  const PROP = {
    14: { make: () => [0, 1, 2].map(() => { const o = weapon(0); o.scale.setScalar(.8); return o; }), run: (c, t) => c.forEach((o, i) => { const u = (t * .7 + i / 3) % 1; o.position.set(17, 40 + Math.sin(u * Math.PI) * 58, (u * 2 - 1) * 24); o.rotation.set(t * 7 + i * 2, 0, t * 3); }) },
    15: { make: () => [0, 1, 2].map(() => mesh(shape('z', () => [[cyl, '#dcecff', at(0, 8, 0, 2.2, 18, 2.2, Math.PI / 2)], [cyl, '#dcecff', at(0, -8, 0, 2.2, 18, 2.2, Math.PI / 2)], [cyl, '#dcecff', at(0, 0, 0, 2.2, 22, 2.2, -.8)]]), MAT.solid, 0)), run: (c, t) => c.forEach((o, i) => { const u = (t * .3 + i / 3) % 1; o.position.set(10, 56 + u * 40, -(16 + u * 20 + Math.sin(u * 9) * 3)); o.rotation.x = Math.sin(u * 7) * .25; o.scale.setScalar(Math.min(1, u * 5, (1 - u) * 5) * (.5 + u * .6) + .001); }) },
    17: { make: () => [mesh(shape('disco', () => { const P = [[ball, '#8c9cc0', at(0, 0, 0, 13)], [cyl, '#8a94a8', at(0, 20, 0, 1, 16, 1)]], B = new T3.BoxGeometry(1, 1, 1); for (let r = -3; r <= 3; r++) { const y = r * .42, m = Math.round(16 * Math.cos(y)); for (let j = 0; j < m; j++) { const q = j / m * TAU; P.push([B, ['#ffffff', '#dfe9ff', '#ffc4f0', '#bff2ff', '#fff2b0'][(j * 7 + r * 3 + 21) % 5], at(Math.cos(q) * Math.cos(y) * 13, Math.sin(y) * 13, Math.sin(q) * Math.cos(y) * 13, 4, 4, 4, 0, -q, 0)]); } } return P; }))], run: ([o], t) => { o.position.set(-4, 112 + Math.sin(t * 2) * 2, 0); o.rotation.y = t * 1.6; } },
    18: { make: () => [0, 1, 2, 3, 4].map(i => mesh(shape('gust' + i, () => [[new T3.TorusGeometry(17 + i * 8, 2, 5, 28, 4.3), i % 2 ? '#eaf6ff' : '#9fdcff', at(0, 0, 0, 1, 1, 1, Math.PI / 2)]]), MAT.solid, 0)), run: (c, t) => c.forEach((o, i) => { o.position.set(Math.sin(t * 4 + i) * 3, 6 + i * 20, Math.cos(t * 4 + i) * 3); o.rotation.set(Math.sin(t * 3 + i) * .14, t * (15 - i * 1.6) + i * 2, 0); }) },
    19: { make: () => [mesh(shape('bow', () => ['#ff5a5a', '#ff9f3a', '#ffe14a', '#6ee06a', '#5ab8ff', '#b07aff'].map((c, j) => [new T3.TorusGeometry(66 - j * 5, 2.7, 6, 34, Math.PI), c, at(0, 0, 0, 1, 1, 1, 0, Math.PI / 2)]).concat([-1, 1].flatMap(s => [[ball, '#ffffff', at(0, 0, s * 54, 12, 9, 17)], [ball, '#ffffff', at(4, 6, s * 50, 9, 8, 10)]]))), MAT.solid, 0)], run: ([o], t) => { o.position.set(-24, 30, 0); o.scale.setScalar(1 + Math.sin(t * 5.2) * .04); } },
    20: { make: () => [mesh(shape('ufo', () => [[ball, '#c8d2e6', at(0, 0, 0, 40, 9, 40)], [cyl, '#7a86a4', at(0, -7, 0, 20, 5, 20)], [ball, '#9affea', at(0, 7, 0, 18, 15, 18)], ...Array.from({ length: 12 }, (_, j) => [ball, j % 2 ? '#ff5ad0' : '#ffe14a', at(Math.cos(j / 12 * TAU) * 36, 0, Math.sin(j / 12 * TAU) * 36, 4.6)])])), new T3.Mesh(PG.beam ||= new T3.CylinderGeometry(17, 36, 112, 24, 1, true), beamM)], run: ([o, l], t) => { const u = (t / 5) % 1, s = u < .12 ? u / .12 : u > .9 ? (1 - u) / .1 : 1; o.position.set(0, 122 + (1 - s) * 60 + Math.sin(t * 2) * 2, 0); o.rotation.y = t * 2.4; o.scale.setScalar(s + .001); l.visible = s === 1; l.position.set(0, 56, 0); l.scale.set(1 + Math.sin(t * 9) * .06, 1, 1 + Math.sin(t * 9) * .06); } },
    21: { make: () => [1, -1].map(d => mesh(shape('nova' + d, () => Array.from({ length: 9 }, (_, j) => { const q = (j + (d < 0 ? .5 : 0)) / 9 * TAU, r = d > 0 ? 62 : 52; return [cone, d > 0 ? '#ffd21f' : '#c98aff', at(0, Math.sin(q) * r, -Math.cos(q) * r, 6, d > 0 ? 38 : 24, 6, Math.PI / 2 * 0 + Math.atan2(-Math.cos(q), Math.sin(q)), 0, 0)]; })), MAT.solid, 0)), run: (c, t) => { const u = (t / 3.6) % 1, f = u < .5 ? 0 : Math.min(1, (u - .5) * 12) * (u > .92 ? (1 - u) / .08 : 1); c.forEach((o, i) => { o.position.set(-16, 50, 0); o.rotation.x = t * (i ? -1 : 1) * .9; o.scale.setScalar(f * (1 + Math.sin(t * 8 + i * 2) * .07) + .001); }); } }
  };
  function party(a, n, t, k) {
    if (PROP[n]) { if (a.pn !== n) { if (a.pr) a.g.remove(a.pr); a.pn = n; a.pr = new T3.Group(); a.pr.add(...(a.pc = PROP[n].make())); a.pr.scale.setScalar(k > 1 ? 1.65 : 1); a.g.add(a.pr); } a.pr.visible = true; PROP[n].run(a.pc, t); }
    const b = a.b, h = a.head, arms = (lx, lz, rx, rz) => { a.aL.rotation.set(lx, 0, lz); a.aR.rotation.set(rx, 0, rz); };
    b.rotation.set(0, 0, 0); b.position.set(0, 0, 0); h.rotation.set(0, 0, 0); a.lL.rotation.set(0, 0, 0); a.lR.rotation.set(0, 0, 0);
    if (n === 1) { const q = Math.sin(t * 6.5), v = Math.abs(Math.cos(t * 6.5)); b.rotation.set(q * .2, q * .35, 0); b.position.set(0, v * 5 * k, q * 6 * k); arms(-.35, 1.7 + q * .95, .35, 1.7 - q * .95); h.rotation.x = -q * .28; a.lL.rotation.z = Math.max(0, q) * .7; a.lR.rotation.z = Math.max(0, -q) * .7; }
    if (n === 2) { b.rotation.y = t * 9; b.position.y = 4 * k + Math.sin(t * 5) * 4 * k; arms(1.45 + Math.sin(t * 5) * .15, 0, -1.45 - Math.sin(t * 5) * .15, 0); a.lR.rotation.z = .9; h.rotation.z = .2; }
    if (n === 3) { // agacha, salta girando para trás e aterrissa de braços abertos
      const u = (t / 1.7) % 1, f = clamp01((u - .16) / .44), s = f * f * (3 - 2 * f), r = s * TAU, c = 27 * k, crouch = u < .16 ? Math.sin(u / .16 * Math.PI) : u > .6 && u < .74 ? Math.sin((u - .6) / .14 * Math.PI) : 0, air = f > 0 && f < 1;
      b.rotation.z = r - crouch * .2; b.position.set(Math.sin(r) * c, Math.sin(f * Math.PI) * (k > 1 ? 56 : 44) + c - Math.cos(r) * c - crouch * 6 * k, 0); const tuck = Math.sin(f * Math.PI); a.lL.rotation.z = a.lR.rotation.z = tuck * 1.5 + crouch * .5; if (air) arms(-.2, 2.8 - tuck * 1.6, .2, 2.8 - tuck * 1.6); else if (u < .16) arms(-.2, -.7, .2, -.7); else arms(-.6, 2.5, .6, 2.5);
    }
    if (n === 4) { const u = t * 2.2, i = Math.floor(u), e = Math.min(1, (u - i) * 5), A = ROBO[(i + 5) % 6], B = ROBO[i % 6], m = j => A[j] + (B[j] - A[j]) * e; arms(0, m(0), 0, m(1)); b.rotation.y = m(2) * 1.6; h.rotation.y = m(3) * 1.6; b.position.y = (1 - e) * 4 * k; a.lL.rotation.z = i % 2 ? .35 * e : 0; a.lR.rotation.z = i % 2 ? 0 : .35 * e; }
    else h.rotation.y = 0;
    if (n === 5) { const q = Math.abs(Math.sin(t * 5)), s = Math.sin(t * 2.5); arms(-.45, 1.2 + q * 1.6, .45, 1.2 + q * 1.6); b.rotation.set(0, s * .4, .08); b.position.y = q * 7 * k; h.rotation.z = .25; }
    if (n === 6) { const q = Math.abs(Math.sin(t * 6)); arms(-.15, .5, .15, 2.6 + q * .5); b.position.y = q * 10 * k; b.rotation.set(0, -.25, .06); h.rotation.z = .35; a.lL.rotation.z = q * .5; }
    if (n === 8) { const q = Math.sin(t * 13), l = Math.max(0, q), r = Math.max(0, -q); arms(k > 1 ? .75 : .95, 1.35 + l * .75, k > 1 ? -.75 : -.95, 1.35 + r * .75); b.position.y = Math.abs(q) * 2.5 * k; b.rotation.set(q * .07, 0, .14); h.rotation.z = .35; h.rotation.x = Math.sin(t * 3) * .15; a.lL.rotation.x = -.25; a.lR.rotation.x = .25; }
    if (n === 9) { const q = Math.sin(t * 18), s = Math.sin(t * 3); arms(-.75, 1.55 + s * .12, -.55, .95 + q * .38); b.rotation.set(0, .55 + s * .25, .24 + s * .1); b.position.y = Math.abs(Math.sin(t * 6)) * 6 * k; h.rotation.z = Math.sin(t * 12) * .28; a.lL.rotation.z = .5; a.lR.rotation.z = -.35; }
    if (n === 10) { const s = Math.sin(t * 4); arms(.42, 2.75, -.42, 2.75); b.rotation.set(s * .22, s * .3, 0); b.position.set(0, Math.abs(Math.cos(t * 4)) * 4 * k, s * 5 * k); h.rotation.x = -s * .25; h.rotation.z = .1; }
    if (n === 11) { const s = Math.sin(t * 3.4), c = Math.cos(t * 3.4); arms(-.9 + s * .3, 1.5 + c * .7, .9 + s * .3, 1.5 - c * .7); b.rotation.set(s * .16, s * .7, 0); b.position.y = (1 + c) * 3 * k; h.rotation.z = .25; a.lL.rotation.z = Math.max(0, c) * .6; a.lR.rotation.z = Math.max(0, -c) * .6; }
    if (n === 12) { arms(-.95, .75, .95, .75); b.position.y = ((k > 1 ? 11 : 20) + Math.sin(t * 1.8) * 4) * (k > 1 ? 1.4 : 1); b.rotation.y = Math.sin(t * .7) * .25; a.lL.rotation.set(-.75, 0, 1.45); a.lR.rotation.set(.75, 0, 1.45); h.rotation.z = -.05; }
    if (n === 13) { const u = (t / 3.2) % 1, g = u < .5 ? Math.floor(u * 8) / 4 + Math.min(1, (u * 8 % 1) * 4) / 4 : u < .85 ? 1 : 1 - (u - .85) / .15, top = k > 1 ? .13 : .55, st = u > .5 && u < .85 ? Math.abs(Math.sin((u - .5) * 27)) : 0; b.scale.setScalar(k > 1 ? .8 + (.2 + top) * g : .85 + (.15 + top) * g); b.position.y = st * 5 * k; arms(-.7, 1.2 + g * 1.4, .7, 1.2 + g * 1.4); h.rotation.z = .2; a.lL.rotation.x = -.2 * g; a.lR.rotation.x = .2 * g; }
    if (n === 14) { const q = Math.sin(t * 7); arms(-.35, 1.35 + Math.max(0, q) * .5, .35, 1.35 + Math.max(0, -q) * .5); b.position.y = Math.abs(q) * 2 * k; b.rotation.x = q * .06; h.rotation.set(Math.sin(t * 3.5) * .2, 0, .3); a.lL.rotation.z = Math.max(0, q) * .2; a.lR.rotation.z = Math.max(0, -q) * .2; }
    if (n === 15) { const q = Math.sin(t * 1.7); arms(-.1, .75, .1, .75); b.position.y = (k > 1 ? -9 : -7) + q; b.rotation.set(.1 + q * .05, 0, -.06); a.lL.rotation.set(-.3, 0, 1.5); a.lR.rotation.set(.3, 0, 1.5); h.rotation.set(.35 + q * .06, 0, -.3 + q * .08); }
    if (n === 16) { const s = Math.sin(t * 2.2), c = Math.abs(Math.sin(t * 11)); arms(-1.1, 2.3 + c * .3, 1.1, 2.3 + c * .3); b.position.set(0, -2 * k + c * 3 * k, s * 13 * k); b.rotation.x = -Math.cos(t * 2.2) * .16; a.lL.rotation.x = -.35 - Math.sin(t * 11) * .25; a.lR.rotation.x = .35 - Math.sin(t * 11) * .25; h.rotation.x = s * .2; }
    if (n === 17) { const u = t * 1.9, s = Math.floor(u) % 2, e = Math.min(1, (u % 1) * 4), q = s ? e : 1 - e, w = Math.floor(u / 4) % 2, up = .5 + q * 2.2, dn = .3; if (w) arms(.25, dn, .75, up); else arms(-.75, up, -.25, dn); b.rotation.set((w ? 1 : -1) * (q - .5) * .25, (w ? -1 : 1) * .3 * q, .05); b.position.y = Math.abs(Math.sin(u * Math.PI)) * 4 * k; a.lL.rotation.x = -.25 * (w ? 1 : q + .3); a.lR.rotation.x = .25 * (w ? q + .3 : 1); h.rotation.z = q * .3; }
    if (n === 18) { b.rotation.y = t * 17; b.position.y = (9 + Math.sin(t * 3) * 6) * k; arms(-.3, 2.9, .3, 2.9); a.lL.rotation.z = .15; a.lR.rotation.z = -.15; }
    if (n === 19) { const u = (t / 2.4) % 1, j = Math.abs(Math.sin(u * TAU)); arms(-.9 - j * .3, 1.4 + j * 1.2, .9 + j * .3, 1.4 + j * 1.2); b.position.set(0, j * 17 * k, Math.sin(u * TAU) * 7 * k); b.rotation.x = Math.sin(u * TAU) * .2; a.lL.rotation.x = -.5 * j; a.lR.rotation.x = .5 * j; h.rotation.z = .3; }
    if (n === 20) { const u = (t / 5) % 1, e = u < .15 ? 0 : u < .4 ? (u - .15) / .25 : u < .75 ? 1 : 1 - (u - .75) / .25, up = e * e * (3 - 2 * e); b.position.y = up * (k > 1 ? 20 : 26) + up * Math.sin(t * 3) * 2; b.rotation.set(Math.sin(t * 2.3) * .16 * up, t * 1.5 * (up > .98 ? 1 : 0), 0); b.rotation.y = Math.sin(t * 1.3) * .7 * up; arms(-.8 * up - .1, .6 + up * 1.1 + Math.sin(t * 9) * .2 * up, .8 * up + .1, .6 + up * 1.1 - Math.sin(t * 9) * .2 * up); a.lL.rotation.z = Math.sin(t * 6) * .4 * up; a.lR.rotation.z = -Math.sin(t * 6) * .4 * up; h.rotation.z = .35; }
    if (n === 21) { const u = (t / 3.6) % 1, c = u < .5 ? u * 2 : 0, f = u >= .5 ? Math.min(1, (u - .5) * 14) * (u > .92 ? (1 - u) / .08 : 1) : 0, z = Math.sin(t * 60) * c; b.position.set(0, -5 * c * k + f * 14 * k, z * .9); b.rotation.z = -.2 * c + .1 * f; arms(.5 * c - 1 * f, 1 * c + 2.3 * f, -.5 * c + 1 * f, 1 * c + 2.3 * f); a.lL.rotation.set(-.4 * f, 0, .3 * c); a.lR.rotation.set(.4 * f, 0, .3 * c); h.rotation.z = -.25 * c + .4 * f; }
    if (n === 7) { const u = (t / 3.4) % 1, up = u < .12 ? 0 : u < .4 ? Math.sin((u - .12) / .28 * Math.PI / 2) : u < .72 ? 1 : Math.cos((u - .72) / .28 * Math.PI / 2), buzz = Math.sin(t * 55) * .5 * k; b.position.set(0, up * (k > 1 ? 34 : 38) + up * Math.sin(t * 5) * 3, buzz); b.rotation.set(Math.sin(t * 3) * .1 * up, 0, -.12 * up); arms(-.1, up > .05 ? k > 1 ? 2.3 : 3.05 : -.4, .1, up > .05 ? k > 1 ? 2.3 : 3.05 : -.4); h.rotation.z = .3; a.lL.rotation.z = a.lR.rotation.z = -.25 * up; }
  }
  const clamp01 = v => Math.max(0, Math.min(1, v));
  function pose(a, o) {
    if (a.pr) a.pr.visible = false;
    const { t = 0, mv = 0, swing = 0, hold = -1, sad = 0, hop = 0, stun = 0, hurt = 0, rage = 0, cheer = 0, weep = 0, fest = 0, climb = 0 } = o, big = a.kind === 'g';
    const w = t * (big ? 9 : 14), s = mv ? Math.sin(w) : 0, br = Math.sin(t * 2.4);
    if (a.b.scale.x !== 1) a.b.scale.setScalar(1);
    a.b.rotation.y = a.b.position.x = a.b.position.z = a.lL.rotation.x = a.lR.rotation.x = 0; a.lL.rotation.z = s * (big ? .6 : .9); a.lR.rotation.z = -s * (big ? .6 : .9);
    a.b.position.y = (mv ? Math.abs(Math.cos(w)) * (big ? 5 : 4) : br * .6) + hop * (big ? 10 : 34);
    if (big) {
      a.aL.rotation.z = -s * .5 + .1; a.aR.rotation.z = s * .5 + .1; a.aL.rotation.x = a.aR.rotation.x = 0; a.b.rotation.z = -.05 - hop * .25; a.b.rotation.x = 0; a.head.rotation.z = br * .03;
      if (rage) { const q = Math.sin(t * 11); a.aL.rotation.set(-.5, 0, 1.6 + q * .35); a.aR.rotation.set(.5, 0, 1.6 - q * .35); a.b.rotation.z = .12; a.head.rotation.z = .15; if (fest) party(a, fest, t, 1.9); }
      if (swing > 0) { const k = 1 - swing, r = 2.6 - k * 2.6; a.aL.rotation.z = r; a.aR.rotation.z = r; a.aL.rotation.x = .35; a.aR.rotation.x = -.35; a.b.rotation.z = -.35 * Math.sin(k * Math.PI); }
      if (stun) { a.b.rotation.x = Math.sin(t * 7) * .12; a.b.rotation.z = .25; a.head.rotation.z = -.3 + Math.sin(t * 5) * .1; a.b.position.y = -8; }
      if (weep) { a.b.rotation.z = -.22 + Math.sin(t * 5) * .025; a.head.rotation.z = -.5 + Math.sin(t * 5) * .05; a.head.rotation.x = Math.sin(t * 1.6) * .16; a.aL.rotation.set(.1, 0, .35); a.aR.rotation.set(-.1, 0, .35); a.b.position.y = -6 + Math.sin(t * 5) * 1.5; }
      a.stars.visible = !!stun; a.stars.rotation.y = t * 4;
      if (a.red !== !!hurt) { a.red = !!hurt; a.b.traverse(m => { if (m.isMesh && !m.userData.ink) m.material = hurt ? MAT.hurt : MAT.solid; }); }
      return;
    }
    a.head.rotation.z = sad ? -.35 : br * .04; a.head.rotation.x = Math.sin(t * 1.3) * .06; a.tail.rotation.x = Math.sin(t * 3) * .25;
    a.aL.rotation.set(-.25, 0, -s * .9); a.aR.rotation.set(.25, 0, hold >= 0 ? 1.15 + br * .05 : s * .9); a.b.rotation.z = -(mv ? .12 : 0) - hop * .3;
    if (swing > 0) a.aR.rotation.z = 3 - (1 - swing) * 2.4;
    if (climb) { const q = mv ? Math.sin(t * 13) * .55 : 0; a.b.position.y = 0; a.b.rotation.z = .06; a.head.rotation.z = .25; a.aL.rotation.set(.12, 0, 2.2 + q); a.aR.rotation.set(-.12, 0, 2.2 - q); a.lL.rotation.z = .8 - q; a.lR.rotation.z = .8 + q; if (swing > 0) a.aR.rotation.z = 3.4 - (1 - swing) * 2; }
    if (sad) { a.aL.rotation.z = a.aR.rotation.z = 1.9; }
    if (weep) { const q = Math.sin(t * 9 + a.c); a.head.rotation.z = -.42 + q * .05; a.head.rotation.x = Math.sin(t * 1.5) * .15; a.b.rotation.z = -.16; a.aL.rotation.set(-.5, 0, 2.05 + q * .12); a.aR.rotation.set(.5, 0, 2.05 - q * .12); a.b.position.y = -1.5 + q * .8; }
    if (cheer) { const q = Math.sin(t * 10) * .3; a.aL.rotation.set(-.4, 0, 2.7 + q); a.aR.rotation.set(.4, 0, 2.7 - q); a.b.position.y += Math.abs(Math.sin(t * 6)) * 12; if (fest) party(a, fest, t, 1); }
    if (a.held !== hold) { a.held = hold; a.hand.clear(); if (hold >= 0) a.hand.add(weapon(hold)); }
  }

  // ---- Banda: instrumentos e jeito de tocar no compasso
  const stick = () => mesh(once('stick', () => [[cyl, '#f2d9a8', at(9, -18, 0, 1, 20, 1, 0, 0, RY)], E(19, -18, 0, 2.2, 2.2, 2.2, '#ffffff')]));
  const INST = {
    guitar: (a, c) => a.b.add(mesh(merge([E(13, 15, 7, 3.4, 8.5, 9, c), E(13, 17.5, -4, 3.2, 6.5, 7, c), E(15.6, 16, 3, 1.4, 3.4, 3.4, '#2b1408'), [cyl, '#5a3416', at(14.5, 22, -19, 1.7, 30, 1.7, RY - .3, 0, 0)], [box, '#2b1408', at(14.5, 27, -34, 3, 5, 7, -.3)], [box, '#ffffff', at(16.4, 14.5, 9, 1, 5, 1.6)]]))),
    drums: (a, c) => { a.g.add(mesh(merge([[cyl, c, at(27, 14, 0, 14, 15, 14, 0, 0, RY)], [cyl, '#fff6d6', at(35, 14, 0, 12.5, 1.4, 12.5, 0, 0, RY)], E(36, 14, 0, 1, 5, 5, '#ffd21f'), ...[-20, 20].flatMap(z => [[cyl, c, at(19, 21, z, 9.5, 10, 9.5)], [cyl, '#fff6d6', at(19, 26.4, z, 8.8, 1, 8.8)], [cyl, '#8a8a96', at(19, 8, z, 1.2, 17, 1.2)], [cyl, '#8a8a96', at(24, 24, z * 1.75, 1, 48, 1)], [cyl, '#ffd84a', at(24, 48, z * 1.75, 12, 1.2, 12, .12, 0, .2)]])]))); a.aL.add(stick()); a.aR.add(stick()); },
    marimba: (a, c) => { a.g.add(mesh(merge([[box, '#7a4a24', at(23, 21, 0, 17, 4, 62)], ...[-26, 26].map(z => [box, '#7a4a24', at(23, 10, z, 14, 20, 4)]), ...Array.from({ length: 9 }, (_, i) => [box, c || ['#ff5a36', '#ffb01f', '#ffe14a', '#6cc651', '#35b6ff', '#a873ff'][i % 6], at(23, 24.6, (i - 4) * 6.7, 25 - i * 1.3, 2.4, 5.4)])]))); a.aL.add(stick()); a.aR.add(stick()); },
    trumpet: a => a.head.add(mesh(merge([[cyl, '#ffc21a', at(30, 4.5, 0, 1.5, 24, 1.5, 0, 0, RY)], [cone, '#ffc21a', at(43, 4.5, 0, 8, 14, 8, 0, 0, RY)], [tor(5, 1.2), '#e0a010', at(29, 1.5, 0, 1.5, 1, 1)], ...[-3, 0, 3].map(x => [cyl, '#fff0b0', at(29 + x, 8, 0, 1, 5, 1)])]))),
    mic: a => a.g.add(mesh(merge([[cyl, '#3a3a48', at(27, 1, 0, 8, 2, 8)], [cyl, '#8a8a96', at(27, 18, 0, 1.1, 36, 1.1)], E(24, 37, 0, 4, 3.6, 3.6, '#20202a'), E(21.5, 37.6, 0, 2.6, 2.6, 2.6, '#c8c8d4')]))),
    maracas: (a, c) => { for (const j of [a.aL, a.aR]) j.add(mesh(once('mrc' + c, () => [[cyl, '#7a4a24', at(2, -21, 0, 1.3, 10, 1.3)], E(3, -30, 0, 5.4, 6.8, 5.4, c), [tor(5.2, .9), '#ffffff', at(3, -30, 0, 1, 1, 1, RY)]]))); }
  };
  function player(kind, skin, c, col) { const a = monkey(c, skin); a.play = kind; INST[kind](a, col); return a; }
  // beat: compasso contado em semínimas; todos batem juntos com a música.
  function jam(a, beat, i) {
    const p = beat * Math.PI, hit = Math.abs(Math.cos(p)) ** 3, w = Math.sin(p), h2 = Math.abs(Math.cos(p * 2)) ** 3; a.b.position.y = hit * 4; a.b.rotation.x = w * .08; a.head.rotation.x = w * .16; a.head.rotation.z = -.05 + hit * .12; a.tail.rotation.x = w * .5; a.lL.rotation.z = 0; a.lR.rotation.z = Math.max(0, w) * .25;
    const k = a.play; if (k === 'guitar') { a.aL.rotation.set(-.5, 0, 1.35); a.aR.rotation.set(.35, 0, .75 + Math.sin(p * 2) * .3); }
    if (k === 'drums') { a.aL.rotation.set(-.1, 0, 1 + h2 * .7); a.aR.rotation.set(.1, 0, 1 + (1 - h2) * .7); a.b.position.y *= .4; }
    if (k === 'marimba') { a.aL.rotation.set(w * .35, 0, .95 + h2 * .35); a.aR.rotation.set(w * .35, 0, .95 + (1 - h2) * .35); a.b.position.z = w * 5; }
    if (k === 'trumpet') { a.aL.rotation.set(-.42, 0, 1.75); a.aR.rotation.set(.42, 0, 1.75); a.head.rotation.x = 0; a.head.rotation.z = .1 + hit * .16; }
    if (k === 'mic') { a.aL.rotation.set(-.35, 0, 1.35 + hit * .15); a.aR.rotation.set(-.3, 0, 1.9 + w * .8); }
    if (k === 'maracas') { a.aL.rotation.set(-.1, 0, 1.6 + Math.sin(p * 2) * .5); a.aR.rotation.set(.1, 0, 1.6 - Math.sin(p * 2) * .5); a.b.position.y = hit * 8; }
  }
  // Por mapa: visual da banda, cor do palco e quem toca o quê (frente esquerda, centro, direita, bateria).
  const BANDS = [
    { sk: 0, wood: '#a86a34', p: [['guitar', '#e8862a'], ['maracas', '#ff5a36'], ['marimba'], ['drums', '#e8431f']] }, { sk: 1, wood: '#d9a55a', p: [['guitar', '#ffd21f'], ['trumpet'], ['maracas', '#3fe0c5'], ['drums', '#1fa0c0']] },
    { sk: 5, wood: '#4a3036', p: [['guitar', '#ff3a1a'], ['mic'], ['guitar', '#a873ff'], ['drums', '#ff7a1a']] }, { sk: 4, wood: '#8fb4d0', p: [['marimba', '#9fe4ff'], ['mic'], ['trumpet'], ['drums', '#3a8fe0']] },
    { sk: 3, wood: '#6f7264', p: [['marimba', '#7dffe0'], ['trumpet'], ['maracas', '#c77dff'], ['drums', '#7a4ad8']] },
    { sk: 14, wood: '#c98a4a', p: [['guitar', '#d8582a'], ['trumpet'], ['maracas', '#3fb8a0'], ['drums', '#c4402a']] }, { sk: 7, wood: '#ff9ac8', p: [['marimba'], ['mic'], ['maracas', '#ff4a8a'], ['drums', '#8a5aff']] },
    { sk: 18, wood: '#8a90a8', p: [['marimba', '#b45cff'], ['guitar', '#28e8ff'], ['trumpet'], ['drums', '#5a6cff']] }
  ];
  function band(mp) {
    const B = BANDS[mp], g = new T3.Group(), P = [[cyl, B.wood, at(0, 6, 0, 88, 12, 88)], [cyl, '#ffd21f', at(0, 11.4, 0, 90, 2, 90)], [cyl, B.wood, at(0, 12.4, 0, 84, 1.6, 84)]];
    for (const s of [1, -1]) P.push([cyl, '#6b4016', at(-52, 74, 66 * s, 3, 126, 3)], E(-52, 140, 66 * s, 6, 6, 6, '#ffd21f'));
    for (let i = 0; i < 9; i++) { const u = i / 8 - .5; P.push([cone, ['#ff5a36', '#ffd21f', '#35b6ff', '#ff7ac0'][i % 4], at(-52, 118 + u * u * 60, u * 124, 1.5, 16, 7, Math.PI)]); }
    g.add(mesh(merge(P))); const list = B.p.map(([k, c], i) => { const a = player(k, B.sk, [0, 1, 2, 5][i], c); a.g.position.set([22, 34, 22, -46][i], 13, [-52, 0, 52, 0][i]); if (k === 'marimba') a.g.position.x -= 12; g.add(a.g); return a; });
    g.rotation.y = -RY; return { g, list };
  }

  // ---- Floresta
  const LEAF = ['#24451b', '#3a6423', '#527d2c', '#769a3e'];
  // Copa: cartões com ramos de folhas em volta de cada bola. A luz trata a copa como um volume só. L: [x, y, z, raio].
  function canopy(L, n, G1, v, size = 1) {
    const P = [], N = [], C = [], U = [], I = [], R = Sim.rng(Math.floor(v * 9999) + 3), c = G1.map(h => new T3.Color(h)), a = new T3.Vector3(), d = new T3.Vector3(), u = new T3.Vector3(), w = new T3.Vector3(), q = new T3.Color(); let cy = 0, lo = 1e9, hi = -1e9; for (const o of L) { cy += o[1] / L.length; lo = Math.min(lo, o[1] - o[3]); hi = Math.max(hi, o[1] + o[3]); }
    for (const [x, y, z, r] of L) for (let i = 0; i < n; i++) {
      const e = 1 - 2 * (i + .5) / n, f = i * 2.4 + v * 7 + R(), k = Math.sqrt(1 - e * e); d.set(Math.cos(f) * k, e * .8, Math.sin(f) * k); a.set(x, y, z).addScaledVector(d, r * (.62 + R() * .3)); d.x += (R() - .5) * 1.1; d.y += (R() - .5) * 1.1; d.z += (R() - .5) * 1.1; d.normalize();
      u.set(R() - .5, R() - .5, R() - .5).cross(d).normalize(); w.crossVectors(d, u); const s = r * (.72 + R() * .3) * size, h = Math.min(1, Math.max(0, (a.y - lo) / (hi - lo))), b = P.length / 3; q.copy(c[0]).lerp(c[1 + Math.floor(R() * 3)], .25 + h * .75).multiplyScalar(.74 + h * .5);
      for (const [j, l] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = a.x + (u.x * j + w.x * l) * s, Y = a.y + (u.y * j + w.y * l) * s, Z = a.z + (u.z * j + w.z * l) * s; P.push(X, Y, Z); const l0 = Math.hypot(X, Y - cy + r * .4, Z) || 1; N.push(X / l0, (Y - cy + r * .4) / l0, Z / l0); C.push(q.r, q.g, q.b); U.push((j + 1) / 2, (l + 1) / 2); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new T3.BufferGeometry(), F = (a, n) => new T3.Float32BufferAttribute(a, n); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('color', F(C, 3)); g.setAttribute('uv', F(U, 2)); g.setIndex(I); return [g, null, null, 4];
  }
  function palm(v, r, G1 = LEAF) {
    const h = 165 + v * 60, bend = (v - .5) * 60, P = [[tube(t => [bend * t * t, h * t], t => r * (.56 - .27 * t) + Math.pow(1 - t, 9) * r * .42 + (Math.floor(t * 14) % 2) * r * .03, 14, 8), '#85745c', null, 1]];
    for (let k = 0; k < 3; k++) { const n = k === 2 ? 6 : 9; for (let i = 0; i < n; i++) P.push([leaf(122 - k * 20 + (i * 37 % 20), 31 - k * 5, [46, 86, 104][k], [112, 104, 70][k], lite ? 4 : 6), G1[(k + i % 2) % 4], at(bend, h, 0, 1, 1, 1, ((i * 7 % 5) - 2) * .06, (i + k * .4) / n * TAU + v * 6, 0), 2]); }
    for (let i = 0; i < 3; i++) P.push([leaf(74, 20, -30, 66, 4), i % 2 ? '#8a7440' : '#9c8648', at(bend, h - 4, 0, 1, 1, 1, 0, i * 2.3 + v * 9, 0), 2]);
    for (let i = 0; i < 5; i++) P.push([ball1, i % 2 ? '#5f4a28' : '#6f7a34', at(bend + Math.cos(i * 1.4) * 9, h - 9 - i % 2 * 5, Math.sin(i * 1.4) * 9, 6.5, 7.5, 6.5), 0]);
    return merge(P, 0);
  }
  function kapok(v, r, G1 = LEAF) {
    const h = 190 + v * 40, L = [], P = [[tube(t => [Math.sin(t * 3 + v * 6) * 5, h * t], t => r * (.72 - .3 * t) + Math.pow(1 - t, 5) * r * .6, 12, 9), '#6f5c48', null, 1]];
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + v * 4; P.push([tube(t => [r * (.4 + t * 1.35), 26 * (1 - t) * (1 - t) - 3], t => r * (.3 - .2 * t), 4, 6), '#66533f', at(0, 0, 0, 1, 1, 1, 0, a), 1]); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + v * 5, d = i ? 46 : 0, s = i ? 36 + (i * 13 % 14) : 54, y = h + (i ? i * 29 % 26 : 38); L.push([Math.cos(a) * d, y, Math.sin(a) * d, s]); if (i % 2 === 0) P.push([blob, '#2c4a1e', at(Math.cos(a) * d * .8, y, Math.sin(a) * d * .8, s * .74, s * .5, s * .74, 0, a, 0), 0]); if (i && i < 5) P.push([tube(t => [44 * t, 40 * t * t], t => r * (.24 - .13 * t), 4, 6), '#66533f', at(Math.sin(.8 * 3 + v * 6) * 5, h * .82, 0, 1, 1, 1, 0, -a), 1]); }
    P.push(canopy(L, 13, G1, v));
    for (let i = 0; i < 5; i++) { const a = i * 1.7 + v * 9; P.push([tube(t => [Math.sin(t * 4 + i) * 3, -t * (70 + i * 12)], () => 1.1, 6, 4), '#4a5a2c', at(Math.cos(a) * 58, h, Math.sin(a) * 58), 0]); }
    return merge(P, 0);
  }
  // Metade das moitas é samambaia; a outra metade é arbusto fechado.
  function bush(v, r, G1 = LEAF, bl = ['#e08ab0', '#f0d0dc']) {
    const P = [], full = v > .5;
    if (full) P.push([blob, G1[0], at(0, r * .3, 0, r * .62, r * .4, r * .62), 0], canopy([[0, r * .42, 0, r * .62], [r * .42, r * .3, r * .1, r * .46], [-r * .3, r * .32, r * .32, r * .48], [-r * .1, r * .34, -r * .42, r * .46]], 11, G1, v, 1.05));
    else for (let k = 0; k < 3; k++) for (let i = 0; i < 10 - k; i++) P.push([leaf(r * (1.2 - k * .2), r * .27, r * (.5 + k * .55), r * (.42 + k * .22), lite ? 3 : 4), G1[(k + i % 2) % 4], at(0, 2 + k * 3, 0, 1, 1, 1, ((i * 7 % 5) - 2) * .09, (i + k * .4) / (10 - k) * TAU + v * 6, 0), 3]);
    for (let i = 0; i < (full ? 11 : 4); i++) { const a = i * 2.4 + v * 5, d = r * (full ? .35 + (i % 4) * .15 : .5); P.push([bud, bl[i % 2], at(Math.cos(a) * d, r * (full ? .92 : .56) - (full ? (i % 4) * r * .13 : 0), Math.sin(a) * d, 3.4, 2.6, 3.4), 0]); }
    return merge(P, 0);
  }
  // Saia de galhos: cone com a barra recortada em pontas. n pontas; cut: quanto a barra entra e sobe entre elas.
  function skirt(n, cut) {
    const P = [], N = [], I = [], U = [], m = n * 2;
    for (let i = 0; i < m; i++) { const a = i / m * TAU, k = i % 2 ? 1 - cut : 1, y = i % 2 ? -.5 + cut * .55 : -.5; for (const [q, h] of [[.02, .5], [k * .52, .06], [k, y]]) { P.push(Math.cos(a) * q, h, Math.sin(a) * q); const w = i % 2 ? .55 : .8; N.push(Math.cos(a) * w, .55, Math.sin(a) * w); U.push(Math.abs(i - n) / n, q > .9 || y === h ? 1 : q < .1 ? 0 : .5); } const j = (i + 1) % m; for (const s of [0, 1]) I.push(i * 3 + s, j * 3 + s, i * 3 + s + 1, j * 3 + s, j * 3 + s + 1, i * 3 + s + 1); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
  }
  const SKIRT = skirt(13, .16), SNOW = skirt(13, .42);
  function pine(v, r) {
    const h = 185 + v * 60, P = [[cyl, '#5c4a3a', at(0, 34, 0, r * .42, 68, r * .42), 1]], n = 7;
    for (let i = 0; i < n; i++) { const u = i / (n - 1), y = 48 + u * (h - 62), s = 70 - u * 50, k = 58 - u * 16; P.push([SKIRT, ['#2c4a34', '#36573b', '#294632'][i % 3], at(Math.sin(i * 5 + v * 9) * 2, y + 20, 0, s * 1.06, k, s * 1.06, Math.sin(i * 3 + v * 5) * .06, i * 1.3 + v * 6, 0), 5], [SNOW, '#eef4f8', at(0, y + 31, 0, s * .98, k * .86, s * .98, 0, i * 1.3 + v * 6), 9]); }
    return merge(P, 0);
  }
  function burnt(v, r) {
    const h = 150 + v * 50, c = '#3b2b2e', P = [[tube(t => [Math.sin(t * 3 + v * 6) * 9, h * t], t => r * (.75 - .55 * t) + Math.pow(1 - t, 6) * r * .7, 14, 9), c]];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + v * 7, y = h * (.45 + i * .085); P.push([tube(t => [(58 - i * 4) * t, 46 * t * t + 8 * t], t => 5.4 - 4.2 * t, 5, 6), i % 2 ? '#4a3638' : c, at(0, y, 0, 1, 1, 1, 0, a)], [tube(t => [(26 - i * 2) * t, 34 * t], t => 2.6 - 2 * t, 3, 5), c, at(Math.cos(a) * (32 - i * 2), y + 20, -Math.sin(a) * (32 - i * 2), 1, 1, 1, 0, a + 1.1)], [bud, i % 2 ? '#ff8a2a' : '#ff5a1a', at(Math.cos(a) * (58 - i * 4), y + 54, -Math.sin(a) * (58 - i * 4), 2.6), 10]); }
    return merge(P, 1);
  }
  const pillarH = v => 105 + v * 85;
  function pillar(v, r) {
    const h = pillarH(v), a = '#a9a78e', b = '#8b8a78', P = [[box, b, at(0, 8, 0, r * 2.3, 16, r * 2.3)], [box, b, at(0, h - 6, 0, r * 2.2, 12, r * 2.2)]];
    for (let i = 0; i < 5; i++) P.push([cyl, i % 2 ? a : '#bab79c', at(Math.sin(i * 9 + v * 30) * 1.6, 16 + (i + .5) * (h - 28) / 5, 0, r * .88, (h - 28) / 5 - 1.5, r * .88)]);
    for (let i = 0; i < 4; i++) { const u = i * 1.6 + v * 8; P.push([tube(t => [Math.sin(t * 5 + i) * 2.5, -t * h * (.5 + i * .1)], () => 2.4, 6, 5), '#3f9a58', at(Math.cos(u) * r * .95, h - 8, Math.sin(u) * r * .95)]); }
    P.push(E(r * .3, h, r * .2, r * .9, 4, r * .8, '#4fae62')); return merge(P, 6);
  }
  function shroom(v, r) {
    const h = 95 + v * 60, c = v < .5 ? '#2fe0c8' : '#c77dff', P = [[tube(t => [Math.sin(t * 2) * 10, h * t], t => r * (.75 - .2 * t), 8, 9), '#e6dcc8']];
    P.push([ball, c, at(9, h + 6, 0, 68, 34, 68)], [ball, '#f1e6ff', at(9, h - 1, 0, 60, 13, 60)]);
    for (let i = 0; i < 8; i++) { const a = i * .9 + v * 5, d = 26 + (i % 3) * 13, y = h + 6 + 34 * Math.sqrt(Math.max(0, 1 - (d / 68) ** 2)); P.push(E(9 + Math.cos(a) * d, y - 1, Math.sin(a) * d, 8, 4, 8, '#f6fff0')); }
    return merge(P, 0);
  }
  // Deserto: cacto de braços. Reino Doce: pirulito e árvore de algodão-doce. Lua: cristal e planta de antenas.
  const cactusH = v => 150 + v * 55;
  function cactus(v, r) {
    const h = cactusH(v), a = '#3f8f45', b = '#5fb04f', R = r * .72, P = [[cyl, a, at(0, h / 2, 0, R, h, R)], E(0, h, 0, R, R * .8, R, a)];
    for (let i = 0; i < 8; i++) { const q = i / 8 * TAU; P.push([cyl, b, at(Math.cos(q) * R * .93, h / 2, Math.sin(q) * R * .93, R * .16, h * .98, R * .16)]); }
    for (const [k, y, l] of [[v * 6, h * .42, 52], [v * 6 + 2.6, h * .56, 40]]) P.push([tube(t => [R * .7 + 40 * Math.min(1, t * 1.7), t < .4 ? 0 : (t - .4) / .6 * l + 0], () => R * .52, 9, 8), b, at(0, y, 0, 1, 1, 1, 0, k)], E(Math.cos(k) * (R * .7 + 40), y + l, -Math.sin(k) * (R * .7 + 40), R * .52, R * .5, R * .52, b), [bud, '#ff6aa8', at(Math.cos(k) * (R * .7 + 40), y + l + R * .5, -Math.sin(k) * (R * .7 + 40), 7, 6, 7)]);
    for (let i = 0; i < 5; i++) { const q = i * TAU / 5; P.push([bud, i % 2 ? '#ff6aa8' : '#ffd21f', at(Math.cos(q) * 7, h + R * .75, Math.sin(q) * 7, 6, 5, 6)]); }
    return merge(P, 0);
  }
  const lolliH = v => 112 + v * 50;
  function lolli(v, r) {
    const h = lolliH(v), c = [['#ff4a7a', '#ffffff'], ['#35b6ff', '#fff3a0'], ['#a873ff', '#ffd0f0'], ['#4fd06a', '#ffffff']][Math.floor(v * 3.99)], y = h + 46, P = [[cyl, '#fff8f0', at(0, h / 2, 0, r * .3, h, r * .3)], [cyl, '#ffd0e4', at(0, 5, 0, r * .8, 10, r * .8)]], T = new T3.Matrix4().makeRotationY(v * 6), add = (g, k, m) => P.push([g, k, m.premultiply(T)]);
    add(new T3.CylinderGeometry(1, 1, 1, 26), c[0], at(0, y, 0, 56, 17, 56, RY)); add(new T3.TorusGeometry(56, 5, 8, 30), c[1], at(0, y, 0));
    for (const s of [1, -1]) for (let i = 0; i < 26; i++) { const t = i / 25, a = t * 13, q = 5 + t * 43; add(cyl, c[1], at(Math.cos(a) * q, y + Math.sin(a) * q, s * 8.4, 4 + t * 4.4, 3, 4 + t * 4.4, RY)); }
    add(ball, '#ffffff', at(-24, y + 27, 9, 9, 5, 2, 0, 0, .7)); return merge(P, 10);
  }
  const cottonH = v => 150 + v * 40;
  function cotton(v, r) {
    const h = cottonH(v), P = [], c = v < .5 ? ['#ff9ad0', '#ffb8de', '#ffd6ee'] : ['#9ad4ff', '#b8e4ff', '#def4ff'], n = 9;
    for (let i = 0; i < n; i++) P.push([cyl, i % 2 ? '#ff5a7a' : '#fff8f0', at(0, (i + .5) * h / n, 0, r * (.62 - i * .02), h / n + .6, r * (.62 - i * .02), 0, 0, .0)]);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + v * 5, d = i ? 44 : 0, s = i ? 36 + (i * 13 % 14) : 54; P.push([ball, c[i ? i % 2 : 2], at(Math.cos(a) * d, h + (i ? i * 29 % 26 : 38), Math.sin(a) * d, s, s * .78, s, 0, a), 11]); }
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + v * 7; P.push([bud, ['#ff4a6a', '#ffd21f', '#35b6ff', '#4fd06a'][i % 4], at(Math.cos(a) * 62, h + 8 + (i % 3) * 16, Math.sin(a) * 62, 7)]); }
    return merge(P, 10);
  }
  const crysH = v => 130 + v * 65, HEX = new T3.CylinderGeometry(1, 1, 1, 6), TIP = new T3.ConeGeometry(1, 1, 6);
  function crys(v, r) {
    const h = crysH(v), c = v < .5 ? ['#7a6af0', '#a89aff', '#d8d0ff'] : ['#2fb8d8', '#7ae4f4', '#d0faff'], P = [[HEX, c[0], at(0, h / 2, 0, r * .8, h, r * .8, 0, v * 6)], [TIP, c[1], at(0, h + 21, 0, r * .8, 42, r * .8, 0, v * 6)], [blob, '#7d8096', at(0, 4, 0, r * 1.5, 14, r * 1.5)]];
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + v * 5, l = 42 + (i * 37 % 40), M = (y, k) => at(Math.cos(a) * r * .9, 0, Math.sin(a) * r * .9, 1, 1, 1, Math.sin(a) * .42, 0, -Math.cos(a) * .42).multiply(at(0, y, 0, r * .34, k, r * .34)); P.push([HEX, c[i % 2], M(l / 2, l)], [TIP, c[2], M(l + 8, 16)]); }
    return merge(P, 10);
  }
  const antH = v => 105 + v * 55;
  function anten(v, r) {
    const h = antH(v), c = v < .5 ? '#ff8ad8' : '#8affc8', P = [[tube(t => [Math.sin(t * 2.4) * 10, h * t], t => r * (.7 - .3 * t) + Math.pow(1 - t, 6) * r * .5, 10, 9), '#6a5aa8']], x = Math.sin(2.4) * 10;
    for (let i = 1; i < 5; i++) P.push([cyl, '#8a7ad0', at(Math.sin(i / 5 * 2.4) * 10, h * i / 5, 0, r * (.76 - .06 * i), 5, r * (.76 - .06 * i))]);
    P.push(E(x, h + 8, 0, 58, 30, 58, '#8a7ad0'), E(x, h - 2, 0, 50, 14, 50, '#b8a8f0'));
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + v * 4, d = 34; P.push([tube(t => [d + 26 * t, 46 * t], () => 2.6, 5, 6), '#8a7ad0', at(x, h + 20, 0, 1, 1, 1, 0, a)], E(x + Math.cos(a) * 60, h + 68, -Math.sin(a) * 60, 9, 9, 9, i % 2 ? c : '#fff6c0')); }
    return merge(P, 0);
  }
  const ICO = new T3.IcosahedronGeometry(1, lite ? 2 : 3);
  // Pedra irregular, com musgo (areia, neve, brasa...) na parte de cima.
  function rock(v, r, q = ['#77786f', '#94948a', '#5a6e34']) {
    const g = ICO.clone(), p = g.attributes.position, s = v * 40, C = [], c = q.map(h => new T3.Color(h)), t = new T3.Color(), m = new T3.Matrix4().makeRotationY(v * 6), f = (x, y, z) => Math.sin(x * 2.3 + s) * .16 + Math.sin(y * 3.1 + z * 1.7 + s * 2) * .13 + Math.sin(z * 4.3 - x * 2.9 + s * 3) * .09 + Math.sin(x * 7.1 + y * 6.3 + s) * .045;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = r * (1.02 + f(x, y, z)); p.setXYZ(i, x * k * 1.08, Math.max(-6, y * k * .82 + r * .32), z * k * .96); }
    g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) - r * .3, z = p.getZ(i), l = Math.hypot(x, y, z) || 1; const j = lite ? .2 : .5, Y = n.getY(i) * j + y / l * (1 - j); n.setXYZ(i, n.getX(i) * j + x / l * (1 - j), Y, n.getZ(i) * j + z / l * (1 - j)); const e = Y + f(z, x, y) * 1.1; t.copy(c[0]).lerp(c[1], Math.min(1, Math.max(0, .5 + Y * .5))).lerp(c[2], Math.min(1, Math.max(0, (e - .62) * 3.2)) * .85); C.push(t.r, t.g, t.b); }
    g.normalizeNormals(); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); return merge([[g, null, m]], 6);
  }
  function cage() { // jaula de um macaco só, alta o bastante para os chapéus
    const R = Sim.CAGE, P = [[cyl, '#6b4a26', at(0, 2, 0, R + 4, 5, R + 4)], [cyl, '#8a6234', at(0, 4.8, 0, R - 2, 1.6, R - 2)]];
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; P.push([cyl, i % 2 ? '#b3773a' : '#c98d4a', at(Math.cos(a) * R, 52, Math.sin(a) * R, 2.3, 100, 2.3)]); }
    for (const y of [30, 101]) P.push([new T3.TorusGeometry(R, 3, 8, 28), '#6b4016', at(0, y, 0, 1, 1, 1, Math.PI / 2, 0, 0)]);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; P.push([tube(t => [R * (1 - t), 101 + Math.sin(t * 1.57) * 18, 0], () => 2.2, 8, 6), '#b3773a', at(0, 0, 0, 1, 1, 1, 0, a, 0)]); }
    P.push(E(0, 121, 0, 6, 6, 6, '#ffd21f'), [cyl, '#ffd21f', at(R + 2, 40, 0, 7, 5, 7, 0, 0, Math.PI / 2)], [cyl, '#3b1d08', at(R + 5, 40, 0, 2, 1, 2, 0, 0, Math.PI / 2)]);
    return merge(P);
  }
  const tufts = {}, tuftOf = (a, b) => tufts[a] || (tufts[a] = merge([-1, 0, 1].map(i => [blade, i ? a : b, at(i * 4, 7, Math.abs(i) * 2, 1.9, 15, 1.9, i * .2, 0, -i * .35)])));
  const tuft = tuftOf('#4c6e28', '#6f8c3a');
  // Achados, na ordem de Sim.ITEMS: raio, folhas, casca de coco e chave.
  const ITEM = [null,
    merge([[box, '#5fd8ff', at(3, 9, 0, 7, 16, 5, 0, 0, -.45)], [box, '#c8f4ff', at(0, 0, 0, 17, 5, 5.4, 0, 0, .1)], [box, '#5fd8ff', at(-3, -9, 0, 7, 16, 5, 0, 0, -.45)]]),
    merge([0, 1, 2, 3, 4].map(i => [leaf(19, 6, 9, 8), i % 2 ? '#3f9f3a' : '#8fe05a', at(0, -5, 0, 1, 1, 1, 0, i * TAU / 5, 0)]).concat([[ball, '#ffe14a', at(0, 1, 0, 4)]])),
    merge([[new T3.SphereGeometry(15, 16, 8, 0, TAU, 0, 1.5), '#8a5a34', at(0, 0, -3, 1, 1, 1, RY)], [cyl, '#fff3dc', at(0, 0, -2, 13.4, 1.5, 13.4, RY)], [new T3.TorusGeometry(14, 2, 7, 22), '#ffb02e', at(0, 0, -2)], [ball, '#ffb02e', at(0, 0, 12, 4)]]),
    merge([[new T3.TorusGeometry(7, 2.6, 8, 18), '#ffc21a', at(0, 10, 0)], [cyl, '#ffc21a', at(0, -5, 0, 2.4, 20, 2.4)], [box, '#ffc21a', at(5, -12, 0, 8, 4, 4)], [box, '#ffc21a', at(4, -5, 0, 6, 4, 4)], [ball, '#ff8ad0', at(0, 10, 0, 4, 4, 2)]])];
  const flower = merge([[blade, '#4c6e28', at(0, 5, 0, .8, 10, .8)], ...[0, 1, 2, 3, 4].map(i => [bud, '#ffffff', at(Math.cos(i * 1.257) * 3.4, 11, Math.sin(i * 1.257) * 3.4, 2.6, 1.2, 2.6)]), [bud, '#ffb01f', at(0, 11.8, 0, 2.2)]]);

  // ---- Aparência de cada mapa, na mesma ordem de Sim.MAPS. tree: [modelo, raio que esconde a câmera].
  const BEACH = ['#2f5a2a', '#4a7a34', '#6e9440', '#98ac56'], NIGHT = ['#1c4a3e', '#2a634e', '#3f7c5a', '#66966c'], ASH = ['#4a2f33', '#6b3a34', '#8a4a34', '#b8602e'], FROST = ['#466a5a', '#7f9f98', '#c4d6dc', '#eef4f7'], DRY = ['#5f6636', '#7f8246', '#a0945a', '#bcab74'], MINT = ['#2fa884', '#4fc8a0', '#8ae8c4', '#d0fff0'], LUNA = ['#3a3480', '#5a4ab8', '#8a70e8', '#5ac8d8'];
  const THEMES = [
    { fly: ['#ffb02e', '#6ad0ff', '#ff8ad0', '#ffffff'], air: { cover: .55, glow: .6 }, fine: .55, shade: .24, sky: ['#3d7fc0', '#a3cbe2', '#dbe6dc'], fog: '#bccfc0', turf: 1, sun: '#fff3d0', sp: 2.5, hemi: ['#cfe4f4', '#4a5a34', 1.45], out: '#3f5a26', hill: '#3a5a38', tree: [[palm, 80], [kapok, 118]], bush: (v, r) => bush(v, r), rock: undefined, tuft: ['#4c6e28', '#6f8c3a', .3], flowers: ['#e08ab4', '#f4f0e4', '#e8cc50', '#b89ad8'],
      base: '#587a30', dark: 'rgba(38,66,22,.5)', lite: 'rgba(150,160,70,.38)', path: ['rgba(80,74,40,.5)', '#86694a', '#a08260'], rim: ['#7d6a4c', '#665640', '#3a4a3a'], speck: ['rgba(20,80,35,.25)', 'rgba(210,240,120,.25)'], water: '#3f7a74', lily: 1, dust: '#efdcae', mini: ['#0a4527', '#22a7bd'] },
    { fly: ['#ffffff', '#ffe14a', '#ff9a6a'], air: { cover: .35, glow: .9 }, fine: .22, shade: .1, glint: .35, sh: '#6b4a1c', sky: ['#2f7fc8', '#9ccfe6', '#f0ead4'], fog: '#cfe2e4', sand: 1, sun: '#fff0c4', sp: 2.5, hemi: ['#e2f7ff', '#c79a5a', 1.45], out: '#2a88a4', shore: '#d9c096', tree: [[(v, r) => palm(v, r, BEACH), 80], [(v, r) => palm(1 - v, r, BEACH), 80]], bush: (v, r) => bush(v, r, BEACH, ['#ff5a7a', '#ffd21f']), rock: ['#8f8578', '#aea393', '#cdbd9c'], tuft: ['#8fae4a', '#b8cc62', .35], flowers: ['#ff9a8a', '#ffffff', '#ffd9b0', '#ff7ac0'],
      base: '#dcc59a', dark: 'rgba(176,144,98,.4)', lite: 'rgba(246,234,206,.5)', path: ['rgba(170,140,96,.4)', '#c8ad7e', '#e6d3ac'], rim: ['#b89c70', '#a08860', '#3f98a4'], speck: ['rgba(150,104,50,.3)', 'rgba(255,255,255,.55)'], water: '#38a4b4', dust: '#fff0c4', mini: ['#b98f4c', '#1fa0c0'] },
    { air: { sun: '#ff9a4a', cloud: '#5a2a2c', cover: .8, glow: .7, size: 2 }, fine: .5, shade: .2, rimC: '#ff9a4a', rimK: 1.5, wind: .5, sh: '#120608', sky: ['#2a1020', '#8a2a20', '#ff8a3a'], fog: '#a8492e', sun: '#ffc08a', sp: 2.4, hemi: ['#ffc7a0', '#6a3030', 1.7], out: '#2a1a1e', hill: '#3a2226', peak: 1, tree: [[burnt, 60], [burnt, 60]], bush: (v, r) => bush(v, r, ASH, ['#ffb02e', '#ff5a1a']), rock: ['#2e2a2e', '#4a444a', '#6a4438'], sand: .4, tuft: ['#5a4030', '#7a5838', .4], flowers: ['#ff8a2a', '#ffd21f', '#ff5a1a', '#ffb02e'], fall: ['#ffb02e', 45],
      base: '#4a3c3a', dark: 'rgba(20,14,16,.55)', lite: 'rgba(130,90,72,.35)', path: ['rgba(24,16,16,.5)', '#665450', '#7e6a62'], rim: ['#2a1a1c', '#ff7a1a', '#ffb02e'], speck: ['rgba(15,8,10,.4)', 'rgba(255,130,50,.35)'], water: '#ff6a14', lava: 1, mini: ['#35201f', '#ff7a1a'] },
    { air: { cover: .5, glow: .5 }, fine: .1, shade: .1, glint: .8, rimC: '#ffffff', rimK: .45, sh: '#3a5f8a', sky: ['#5a8cc4', '#bcd4e8', '#eef2f6'], fog: '#d6e0ea', sand: .7, sun: '#fff6e6', sp: 2, hemi: ['#e9f5ff', '#8fb2d0', 1.35], out: '#dfeaf4', hill: '#b9d2e6', peak: 2, tree: [[pine, 74], [pine, 74]], bush: (v, r) => bush(v, r, FROST, ['#e8303a', '#ff6a6a']), rock: ['#7f91a6', '#a2b3c5', '#ffffff'], tuft: ['#a9cfd8', '#e6f5fa', .3], flowers: ['#8fd0ff', '#ffffff', '#c9d8ff', '#a0f0ff'], fall: ['#ffffff', -70],
      base: '#dfe7ee', dark: 'rgba(120,160,205,.17)', lite: 'rgba(255,255,255,.4)', path: ['rgba(140,170,205,.3)', '#c3d3e2', '#d4e1ec'], rim: ['#c9dcec', '#a4c8e2', '#7dc4ec'], speck: ['rgba(120,160,205,.35)', 'rgba(255,255,255,.8)'], water: '#a6e4ff', ice: 1, mini: ['#8aa6bf', '#d8f4ff'] },
    { fly: ['#7dffe0', '#d0a0ff', '#a8e8ff'], air: { sun: '#e8f0ff', cloud: '#4a6a9a', cover: .3, glow: .45, size: .9955, stars: 1 }, fine: .5, shade: .14, rimC: '#8fd8ff', rimK: 1.1, sh: '#041418', sky: ['#0b1238', '#1d3a6b', '#3d7a86'], fog: '#2a5a68', sun: '#b8d0ff', sp: 2, hemi: ['#a8c4ff', '#2f6a5a', 1.75], out: '#173f38', hill: '#1c4a48', tree: [[pillar, 48], [shroom, 86]], bush: (v, r) => bush(v, r, NIGHT, ['#7dffe0', '#c77dff']), rock: ['#7d7c6c', '#a09e88', '#3f9a58'], tuft: ['#34705a', '#4f8c6c', .35], flowers: ['#7dffe0', '#c9a0ff', '#ffffff', '#8fd0ff'], fall: ['#d8ff7a', 0], torch: 1,
      base: '#3a6650', turf: .85, dark: 'rgba(12,40,40,.5)', lite: 'rgba(120,170,130,.3)', path: ['rgba(20,40,38,.45)', '#74776a', '#8c8d7e'], rim: ['#7c7e70', '#565e56', '#1c4450'], speck: ['rgba(8,45,40,.3)', 'rgba(150,240,200,.25)'], water: '#2f9fd0', lily: 1, mini: ['#0f3a38', '#2f8fc0'] },
    { air: { cover: .15, glow: 1.1 }, fine: .3, shade: .08, glint: .25, sh: '#5a2c10', sky: ['#4a86ba', '#dcc8a0', '#f2dcae'], fog: '#e4caa0', sand: 1.3, sun: '#ffe2a8', sp: 2.6, hemi: ['#ffeccc', '#b8743a', 1.4], out: '#c89a64', hill: '#b88a5a', mark: 'pyr', tree: [[cactus, 56], [(v, r) => palm(v, r, BEACH), 80]], bush: (v, r) => bush(v, r, DRY, ['#ff6aa8', '#ffd21f']), rock: ['#9a6444', '#ba8660', '#d8b080'], tuft: ['#b89a4a', '#d8c06a', .3], flowers: ['#ff6aa8', '#ffd21f', '#ffffff', '#ff8a4a'],
      base: '#d2a670', dark: 'rgba(160,104,60,.4)', lite: 'rgba(240,214,164,.45)', path: ['rgba(150,96,54,.4)', '#b98a5a', '#dcb888'], rim: ['#7c8a4c', '#8a8450', '#2a6c70'], speck: ['rgba(140,76,30,.35)', 'rgba(255,240,200,.5)'], water: '#3a9a98', lily: 1, dust: '#f4d49a', mini: ['#a8703a', '#2ab0b8'] },
    { fly: ['#ff7ac0', '#ffffff', '#8ad8ff', '#ffe14a'], air: { cover: .7, glow: .6, cloud: '#ffe0f2' }, fine: .2, shade: .1, glint: .4, sh: '#7a2a5a', sky: ['#7ab8ff', '#ffc8e8', '#fff0d8'], fog: '#ffd8ec', sun: '#fff0e0', sp: 2.2, hemi: ['#fff0fa', '#d88ab0', 1.45], out: '#ff9ac8', hill: '#ff8ac0', tree: [[lolli, 70], [cotton, 112]], bush: (v, r) => bush(v, r, MINT, ['#ff4a7a', '#ffd21f']), rock: ['#a85ad8', '#c88af0', '#ffffff'], tuft: ['#4fc8a0', '#a0f0d0', .5], flowers: ['#ff5a8a', '#ffffff', '#ffe14a', '#8ad8ff'],
      base: '#f2b4ce', turf: .55, dark: 'rgba(216,110,160,.4)', lite: 'rgba(255,240,246,.55)', path: ['rgba(190,110,60,.3)', '#e0a868', '#f4cc90'], rim: ['#fff4e0', '#e8b880', '#4a2412'], speck: ['rgba(255,70,130,.5)', 'rgba(255,255,255,.8)'], water: '#7a4224', float: ['#ffffff', '#ffc8e0'], dust: '#fff0f8', mini: ['#c85a94', '#5a2e16'] },
    { air: { sun: '#ffffff', cloud: '#5a4a9a', cover: .25, glow: .5, stars: 1.4 }, fine: .55, shade: .05, glint: .3, rimC: '#a8b8ff', rimK: 1, wind: .25, sh: '#0a0a1c', sky: ['#04050f', '#141a3c', '#3c3a70'], fog: '#3e3f6a', sun: '#f0f2ff', sp: 2.7, hemi: ['#c8ccff', '#54506e', 1.6], out: '#6e7088', hill: '#7c7e98', mark: 'earth', tree: [[crys, 50], [anten, 82]], bush: (v, r) => bush(v, r, LUNA, ['#ff8ad8', '#8affc8']), rock: ['#6e7086', '#8d90a6', '#b4b8cc'], tuft: ['#6a5ac0', '#a08af0', .35], flowers: ['#8affc8', '#ff8ad8', '#ffffff', '#8ad8ff'], fall: ['#c8b8ff', 0], glow: ['#7a6af0', '#2fb8d8'],
      base: '#84869a', sand: .3, dark: 'rgba(44,44,66,.5)', lite: 'rgba(206,210,232,.4)', path: ['rgba(40,40,70,.35)', '#a4a6bc', '#babcd0'], rim: ['#b0b2c8', '#5c5e78', '#3a1a5a'], speck: ['rgba(40,40,70,.4)', 'rgba(230,232,255,.5)'], water: '#9a4af0', dust: '#d0d2e4', mini: ['#54566e', '#8a3ae0'] }
  ];
  const pick = (th, i, v, r) => th.tree[i % 5 < 3 ? 0 : 1][0](v, r);
  // Medidas para escalar: H altura dos pés no alto, o distância do tronco lá em cima, y e d altura e raio das bananas, b(t) curva do tronco em x.
  function perch(mp, i, v) {
    const f = THEMES[mp].tree[i % 5 < 3 ? 0 : 1][0], none = () => 0;
    if (f === kapok) return { H: 98 + v * 40, o: 24, y: 150 + v * 40, d: 56, b: t => Math.sin(t * 3 + v * 6) * 5 };
    if (f === pine) return { H: 78 + v * 24, o: 56, y: 150 + v * 24, d: 50, b: none };
    if (f === burnt) return { H: 70 + v * 50, o: 19, y: 132 + v * 50, d: 36, b: t => Math.sin(t * 3 + v * 6) * 9 };
    if (f === pillar) return { H: 38 + v * 85, o: 38, y: 96 + v * 85, d: 40, b: none };
    if (f === shroom) return { H: 34 + v * 56, o: 28, y: 66 + v * 60, d: 50, b: t => Math.sin(t * 2) * 10 };
    if (f === cactus) return { H: 76 + v * 45, o: 26, y: 122 + v * 52, d: 38, b: none };
    if (f === lolli) return { H: 34 + v * 46, o: 18, y: 82 + v * 50, d: 34, b: none };
    if (f === cotton) return { H: 60 + v * 40, o: 24, y: 112 + v * 40, d: 54, b: none };
    if (f === crys) return { H: 56 + v * 60, o: 34, y: 112 + v * 62, d: 40, b: none };
    if (f === anten) return { H: 36 + v * 50, o: 26, y: 84 + v * 55, d: 46, b: t => Math.sin(t * 2.4) * 10 };
    if (mp === 1 && i % 5 > 2) v = 1 - v; const c = (v - .5) * 60; return { H: 92 + v * 60, o: 20, y: 146 + v * 60, d: 30, b: t => c * t * t };
  }
  // Ponte: tábuas (ou blocos) em arco leve, com corrimão. Acompanha a altura de Sim.lift. l e w: metade do comprimento e da largura.
  const DECK = [['#a8703a', '#c08a4a', '#6a3d20', '#e0c088'], ['#c89a5a', '#dcb478', '#8a5a30', '#f4e4bc'], ['#4a3c42', '#5c4a50', '#2c2026', '#ff8a2a'], ['#8a5a34', '#a06c40', '#5a3820', '#ffffff'], ['#8f8f7c', '#a5a48e', '#6a6a5c', '#4d9a58'], ['#c07a40', '#d69458', '#8a4e26', '#f0c886'], ['#d89a4c', '#e8b468', '#a0642c', '#ff8ac0'], ['#8a90b0', '#a4aac8', '#565c80', '#7dffe0']];
  function bridge(mp, l, w) {
    const [a, b, dk, li] = DECK[mp], n = Math.max(6, Math.round(l / 8)), P = [], h = u => 6 + 14 * (1 - u * u), stone = mp === 2 || mp === 4 || mp === 7;
    for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1; P.push([box, i % 2 ? a : b, at(u * l, h(u) - 3, 0, l / n * (stone ? 2.02 : 1.8), 6, w * 2, 0, 0, -28 * u / l)]); }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 8; i++) { const u = (i + .5) / 4 - 1; P.push([box, dk, at(u * l, h(u) - 8, s * (w - 4), l / 3.8, 9, 7, 0, 0, -28 * u / l), stone ? 6 : 8], [box, stone ? b : dk, at(u * l, h(u) + (stone ? 14 : 25), s * w, l / 3.7, stone ? 7 : 4, stone ? 10 : 4, 0, 0, -28 * u / l), stone ? 6 : 8]); }
      for (let i = 0; i < 5; i++) { const u = i / 2 - 1; P.push([stone ? box : cyl, dk, at(u * l * .98, h(u) + 8, s * w, stone ? 11 : 4, stone ? 24 : 38, stone ? 11 : 4)], [ball, li, at(u * l * .98, h(u) + (stone ? 24 : 30), s * w, stone ? 6 : 5.5)]); }
    } return merge(P, stone ? 6 : 7);
  }
  const isle = (r, mp) => merge([[ball, THEMES[mp].rim[0], at(0, -3, 0, r * 1.03, 8, r * 1.03)], [ball, THEMES[mp].base, at(0, -1, 0, r * .9, 9.5, r * .9)]], 0);
  // Pedra de muro: bloco de ruína no templo, paredão em camadas no deserto.
  function wall(mp, v, r, a) {
    const P = []; if (mp === 4) { const H = 58 + v * 46; for (let i = 0; i < 3; i++) P.push([box, ['#7d7c6c', '#8f8e7a', '#a09e88'][i], at((v * 9 * i % 5) - 2, H * (i + .5) / 3, 0, r * 1.78, H / 3 - 2, r * 1.15, 0, -a, 0)]); P.push([box, '#3f9a58', at(0, H, 0, r * 1.5, 5, r * 1.2, 0, -a, 0)], [ball, '#2f8a4c', at(Math.cos(a) * r * .5, H * .6, Math.sin(a) * r * .5 + r * .5, 9, 22, 7)]); }
    else { const H = 96 + v * 80, C = ['#8e5638', '#ac7250', '#985f40', '#bc8660', '#cca07a']; for (let i = 0; i < 5; i++) { const k = 1.12 - i * .07 + (i % 2) * .07; P.push([blob, C[i], at(0, H * (i + .5) / 5, 0, r * k, H * .16, r * k, 0, v * 6 + i, 0)]); } P.push([cyl, '#f0bc7a', at(0, H * .97, 0, r * .8, 6, r * .8)]); }
    return merge(P, mp === 4 ? 6 : 12);
  }
  // Construção típica de cada mapa (raio 66): tronco oco, naufrágio, caveira, iglu, ídolo, portal, bolo e foguete.
  function landmark(mp) {
    const P = [], p = (g, c, ...a) => P.push([g, c, at(...a)]), ring = (n, f) => { for (let i = 0; i < n; i++) f(i / n * TAU, i); };
    if (mp === 0) { p(cyl, '#7a4a28', 0, 45, 0, 56, 92, 56); p(cyl, '#5a3418', 0, 90, 0, 58, 6, 58); p(cyl, '#d8a868', 0, 93, 0, 48, 4, 48); p(cyl, '#b07a40', 0, 94.5, 0, 34, 3, 34); p(cyl, '#d8a868', 0, 95.5, 0, 20, 3, 20); ring(7, a => p(ball, '#6a3f20', Math.cos(a) * 54, 8, Math.sin(a) * 54, 20, 16, 14, 0, -a)); ring(4, a => { const x = Math.cos(a + .4) * 57, z = Math.sin(a + .4) * 57; p(ball, '#2a1408', x * .96, 34, z * .96, 15, 24, 15); }); ring(6, (a, i) => { p(ball, i % 2 ? '#ff5a4a' : '#ffb02e', Math.cos(a + 1) * 60, 40 + i * 7, Math.sin(a + 1) * 60, 13, 6, 13); }); p(ball, '#4cae48', 22, 95, 18, 30, 8, 24); p(ball, '#5cc050', -28, 94, -14, 22, 7, 26); }
    if (mp === 1) { for (let i = 0; i < 9; i++) { const u = i / 4 - 1, w = 40 * Math.sqrt(1.12 - u * u); p(box, i % 2 ? '#8a5530' : '#9c6438', u * 62, 24 + u * 12, 0, 15, 44, w * 2, 0, 0, .14); } p(box, '#5a3418', 0, 45, 41, 128, 6, 5, 0, 0, .18); p(box, '#5a3418', 0, 45, -41, 128, 6, 5, 0, 0, .18); p(cyl, '#6a4020', 4, 95, 0, 5, 130, 5, 0, 0, -.16); p(box, '#6a4020', 12, 128, 0, 5, 5, 90, 0, 0, -.16); p(box, '#f6ead0', 14, 100, 0, 3, 54, 78, 0, 0, -.16); p(box, '#e8431f', 16, 100, 0, 2, 10, 79, 0, 0, -.16); p(ball, '#1a1a1a', 21, 158, 0, 12, 9, 2, 0, 1.2); p(cyl, '#8a5530', -58, 14, 48, 13, 26, 13); }
    if (mp === 2) { p(ball, '#e8dcc4', 0, 52, 0, 58, 48, 56); p(ball, '#d8c8ac', 44, 26, 0, 40, 22, 40); for (const s of [-1, 1]) { p(ball, '#2a1012', 48, 62, s * 22, 14, 15, 14); p(ball, '#ff7a1a', 54, 62, s * 22, 7, 8, 7); p(cone, '#c9b490', -8, 112, s * 40, 13, 62, 13, s * .6, 0, .3); p(ball, '#2a1012', 80, 34, s * 7, 5, 6, 4); } for (let i = 0; i < 6; i++) p(cone, '#fff8e6', 62 + Math.cos((i - 2.5) * .4) * 16, 9, (i - 2.5) * 11, 5, 20, 5, Math.PI); }
    if (mp === 3) { p(ball, '#dceaf6', 0, 0, 0, 64, 62, 64); for (let k = 0; k < 3; k++) ring(9, a => { const e = .18 + k * .38; p(box, k % 2 ? '#f6fbff' : '#c6dcee', Math.cos(a + k * .35) * 60 * Math.cos(e), 62 * Math.sin(e) + 2, Math.sin(a + k * .35) * 60 * Math.cos(e), 13, 18, 33 - k * 7, 0, -a - k * .35, e * .8); }); p(ball, '#f6fbff', 62, 0, 0, 26, 36, 26); p(ball, '#24405e', 82, 0, 0, 10, 26, 17); p(cyl, '#6a4020', -20, 78, 20, 3, 46, 3); p(box, '#e8303a', -7, 94, 20, 26, 15, 3); }
    if (mp === 4) { p(box, '#6a6a5c', 0, 10, 0, 104, 20, 104); p(box, '#7d7c6c', 0, 27, 0, 84, 16, 84); p(ball, '#8f8e7a', 0, 70, 0, 36, 42, 34); p(ball, '#a09e88', 0, 124, 0, 32, 29, 30); p(ball, '#c4c0a4', 18, 118, 0, 20, 18, 22); for (const s of [-1, 1]) { p(ball, '#8f8e7a', 0, 126, s * 33, 9, 14, 9); p(ball, '#7dffe0', 27, 131, s * 11, 6, 7, 6); p(ball, '#8f8e7a', 22, 62, s * 32, 24, 11, 11, 0, s * .5); } p(ball, '#ffd21f', 42, 66, 0, 9, 9, 24); p(box, '#ffc21a', 0, 152, 0, 30, 10, 30); p(ball, '#3f9a58', -16, 146, 8, 18, 8, 18); p(ball, '#3f9a58', 38, 34, 32, 16, 6, 14); }
    if (mp === 5) { for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) p(box, ['#c98a4c', '#d69c60', '#dca468', '#e8b67c'][i], 0, 18 + i * 34, s * 40, 40 - i * 2, 33, 36 - i * 2); p(ball, '#c98a4c', 14, 9, s * 60, 16, 9, 12); } p(box, '#e0aa6e', 0, 146, 0, 46, 22, 128); p(box, '#2ab0b8', 0, 146, 0, 48, 7, 128.5); p(ball, '#ffd21f', 24, 146, 0, 7, 15, 15); p(box, '#e8b67c', 0, 163, 0, 40, 12, 96); p(box, '#5a2c10', 0, 66, 0, 24, 132, 46); }
    if (mp === 6) { const C = ['#ff8ac0', '#fff4e0', '#8ad8f0']; for (let k = 0; k < 3; k++) { const r = 62 - k * 17, y = k * 42; p(cyl, C[k], 0, y + 20, 0, r, 40, r); p(cyl, '#ffffff', 0, y + 40, 0, r + 2, 7, r + 2); ring(10 - k * 2, (a, i) => { p(ball, '#ffffff', Math.cos(a) * r, y + 34, Math.sin(a) * r, 8, 12, 8); if (i % 2) p(ball, ['#ffd21f', '#8a5aff', '#ff5a7a'][k], Math.cos(a) * r, y + 16, Math.sin(a) * r, 6); }); } p(ball, '#e8203a', 0, 140, 0, 14); p(cyl, '#3a8a3a', 4, 158, 0, 1.6, 18, 1.6, 0, 0, -.3); }
    if (mp === 7) { p(cyl, '#e8ecfa', 0, 82, 0, 30, 104, 30); p(cone, '#ff5a7a', 0, 160, 0, 31, 54, 31); p(cyl, '#ff5a7a', 0, 122, 0, 31, 9, 31); p(cyl, '#565c80', 0, 26, 0, 24, 16, 24); p(cyl, '#8a90b0', 0, 4, 0, 60, 8, 60); ring(4, a => { p(box, '#ff5a7a', Math.cos(a) * 42, 36, Math.sin(a) * 42, 30, 46, 6, 0, -a); p(ball, '#5fd8ff', Math.cos(a + .785) * 29, 94, Math.sin(a + .785) * 29, 9, 11, 9, 0, -a - .785); }); }
    return merge(P, [1, 8, 6, 9, 6, 12, 11, 10][mp]);
  }
  // Maquete para o cartão do mapa.
  function diorama(k) {
    const th = THEMES[k], P = [[cyl, th.base, at(0, -7, 0, 150, 14, 150)], [cyl, th.path[2], at(0, .5, 0, 60, 2, 60)], ...(k === 5 || k === 7 ? [[cyl, th.rim[1], at(75, .6, 62, 47, 2, 47)], [cyl, th.water, at(75, 1.6, 62, 41, 2, 41)]] : [[box, th.rim[1], at(74, .6, 0, 58, 2, 252)], [box, th.water, at(74, 1.7, 0, 46, 2, 252)]])], g = new T3.Group();
    g.add(mesh(merge(P))); const add = (geo, x, z, s, mt = MAT.leaf) => { const q = mesh(geo, mt); q.position.set(x, 0, z); q.scale.setScalar(s); g.add(q); };
    add(landmark(k), -52, -58, .8, MAT.real); add(pick(th, 0, .5, 26), -112, 14, .66); add(pick(th, 4, .3, 26), 26, -104, .6); add(pick(th, 1, .8, 26), 122, -40, .5); add(th.bush(.3, 60), -80, 84, .6); if (k !== 5 && k !== 7) add(bridge(k, 44, 24), 74, 44, 1, MAT.real); else add(rock(.4, 32, th.rock), 20, -40, .9, MAT.real); add(bunch, 4, 20, 1.6, MAT.solid); return g;
  }

  // Textura do chão: gramado, trilhas de terra e margens dos lagos.
  function ground(map, th) {
    const S = Sim, c0 = document.createElement('canvas'); const sz = .8; c0.width = S.W * sz; c0.height = S.H * sz; const c = c0.getContext('2d'), r = S.rng(map.trees[0].x * 7 + 3);
    const el = (x, y, a, b, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); };
    c.scale(sz, sz); c.fillStyle = th.base; c.fillRect(0, 0, S.W, S.H);
    const dab = [th.dark, th.lite].map(f => { const q = document.createElement('canvas'); q.width = q.height = 64; const x = q.getContext('2d'); x.fillStyle = f; for (let i = 16; i; i--) { x.beginPath(); x.arc(32, 32, i * 2, 0, TAU); x.globalAlpha = .16; x.fill(); } return q; });
    for (let i = 0; i < 260; i++) { const a = 90 + r() * 210, b = 70 + r() * 150; c.drawImage(dab[i % 2], r() * S.W - a, r() * S.H - b, a * 2, b * 2); }
    // Máscara para o capim e a terra: vermelho = onde há capim; azul = chão molhado.
    const c1 = document.createElement('canvas'); c1.width = 800; c1.height = Math.round(800 * S.H / S.W); const k1 = c1.getContext('2d'); k1.scale(800 / S.W, 800 / S.W); k1.fillStyle = '#f00'; k1.fillRect(0, 0, S.W, S.H); k1.lineCap = k1.lineJoin = 'round'; c0.mask = c1;
    const rub = (col, f) => { for (let i = 5; i >= 0; i--) { k1.globalAlpha = i ? .3 : 1; k1.strokeStyle = k1.fillStyle = col; f(i * 7); } k1.globalAlpha = 1; }, disc = (x, y, q) => { k1.beginPath(); k1.arc(x, y, Math.max(1, q), 0, TAU); k1.fill(); };
    c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r(), x = S.CX + Math.cos(a) * 1740, y = S.CY + Math.sin(a) * 1220; const line = q => { q.beginPath(); q.moveTo(S.CX, S.CY); q.quadraticCurveTo(S.CX + Math.cos(a + .6) * 450, S.CY + Math.sin(a + .6) * 350, x, y); q.stroke(); }; for (const [w, k, al] of [[92, th.path[0], .3], [80, th.path[0], .5], [72, th.path[1], .35], [64, th.path[1], .5], [56, th.path[1], .7], [44, th.path[2], .22], [34, th.path[2], .3], [22, th.path[2], .4]]) { c.globalAlpha = al; c.lineWidth = w; c.strokeStyle = k; line(c); } c.globalAlpha = 1; rub('#000', d => { k1.lineWidth = 44 + d * 2; line(k1); }); }
    for (let i = 0; i < 9; i++) { c.globalAlpha = .3; el(S.CX, S.CY, 206 - i * 7, 206 - i * 7, th.path[1]); } for (let i = 0; i < 9; i++) { c.globalAlpha = .16; el(S.CX, S.CY, 172 - i * 12, 172 - i * 12, th.path[2]); } c.globalAlpha = 1; rub('#000', d => disc(S.CX, S.CY, 165 + d)); for (const q of map.craters) rub('#000', d => disc(q.x, q.y, q.r + d)); for (const b of map.bridges) for (const s of [-1, 1]) rub('#000', d => disc(b.x + Math.cos(b.a) * s * (b.l + 8), b.y + Math.sin(b.a) * s * (b.l + 8), 26 + d)); rub('#000', d => disc(map.band.x, map.band.y, map.band.r * .8 + d)); rub('#00f', d => { for (const p of map.ponds) disc(p.x, p.y, p.r * 1.03 + d); for (const o of map.rivers) { k1.lineWidth = o.r * 2 + 6 + d * 2; k1.beginPath(); o.p.forEach(([x, y], i) => i ? k1.lineTo(x, y) : k1.moveTo(x, y)); k1.stroke(); } });
    c.lineJoin = 'round'; for (const q of map.craters) { el(q.x, q.y, q.r * 1.22, q.r * 1.22, '#ffffff2e'); el(q.x, q.y, q.r * 1.04, q.r * 1.04, '#ffffff38'); el(q.x, q.y, q.r * .9, q.r * .9, '#1a144466'); el(q.x + 12, q.y + 12, q.r * .66, q.r * .66, '#1a14443a'); }
    for (const [w, k] of [[1.3, 0], [1.1, 1], [1, 2]]) for (const o of map.rivers) { c.strokeStyle = th.rim[k]; c.lineWidth = o.sea ? o.r * 2 + [90, 34, 0][k] : o.r * 2 * w; c.beginPath(); o.p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
    for (const b of map.bridges) for (const s of [-1, 1]) el(b.x + Math.cos(b.a) * s * (b.l + 8), b.y + Math.sin(b.a) * s * (b.l + 8), 46, 46, th.path[1]);
    for (const p of map.ponds) { el(p.x, p.y, p.r * 1.14, p.r * 1.14, th.rim[0]); el(p.x, p.y, p.r * 1.04, p.r * 1.04, th.rim[1]); el(p.x, p.y, p.r, p.r, th.rim[2]); }
    for (let i = 0; i < 1500; i++) { const x = r() * S.W, y = r() * S.H; el(x, y, 1.2 + r() * 2, 1 + r() * 1.4, i % 3 ? th.speck[0] : th.speck[1]); }
    return c0;
  }
  return { light, low, bunchL, COLORS, MAT, FX, FILM, BUMP, patch, THEMES, pick, perch, bridge, isle, wall, landmark, diorama, pillarH, tuftOf, ITEM, W, bunch, tuft, flower, ball, cone, cyl, box, merge, at, weapon, monkey, gorilla, pose, band, jam, palm, kapok, bush, rock, cage, ground, mesh };
})();
