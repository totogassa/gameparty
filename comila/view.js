// Comila: cena 3D. Desenha a partida (câmera em terceira pessoa) e o palco da tela inicial e do lobby.
const View = (() => {
  const T3 = THREE, S = Sim, { hyp, clamp } = Sim, TAU = Math.PI * 2, V = v => new T3.Vector3(...v), M4 = new T3.Matrix4(), O = new T3.Object3D(), C = new T3.Color();
  const canvas = document.getElementById('c'), weak = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let R; try { R = new T3.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { return { ok: false }; }
  R.shadowMap.enabled = true; R.shadowMap.type = weak ? T3.PCFShadowMap : T3.PCFSoftShadowMap;
  // Celular: sombra macia com 4 leituras por ponto em vez de 17.
  if (weak) { const C0 = T3.ShaderChunk, k = 'shadowmap_pars_fragment', s = C0[k], a = s.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'); if (a > 0 && b > a) C0[k] = s.slice(0, a) + `#if defined( SHADOWMAP_TYPE_PCF )
    vec2 tx0 = vec2( 1.0 ) / shadowMapSize, uv0 = shadowCoord.xy * shadowMapSize - .5, f0 = fract( uv0 ), b0 = ( floor( uv0 ) + .5 ) * tx0;
    shadow = mix( mix( texture2DCompare( shadowMap, b0, shadowCoord.z ), texture2DCompare( shadowMap, b0 + vec2( tx0.x, 0. ), shadowCoord.z ), f0.x ), mix( texture2DCompare( shadowMap, b0 + vec2( 0., tx0.y ), shadowCoord.z ), texture2DCompare( shadowMap, b0 + tx0, shadowCoord.z ), f0.x ), f0.y );
  ` + s.slice(b); }
  R.shadowMap.autoUpdate = false; R.toneMapping = T3.NoToneMapping;
  let W = 1, H = 1, pr = Math.min(weak ? 1.5 : 2, devicePixelRatio || 1);
  function size(w, h) { w = Math.max(1, w); h = Math.max(1, h); if (w === W && h === H && R.getPixelRatio() === pr) return; W = w; H = h; R.setPixelRatio(pr); R.setSize(w, h, false); }
  // Aparelho lento: baixa a resolução aos poucos e, por fim, desliga as sombras.
  // Ritmo automático, um degrau por vez: cenário econômico, menos pontos na tela (duas vezes), sem sombras e, só no fim, sem contorno. O degrau fica guardado para a próxima vez.
  const RK = 'comila-ritmo'; let slow = 0, seen = 0, inked = true, grade = 0, lv = 0, was = 0, idle = 0, still = false; try { lv = clamp((localStorage.getItem(RK) | 0) - 1, 0, 5); } catch {}
  const topPr = () => Math.min(weak ? 1.3 : 1.75, devicePixelRatio || 1);
  function apply() {
    const q = grade; inked = q !== 0 || lv < 5; Art.light(q === 1 || (q === 0 && (weak || lv > 0))); pr = q === 1 ? Math.min(1, devicePixelRatio || 1) : q === 2 ? Math.min(2, devicePixelRatio || 1) : topPr() * [1, 1, .8, .62, .62, .62][lv];
    const s = q === 2 || (q === 0 && lv < 4); if (R.shadowMap.enabled !== s) { R.shadowMap.enabled = s; for (const o of [game, stage]) o.sun.castShadow = s; }
  }
  // Qualidade escolhida nos ajustes: 0 automática, 1 leve, 2 bonita (não baixa sozinha).
  function quality(q) { grade = q; slow = seen = was = idle = 0; still = false; if (q === 0) lv = 0; apply(); }
  function pace(dt) {
    if (grade || still || document.hidden) return; seen++; slow += (dt - slow) * .05; if (seen < 100 || slow < .0235) return;
    // Baixou dois degraus e nada mudou, perto de 30 quadros: é o aparelho que limita (economia de bateria). Volta ao bonito e para de mexer.
    if (was && slow > was * .94 && slow < .037) { if (++idle > 1) { lv = Math.max(0, lv - 2); still = true; apply(); return; } } else idle = 0;
    seen = 0; was = slow; if (lv < 5) { lv++; if (lv === 1 && weak) lv = 2; apply(); try { localStorage.setItem(RK, lv); } catch {} } else still = true;
  }
  // A sombra é refeita um quadro sim, outro não (na qualidade bonita, em todos).
  let turn2 = 0, lastSc = null; function paint(sc) { R.shadowMap.needsUpdate = grade === 2 || sc !== lastSc || ++turn2 % 2 === 0; lastSc = sc; R.render(sc, cam); }

  // Céu: degradê, sol (ou lua), nuvens que andam e estrelas. o: { sun: cor, dir, glow, cloud: cor, cover: 0 a 1, stars }
  function sky(top, mid, low, o = {}) {
    const u = v => ({ value: v }), m = new T3.ShaderMaterial({
      side: T3.BackSide, fog: false, depthWrite: false,
      uniforms: { uT: Art.FX.uT, uNoise: Art.FX.uNoise, A: u(new T3.Color(top)), B: u(new T3.Color(mid)), D: u(new T3.Color(low)), tint: u(new T3.Color('#fff')), sunC: u(new T3.Color(o.sun || '#fff6d0')), sunD: u(V(o.dir || [.62, .4, .5]).normalize()), glow: u(o.glow ?? .5), size: u(o.size ?? .9975), cl: u(new T3.Color(o.cloud || '#ffffff')), cover: u(o.cover ?? .5), stars: u(o.stars || 0) },
      vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }', // sempre no fundo: é pintado por último, só onde nada cobre
      fragmentShader: `uniform sampler2D uNoise; uniform float uT, glow, size, cover, stars; uniform vec3 A, B, D, tint, sunC, sunD, cl; varying vec3 vD;
        void main() { vec3 d = normalize(vD); float y = d.y; vec3 c = y > .3 ? mix(B, A, clamp((y - .3) / .5, 0., 1.)) : mix(D, B, clamp((y + .02) / .32, 0., 1.));
          float s = max(0., dot(d, sunD)); c += sunC * (pow(s, 6.) * .22 + pow(s, 40.) * .35) * glow;
          if (stars > 0. && y > 0.) { vec2 g = vec2(atan(d.z, d.x) * 38., asin(y) * 46.), i = floor(g), f = fract(g) - .5; float h = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5), k = fract(h * 91.7); f += vec2(h - .5, k - .5) * .6; c += stars * step(.72, k) * smoothstep(.13, .02, length(f)) * (.55 + .45 * sin(uT * 2. + h * 60.)); }
          c = mix(c, sunC, smoothstep(size, size + .0009, s));
          vec2 p = d.xz / (max(y, 0.) + .2); float n = texture2D(uNoise, p * .11 + uT * .0022).r * .6 + texture2D(uNoise, p * .31 - uT * .0011).g * .27 + texture2D(uNoise, p.yx * .87 + uT * .001).r * .13, e = texture2D(uNoise, p * .11 + uT * .0022 + sunD.xz * .02).r * .68 + n * .32, k = smoothstep(.6 - cover * .24, .8 - cover * .2, n) * smoothstep(-.02, .1, y);
          c = mix(c, mix(cl, mix(B, cl, .45), clamp((e - .4) * 2.6, 0., 1.)) + sunC * pow(s, 5.) * .25 * glow, k * .88);
          gl_FragColor = vec4(c * tint, 1.);
          #include <colorspace_fragment>
        }` });
    m.color = m.uniforms.tint.value; return new T3.Mesh(new T3.SphereGeometry(3000, 24, 16), m);
  }
  // Chão: grama, terra com pedrinhas ou areia com ondas, com relevo que pega a luz, trilhas que se misturam ao capim e sombra de nuvens.
  // o.mask: vermelho = capim, azul = molhado. th.sand: quanto de areia (ou neve). bare: chão todo de terra.
  const floorMat = (o, th, bare = 0) => { const { mask, ...q } = o; return Art.patch(new T3.MeshLambertMaterial(q), 'comila-floor' + (o.map ? 1 : 0), L => ({
    u: { uMask: { value: mask || null }, uGreen: { value: bare ? 0 : 1 }, uSand: { value: th.sand || 0 }, uTurf: { value: th.turf || 0 }, uFine: { value: th.fine ?? .5 }, uCloud: { value: th.shade ?? .2 }, uGlint: { value: th.glint || 0 } }, vh: 'varying vec3 vW;\n', v: 'vW = (modelMatrix * vec4(position, 1.)).xyz;',
    fh: 'uniform sampler2D uNoise, uTex, uMask; uniform float uT, uFine, uCloud, uGlint, uGreen, uSand, uTurf; varying vec3 vW;\n' + Art.BUMP,
    f: [['#include <map_fragment>', `vec4 n1 = texture2D(uNoise, vW.xz * .0065), n2 = ${L ? 'n1.grba' : 'texture2D(uNoise, vW.zx * .0019 + .3)'}; float dd = length(vW - cameraPosition), near = smoothstep(1300., 200., dd), green = uGreen, wet = 0.;
      #ifdef USE_MAP
        vec2 wp = (vec2(n1.r, n1.g) - .5) * .016 + (vec2(n2.g, n2.r) - .5) * .008; vec4 mk = texture2D(uMask, vMapUv + wp); green = mk.r; wet = mk.b;
        diffuseColor *= texture2D(map, vMapUv + wp * .8);
      #endif
      vec4 t1 = texture2D(uTex, vW.xz * .0105), t2 = ${L ? 't1' : 'texture2D(uTex, vW.zx * .031 + .4)'}; float bl = texture2D(uNoise, vW.xz * .0083).b - .46, b2 = ${L ? 'bl' : 'texture2D(uNoise, vW.zx * .021 + .17).b - .46'};
      float soilH = (1. - t1.b) * 2.6 - t2.r * .8 + t2.g * .7, soilC = .84 + (t2.g - .5) * .5 + (.5 - t1.b) * .34 - t1.r * .12;
      float gH = (bl + b2) * 3.4, gC = 1. + (bl * 1.2 + b2 * .9) * (.35 + uFine) + (n2.g - .5) * .4;
      float rp = sin((vW.x * .8 + vW.z * .55) * .11 + n1.r * 11. + n2.g * 7.) * .5 + .5, sH = rp * 2.6 * smoothstep(.42, .6, n2.r + .06) + t2.g * .8, sC = .93 + (t2.g - .5) * .26 + (rp - .5) * .07;
      gH = mix(gH, sH, min(1., uSand)); gC = mix(gC, sC, min(1., uSand)); soilH = mix(soilH, sH * .5 + soilH * .35, min(1., uSand)); soilC = mix(soilC, sC * .97 + (soilC - .84) * .3, min(1., uSand));
      float gm = smoothstep(.3, .62, green + (t1.g - .5) * .35 + (n1.g - .5) * .5); hh = mix(soilH, gH, gm) * near * (1. - wet * .6); diffuseColor.rgb *= mix(1., mix(soilC, gC, gm), .3 + .7 * near);
      diffuseColor.rgb *= 1. + (n1.g - .5) * .3 + (n2.r - .5) * .45; diffuseColor.rgb *= 1. - .42 * wet * smoothstep(.2, .7, wet + n1.r * .3); diffuseColor.rgb *= 1. - .22 * uTurf * gm * smoothstep(700., 120., dd);
      float cs = texture2D(uNoise, vW.xz * .00042 + vec2(uT * .004, uT * .0023)).r; diffuseColor.rgb *= 1. - uCloud * smoothstep(.48, .64, cs); wet0 = wet;
      if (uGlint > 0.) { vec2 gi = floor(vW.xz / 5.); float gh = fract(sin(dot(gi, vec2(12.98, 78.2))) * 43758.5); diffuseColor.rgb += .6 * uGlint * step(.985, gh) * smoothstep(.35, 1., sin(gh * 900. + uT * 1.7 + (cameraPosition.x + cameraPosition.z) * .03)) * smoothstep(1.8, .3, length(vW.xz - gi * 5. - 2.5)) * smoothstep(900., 200., dd); }`],
      ...(L ? [] : [['#include <normal_fragment_maps>', 'normal = bump0(normal, -vViewPosition, hh, faceDirection);']]),
      ['void main() {', 'void main() { float hh = 0., wet0 = 0.;'], Art.FILM] })); };
  // Capim de verdade: um tapete de tufos que acompanha a câmera, com a cor do chão embaixo dele. Some nas trilhas e na água e se abre em volta de quem passa.
  const TURF = weak ? 2600 : 9500, SPAN = 1050, turfs = [];
  const turfGeo = (() => { const P = [], N = [], I = [], r = S.rng(12); for (let i = 0; i < 5; i++) { const a = i * 2.51 + r(), d = i ? 3 + r() * 4 : 0, x = Math.cos(a * 1.7) * d, z = Math.sin(a * 1.7) * d, h = .65 + r() * .5, l = (r() * .6 + .25) * 9, c = Math.cos(a), s = Math.sin(a), b = P.length / 3; for (const [u, w, e] of [[0, 1.25, 0], [0, -1.25, 0], [.55, .85, .3], [.55, -.85, .3], [1, 0, 1]]) { P.push(x - s * w + c * l * e, u * h, z + c * w + s * l * e); N.push(0, 1, 0); } I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4); }
    const q = new T3.InstancedBufferGeometry(), F = Float32Array.from({ length: TURF * 4 }, r); q.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); q.setAttribute('seed', new T3.InstancedBufferAttribute(F, 4)); q.setIndex(I); q.instanceCount = TURF; return q; })();
  function turf(map, mask, box, k) {
    const u = { uMap: { value: map }, uMask: { value: mask }, uBox: { value: new T3.Vector4(...box) }, uK: { value: k }, uEye: { value: new T3.Vector2() }, uMe: { value: new T3.Vector2(-999, -999) } };
    const m = Art.patch(new T3.MeshLambertMaterial({ side: T3.DoubleSide }), 'comila-turf', { u, vh: `attribute vec4 seed; uniform sampler2D uMap, uMask, uNoise; uniform vec4 uBox; uniform vec2 uEye, uMe; uniform float uT, uWind, uK; varying vec3 vC; varying float vY;\n`,
      v: `vec2 g = mod(seed.xy * ${SPAN}. - uEye, ${SPAN}.) - ${SPAN / 2}. + uEye, q = (g - uBox.xy) / uBox.zw; vec2 mu = vec2(q.x, 1. - q.y); float far = length(g - uEye) / ${SPAN / 2}., lump = texture2D(uNoise, g * .0042).r; vec4 mk = texture2D(uMask, mu);
        float hi = (6. + seed.w * 9. + (lump - .4) * 16.) * smoothstep(.55, .95, mk.r) * smoothstep(1., .72, far) * uK; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) hi = 0.; hi = max(hi, 0.);
        float an = seed.z * 6.283, cs = cos(an), sn = sin(an); vec2 p = mat2(cs, sn, -sn, cs) * position.xz * (.55 + seed.w * .5) * min(1., hi * .3); float y = position.y; vec2 off = g - uMe; float dm = length(off); vec2 push = off / max(dm, 1.) * smoothstep(34., 8., dm) * 9.;
        p += (vec2(sin(uT * 1.9 + g.x * .013 + g.y * .009) * 2.4 + sin(uT * 4.6 + g.x * .05) * .8 + 1.2, cos(uT * 1.6 + g.y * .012) * 1.2) * uWind + push) * y * y * hi * .1; transformed = vec3(g.x + p.x, hi * y * (1. - .45 * smoothstep(34., 8., dm)) - (hi < 1. ? 20. : 0.), g.y + p.y);
        vY = y; vC = texture2D(uMap, mu).rgb * (.86 + seed.w * .34) * mix(vec3(1.), vec3(1.16, 1.06, .72), smoothstep(.55, .8, lump) * .8);`,
      fh: 'varying vec3 vC; varying float vY;\n', f: [['#include <map_fragment>', 'diffuseColor.rgb = vC * mix(.55, 1.6, vY);'], ['#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);'], ['#include <opaque_fragment>', `
        #if NUM_DIR_LIGHTS > 0
          outgoingLight += vC * directionalLights[0].color * vec3(1., 1., .5) * vY * pow(max(0., dot(-normalize(vViewPosition), directionalLights[0].direction)), 3.) * .35;
        #endif
        #include <opaque_fragment>`], Art.FILM] });
    const o = new T3.Mesh(turfGeo, m); o.frustumCulled = false; o.receiveShadow = true; o.userData.keep = 1; o.u = u; turfs.push(o); return o;
  }
  const mow = (o, x, y, mx, my) => { if (!o) return; o.u.uEye.value.set(x, y); o.u.uMe.value.set(mx, my); turfGeo.instanceCount = Math.round(TURF * (grade === 2 ? 1 : grade === 1 ? .35 : [weak ? 1 : .8, .6, .6, .5, .35, .35][lv])); };
  const maskTex = c => { const t = new T3.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = T3.LinearFilter; return t; };
  // Água com ondas, brilho e espuma na beira; gelo com rachaduras; lava que escorre.
  function waterMat(th) {
    const kind = th.lava ? 'lava' : th.ice ? 'ice' : 'agua', m = th.lava ? new T3.MeshBasicMaterial({ color: th.water, transparent: true }) : new T3.MeshLambertMaterial({ color: th.water, transparent: true });
    return Art.patch(m, 'comila-' + kind + (th.float ? 'x' : ''), { u: { uSky: { value: new T3.Color(th.sky[0]).lerp(new T3.Color(th.sky[1]), .55) }, uLow: { value: new T3.Color(th.sky[1]).lerp(new T3.Color(th.fog), .5) }, uSunC: { value: new T3.Color(th.sun) } }, vh: 'varying vec2 vQ; varying vec3 vW;\n', v: 'vQ = uv * 2. - 1.; vW = (modelMatrix * vec4(position, 1.)).xyz;', fh: 'uniform sampler2D uNoise; uniform float uT; uniform vec3 uSky, uLow, uSunC; varying vec2 vQ; varying vec3 vW;\n',
      f: [['#include <map_fragment>', `float q0 = length(vQ); vec2 w = vW.xz; vec3 e0 = normalize(cameraPosition - vW), n0 = vec3(0., 1., 0.), refl = vec3(0.); float fr = 0., foam = 0., spec = 0.;
        ${kind === 'lava' ? `vec2 fl = vec2(texture2D(uNoise, w * .002 + uT * .006).g, texture2D(uNoise, w * .002 - uT * .005).r) * .5; float a0 = texture2D(uNoise, w * .0032 + fl + uT * .004).r, b0 = texture2D(uNoise, w * .007 - fl).g; float hot = 1. - smoothstep(.0, .13, abs(a0 - .5)) * .75 + (b0 - .5) * .7; hot += smoothstep(.8, 1., q0) * .3 + sin(uT * 1.4 + a0 * 20.) * .06;
          diffuseColor.rgb = mix(vec3(.16, .018, .01), vec3(1., .16, .012), smoothstep(.12, .5, hot)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .72, .16), smoothstep(.62, 1.1, hot));`
        : kind === 'ice' ? `float a0 = texture2D(uNoise, w * .0036).r, b0 = texture2D(uNoise, w * .0061 + .4).g; float cr = max(smoothstep(.012, .0, abs(a0 - .5)), smoothstep(.01, .0, abs(b0 - .47)) * .7); diffuseColor.rgb = mix(diffuseColor.rgb * .82, vec3(.93, .98, 1.), clamp(cr * .75 + smoothstep(.82, 1., q0) * .8 + (b0 - .5) * .7, 0., 1.)); diffuseColor.rgb += .5 * smoothstep(.55, .7, texture2D(uNoise, w * .0014 + e0.xz * .22).r) * vec3(.8, .92, 1.);`
        : `vec2 k1 = texture2D(uNoise, w * .0042 + vec2(uT * .011, uT * .006)).rg, k2 = texture2D(uNoise, w * .0079 - vec2(uT * .013, -uT * .010)).rg, k3 = texture2D(uNoise, w.yx * .021 + vec2(uT * .021, -uT * .017)).rg;
          vec2 sl0 = (k1 - .5) * .2 + (k2 - .5) * .26 + (k3 - .5) * .24; n0 = normalize(vec3(sl0.x, 1., sl0.y)); vec3 r0 = reflect(-e0, n0); fr = .03 + .97 * pow(1. - clamp(dot(n0, e0), 0., 1.), 4.);
          float edge0 = q0 + (k1.r - .5) * .1, deep = smoothstep(1., .45, edge0); refl = mix(uLow, uSky, smoothstep(0., .55, abs(r0.y))); refl = mix(refl, uLow * .5, (1. - smoothstep(.0, .3, abs(r0.y))) * .35);
          diffuseColor.rgb *= mix(1.15, ${th.float ? '.8' : '.42'}, deep); float ca = smoothstep(.045, .0, abs(k1.r + k2.g - 1.)) * (1. - deep); diffuseColor.rgb += ca * .16;
          foam = smoothstep(.955, 1., edge0 + sin(uT * 1.1 + k2.r * 9.) * .012) * smoothstep(.38, .62, k3.r * .6 + k2.g * .4); spec = pow(max(0., dot(r0, normalize(vec3(.36, .8, .28)))), 220.) * 2.2 + pow(max(0., dot(r0, normalize(vec3(.36, .8, .28)))), 24.) * .1;
          diffuseColor.a = ${th.float ? '.97' : 'mix(.5, .93, deep)'}; diffuseColor.a = max(diffuseColor.a, max(foam, fr));`}`],
        ...(kind === 'agua' ? [['#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, refl, clamp(fr, 0., .85) * ' + (th.float ? '.22' : '1.') + '); outgoingLight = mix(outgoingLight, vec3(.92, .95, .94) * (.4 + .6 * uLow), foam * .7) + spec * uSunC;\n#include <opaque_fragment>'], Art.FILM] : kind === 'ice' ? [Art.FILM] : [])] });
  }
  // Contorno a nanquim: uma casca escura um pouco maior que o boneco. Só em quem está perto; é a primeira coisa que sai em aparelho lento.
  const inkMat = Art.patch(new T3.MeshBasicMaterial({ color: '#1c0f0a', side: T3.BackSide }), 'comila-ink', { v: 'transformed += normal * clamp(-(modelViewMatrix * vec4(position, 1.)).z * .0019, .35, 1.5);' });
  function ink(g) { const L = []; g.traverse(o => { if (o.isMesh && !o.userData.ink) L.push(o); }); return L.map(o => { const q = new T3.Mesh(o.geometry, inkMat); q.userData.ink = q.userData.keep = 1; q.raycast = () => {}; o.add(q); return q; }); }
  const inkOn = (l, on) => { on = on && inked && !l.off; if (l.on !== on) { l.on = on; for (const q of l) q.visible = on; } };
  // Mancha redonda e macia: sombra de contato, brilho de lava e de tocha, neve e vaga-lumes redondos.
  const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, 1], [.25, .8], [.55, .34], [.8, .08], [1, 0]].forEach(([p, a]) => g.addColorStop(p, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T3.CanvasTexture(c); })();
  const spot = new T3.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), shadeMat = new T3.MeshBasicMaterial({ map: soft, color: '#0a1c14', transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  function makeScene(fog, near, far, s, sunCol, hemi) {
    const sc = new T3.Scene(); sc.fog = new T3.Fog(fog, near, far); sc.add(s); s.renderOrder = .5;
    const sun = new T3.DirectionalLight(sunCol, 2.5); sun.castShadow = true; sun.shadow.mapSize.setScalar(weak ? 768 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = 1.5; const c = sun.shadow.camera; c.left = c.bottom = weak ? -470 : -620; c.right = c.top = weak ? 470 : 620; c.near = 50; c.far = 1700;
    const amb = new T3.HemisphereLight(...hemi, 1.5); sc.add(sun, sun.target, amb); return { sc, sun, amb, sky: s };
  }
  const cam = new T3.PerspectiveCamera(58, 1, 8, 4000), look = { yaw: 0, pitch: .42 };

  // ---- Textos flutuantes e nomes (sprites)
  const texts = new Map();
  function textMat(t, col, size) {
    const k = t + col + size; let m = texts.get(k); if (m) return m;
    const c = document.createElement('canvas'), x = c.getContext('2d'), f = `600 44px Fredoka, "Trebuchet MS", sans-serif`; x.font = f; const w = Math.ceil(x.measureText(t).width) + 28; c.width = w; c.height = 64;
    x.font = f; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 11; x.lineJoin = 'round'; x.strokeStyle = '#2b1408'; x.strokeText(t, w / 2, 33); x.fillStyle = col; x.fillText(t, w / 2, 33);
    const tx = new T3.CanvasTexture(c); tx.colorSpace = T3.SRGBColorSpace; m = new T3.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog: false }); m.userData.r = w / 64; m.userData.s = size;
    if (texts.size > 90) { const [a, b] = texts.entries().next().value; if (!b.userData.used) { b.map.dispose(); b.dispose(); } texts.delete(a); } texts.set(k, m); return m;
  }
  function setText(sp, t, col, size) { const k = t + col; if (sp.userData.k !== k) { sp.userData.k = k; sp.material = textMat(t, col, size); sp.material.userData.used = 1; sp.scale.set(size * sp.material.userData.r, size, 1); } }
  const rings = Array.from({ length: 17 }, (_, i) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.lineWidth = 15; x.strokeStyle = '#2b1408'; x.beginPath(); x.arc(32, 32, 22, 0, TAU); x.stroke(); x.lineWidth = 9; x.strokeStyle = '#ffd21f'; x.beginPath(); x.arc(32, 32, 22, -1.57, -1.57 + i / 16 * TAU); x.stroke(); return new T3.SpriteMaterial({ map: new T3.CanvasTexture(c), depthTest: false, transparent: true, fog: false }); });

  const TALL = [0, 2, 0, 24, 8, 8, 6, 14, 6, 0, 8, 0, 14, 8, 2, 8, 0, 0, 10, 12, 8]; // altura extra do nome acima do chapéu

  // ---- Partida
  const game = makeScene('#bfe6c4', 700, 2300, sky('#2f9bdc', '#a8e0f0', '#d8f3cf'), '#fff3d0', ['#d8f4ff', '#4a7a3a']), hunt = { fog: new T3.Color('#f09a5c'), sun: new T3.Color('#ffb070'), sky: new T3.Color('#ff9a66'), amb: new T3.Color('#ffc9a0') }, day = { fog: game.sc.fog.color.clone(), sun: game.sun.color.clone(), sky: new T3.Color('#fff'), amb: game.amb.color.clone() };
  let map = null, seed = -1, level = null, dayP = 2.5, th = Art.THEMES[0], mood = 0; const actors = new Map();
  const dyn = new T3.Group(); game.sc.add(dyn);
  const food = new T3.InstancedMesh(Art.bunch, Art.MAT.gloss, 132); food.castShadow = true; food.frustumCulled = false;
  // Bananas de longe usam um cacho simples e sem sombra; as que estão fora da tela não são desenhadas.
  const foodL = new T3.InstancedMesh(Art.bunchL, Art.MAT.gloss, 132); foodL.frustumCulled = false; const FR = new T3.Frustum(), SP = new T3.Sphere(new T3.Vector3(), 110); let nf = 0, nl = 0;
  const addFood = () => { const d = hyp(O.position.x - cam.position.x, O.position.z - cam.position.z); if (d < 430) { if (nf < 132) food.setMatrixAt(nf++, O.matrix); return; } SP.center.copy(O.position); if (d < 2300 && nl < 132 && FR.intersectsSphere(SP)) foodL.setMatrixAt(nl++, O.matrix); };
  const beams = new T3.InstancedMesh(new T3.CylinderGeometry(9, 16, 420, 10, 1, true), new T3.MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: .32, depthWrite: false, side: T3.DoubleSide }), 12); beams.frustumCulled = false;
  const bits = new T3.InstancedMesh(new T3.IcosahedronGeometry(1, 0), new T3.MeshBasicMaterial(), 320); bits.frustumCulled = false; for (let i = 0; i < 320; i++) bits.setColorAt(i, C.set('#fff'));
  // Partículas leves (poeira, respingos, faíscas): um único desenho para todas. add 0 = poeira opaca, 1 = luz.
  const NP = weak ? 380 : 700, pq = [], pa = n => new T3.BufferAttribute(new Float32Array(NP * n), n), pg = new T3.BufferGeometry(), RGB = {};
  pg.setAttribute('position', pa(3)); pg.setAttribute('tint', pa(4)); pg.setAttribute('kind', pa(2));
  const pm = new T3.ShaderMaterial({ uniforms: { k: { value: 1 } }, transparent: true, depthWrite: false, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec4 tint; attribute vec2 kind; uniform float k; varying vec4 vT; varying float vA; void main() { vT = tint; vA = kind.y; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = min(kind.x * k / max(1., -p.z), 160.); }',
    fragmentShader: 'varying vec4 vT; varying float vA; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = vT.a * mix(smoothstep(1., .72, d), pow(max(0., 1. - d), 1.3) * 1.5, vA); if (a < .01) discard; gl_FragColor = vec4(vT.rgb * a, a * (1. - vA * .85)); }' });
  const puffs = new T3.Points(pg, pm); puffs.frustumCulled = false; puffs.renderOrder = 4;
  const rnd = (a, b) => a + Math.random() * (b - a);
  // x, y: chão; h: altura; s: tamanho inicial e final; g: gravidade; dr: freio do ar; al: opacidade; l: duração
  function puff(o) { if (pq.length >= NP) return; o.L = o.l; pq.push(o); }
  function puffTick(dt) {
    let n = 0; const p = pg.attributes.position.array, t = pg.attributes.tint.array, q = pg.attributes.kind.array;
    for (let i = 0; i < pq.length; i++) {
      const o = pq[i]; o.l -= dt; if (o.l <= 0) continue; pq[n] = o; const u = 1 - o.l / o.L, f = Math.exp(-(o.dr || 0) * dt);
      o.vx *= f; o.vy *= f; o.vh = o.vh * f - (o.g || 0) * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.h += o.vh * dt; if (o.h < 2) { o.h = 2; o.vh = 0; }
      const c = RGB[o.c] || (RGB[o.c] = (C.set(o.c).convertLinearToSRGB(), [C.r, C.g, C.b]));
      p[n * 3] = o.x; p[n * 3 + 1] = o.h; p[n * 3 + 2] = o.y; t[n * 4] = c[0]; t[n * 4 + 1] = c[1]; t[n * 4 + 2] = c[2]; t[n * 4 + 3] = o.al * Math.min(1, (1 - u) * 2.2, u * 12 + .3); q[n * 2] = o.s[0] + (o.s[1] - o.s[0]) * u; q[n * 2 + 1] = o.add || 0; n++;
    }
    pq.length = n; pg.setDrawRange(0, n); for (const k in pg.attributes) pg.attributes[k].needsUpdate = true;
  }
  const dustOf = () => th.dust || (th.lava ? '#c08a78' : th.ice ? '#ffffff' : '#b4d0bc');
  const dust = (x, y, n, sp, s = 16) => { if (calm) n = Math.ceil(n / 4); for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random() * .5, v = sp * rnd(.6, 1.1); puff({ x: x + Math.cos(a) * 14, y: y + Math.sin(a) * 14, h: 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: rnd(10, 60), dr: 3, l: rnd(.5, .95), s: [s, s * 2.6], c: dustOf(), al: .6 }); } };
  const spark = (x, y, n, cols, sp = 120, h = 30) => { if (calm) n = Math.ceil(n / 4); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * rnd(.3, 1); puff({ x, y, h, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: rnd(40, 200), g: 230, dr: 1, l: rnd(.5, 1.1), s: [rnd(12, 22), 3], c: cols[i % cols.length], al: 1, add: 1 }); } };
  const often = (rate, dt) => { const n = rate * dt * (pr < 1 ? .5 : 1); return Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); };
  // Rastro de quem corre, nada, dá impulso, come ou acabou de ser solto.
  function trail(a, p, g, dt, hot) {
    if (calm || !a.g.visible) return; const k = g ? 1.7 : 1, bx = a.x - Math.cos(a.h) * 14 * k, by = a.y - Math.sin(a.h) * 14 * k, run = p.mv && !p.cg && a.v > 70, wet = a.wet < -3;
    if (run && wet) for (let i = often(g ? 34 : 24, dt); i--;) puff({ x: a.x + rnd(-14, 14) * k, y: a.y + rnd(-14, 14) * k, h: 8, vx: rnd(-60, 60), vy: rnd(-60, 60), vh: rnd(70, 170), g: 420, l: rnd(.35, .65), s: [rnd(7, 12) * k, 4], c: th.lava ? '#ffb02e' : i % 2 ? '#ffffff' : '#a8ecff', al: .9, add: th.lava ? 1 : 0 });
    else if (run) for (let i = often((g ? 26 : 18) * (a.hop > .3 ? 3 : 1), dt); i--;) puff({ x: bx + rnd(-8, 8) * k, y: by + rnd(-8, 8) * k, h: 5, vx: -Math.cos(a.h) * 26 + rnd(-14, 14), vy: -Math.sin(a.h) * 26 + rnd(-14, 14), vh: rnd(14, 40), dr: 2, l: rnd(.45, .85), s: [11 * k, 30 * k], c: dustOf(), al: .7 });
    if (a.hop > .3) for (let i = often(40, dt); i--;) puff({ x: bx + rnd(-10, 10) * k, y: by + rnd(-10, 10) * k, h: rnd(14, 60) * k, vx: 0, vy: 0, vh: 10, l: .4, s: [18 * k, 2], c: g ? '#ff5a2a' : '#ffe14a', al: .8, add: 1 });
    if (g && hot) for (let i = often(16, dt); i--;) puff({ x: a.x + rnd(-30, 30), y: a.y + rnd(-30, 30), h: rnd(40, 110), vx: rnd(-12, 12), vy: rnd(-12, 12), vh: rnd(50, 110), l: rnd(.5, .9), s: [15, 3], c: i % 2 ? '#ff6a2a' : '#ffc02e', al: .9, add: 1 });
    if (!p.cg && p.ep > 0) for (let i = often(26, dt); i--;) { const q = Math.random() * TAU; puff({ x: a.x + Math.cos(q) * 34, y: a.y + Math.sin(q) * 34, h: rnd(8, 30), vx: -Math.cos(q) * 40, vy: -Math.sin(q) * 40, vh: rnd(40, 90), l: .6, s: [13, 3], c: '#ffd84a', al: 1, add: 1 }); }
    if ((p.cg && p.ep > 0) || (!p.cg && p.inv > 0)) for (let i = often(24, dt); i--;) { const q = Math.random() * TAU; puff({ x: a.x + Math.cos(q) * 36, y: a.y + Math.sin(q) * 36, h: rnd(6, 90), vx: 0, vy: 0, vh: rnd(30, 80), l: .7, s: [15, 3], c: i % 2 ? '#ffe98a' : '#8affc0', al: 1, add: 1 }); }
  }
  // Efeitos das comemorações. (fx, fz): para onde o personagem olha; mesmo relógio da pose.
  const SHOW = [['#ff5a36', '#ffd21f'], ['#35b6ff', '#ffffff'], ['#ff7ac0', '#ffe98a'], ['#8affc0', '#ffd21f']];
  function gala(a, n, x, y, z, k, dt, t, fx0, fz0) {
    if (calm || !n) return; const by = a.b.position.y;
    if (n === 2) for (let i = often(26, dt); i--;) { const q = t * 9 + i * Math.PI; puff({ x: x + Math.cos(q) * 30 * k, y: z + Math.sin(q) * 30 * k, h: y + 26 * k, vx: 0, vy: 0, vh: 12, l: .5, s: [16 * k, 3], c: i % 2 ? '#8ae4ff' : '#ffe14a', al: .9, add: 1 }); }
    if (n === 3 && by > 12 * k) for (let i = often(40, dt); i--;) puff({ x: x + rnd(-10, 10) * k, y: z + rnd(-6, 6) * k, h: y + by * .7 + 22 * k, vx: 0, vy: 0, vh: -10, l: .4, s: [15 * k, 2], c: '#ffe14a', al: .7, add: 1 });
    if (n === 5) for (let i = often(20, dt); i--;) puff({ x: x + rnd(-14, 14) * k, y: z + rnd(-4, 10) * k, h: y + 58 * k, vx: rnd(-46, 46) + fx0 * 20, vy: rnd(-10, 26) + fz0 * 20, vh: rnd(120, 200), g: 330, l: rnd(.9, 1.3), s: [9 * k, 8 * k], c: i % 3 ? '#ffc81f' : '#fff0a0', al: 1 });
    if (n === 6 && (a.fw = (a.fw ?? .1) - dt) <= 0) { a.fw = rnd(.75, 1.2); const c = SHOW[Math.floor(Math.random() * 4)], cx = x + rnd(-24, 24) * k, h = y + (96 + rnd(0, 34)) * Math.sqrt(k), cz = z - 12; for (let i = 0; i < 26; i++) { const q = i / 26 * TAU, v = i % 2 ? 78 : 46; puff({ x: cx, y: cz, h, vx: Math.cos(q) * v * (fz0 ? 1 : .2), vy: Math.cos(q) * v * (fz0 ? .2 : 1), vh: Math.sin(q) * v + 18, g: 40, dr: .9, l: rnd(.7, 1.05), s: [15, 3], c: c[i % 2], al: 1, add: 1 }); } }
    if (n === 10 && (a.fw = (a.fw ?? .1) - dt) <= 0) { // corações desenhados com pontinhos, subindo
      a.fw = rnd(.4, .7); const s = rnd(.7, 1.15) * Math.sqrt(k), cx = rnd(-26, 26) * k, h = y + 62 * k, c = ['#ff4a7a', '#ff7ac0', '#ff5a5a'][Math.floor(Math.random() * 3)], vx = rnd(-14, 14), vh = rnd(34, 56); for (let i = 0; i < 18; i++) { const q = i / 18 * TAU, u = 16 * Math.sin(q) ** 3 * .75 * s + cx, w = (13 * Math.cos(q) - 5 * Math.cos(2 * q) - 2 * Math.cos(3 * q) - Math.cos(4 * q)) * .75 * s; puff({ x: x + (fz0 ? u : fx0 * 12), y: z + (fz0 ? 12 : u), h: h + w, vx: fz0 ? vx : 0, vy: fz0 ? 0 : vx, vh, l: 1.3, s: [9 * s, 7 * s], c, al: 1 }); } }
    if (n === 11) for (let i = often(12, dt); i--;) { const s = rnd(12, 30) * Math.sqrt(k); puff({ x: x + rnd(-44, 44) * k, y: z + rnd(-24, 24) * k, h: y + rnd(4, 40) * k, vx: rnd(-14, 14), vy: rnd(-14, 14), vh: rnd(24, 60), l: rnd(1.1, 1.8), s: [s * .6, s], c: ['#d8f6ff', '#ffd9f2', '#e2ffe8'][i % 3], al: .5 }); }
    if (n === 12) for (let i = often(26, dt); i--;) { const q = t * 2 + i * 2.1 + Math.random() * .4, r = 34 * k; puff({ x: x + Math.cos(q) * r, y: z + Math.sin(q) * r, h: y + (18 + Math.sin(q * 3) * 8) * k, vx: 0, vy: 0, vh: 16, l: .9, s: [15 * Math.sqrt(k), 3], c: i % 2 ? '#7dffe0' : '#ffe98a', al: .9, add: 1 }); }
    if (n === 13) { const u = (t / 3.2) % 1; if (u > .5 && u < .85) for (let i = often(44, dt); i--;) { const q = Math.random() * TAU; puff({ x: x + Math.cos(q) * 26 * k, y: z + Math.sin(q) * 18 * k, h: y + 5, vx: Math.cos(q) * 80, vy: Math.sin(q) * 60, vh: rnd(10, 40), dr: 3, l: .6, s: [12, 30], c: '#ffe9c0', al: .6 }); } }
    if (n === 8 || n === 9) for (let i = often(n === 9 ? 16 : 9, dt); i--;) { const q = Math.random() * TAU; puff({ x: x + fx0 * 20 * k + Math.cos(q) * 6 * k, y: z + fz0 * 20 * k, h: y + (n === 9 ? 26 : 34) * k, vx: Math.cos(q) * 70, vy: rnd(-10, 20), vh: Math.sin(q) * 70, l: .5, s: [15, 3], c: i % 2 ? '#ffe14a' : n === 9 ? '#ff5a36' : '#ffffff', al: 1, add: 1 }); }
    // side: para os lados de quem olha; no pódio a câmera olha de frente, no lobby também, mas com os eixos trocados.
    const K = Math.sqrt(k), dot = (sd, up, o) => puff({ x: x + (fz0 ? sd : fx0 * 14), y: z + (fz0 ? 14 : sd), h: y + up, vx: 0, vy: 0, vh: 0, l: .3, s: [12 * K, 3], c: '#ffe14a', al: 1, ...o });
    if (n === 16) for (let i = often(18, dt); i--;) dot(rnd(-14, 14) * k + Math.sin(t * 2.2) * 13 * k, 3, { vx: rnd(-50, 50), vy: rnd(-40, 40), vh: rnd(20, 60), g: 120, l: .5, s: [9, 16], c: '#ffe2ae', al: .7 });
    if (n === 17) { for (let i = often(34, dt); i--;) { const j = Math.floor(Math.random() * 12), q = j / 12 * TAU + t * .8; puff({ x: x + Math.cos(q) * 46 * k, y: z + Math.sin(q) * 30 * k, h: y + 4, vx: 0, vy: 0, vh: 6, l: .45, s: [30 * K, 12], c: ['#ff4ad0', '#4ad8ff', '#ffe14a', '#8aff6a'][(j + Math.floor(t * 4)) % 4], al: .9, add: 1 }); } }
    if (n === 18) for (let i = often(95, dt); i--;) { const u = Math.random(), q = t * 9 + u * 9, r = (9 + u * 40) * k; puff({ x: x + Math.cos(q) * r, y: z + Math.sin(q) * r * .7, h: y + (2 + u * 78) * k, vx: -Math.sin(q) * 90, vy: Math.cos(q) * 60, vh: 14, l: .4, s: [(8 + u * 14) * K, 5], c: ['#e8f6ff', '#9ad8ff', '#c9b8ff'][i % 3], al: .75 }); }
    if (n === 19) for (let i = often(14, dt); i--;) { const u = (t / 2.4) % 1, j = Math.floor(Math.random() * 6), q = Math.random() * Math.min(1, u * 2.2) * Math.PI, r = (74 - j * 6) * K; if (u < .85) dot(-Math.cos(q) * r, 34 * K + Math.sin(q) * r, { l: .55, s: [13 * K, 3], add: 1, c: ['#ff5a5a', '#ff9f3a', '#ffe14a', '#6ee06a', '#5ab8ff', '#b07aff'][j], al: .9, ...(fz0 ? { y: z - 16 } : { x: x - fx0 * 16 }) }); }
    if (n === 20) { const H = 112 * k, u0 = (t / 5) % 1; if (u0 > .12 && u0 < .9) for (let i = often(42, dt); i--;) { const u = Math.random(), r = (1 - u) * 34 + 12; dot(rnd(-1, 1) * r * K, u * H, { vh: 70, l: .4, s: [13 * K, 3], c: i % 2 ? '#8affc8' : '#e6fff2', al: .7, add: 1 }); } }
    if (n === 21) { const u = (t / 3.6) % 1, m = y + 36 * k; if (u < .5) { a.fw = 0; for (let i = often(50, dt); i--;) { const q = Math.random() * TAU, r = 80 * k, l = .55; puff({ x: x + Math.cos(q) * r * (fz0 ? 1 : .3), y: z + Math.cos(q) * r * (fz0 ? .3 : 1), h: m + Math.sin(q) * r * .7, vx: -Math.cos(q) * r / l * (fz0 ? 1 : .3), vy: -Math.cos(q) * r / l * (fz0 ? .3 : 1), vh: -Math.sin(q) * r * .7 / l, l, s: [12, 5], c: i % 2 ? '#ffb02e' : '#c98aff', al: 1, add: 1 }); } }
      else { if (!a.fw) { a.fw = 1; for (let i = 0; i < 66; i++) { const q = i / 22 * TAU, v = [250, 170, 95][i % 3]; dot(0, 40 * k, { [fz0 ? 'vx' : 'vy']: Math.cos(q) * v, vh: Math.sin(q) * v, dr: 1.6, l: rnd(.8, 1.2), s: [22 * K, 3], c: ['#ffffff', '#ffd21f', '#c98aff'][i % 3], add: 1 }); } } for (let i = often(40, dt); i--;) { const q = Math.random() * TAU; dot(Math.cos(q) * 34 * k, 48 * k + Math.sin(q) * 34 * k, { l: .5, s: [15 * K, 3], c: '#ffe98a', add: 1, ...(fz0 ? { y: z - 12 } : { x: x - fx0 * 12 }) }); } } }
    if (n === 7 && by > 3) for (let i = often(60, dt); i--;) puff({ x: x + rnd(-6, 6) * k, y: z + rnd(-5, 5) * k, h: y + Math.max(2, by), vx: rnd(-14, 14), vy: rnd(-14, 14), vh: rnd(-110, -50) * k, l: rnd(.25, .5), s: [22 * k, 4], c: i % 3 ? '#ff7a1a' : '#ffe27a', al: 1, add: 1 });
  }
  // O ar de cada mapa, só em volta de quem está vendo.
  function scenery(f, G, dt, time) {
    if (calm) return; const near = (o, d) => hyp(o.x - f.x, o.y - f.y) < d;
    for (let i = often(9, dt); i--;) { const k = Math.floor(Math.random() * G.bn), o = G.map.food[k]; if (o && !G.ea[k] && near(o, 800)) puff({ x: o.x + rnd(-16, 16), y: o.y + rnd(-16, 16), h: (o.t ? level.trees[o.t - 1].k.y - 30 : 0) + rnd(18, 48), vx: 0, vy: 0, vh: 14, l: .7, s: [20, 2], c: '#fff3a0', al: 1, add: 1 }); }
    if (G.mp === 0) for (let i = often(7, dt); i--;) if (fx.length < 120) fx.push({ x: f.x + rnd(-600, 600), y: f.y + rnd(-600, 600), h: rnd(180, 300), vx: rnd(10, 45), vy: rnd(-20, 20), vh: rnd(-55, -35), l: 5, c: ['#8fd458', '#ffd84a', '#5cb84a', '#f0a03a'][i % 4 ^ Math.floor(Math.random() * 4)], r: rnd(4, 7), leaf: Math.random() * 6 });
    if (G.mp === 1 || G.mp === 5) for (let i = often(16, dt); i--;) puff({ x: f.x + rnd(-700, 500), y: f.y + rnd(-600, 600), h: rnd(4, 36), vx: rnd(120, 200), vy: rnd(-15, 15), vh: rnd(-4, 10), l: rnd(1, 1.8), s: [rnd(4, 8), 5], c: i % 3 ? '#fff6d8' : '#ffffff', al: .75 });
    for (const o of G.map.ponds) if (near(o, 950)) for (let i = often(th.lava ? 9 : 4, dt); i--;) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * o.r * .9; puff({ x: o.x + Math.cos(a) * d, y: o.y + Math.sin(a) * d, h: 6, vx: rnd(-10, 10), vy: rnd(-10, 10), vh: th.lava ? rnd(60, 150) : rnd(6, 16), g: th.lava ? 60 : 0, l: rnd(.7, 1.4), s: [th.lava ? 20 : 15, 3], c: th.lava ? i % 2 ? '#ff7a1a' : '#ffd24a' : '#ffffff', al: .9, add: 1 }); }
    if (th.torch) G.map.trees.forEach((o, i) => { if (i % 5 < 3 && near(o, 800)) for (let k = often(5, dt); k--;) puff({ x: o.x + rnd(-7, 7), y: o.y + rnd(-7, 7), h: Art.pillarH(o.v) + 24, vx: rnd(-14, 14), vy: rnd(-14, 14), vh: rnd(50, 110), l: rnd(.6, 1.2), s: [17, 3], c: k % 2 ? '#ff8a2a' : '#ffd24a', al: 1, add: 1 }); });
  }
  // Jaulas: uma por macaco preso; cai do alto no lugar da captura.
  const cages = new Map(), cageGeo = Art.cage(), haloGeo = new T3.RingGeometry(S.FREE_R - 6, S.FREE_R, 40), haloMat = new T3.MeshBasicMaterial({ color: '#fff6d6', transparent: true, opacity: .75, depthWrite: false, side: T3.DoubleSide });
  const sos = new T3.InstancedMesh(new T3.CylinderGeometry(7, 13, 360, 10, 1, true), new T3.MeshBasicMaterial({ color: '#ff8a4a', transparent: true, opacity: .38, depthWrite: false, side: T3.DoubleSide }), S.MAXP); sos.frustumCulled = false;
  function jail(G, m, cer, dt, time) {
    const on = new Set(); let n = 0;
    if (!cer) for (const p of G.pl) if (p.cg) {
      on.add(p.id); let c = cages.get(p.id);
      if (!c) { c = { g: Art.mesh(cageGeo), halo: new T3.Mesh(haloGeo, haloMat), h: 250, v: 0 }; c.halo.rotation.x = -Math.PI / 2; dyn.add(c.g, c.halo); cages.set(p.id, c); }
      if (c.h > 0) { c.v += 2600 * dt; c.h -= c.v * dt; if (c.h <= 0) { c.h = 0; c.t = .3; dust(p.x, p.y, 22, 190, 20); burst(p.x, p.y, 8, ['#b3773a', '#8a6234'], 130, 14); } }
      c.t = Math.max(0, (c.t || 0) - dt); const w = calm ? 0 : p.ep > 0 ? Math.sin(time * 34) * .035 : Math.sin(time * 40) * c.t * .15;
      c.g.position.set(p.x, c.h, p.y); c.g.rotation.set(0, .6, w); c.halo.position.set(p.x, 3, p.y); c.halo.visible = !m || m.id !== G.gid;
      c.g.material = hyp(cam.position.x - p.x, cam.position.z - p.y) < 95 ? Art.MAT.ghost : Art.MAT.solid;
      if (c.halo.visible && p !== m) { O.position.set(p.x, 310, p.y); O.rotation.set(0, 0, 0); O.scale.setScalar(1); O.updateMatrix(); sos.setMatrixAt(n++, O.matrix); }
    }
    sos.count = n; sos.instanceMatrix.needsUpdate = true;
    for (const [id, c] of cages) if (!on.has(id)) { dyn.remove(c.g, c.halo); cages.delete(id); }
  }
  const flat = (g, c, o) => { const m = new T3.Mesh(g, new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T3.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = 2; return m; };
  const arrow = new T3.Group(); { const g = new T3.Shape(); g.moveTo(34, -5); g.lineTo(95, -5); g.lineTo(95, -14); g.lineTo(124, 0); g.lineTo(95, 14); g.lineTo(95, 5); g.lineTo(34, 5); const a = flat(new T3.ShapeGeometry(g), '#ffffff', .75); a.position.y = 3; arrow.add(a); }
  // Sombra de contato de quem se mexe e das bananas; borboletas (ou mariposas de luz) perto das flores.
  const blobs = new T3.InstancedMesh(spot, shadeMat, 90); blobs.frustumCulled = false; blobs.renderOrder = 1; let nb = 0;
  const blobAt = (x, y, r) => { if (nb >= 90) return; O.position.set(x, 1.6, y); O.rotation.set(0, 0, 0); O.scale.set(r, 1, r); O.updateMatrix(); blobs.setMatrixAt(nb++, O.matrix); };
  const wing = new T3.BufferGeometry(); wing.setAttribute('position', new T3.Float32BufferAttribute([0, 0, -3, 1.5, 0, -7, 7, 0, -6, 7, 0, 0, 0, 0, 1, 5.5, 0, 6, 2, 0, 6], 3)); wing.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 4, 3, 5, 4, 5, 6]);
  const NF = 14, flies = new T3.InstancedMesh(wing, new T3.MeshBasicMaterial({ side: T3.DoubleSide }), NF * 2), fly = Array.from({ length: NF }, (_, i) => ({ s: i * 7.3 })); flies.frustumCulled = false; for (let i = 0; i < NF * 2; i++) flies.setColorAt(i, C.set('#fff'));
  function flutter(f, dt, time) {
    flies.visible = !!th.fly && !calm; if (!flies.visible) return;
    fly.forEach((b, i) => {
      if (b.x == null || hyp(b.x - f.x, b.y - f.y) > 620) { const a = Math.random() * TAU, d = b.x == null ? rnd(80, 560) : rnd(420, 600); b.x = f.x + Math.cos(a) * d; b.y = f.y + Math.sin(a) * d; b.a = Math.random() * TAU; }
      b.a += Math.sin(time * .9 + b.s) * dt * 2.4; b.x += Math.cos(b.a) * 42 * dt; b.y += Math.sin(b.a) * 42 * dt; const h = 34 + Math.sin(time * 1.7 + b.s) * 14 + Math.sin(time * 7 + b.s) * 3, w = Math.sin(time * 17 + b.s) * 1.05 + .25;
      for (const s of [0, 1]) { O.position.set(b.x, h, b.y); O.rotation.set(0, -b.a - Math.PI / 2, 0); O.scale.set(s ? -1 : 1, 1, 1); O.rotateZ(s ? -w : w); O.updateMatrix(); flies.setMatrixAt(i * 2 + s, O.matrix); }
    }); flies.instanceMatrix.needsUpdate = true;
  }
  // Achados pelo mapa: o objeto gira dentro de uma bolha da cor dele, com um facho para ver de longe.
  const loot = Array.from({ length: 4 }, () => { const g = new T3.Group(), m = Art.mesh(Art.ITEM[1], Art.MAT.gloss), b = new T3.Mesh(new T3.SphereGeometry(25, 18, 12), new T3.MeshBasicMaterial({ transparent: true, opacity: .26, depthWrite: false, fog: false })), l = new T3.Mesh(new T3.CylinderGeometry(3, 9, 230, 10, 1, true), new T3.MeshBasicMaterial({ transparent: true, opacity: .2, depthWrite: false, side: T3.DoubleSide, blending: T3.AdditiveBlending })), h = new T3.Mesh(spot, new T3.MeshBasicMaterial({ map: soft, transparent: true, opacity: .6, depthWrite: false, blending: T3.AdditiveBlending })); m.scale.setScalar(1.05); l.position.y = 150; b.position.y = m.position.y = 40; h.scale.setScalar(60); h.position.y = 2.4; g.add(m, b, l, h); g.visible = false; dyn.add(g); return { g, m, b, l, h, t: 0 }; });
  function lootDraw(G, dt, time, cer) {
    loot.forEach((o, i) => {
      const it = !cer && G.it[i], s = it && G.map.spots[it[0]]; o.g.visible = !!s; if (!s) { o.k = ''; return; } const k = it.join(), c = S.ITEMS[it[1]].c;
      if (o.k !== k) { o.k = k; o.a = 0; o.m.geometry = Art.ITEM[it[1]]; for (const q of [o.b, o.l, o.h]) q.material.color.set(c); } o.a = Math.min(1, o.a + dt * 3);
      o.g.position.set(s.x, 0, s.y); o.g.scale.setScalar(o.a * (1 + Math.sin(o.a * Math.PI) * .3)); o.m.rotation.y = time * 1.8; o.m.position.y = o.b.position.y = 40 + Math.sin(time * 2.4 + i) * 5;
      if (!calm) for (let n = often(9, dt); n--;) puff({ x: s.x + rnd(-22, 22), y: s.y + rnd(-22, 22), h: rnd(8, 40), vx: 0, vy: 0, vh: rnd(20, 60), l: .9, s: [14, 2], c, al: .9, add: 1 });
    });
  }
  // Ondas no chão (rugido, fúria) e círculos de aviso das pedras do vulcão, que caem 1,5 s depois do aviso.
  const waves = [], rocks = [], rockGeo = Art.rock(.3, 26, ['#3a2a2c', '#5a3a30', '#ff7a1a']);
  function wave(x, y, r, c, l = .7) { const o = new T3.Mesh(new T3.RingGeometry(.86, 1, 48).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: .8, depthWrite: false, side: T3.DoubleSide, fog: false })); o.position.set(x, 5, y); dyn.add(o); waves.push({ o, r, l, L: l }); }
  function rock(x, y) { const o = Art.mesh(rockGeo, Art.MAT.solid), w = new T3.Mesh(new T3.RingGeometry(80, 88, 40).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ color: '#ff3a1a', transparent: true, opacity: .9, depthWrite: false, side: T3.DoubleSide, fog: false })), f = new T3.Mesh(new T3.CircleGeometry(80, 32).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ color: '#ff5a1a', transparent: true, opacity: .3, depthWrite: false, fog: false })); w.position.set(x, 4.5, y); f.position.set(x, 4, y); dyn.add(o, w, f); rocks.push({ x, y, t: 1.5, o, w, f }); }
  const toss = o => { dyn.remove(o); if (o.geometry !== rockGeo) o.geometry.dispose(); if (o.geometry !== rockGeo) o.material.dispose(); };
  function impact(dt, time) {
    for (let i = waves.length; i--;) { const w = waves[i]; w.l -= dt; const u = 1 - Math.max(0, w.l) / w.L; w.o.scale.setScalar(20 + (w.r - 20) * (1 - (1 - u) ** 2)); w.o.material.opacity = .8 * (1 - u); if (w.l <= 0) { toss(w.o); waves.splice(i, 1); } }
    for (let i = rocks.length; i--;) {
      const r = rocks[i]; r.t -= dt; const u = Math.max(0, r.t / 1.5); r.o.position.set(r.x + u * 160, 14 + u * 900, r.y - u * 90); r.o.rotation.set(time * 5, time * 4, 0); r.w.material.opacity = .55 + .45 * Math.sin(time * 18); r.f.scale.setScalar(Math.max(.05, 1 - u));
      if (!calm && u > 0) for (let n = often(40, dt); n--;) puff({ x: r.o.position.x + rnd(-14, 14), y: r.o.position.z + rnd(-14, 14), h: r.o.position.y + 20, vx: 0, vy: 0, vh: 40, l: .5, s: [34, 6], c: n % 2 ? '#ff7a1a' : '#ffd24a', al: .8, add: 1 });
      if (r.t <= 0) { burst(r.x, r.y, 14, ['#3a2a2c', '#ff7a1a', '#6b3a34'], 260, 20); dust(r.x, r.y, 16, 220, 24); spark(r.x, r.y, 22, ['#ff7a1a', '#ffd84a'], 260, 20); wave(r.x, r.y, 120, '#ff8a3a', .4); r.boom = 1; toss(r.o); toss(r.w); toss(r.f); rocks.splice(i, 1); }
    }
  }
  // Tempo das reviravoltas: chuva em riscos, escuro, raios, neblina e luar. gale vai de 0 a 1.
  const NR = weak ? 260 : 520, rainG = new T3.BufferGeometry(), rain = new T3.LineSegments(rainG, new T3.LineBasicMaterial({ color: '#cfeaff', transparent: true, opacity: .5, depthWrite: false, fog: false })); rain.frustumCulled = false; rain.visible = false;
  { const p = new Float32Array(NR * 6); for (let i = 0; i < NR; i++) { p[i * 6] = Math.random() * 1000; p[i * 6 + 1] = Math.random() * 520; p[i * 6 + 2] = Math.random() * 1000; } rainG.setAttribute('position', new T3.BufferAttribute(p, 3)); }
  let gale = 0, bolt = 0, boltT = 3; const DIM = [{ fog: '#5f7f7a', sun: .45, sky: '#6f8290', far: .75 }, { fog: '#7fc4d8', sun: .85, sky: '#c8e4f0', far: .9 }, { fog: '#8a2a18', sun: .9, sky: '#ff8a6a', far: .8 }, { fog: '#e6eef6', sun: .7, sky: '#e4ecf4', far: .24 }, { fog: '#4a6ab0', sun: 1.35, sky: '#a8c0ff', far: 1 }, { fog: '#d89a50', sun: .7, sky: '#e8b070', far: .36 }, { fog: '#ffc0e4', sun: 1, sky: '#ffd8f0', far: .9 }, { fog: '#5a4aa0', sun: 1.1, sky: '#b8a8ff', far: .9 }].map(o => ({ ...o, fog: new T3.Color(o.fog), sky: new T3.Color(o.sky) }));
  function weather(G, dt, time, cer) {
    const on = S.live(G) && G.wt > 0 && !cer; gale += ((on ? G.wt <= S.CALM ? 1 : .35 : 0) - gale) * (1 - Math.exp(-dt * 1.6)); if (gale < .004) gale = 0; const D = DIM[G.mp], F = game.sc.fog; bolt = Math.max(0, bolt - dt * 3.2);
    F.near = 700 * (1 - gale) + 700 * D.far * gale; F.far = 2300 * (1 - gale) + 2300 * D.far * gale; F.color.lerp(D.fog, gale * .85); game.sun.intensity *= 1 + (D.sun - 1) * gale; game.sky.material.color.lerp(D.sky, gale); if (G.mp === 3) game.sky.material.color.multiplyScalar(1); game.amb.intensity = th.hemi[2] * (1 - (G.mp === 0 ? .25 : 0) * gale) + bolt * 2.2;
    Art.FX.uWind.value = calm ? 0 : (th.wind ?? 1) * (1 + (G.mp === 0 || G.mp === 3 || G.mp === 5 ? 1.6 : .4) * gale); level.shine = G.mp === 4 ? gale : 0; level.scale = 1 + .45 * (S.twist(G) === 1 ? 1 : 0);
    if (G.mp === 0 && on && G.wt <= S.CALM && !calm && (boltT -= dt) <= 0) { boltT = rnd(3, 7); bolt = 1; if (V0.bolt) V0.bolt(); }
    for (const w of level.waters) { w.k = (w.k || 1) + (level.scale - (w.k || 1)) * (1 - Math.exp(-dt * 1.2)); w.m.scale.setScalar(w.k); w.m.position.y = 3 + (w.k - 1) * 6; } for (const w of level.sea) w.position.z += ((S.twist(G) === 1 ? -S.TIDE : 0) - w.position.z) * (1 - Math.exp(-dt * 1.2));
    rain.visible = G.mp === 0 && gale > .1 && !calm; if (rain.visible) { const a = rainG.attributes.position.array, w = (v, c, n) => ((v - c + n / 2) % n + n) % n + c - n / 2; rain.material.opacity = .5 * gale; for (let i = 0; i < NR; i++) { const j = i * 6; let y = a[j + 1] - 900 * dt; if (y < 0) y += 520; const x = w(a[j] + 120 * dt, cam.position.x, 1000), z = w(a[j + 2], cam.position.z, 1000); a[j] = x; a[j + 1] = y; a[j + 2] = z; a[j + 3] = x - 4; a[j + 4] = y + 30; a[j + 5] = z; } rainG.attributes.position.needsUpdate = true; }
    mood2(G, dt);
    if (G.mp === 3 && gale > .2 && !calm) for (let i = often(70 * gale, dt); i--;) puff({ x: cam.position.x + rnd(-420, 420), y: cam.position.z + rnd(-420, 420), h: rnd(10, 260), vx: 340, vy: 60, vh: -30, l: rnd(.6, 1.1), s: [rnd(5, 11), 6], c: '#ffffff', al: .85 });
  }
  // Reviravoltas do Deserto, do Reino Doce e da Lua, em partículas.
  function mood2(G, dt) {
    if (gale < .2 || calm) return; const X = cam.position.x, Z = cam.position.z, a = S.windA(G);
    if (G.mp === 5) for (let i = often(110 * gale, dt); i--;) { const v = rnd(420, 620), q = rnd(-420, 420), l = rnd(.6, 1); puff({ x: X + q - Math.cos(a) * v * l * .5, y: Z + rnd(-420, 420) - Math.sin(a) * v * l * .5, h: rnd(6, 230), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: rnd(-20, 20), l, s: i % 5 ? [rnd(5, 10), 6] : [60, 130], c: i % 2 ? '#f4d08a' : '#d89a50', al: i % 5 ? .85 : .3 }); }
    if (G.mp === 6) for (let i = often(46 * gale, dt); i--;) puff({ x: X + rnd(-430, 430), y: Z + rnd(-430, 430), h: rnd(200, 330), vx: rnd(-10, 10), vy: rnd(-10, 10), vh: rnd(-210, -140), l: rnd(1.2, 1.7), s: [rnd(9, 16), 10], c: ['#ff4a7a', '#ffd21f', '#35b6ff', '#4fd06a', '#a873ff', '#ffffff'][Math.floor(Math.random() * 6)], al: 1 });
    if (G.mp === 7) for (let i = often(40 * gale, dt); i--;) puff({ x: X + rnd(-430, 430), y: Z + rnd(-430, 430), h: rnd(0, 60), vx: rnd(-8, 8), vy: rnd(-8, 8), vh: rnd(50, 120), l: rnd(1.4, 2.4), s: [rnd(8, 15), 3], c: i % 2 ? '#c8b8ff' : '#8affe8', al: .9, add: 1 });
  }
  const V0 = {}; // avisos para quem cuida do som
  dyn.add(rain, blobs, flies, food, foodL, beams, bits, puffs, sos, arrow);
  const PX = S.CX, PZ = S.CY + 40, podium = new T3.Group(); for (const c of ['#ffc21a', '#f0a010', '#8a7a66']) { const q = new T3.Mesh(new T3.BoxGeometry(1, 1, 1), new T3.MeshLambertMaterial({ color: c })); q.castShadow = q.receiveShadow = true; podium.add(q); } podium.visible = false; dyn.add(podium); let span = [0, 1], noteT = 0;
  const mark = flat(new T3.RingGeometry(24, 28, 28), '#ffd21f', .9); dyn.add(mark);
  let fx = []; const shots = new Map(), dropped = new Set();

  // Neve, brasas ou vaga-lumes em volta da câmera.
  const AIR = 240, air = new T3.Points(new T3.BufferGeometry(), new T3.PointsMaterial({ size: 12, map: soft, transparent: true, opacity: .95, depthWrite: false, fog: false })); air.frustumCulled = false; dyn.add(air);
  { const p = new Float32Array(AIR * 3); for (let i = 0; i < AIR; i++) { p[i * 3] = Math.random() * 1400; p[i * 3 + 1] = Math.random() * 480; p[i * 3 + 2] = Math.random() * 1400; } air.geometry.setAttribute('position', new T3.BufferAttribute(p, 3)); }
  function drift(dt, time) {
    air.visible = !!th.fall && !calm; if (!air.visible) return; const p = air.geometry.attributes.position, a = p.array, w = (v, c, n) => ((v - c + n / 2) % n + n) % n + c - n / 2;
    for (let i = 0; i < AIR; i++) { const j = i * 3; a[j] = w(a[j] + Math.sin(time + i) * 26 * dt, cam.position.x, 1400); a[j + 1] = ((a[j + 1] + (th.fall[1] + (th.fall[1] ? 0 : Math.cos(time * 1.3 + i) * 22)) * dt) % 480 + 480) % 480; a[j + 2] = w(a[j + 2] + Math.cos(time * .8 + i) * 26 * dt, cam.position.z, 1400); } p.needsUpdate = true;
  }

  function build(m, sd, mp) {
    th = Art.THEMES[mp]; day.fog.set(th.fog); day.sun.set(th.sun); day.amb.set(th.hemi[0]); game.amb.groundColor.set(th.hemi[1]); game.amb.intensity = th.hemi[2]; dayP = th.sp;
    game.sc.remove(game.sky); game.sky.geometry.dispose(); game.sky.material.dispose(); game.sky = sky(...th.sky, th.air); Art.FX.uRim.value.set(th.rimC || th.sun); Art.FX.uRimK.value = th.rimK ?? .5; Art.FX.uWind.value = calm ? 0 : th.wind ?? 1; shadeMat.color.set(th.sh || '#0a1c14'); game.sky.renderOrder = .5; game.sc.add(game.sky); if (th.fly) for (let i = 0; i < NF * 2; i++) flies.setColorAt(i, C.set(th.fly[(i >> 1) % th.fly.length])); flies.instanceColor.needsUpdate = true; for (const b of fly) b.x = null; if (th.fall) air.material.color.set(th.fall[0]);
    if (level) { game.sc.remove(level.g); level.g.traverse(o => { if (o.isMesh && !o.userData.keep) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); level.halo?.geometry.dispose(); level.tex.dispose(); level.mask.dispose(); if (level.turf) { level.turf.material.dispose(); turfs.splice(turfs.indexOf(level.turf), 1); } }
    map = m; seed = sd; const g = new T3.Group(), r = S.rng(sd + 5); level = { g, waters: [], trees: [], bushes: [], rocks: [], band: Art.band(mp) };
    level.band.g.position.set(m.band.x, 0, m.band.y); g.add(level.band.g); level.band.g.traverse(o => { if (o.isMesh) o.userData.keep = 1; }); level.ink = ink(level.band.g); { const t = new T3.Sprite(); setText(t, Music.SONGS[mp].name, '#ffd21f', 21); t.position.set(m.band.x, 166, m.band.y - 52); g.add(t); level.band.sign = t; }
    const tex = new T3.CanvasTexture(Art.ground(m, th)); tex.colorSpace = T3.SRGBColorSpace; tex.anisotropy = 8; level.tex = tex;
    const gr = new T3.Mesh(new T3.PlaneGeometry(S.W, S.H), floorMat({ map: tex, mask: level.mask = maskTex(tex.image.mask) }, th)); gr.rotation.x = -Math.PI / 2; gr.position.set(S.CX, 0, S.CY); gr.receiveShadow = true;
    const out = new T3.Mesh(new T3.PlaneGeometry(9000, 9000), floorMat({ color: th.out }, th)); out.rotation.x = -Math.PI / 2; out.position.set(S.CX, -2, S.CY); gr.renderOrder = .1; out.renderOrder = .3; g.add(gr, out); if (th.shore) { const q = new T3.Mesh(new T3.CircleGeometry(1, 64), new T3.MeshLambertMaterial({ color: th.shore })); q.rotation.x = -Math.PI / 2; q.position.set(S.CX, -1, S.CY); q.scale.set(3000, 2250, 1); q.renderOrder = .2; g.add(q); }
    if (th.turf) { level.turf = turf(tex, level.mask, [0, 0, S.W, S.H], th.turf); g.add(level.turf); }
    level.water = waterMat(th);
    for (const p of m.ponds) { const w = new T3.Mesh(new T3.CircleGeometry(p.r, 40), level.water); w.rotation.x = -Math.PI / 2; w.position.set(p.x, 3, p.y); w.receiveShadow = true; g.add(w); level.waters.push({ m: w }); const P = []; for (let i = 0; i < (th.lily ? 9 : th.lava || th.float ? 8 : 0); i++) { const a = r() * TAU, d = p.r * (.25 + r() * .6), s = 11 + r() * 9; P.push([Art.cyl, th.lava ? '#3a2024' : th.float ? th.float[i % 2] : i % 2 ? '#4cbf5a' : '#2f9a48', Art.at(Math.cos(a) * d, 4, Math.sin(a) * d, s, 1.4, s)]); if (th.lily && i % 3 === 0) P.push([Art.ball, '#ff9ad0', Art.at(Math.cos(a) * d, 8, Math.sin(a) * d, 5, 4, 5)]); } if (!P.length) continue; const l = Art.mesh(Art.merge(P)); l.position.set(p.x, 0, p.y); g.add(l); }
    // Riachos (e o mar): uma fita que segue a linha; a borda dela vira margem com espuma. Pontes, píeres e ilhotas por cima.
    const ribbon = (o, k) => { const n = o.p.length, P = [], U = [], I = [], shut = hyp(o.p[0][0] - o.p[n - 1][0], o.p[0][1] - o.p[n - 1][1]) < 3; o.p.forEach(([x, y], i) => { const a = o.p[i ? i - 1 : shut ? n - 2 : 0], b = o.p[i < n - 1 ? i + 1 : shut ? 1 : i], dx = b[0] - a[0], dy = b[1] - a[1], l = hyp(dx, dy) || 1; for (const s of [-1, 1]) { P.push(x - dy / l * s * o.r * k, 0, y + dx / l * s * o.r * k); U.push(.5, (s + 1) / 2); } if (i) { const j = i * 2; I.push(j - 2, j - 1, j, j - 1, j + 1, j); } }); const q = new T3.BufferGeometry(); q.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); q.setAttribute('normal', new T3.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); q.setIndex(I); return q; };
    level.sea = []; const bank = floorMat({ color: th.rim[1], side: T3.DoubleSide }, th, 1), wetM = level.water;
    m.rivers.forEach((o, i) => { const w = new T3.Mesh(ribbon(o, 1), wetM); w.position.y = 3 + i * .35; w.receiveShadow = true; w.frustumCulled = false; g.add(w); if (o.sea) level.sea.push(w); else { const q = new T3.Mesh(ribbon(o, 1.12), bank); q.position.y = -1.2; g.add(q); } });
    for (const b of m.bridges) { const q = Art.mesh(Art.bridge(mp, b.l, b.w), Art.MAT.real); q.position.set(b.x, 0, b.y); q.rotation.y = -b.a; q.receiveShadow = true; g.add(q); }
    for (const o of m.isles) { const q = Art.mesh(Art.isle(o.r, mp), Art.MAT.real, 0); q.position.set(o.x, 0, o.y); q.receiveShadow = true; g.add(q); }
    const put = (geo, o, mat) => { const q = Art.mesh(geo, mat); q.position.set(o.x, 0, o.y); q.receiveShadow = true; g.add(q); return q; };
    m.trees.forEach((o, i) => level.trees.push({ o, sh: 0, k: Art.perch(mp, i, o.v), r: th.tree[i % 5 < 3 ? 0 : 1][1], m: put(Art.pick(th, i, o.v, o.r), o, Art.MAT.leaf) }));
    m.rocks.forEach(o => level.rocks.push({ o, m: put(o.big ? Art.landmark(mp) : o.wall != null && mp !== 7 ? Art.wall(mp, o.v, o.r, o.wall) : Art.rock(o.v, o.r, th.rock), o, Art.MAT.real) })); level.rocks.forEach(t => { if (t.o.big) { t.r = 74; t.m.rotation.y = -Math.atan2(S.CY - t.o.y, S.CX - t.o.x); } else if (t.o.wall != null) t.r = t.o.r * 1.3; }); m.bushes.forEach(o => level.bushes.push({ o, m: put(th.bush(o.v, o.r), o, Art.MAT.leaf) }));
    const inst = (geo, n, place, mat = Art.MAT.solid, sh = false) => { const q = new T3.InstancedMesh(geo, mat, n); q.castShadow = sh; q.frustumCulled = false; for (let i = 0; i < n; i++) { place(O, i, q); O.updateMatrix(); q.setMatrixAt(i, O.matrix); } g.add(q); return q; };
    const free = () => { for (let k = 0; k < 9; k++) { const x = r() * S.W, y = r() * S.H; if (hyp(x - S.CX, y - S.CY) > 205 && !m.ponds.some(p => hyp(p.x - x, p.y - y) < p.r * 1.2) && !S.inRiver(m, x, y, 10)) return [x, y]; } return [-60, -60]; };
    const small = (lo, hi) => o => { const [x, y] = free(); o.position.set(x, 0, y); o.rotation.set(0, r() * TAU, 0); o.scale.setScalar(lo + r() * hi); };
    // Plantinhas em blocos: os que estão fora da tela ou longe demais não são desenhados.
    level.bits = []; const sown = (geo, n, place, tint) => { const B = Array.from({ length: 12 }, () => []); for (let i = 0; i < n; i++) { place(O); O.updateMatrix(); if (O.position.x < 0) continue; B[clamp(Math.floor(O.position.x / S.W * 4), 0, 3) + clamp(Math.floor(O.position.z / S.H * 3), 0, 2) * 4].push([O.matrix.clone(), tint && tint(i)]); } for (const l of B) { if (!l.length) continue; const q = new T3.InstancedMesh(geo, Art.MAT.grass, l.length); l.forEach(([m, c], i) => { q.setMatrixAt(i, m); if (c) q.setColorAt(i, C.set(c)); }); q.computeBoundingSphere(); q.userData.keep = 1; g.add(q); level.bits.push(q); } };
    sown(Art.tuftOf(...th.tuft), Math.round((weak ? 1050 : 2200) * th.tuft[2]), small(.7, .8));
    sown(Art.flower, weak ? 280 : 400, small(.5, .45), i => th.flowers[i % 4]);
    // Muralha de árvores em volta do mapa.
    const edge = (o, i, d) => { const u = r() * 2 * (S.W + S.H + 4 * d); let x, y; if (u < S.W + 2 * d) { x = u - d; y = -d; } else if (u < 2 * (S.W + 2 * d)) { x = u - S.W - 3 * d; y = S.H + d; } else if (u < 2 * (S.W + 2 * d) + S.H + 2 * d) { x = -d; y = u - 2 * (S.W + 2 * d) - d; } else { x = S.W + d; y = u - 2 * (S.W + 2 * d) - S.H - 3 * d; } o.position.set(x + r() * 60 - 30, 0, y + r() * 60 - 30); o.rotation.set(0, r() * TAU, 0); o.gone = S.inRiver(m, o.position.x, o.position.z, 40); };
    // Dividida em setores: só o pedaço que aparece na câmera é desenhado.
    const ringOf = (geo, n, place) => { const B = Array.from({ length: 10 }, () => []); for (let i = 0; i < n; i++) { place(O, i); if (O.gone) continue; O.updateMatrix(); B[Math.floor((Math.atan2((O.position.z - S.CY) * 1.4, O.position.x - S.CX) / TAU + .5) * 9.999)].push(O.matrix.clone()); } for (const l of B) { if (!l.length) continue; const q = new T3.InstancedMesh(geo, Art.MAT.leaf, l.length); l.forEach((m, i) => q.setMatrixAt(i, m)); q.computeBoundingSphere(); g.add(q); level.ring.push(q); } }; level.ring = [];
    for (let k = 0; k < 3; k++) { ringOf(Art.low(() => Art.pick(th, 0, .2 + k * .3, 24)), 46, (o, i) => { edge(o, i, 120 + (i % 3) * 110); o.scale.setScalar(1 + r() * .6); }); ringOf(Art.low(() => Art.pick(th, 4, .1 + k * .4, 30)), 46, (o, i) => { edge(o, i, 140 + (i % 3) * 120); o.scale.setScalar(1.1 + r() * .7); }); }
    for (const v of [.3, .8]) ringOf(Art.low(() => th.bush(v, 62)), 115, (o, i) => { edge(o, i, 45 + (i % 3) * 45); o.scale.setScalar(.9 + r() * .8); });
    // Sombra de contato debaixo de tudo o que fica parado, e luz no chão em volta de lava, tochas e cogumelos.
    const spots = [...m.trees.map((o, i) => [o.x, o.y, o.r * (th.torch && i % 5 < 3 ? 2.3 : 2.7)]), ...m.rocks.map(o => [o.x, o.y, o.r * 1.75]), ...m.bushes.map(o => [o.x, o.y, o.r * 1.35]), [m.band.x, m.band.y, m.band.r * 1.4]];
    const pool = (l, mat, y) => { const q = inst(spot, l.length, (o, i, q) => { o.position.set(l[i][0], y, l[i][1]); o.rotation.set(0, 0, 0); o.scale.set(l[i][2], 1, l[i][2]); if (l[i][3]) q.setColorAt(i, C.set(l[i][3])); }, mat); q.userData.keep = 1; q.renderOrder = 1; return q; }; pool(spots, shadeMat, 1.2);
    const lamps = [...(th.lava ? m.ponds.map(p => [p.x, p.y, p.r * 2.1, '#ff5a14']) : []), ...(th.torch ? m.trees.map((o, i) => i % 5 < 3 ? [o.x, o.y, 170, '#ff9a3a'] : [o.x, o.y, 150, o.v < .5 ? '#2fe0c8' : '#b46aff']) : []), ...(th.glow ? [...m.trees.map((o, i) => [o.x, o.y, 140, i % 5 < 3 ? th.glow[o.v < .5 ? 0 : 1] : o.v < .5 ? '#ff8ad8' : '#4affb0']), ...m.ponds.map(p => [p.x, p.y, p.r * 1.7, '#8a3ae0'])] : [])];
    if (lamps.length) level.lamp = pool(lamps, new T3.MeshBasicMaterial({ map: soft, transparent: true, opacity: .5, depthWrite: false, blending: T3.AdditiveBlending, fog: false }), 2.2);
    if (th.torch) { const F = m.trees.filter((_, i) => i % 5 < 3), b = new T3.BufferGeometry(); b.setAttribute('position', new T3.Float32BufferAttribute(F.flatMap(o => [o.x, Art.pillarH(o.v) + 18, o.y]), 3)); level.halo = new T3.Points(b, new T3.PointsMaterial({ map: soft, color: '#ff8a2a', size: 150, transparent: true, opacity: .55, depthWrite: false, blending: T3.AdditiveBlending, fog: false })); g.add(level.halo); }
    if (th.torch) { const T = m.trees.filter((_, i) => i % 5 < 3); for (const [c, s, y] of [['#ff7a1a', 11, 18], ['#ffe27a', 13, 9]]) (level.fire = level.fire || []).push([T, inst(s === 11 ? new T3.ConeGeometry(1, 2.2, 7) : new T3.SphereGeometry(1, 9, 7), T.length, (o, i) => { o.position.set(T[i].x, Art.pillarH(T[i].v) + y, T[i].y); o.rotation.set(0, 0, 0); o.scale.set(s, s === 11 ? 17 : 9, s); }, Art.patch(new T3.MeshBasicMaterial({ color: c }), 'comila-fire', { vh: 'uniform float uT;\n', v: 'float s0 = instanceMatrix[3].x + instanceMatrix[3].z, u0 = position.y + 1.1; transformed.y += u0 * (.16 * sin(uT * 12. + s0) + .08 * sin(uT * 19. + s0)); transformed.x += sin(uT * 8. + s0 + u0 * 2.) * .13 * u0; transformed.z += cos(uT * 7. + s0 + u0 * 2.) * .1 * u0;' }))]); }
    if (th.peak === 1) { const cy = (a, b, h) => new T3.CylinderGeometry(a, b, h, 22, 1, true), edge = t => 170 + 730 * Math.pow(1 - t, 1.5), P = []; // vulcão: encosta curva, cratera acesa e rios de lava
      for (let k = 0; k < 6; k++) P.push([cy(edge((k + 1) / 6), edge(k / 6), 141), ['#2c161b', '#341a1e', '#3e1f21', '#4a2524', '#5a2c26', '#703626'][k], Art.at(0, 70 + k * 140, 0)]);
      P.push([new T3.CircleGeometry(168, 22), '#ffb52e', Art.at(0, 834, 0, 1, 1, 1, -Math.PI / 2)], [cy(150, 172, 26), '#ff7a1a', Art.at(0, 846, 0)]);
      for (const [a, len, w] of [[1.3, .62, 30], [1.75, .9, 40], [2.15, .5, 24], [.85, .75, 26]]) for (let k = 0; k < 14; k++) { const t = 1 - k / 13 * len, b = a + Math.sin(k * .9 + a * 5) * .07, R = edge(t) + 8, s = w * (1 - k / 20); P.push([Art.ball, k < 5 ? '#ffc23a' : k < 9 ? '#ff8a1e' : '#f0560f', Art.at(Math.cos(b) * R, t * 838, Math.sin(b) * R, s, 48, s)]); }
      const q = Art.mesh(Art.merge(P), new T3.MeshBasicMaterial({ vertexColors: true, fog: false }), 0), lume = new T3.Sprite(new T3.SpriteMaterial({ map: soft, color: '#ff6a1a', transparent: true, opacity: .75, depthWrite: false, blending: T3.AdditiveBlending, fog: false })); lume.scale.set(1500, 900, 1); lume.position.y = 960; q.add(lume); q.position.set(S.CX + 500, -40, S.CY - 2550); g.add(q); }
    if (th.mark === 'pyr') for (const [a, d, s] of [[-1.15, 2550, 1300], [-1.8, 2650, 1500], [.35, 2800, 1300], [2.8, 2800, 1400]]) { // pirâmides em degraus
      const P = []; for (let k = 0; k < 9; k++) P.push([Art.box, k === 8 ? '#ffe28a' : ['#c98a4c', '#d2965a', '#d69c60', '#dca468', '#e0aa6e', '#e4b076', '#e8b67c', '#ecbc84'][k], Art.at(0, (k + .5) * .078, 0, 1 - k * .108, .08, 1 - k * .108)]); const q = Art.mesh(Art.merge(P), new T3.MeshBasicMaterial({ vertexColors: true, fog: false }), 0); q.userData.pyr = 1; q.scale.set(s, s * 1.35, s); q.position.set(S.CX + Math.cos(a) * d, -40, S.CY + Math.sin(a) * d); q.rotation.y = a * 3; g.add(q); }
    if (th.mark === 'earth') { // a Terra no céu
      const P = [[new T3.SphereGeometry(1, 32, 22), '#2f7fe0', Art.at(0, 0, 0, 1)]], N = (la, lo, w, h, c) => P.push([Art.ball, c, Art.at(Math.cos(la) * Math.sin(lo) * .9, Math.sin(la) * .9, Math.cos(la) * Math.cos(lo) * .9, w, h, .16, -la, lo, 0)]);
      for (const [la, lo, w, h] of [[.45, -.5, .3, .3], [.1, -.35, .18, .2], [-.4, -.2, .24, .36], [.5, .55, .4, .26], [.05, .6, .26, .36], [-.55, .95, .2, .14]]) N(la, lo, w, h, '#4fb85a'); for (const [la, lo, w] of [[.75, .1, .4], [.2, .1, .34], [-.2, .45, .36], [-.75, .1, .42], [-.1, -.8, .3]]) N(la, lo, w, .07, '#ffffff');
      const q = Art.mesh(Art.merge(P), new T3.MeshBasicMaterial({ vertexColors: true, fog: false }), 0), l = new T3.Sprite(new T3.SpriteMaterial({ map: soft, color: '#6ab0ff', transparent: true, opacity: .6, depthWrite: false, blending: T3.AdditiveBlending, fog: false })); q.scale.setScalar(300); l.scale.set(4, 4, 1); q.add(l); q.position.set(S.CX + 500, 900, S.CY - 2350); q.rotation.set(.25, -.2, .3); g.add(q); }
    if (th.hill) inst(Art.merge(th.peak ? [[Art.cone, th.hill, Art.at(0, .6, 0, 1.1, 1.6, 1.1)], ...(th.peak === 2 ? [[Art.cone, '#ffffff', Art.at(0, 1.12, 0, .44, .62, .44)]] : [])] : [[Art.ball, th.hill, Art.at(0, 0, 0, 1)]], 0), 26, (o, i) => { const a = i / 26 * TAU, d = 2300 + (i % 2) * 260; o.position.set(S.CX + Math.cos(a) * d * 1.15, -60, S.CY + Math.sin(a) * d); o.rotation.set(0, 0, 0); o.scale.set(330, 300 + (i * 53 % 190), 330); });
    game.sc.add(g);
  }

  // Altura do alto da árvore que está em (x, y), ou 0 se ali não há árvore.
  const topAt = (x, y) => { const t = level && level.trees.find(t => t.o.x === x && t.o.y === y); return t ? t.k.y : 0; };
  function rattle(x, y) { const t = level && level.trees.find(t => t.o.x === x && t.o.y === y); if (!t) return; t.sh = .7; const lv = th.lava ? ['#ff8a2a', '#6b3a34'] : th.ice ? ['#ffffff', '#8cc4c4'] : ['#3aa84a', '#6cc651', '#ffd84a']; burst(x, y, 26, lv, 170, t.k.y); dust(x, y, 14, 150); }
  function burst(x, y, n, cols, sp = 160, h = 30) { if (calm) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (.4 + Math.random()); fx.push({ x, y, h, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: 90 + Math.random() * 150, l: .75, c: cols[i % cols.length], r: 3 + Math.random() * 4 }); } if (fx.length > 300) fx.splice(0, fx.length - 300).forEach(kill); }
  const kill = p => { if (p.o) dyn.remove(p.o); };
  function word(x, y, t, c = '#fff', h = 90) { const o = new T3.Sprite(); setText(o, t, c, 26); o.renderOrder = 5; dyn.add(o); fx.push({ x, y, h, vx: 0, vy: 0, vh: 45, l: 1.1, o, t: 1 }); }
  function ring(x, y) { const o = new T3.Mesh(new T3.SphereGeometry(1, 20, 14), new T3.MeshBasicMaterial({ color: '#ffb02e', transparent: true, opacity: .6, depthWrite: false })); dyn.add(o); fx.push({ x, y, h: 20, vx: 0, vy: 0, vh: 0, l: .35, o, ring: 1 }); }
  function reset() { fx.forEach(kill); fx = []; for (const a of actors.values()) shed(a); actors.clear(); for (const w of waves) toss(w.o); for (const r of rocks) { toss(r.o); toss(r.w); toss(r.f); } waves.length = rocks.length = 0; gale = 0; for (const o of shots.values()) dyn.remove(o); shots.clear(); dropped.clear(); for (const c of cages.values()) dyn.remove(c.g, c.halo); cages.clear(); pq.length = 0; mood = 0; }
  const shed = a => { dyn.remove(a.g, a.tag, a.pie, a.pay); if (a.eye) dyn.remove(a.eye); if (a.say) dyn.remove(a.say); };
  const eyeMat = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.lineWidth = 7; x.strokeStyle = '#2b1408'; x.fillStyle = '#ff5a3a'; x.beginPath(); x.moveTo(32, 58); x.lineTo(8, 14); x.lineTo(56, 14); x.closePath(); x.lineJoin = 'round'; x.stroke(); x.fill(); return new T3.SpriteMaterial({ map: new T3.CanvasTexture(c), depthTest: false, transparent: true, fog: false, opacity: .95 }); })();
  const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

  // q: { G, id, dt, time, seen(p, m), name(id), aim: {a, lock} | null, shake }
  function draw(q) {
    const { G, dt, time } = q; Art.FX.uT.value = time; if (puffs.parent !== dyn) { pq.length = 0; dyn.add(puffs); } if (seed !== G.sd || map !== G.map) build(G.map, G.sd, G.mp);
    const m = G.pl.find(p => p.id === q.id), gor = S.gorilla(G), hunting = G.ph === 'hunt' || (G.ph === 'end' && G.ea.every(Boolean)), cer = q.podium;
    mood += ((hunting && !cer ? 1 : 0) - mood) * (1 - Math.exp(-dt * 1.4)); game.sc.fog.color.copy(day.fog).lerp(hunt.fog, mood); game.sun.intensity = dayP; game.sun.color.copy(day.sun).lerp(hunt.sun, mood); game.sky.material.color.copy(day.sky).lerp(hunt.sky, mood); game.amb.color.copy(day.amb).lerp(hunt.amb, mood); weather(G, dt, time, cer);
    const live = new Set();
    for (const p of G.pl) {
      const g = p === gor; live.add(p.id); let a = actors.get(p.id);
      if (!a || a.kind !== (g ? 'g' : 'm') || (!g && a.c !== p.c) || a.sk !== (g ? p.j : p.k)) { if (a) shed(a); a = g ? Art.gorilla(p.j) : Art.monkey(p.c, p.k); a.tag = new T3.Sprite(); a.pay = new T3.Sprite(); a.pay.renderOrder = 6; a.pay.visible = false; a.pie = new T3.Sprite(rings[0]); a.pie.scale.setScalar(20); a.pie.renderOrder = 6; a.x = p.x; a.y = p.y; a.h = Math.atan2(p.y - S.CY, p.x - S.CX); a.sa = p.atk; a.sw = a.hop = a.v = a.hurt = 0; a.ink = ink(a.g); actors.set(p.id, a); dyn.add(a.g, a.tag, a.pie, a.pay); }
      const px = a.x, py = a.y; if (hyp(p.x - a.x, p.y - a.y) > 260) { a.x = p.x; a.y = p.y; }
      const k = p === m ? 1 : 1 - Math.exp(-dt * 14); a.x += (p.x - a.x) * k; a.y += (p.y - a.y) * k;
      const d = hyp(a.x - px, a.y - py), v = dt > 0 && d < 200 ? d / dt : 0; a.v += (v - a.v) * .35;
      if (p.mv && d > .4 && d < 200) a.h = turn(a.h, Math.atan2(a.y - py, a.x - px), 1 - Math.exp(-dt * 12));
      if (p.atk !== a.sa) { a.sa = p.atk; a.sw = 1; let t = null, bd = 1e9; for (const o of g ? S.monkeys(G) : [gor]) if (o) { const e = hyp(o.x - p.x, o.y - p.y); if (e < bd) { bd = e; t = o; } } if (p === m && q.face != null) a.h = q.face; else if (t) a.h = Math.atan2(t.y - p.y, t.x - p.x); }
      a.sw = Math.max(0, a.sw - dt * 3); a.hurt = Math.max(0, a.hurt - dt); a.hop = Math.max(0, Math.min(1, a.hop + (a.v > (g ? 330 : 340) ? dt * 9 : -dt * 5)));
      const vis = (!m || q.seen(p, m)) && !(p.inv > 0 && !p.cg && Math.sin(time * 22) > .3), up = S.lift(G.map, a.x, a.y), wet = up || (S.wade(G, a.x, a.y) ? th.ice ? 0 : -9 : 0); a.wet = (a.wet || 0) + (wet - (a.wet || 0)) * (1 - Math.exp(-dt * 16));
      const tr = !g && p.tr && level.trees[p.tr - 1]; let zt = 0;
      if (tr) { // no tronco: sobe, encosta e olha para a árvore
        const K = tr.k, q = Math.atan2(p.y - tr.o.y, p.x - tr.o.x), u = p.z, tx = Math.cos(q), ty = Math.sin(q), D = (tr.o.r + 16) * (1 - Math.min(1, u * 3)) + (K.o < tr.o.r ? K.o + (tr.o.r * .8 - K.o) * (1 - u) + 4 : K.o) * Math.min(1, u * 3); zt = u * K.H;
        a.lx = tr.o.x + tx * D + K.b(u * K.H / (K.y + 20)) - p.x; a.ly = tr.o.y + ty * D - p.y; a.h = turn(a.h, q + Math.PI, 1 - Math.exp(-dt * 14));
      } else a.lx = a.ly = 0;
      a.ox = (a.ox || 0) + (a.lx - (a.ox || 0)) * (1 - Math.exp(-dt * 16)); a.oy = (a.oy || 0) + (a.ly - (a.oy || 0)) * (1 - Math.exp(-dt * 16));
      if (tr) { a.z = (a.z || 0) + (zt - (a.z || 0)) * (1 - Math.exp(-dt * 16)); a.fall = 0; } else if (a.z > 0) { a.fall = (a.fall || 0) + 1100 * dt; a.z = Math.max(0, a.z - a.fall * dt); if (!a.z && !cer) dust(a.x, a.y, 8, 90, 12); } else a.z = 0;
      const X = a.x + a.ox, Y = a.y + a.oy;
      a.g.visible = vis; a.g.position.set(X, a.wet + a.z + (p.cg ? 5 : 0), Y); a.g.rotation.y = -a.h; const jump = Math.sin(a.hop * Math.PI / 2), won = G.ph === 'end' && (g === (G.win === 'g'));
      Art.pose(a, { t: time + (p.c || 0), mv: p.mv && !p.cg && G.ph !== 'end', swing: a.sw, hold: hunting && !p.cg ? p.w : -1, sad: p.cg || (G.ph === 'end' && !won), weep: cer && !won, hop: jump, stun: g && ((p.st > 0 && !cer) || G.ph === 'hide' || (G.ph === 'end' && !won && !cer)), hurt: a.hurt > 0, rage: g && G.ph === 'end' && won, cheer: !g && won, fest: p.fs, climb: !!tr });
      a.tag.visible = vis && (!m || q.seen(p, m)); setText(a.tag, p === m ? 'Você' : q.name(p.id), g ? '#ff9a7a' : p === m ? '#ffd21f' : '#fff', 17); a.tag.position.set(X, a.z + (g ? 152 + (p.j ? 14 : 0) : 84 + TALL[p.k || 0]) + jump * (g ? 6 : 30) + (p.cg ? 52 - TALL[p.k || 0] : 0), Y);
      a.pie.visible = p.ep > 0 && vis; if (p.ep > 0) { a.pie.material = rings[Math.round(clamp(p.ep, 0, 1) * 16)]; a.pie.position.set(X, a.z + (p.cg ? 162 : 104), Y); }
      // Efeitos em curso: camuflagem deixa transparente para os amigos, casca vira uma bolha em volta, faro e rugido marcam o alvo.
      const fx = cer ? 0 : p.fx || 0, veil = fx === 2 ? 1 : 0; if (a.veil !== veil) { a.veil = veil; a.b.traverse(o => { if (o.isMesh && !o.userData.ink) o.material = veil ? Art.MAT.veil : Art.MAT.solid; }); a.ink.off = veil; }
      if (fx === 3 && !a.shell) { a.shell = new T3.Mesh(new T3.SphereGeometry(g ? 62 : 38, 18, 12), new T3.MeshBasicMaterial({ color: '#ffb02e', transparent: true, opacity: .3, depthWrite: false })); a.shell.position.y = g ? 60 : 34; a.g.add(a.shell); } if (a.shell) { a.shell.visible = fx === 3; a.shell.scale.setScalar(1 + Math.sin(time * 5) * .04); }
      const spy = q.spot && q.spot(p); if (spy && !a.eye) { a.eye = new T3.Sprite(eyeMat); a.eye.scale.setScalar(34); a.eye.renderOrder = 7; a.tag.userData.eye = a.eye; dyn.add(a.eye); } if (a.eye) { a.eye.visible = !!spy; a.eye.position.set(X, 62 + a.z + Math.sin(time * 6) * 4, Y); }
      const say = q.call && q.call(p); if (say && !a.say) { a.say = new T3.Sprite(); a.say.renderOrder = 8; dyn.add(a.say); } if (a.say) { a.say.visible = !!say && (vis || !!spy); if (say) { setText(a.say, say, '#ffffff', 24); a.say.position.set(X, a.tag.position.y + 26, Y); } }
      if (!calm && a.g.visible) { if (fx === 1 && p.mv) for (let i = often(30, dt); i--;) puff({ x: X + rnd(-16, 16), y: Y + rnd(-16, 16), h: rnd(6, g ? 90 : 50), vx: 0, vy: 0, vh: 6, l: .45, s: [16, 3], c: i % 2 ? '#8ae8ff' : '#ffffff', al: .9, add: 1 });
        if (fx === 2) for (let i = often(8, dt); i--;) puff({ x: X + rnd(-20, 20), y: Y + rnd(-20, 20), h: rnd(10, 60), vx: rnd(-12, 12), vy: rnd(-12, 12), vh: -14, l: .8, s: [12, 6], c: i % 2 ? '#7ddc5a' : '#3f9f3a', al: .9 });
        if (fx === 6) for (let i = often(46, dt); i--;) puff({ x: X + rnd(-34, 34), y: Y + rnd(-34, 34), h: rnd(10, 120), vx: 0, vy: 0, vh: rnd(80, 170), l: rnd(.4, .8), s: [30, 4], c: i % 2 ? '#ff3a1a' : '#ffb02e', al: .9, add: 1 }); }
      if (!cer && a.z < 4) trail(a, p, g, dt, hunting && G.ph === 'hunt');
    }
    nb = 0; for (const a of actors.values()) { inkOn(a.ink, a.g.visible && hyp(a.x - cam.position.x, a.y - cam.position.z) < (grade === 1 ? 420 : weak ? 560 : 900)); if (a.g.visible && !cer) blobAt(a.x + a.ox, a.y + a.oy, (a.kind === 'g' ? 56 : 30) * Math.max(.45, 1 - (a.z || 0) / 160)); }
    for (const [id, a] of actors) if (!live.has(id)) { shed(a); actors.delete(id); }
    const me = m && actors.get(m.id), f = me || (gor && actors.get(gor.id)) || { x: S.CX, y: S.CY };

    // Pódio: vencedores à direita festejando, o resto à esquerda chorando.
    if (cer) {
      const out = [], right = [], byCoins = (a, b) => b.$ - a.$; for (const p of [...G.pl].sort(byCoins)) ((p === gor) === (G.win === 'g') ? right : out).push(p);
      const lay = (list, s, y0) => { // Do centro para fora, em até duas fileiras.
        const big = list[0] === gor, front = list.length > 5 ? Math.ceil(list.length / 2) : list.length, w = big ? 120 : front * 64;
        list.forEach((p, i) => { const a = actors.get(p.id), back = i >= front, n = back ? list.length - front : front, k = back ? i - front : i, c = Math.ceil(k / 2) * (k % 2 ? 1 : -1) + (n % 2 ? 0 : .5) ; if (!a) return;
          const x = PX + s * (58 + w / 2) + c * 64, z = PZ - (back ? 58 : 0), y = y0 + (back ? 44 : 0); a.g.position.set(x, y, z); a.g.visible = true; a.g.rotation.y = -(Math.PI / 2 + s * .22); a.g.scale.setScalar(big && s < 0 ? .85 : 1);
          a.tag.visible = true; a.tag.position.set(x, y + (p === gor ? s > 0 ? 176 : 142 : 86 + TALL[p.k || 0] + (s > 0 ? 6 : 0)), z); a.pie.visible = false; a.pay.visible = true; setText(a.pay, '+' + p.$, '#ffd21f', 19); a.tag.scale.multiplyScalar(1.2); if (s > 0 && p.fs === 7 && !big) a.tag.position.y += a.b.position.y; a.tag.userData.k = ''; a.pay.position.set(x, y + 9, z + 26);
          if (s > 0) gala(a, p.fs, x, y, z, big ? 1.9 : 1, dt, time + (p.c || 0), 0, 1);
          if (!calm && Math.random() < dt * (s > 0 ? 1.6 : 3)) { if (s > 0) burst(x, z - 10, 3, ['#ffd21f', '#ff5a36', '#35b6ff', '#ff7ac0', '#6cc651'], 70, y + 120); else fx.push({ x: x + (Math.random() - .5) * 16, y: z + (p === gor ? 38 : 20), h: y + (p === gor ? 90 : 46), vx: (Math.random() - .5) * 40, vy: 22, vh: 40, l: .8, c: '#5ac8ff', r: p === gor ? 4 : 2.6 }); } });
        return [w, list.length > front];
      };
      const [wr, br] = lay(right, 1, 20), [wl, bl] = lay(out, -1, 0), st = (o, x, y, z, w, h, d) => { o.visible = w > 0; o.position.set(x, y + h / 2, z); o.scale.set(w || 1, h, d); };
      podium.visible = true; st(podium.children[0], PX + 58 + wr / 2, 0, PZ + 4, wr + 24, 20, 62); st(podium.children[1], PX + 58 + wr / 2, 0, PZ - 58, br ? wr + 24 : 0, 64, 60); st(podium.children[2], PX - 58 - wl / 2, 0, PZ - 58, bl ? wl + 14 : 0, 44, 58);
      if (!calm) for (let i = often(14, dt); i--;) puff({ x: PX + 40 + rnd(0, wr + 40), y: PZ + rnd(-60, 40), h: rnd(10, 60), vx: rnd(-8, 8), vy: 0, vh: rnd(40, 100), l: rnd(.8, 1.5), s: [16, 3], c: i % 2 ? '#ffe14a' : '#ffffff', al: 1, add: 1 });
      span = [PX - 58 - wl - 26, PX + 58 + wr + 30];
    } else podium.visible = false;

    // Bananas e feixes que mostram as últimas
    let n = 0, b = 0; nf = nl = 0; FR.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); food.visible = foodL.visible = beams.visible = !cer; const left = G.bn - G.ea.filter(Boolean).length;
    G.map.food.forEach((o, i) => { if (i >= G.bn || G.ea[i]) return;
      if (S.fell(G, o)) { const T = G.map.trees[o.t - 1]; for (let j = 0; j < 3; j++) { const q = j / 3 * TAU + i; O.position.set(o.x + Math.cos(q) * (T.r + 30), 11, o.y + Math.sin(q) * (T.r + 30)); O.rotation.set(0, q, .2); O.scale.setScalar(1.1); O.updateMatrix(); addFood(); } return; } // o temporal derrubou
      if (o.t) { // três cachos em volta da copa, para ver de qualquer lado; valem uma banana
        const T = level.trees[o.t - 1], K = T.k; for (let j = 0; j < 3; j++) { const q = j / 3 * TAU + i + Math.sin(time * 1.4 + i) * .06; O.position.set(o.x + K.b(1) + Math.cos(q) * K.d, K.y + Math.sin(time * 2 + i + j) * 3, o.y + Math.sin(q) * K.d); O.rotation.set(0, q, 0); O.scale.setScalar(1.35); O.updateMatrix(); if (hyp(O.position.x - cam.position.x, O.position.z - cam.position.z) > 125) addFood(); }
        if (left <= 10 && b < 12) { O.position.set(o.x, 250, o.y); O.rotation.set(0, 0, 0); O.scale.setScalar(1); O.updateMatrix(); beams.setMatrixAt(b++, O.matrix); } return;
      }
      O.position.set(o.x, 22 + S.lift(G.map, o.x, o.y) + Math.sin(time * 2.6 + i) * 4, o.y); O.rotation.set(0, time * 1.2 + i, 0); O.scale.setScalar(1.15); O.updateMatrix(); addFood(); if (hyp(o.x - cam.position.x, o.y - cam.position.z) < 1100) blobAt(o.x, o.y, 27); if (left <= 10) { O.position.y = 210; O.scale.setScalar(1); O.updateMatrix(); beams.setMatrixAt(b++, O.matrix); } });
    blobs.count = nb; blobs.visible = !cer; blobs.instanceMatrix.needsUpdate = true; flutter(f, dt, time);
    food.count = nf; foodL.count = nl; beams.count = b; food.instanceMatrix.needsUpdate = foodL.instanceMatrix.needsUpdate = beams.instanceMatrix.needsUpdate = true;

    // Tiros
    const on = new Set(); for (const s of G.pr) { on.add(s.i); let o = shots.get(s.i); if (!o) { o = Art.weapon(s.t === 3 ? 0 : s.t); shots.set(s.i, o); dyn.add(o); } const sh = 36 + (s.u && s.h !== 9 ? 70 * clamp(s.l / S.WEAPONS[s.t].life, 0, 1) : 0); o.position.set(s.x, s.t === 1 ? 2 : s.t === 9 ? 15 : sh, s.y); if (s.h === 9) o.scale.setScalar(.45); if (s.t !== 1) { if (s.t === 9) { o.rotation.set(0, -Math.atan2(s.vy, s.vx), 0); o.rotateZ(-time * 16); } else if (s.t === 10) o.rotation.set(0, -Math.atan2(s.vy, s.vx), -.2); else o.rotation.set(0, time * 14, .3); if (!calm) for (let i = often(45, dt); i--;) puff({ x: s.x + rnd(-5, 5), y: s.y + rnd(-5, 5), h: (s.t === 9 ? 8 : sh) + rnd(-5, 5), vx: 0, vy: 0, vh: 0, l: .4, s: [s.t === 4 || s.t === 10 ? 26 : 18, 2], c: ['', '', '', '', '#ff8a3a', '#fff0a0', '#d8a878', '#ffc21a', '#a8e05a', '#8affa0', '#ff6a2a'][s.t] || '#ffd84a', al: .85, add: 1 }); } }
    for (const [i, o] of shots) if (!on.has(i)) { dyn.remove(o); shots.delete(i); }

    // Partículas
    jail(G, m, cer, dt, time); lootDraw(G, dt, time, cer); impact(dt, time); if (level.lamp && level.shine) level.lamp.material.opacity += level.shine * .4; if (!cer) scenery(f, G, dt, time); { const z = R.getPixelRatio() * H / 2; pm.uniforms.k.value = z / Math.tan((cer ? 36 : 58) * Math.PI / 360); } puffTick(dt);
    fx = fx.filter(p => { p.l -= dt; if (p.l <= 0) { kill(p); return false; } return true; }); n = 0;
    for (const p of fx) { p.x += p.vx * dt; p.y += p.vy * dt; p.h += p.vh * dt; if (p.t) { p.o.position.set(p.x, p.h, p.y); continue; } if (p.ring) { p.o.position.set(p.x, p.h, p.y); p.o.scale.setScalar(125 * (1 - p.l / .35) + 5); p.o.material.opacity = p.l * 1.7; continue; } if (p.leaf) { O.position.set(p.x + Math.sin(time * 1.6 + p.leaf) * 16, Math.max(3, p.h), p.y); O.rotation.set(time * 1.4 + p.leaf, p.leaf, Math.sin(time * 2 + p.leaf)); O.scale.set(p.r, p.r * .15, p.r * .55).multiplyScalar(Math.min(1, p.l * 2)); O.updateMatrix(); if (n < 320) { bits.setMatrixAt(n, O.matrix); bits.setColorAt(n++, C.set(p.c)); } if (p.h < 4) { p.h = 4; p.vh = p.vx = p.vy = 0; } continue; } p.vh -= 420 * dt; if (p.h < 3) { p.h = 3; p.vh *= -.4; } O.position.set(p.x, p.h, p.y); O.rotation.set(p.l * 9, p.l * 7, 0); O.scale.setScalar(p.r * Math.min(1, p.l * 3)); O.updateMatrix(); if (n < 320) { bits.setMatrixAt(n, O.matrix); bits.setColorAt(n++, C.set(p.c)); } }
    bits.count = n; bits.instanceMatrix.needsUpdate = true; bits.instanceColor.needsUpdate = true;

    mark.visible = !!me && !m.cg && !cer; if (me) mark.position.set(me.x, 2.5 + Math.max(0, me.wet || 0), me.y);
    arrow.visible = !!(q.aim && me); if (q.aim && me) { arrow.position.set(me.x, 0, me.y); arrow.rotation.y = -q.aim.a; arrow.children[0].material.color.set(q.aim.lock ? '#ffd21f' : '#ffffff'); }

    // Câmera: atrás do personagem, sem sair da clareira; árvore no caminho fica transparente.
    const big = m && m === gor, dist = (big ? 400 : 300) * (m && m.cg ? 1.45 : 1) * (W / H < 1.2 ? 1.2 : 1), pitch = m && m.cg ? Math.max(.6, look.pitch) : look.pitch, up = me ? me.z || 0 : 0, ty = (big ? 105 : 62) + up * .85;
    let cx = f.x - Math.cos(look.yaw) * Math.cos(pitch) * dist, cz = f.y - Math.sin(look.yaw) * Math.cos(pitch) * dist; const bx = clamp(cx, -25, S.W + 25), bz = clamp(cz, -25, S.H + 25), lost = hyp(cx - bx, cz - bz);
    const cy = ty + Math.sin(pitch) * dist + lost * .55, sh = calm ? 0 : q.shake * 26, kc = cam.userData.on === 'game' ? 1 - Math.exp(-dt * 16) : 1; cam.userData.on = 'game';
    const P = cam.userData.p = cam.userData.p || new T3.Vector3(), Q = cam.userData.q = cam.userData.q || new T3.Vector3(); P.lerp(V([bx, cy, bz]), kc); Q.lerp(V([f.x + Math.cos(look.yaw) * 60, ty - up * .25, f.y + Math.sin(look.yaw) * 60]), kc);
    const t2 = .3249; if (cer) { // Câmera de frente para o pódio, com espaço em cima para o título.
      const asp = W / H, d = Math.max(290 / (2 * t2), (span[1] - span[0]) / (2 * t2 * asp)) + 30, hh = d * t2, x = (span[0] + span[1]) / 2; cam.userData.on = 'end'; P.set(x, 120 + hh * .35, PZ + d); Q.set(x, hh * .72 - 14, PZ); }
    cam.clearViewOffset(); cam.fov = cer ? 36 : 58; cam.aspect = W / H; cam.position.set(P.x + Math.sin(time * 70) * sh, P.y + Math.cos(time * 60) * sh, P.z); cam.lookAt(Q); cam.updateProjectionMatrix();
    mow(level.turf, f.x + Math.cos(look.yaw) * 120, f.y + Math.sin(look.yaw) * 120, me && !(me.z > 5) ? f.x : -999, f.y);
    const lx = f.x - P.x, lz = f.y - P.z, ll = lx * lx + lz * lz || 1;
    for (const t of level.tall = level.tall || [...level.trees, ...level.rocks.filter(q => q.r)]) { const own = t.k ? Art.MAT.leaf : Art.MAT.real, u = clamp(((t.o.x - P.x) * lx + (t.o.y - P.z) * lz) / ll, 0, .97), d = hyp(P.x + lx * u - t.o.x, P.z + lz * u - t.o.y), far = hyp(t.o.x - P.x, t.o.y - P.z), hide = (d < t.r && far < Math.sqrt(ll) + 10) || far < t.r + (up > 30 ? 95 : 55) || (me && !cer && t.r > 78 && hyp(m.x - t.o.x, m.y - t.o.y) < t.o.r + 48) || (up > 30 && t === level.trees[m.tr - 1]); t.m.material = hide ? Art.MAT.ghost : own; if (!t.k) continue; t.sh = Math.max(0, t.sh - dt); t.m.rotation.x = calm ? 0 : Math.sin(time * 38) * t.sh * .07; }
    for (const t of [...level.trees, ...level.bushes, ...level.rocks]) t.m.visible = !(cer && t.o.y > S.CY - 190 && Math.abs(t.o.x - S.CX) < 640) && hyp(t.o.x - P.x, t.o.y - P.z) < 2350;
    for (const q of level.bits) { const c = q.boundingSphere; q.visible = hyp(c.center.x - P.x, c.center.z - P.z) - c.radius < 1100; }
    for (const q of level.ring) { const c = q.boundingSphere; q.visible = hyp(c.center.x - P.x, c.center.z - P.z) - c.radius < 2300; }
    { const B = level.band, bd = hyp(P.x - S.CX, P.z - map.band.y); B.g.visible = B.sign.visible = bd > 118; inkOn(level.ink, bd < 800); if (bd < 1500) B.list.forEach((a, i) => Art.jam(a, Music.beat, i));
      if (!calm && bd < 1100 && Math.floor(Music.beat) !== noteT) { noteT = Math.floor(Music.beat); word(map.band.x + (Math.random() - .5) * 120, map.band.y, noteT % 2 ? '♪' : '♫', ['#ffd21f', '#ff7ac0', '#7dffe0', '#ffffff'][noteT % 4], 95); } }
    for (const t of level.bushes) t.m.material = m && hyp(m.x - t.o.x, m.y - t.o.y) < t.o.r ? Art.MAT.ghost : Art.MAT.leaf;
    if (level.fire) for (const [T, q] of level.fire) T.forEach((o, i) => { // chama colada na câmera some
      const off = hyp(o.x - P.x, o.y - P.z) < 190 ? 1 : 0; q.getMatrixAt(i, M4); const e = M4.elements, y = Math.abs(e[13]); e[13] = off ? -y : y; q.setMatrixAt(i, M4); q.instanceMatrix.needsUpdate = true; });
    if (level.lamp) level.lamp.material.opacity = calm ? .5 : .46 + Math.sin(time * 7) * .03 + Math.sin(time * 11.3) * .03; if (level.halo) level.halo.material.opacity = calm ? .5 : .5 + Math.sin(time * 9) * .06;
    level.water.opacity = (th.lava ? .92 : th.ice ? .85 : .7) + Math.sin(time * 1.5) * .05; drift(dt, time);
    const sx = cer ? PX : f.x + Math.cos(look.yaw) * 220, sz = cer ? PZ - 100 : f.y + Math.sin(look.yaw) * 220; game.sun.target.position.set(sx, 0, sz); game.sun.position.set(sx + 330 - mood * 700, 800 - mood * 330, sz + 260); game.sky.position.copy(cam.position);
    paint(game.sc); pace(dt);
  }

  // ---- Palco: tela inicial e lobby
  const stage = makeScene('#ffb35c', 700, 2100, sky('#ff7a3d', '#ffb545', '#ffe58a', { sun: '#fff0b0', dir: [1, .19, 0], glow: .45, size: 2, cloud: '#ffd9a0', cover: .5 }), '#ffe0a0', ['#ffe9b8', '#5a6a2a']);
  let lawn; let boss = Art.gorilla(); const troupe = []; {
    const g = new T3.Group(); stage.sc.add(g); const gr = new T3.Mesh(new T3.CircleGeometry(2600, 48), floorMat({ color: '#66803a' }, Art.THEMES[0])); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; const dirt = new T3.Mesh(new T3.CircleGeometry(330, 40), floorMat({ color: '#a58460' }, { fine: .25 }, 1)); dirt.rotation.x = -Math.PI / 2; dirt.position.set(20, 1, 0); dirt.scale.set(.8, 1.5, 1); dirt.receiveShadow = true; dirt.renderOrder = .1; gr.renderOrder = .2; g.add(gr, dirt);
    { const c = document.createElement('canvas'), k = document.createElement('canvas'); c.width = c.height = 4; k.width = k.height = 256; const x = c.getContext('2d'), y = k.getContext('2d'); x.fillStyle = '#66803a'; x.fillRect(0, 0, 4, 4); y.fillStyle = '#f00'; y.fillRect(0, 0, 256, 256); y.fillStyle = '#000'; y.beginPath(); y.ellipse(138, 128, 36, 65, 0, 0, TAU); y.fill(); const t = maskTex(c); t.colorSpace = T3.SRGBColorSpace; lawn = turf(t, maskTex(k), [-1000, -1000, 2000, 2000], 1); g.add(lawn); }
    const sunny = new T3.Mesh(new T3.CircleGeometry(430, 48), new T3.MeshBasicMaterial({ color: '#fff3b8', fog: false })); sunny.position.set(2300, 420, 0); sunny.rotation.y = -Math.PI / 2; g.add(sunny);
    const r = S.rng(4); for (let i = 0; i < 34; i++) { const row = i % 3, z = (i / 34 - .5) * 2300, x = 330 + row * 230 + r() * 80; if (Math.abs(z) < 130 && row < 1) continue; const t = Art.mesh(i % 2 ? Art.palm(r(), 26) : Art.kapok(r(), 30), Art.MAT.leaf); t.position.set(x, 0, z); t.scale.setScalar(1.15 + r() * .5); g.add(t); }
    for (let i = 0; i < 16; i++) { const z = (i - 7.5) * 118, t = Art.mesh(Art.bush(r(), 60), Art.MAT.leaf); t.position.set(245 + r() * 80, 0, z); g.add(t); }
    const L = [[], []]; for (let i = 0; i < 260; i++) { const z = (r() - .5) * 1700, x = -260 + r() * 560; if (hyp((x - 20) / .8, z / 1.5) < 335) continue; O.position.set(x, 0, z); O.rotation.set(0, r() * TAU, 0); O.scale.setScalar(1); O.updateMatrix(); L[i % 7 ? 0 : 1].push(O.matrix.clone()); }
    L.forEach((l, k) => { const q = new T3.InstancedMesh(k ? Art.flower : Art.tuft, Art.MAT.solid, l.length); l.forEach((m, i) => q.setMatrixAt(i, m)); q.frustumCulled = false; g.add(q); });
    for (let i = 0; i < 9; i++) { const t = Art.mesh(Art.bunch); t.position.set(-95 + (i * 37 % 50), 12, (i - 4) * 62); t.rotation.y = i * 2; g.add(t); }
    boss.g.position.set(150, 0, 0); boss.g.rotation.y = Math.PI; boss.ink = ink(boss.g); stage.sc.add(boss.g);
  }
  // o: { mode: 'home' | 'lobby', crew: [{ n, c, w, me, b }], cx: onde centrar (0 a 1), tall }
  function show(o, dt, time) {
    Art.FX.uT.value = time; Art.FX.uRim.value.set('#ffc060'); Art.FX.uRimK.value = .55; Art.FX.uWind.value = calm ? 0 : 1; seed = -1;
    if (puffs.parent !== stage.sc) { pq.length = 0; stage.sc.add(puffs); }
    if (boss.sk !== (o.boss || 0)) { const b = Art.gorilla(o.boss); b.g.position.copy(boss.g.position); b.g.rotation.y = Math.PI; b.ink = ink(b.g); stage.sc.remove(boss.g); stage.sc.add(b.g); boss = b; }
    o.crew.forEach((p, i) => {
      let a = troupe[i]; if (!a || a.c !== p.c || a.sk !== (p.k || 0)) { if (a) stage.sc.remove(a.g, a.tag); a = troupe[i] = Art.monkey(p.c, p.k || 0); a.tag = new T3.Sprite(); a.ink = ink(a.g); stage.sc.add(a.g, a.tag); }
      const n = o.crew.length, per = n > 5 ? Math.ceil(n / 2) : n, row = Math.floor(i / per), k = row ? i - per : i, w = row ? n - per : per, home = o.mode === 'home';
      const z = home ? [-150, 135, -62][i] : (k - (w - 1) / 2) * 74 + (n > 5 && w === per ? row ? 18 : -18 : 0), x = home ? [-20, -10, -110][i] : n > 5 && !row ? -130 : -30; a.g.visible = true; a.g.position.set(x, 0, z); a.g.rotation.y = Math.PI + z * .0022; a.g.scale.setScalar(home ? 1.45 : 1.1);
      const fest = p.fest != null; if (fest) { a.g.position.set(-110, 0, 88); a.g.rotation.y = Math.PI + .1; const z = p.fest === 17 || p.fest === 20 ? 1.15 : p.fest === 14 || p.fest > 18 ? 1.5 : 2; a.g.scale.setScalar(z); gala(a, p.fest, -110, 0, 88, z, dt, time + i * .7, -1, 0); }
      Art.pose(a, { t: time + i * .7, hold: fest ? -1 : p.w, cheer: fest, fest: p.fest || 0, swing: home ? Math.max(0, Math.sin(time * 1.6 + i * 2)) ** 6 : 0 }); a.tag.visible = !!p.n; if (p.n) { setText(a.tag, p.n, p.me ? '#ffd21f' : '#fff', 15); a.tag.position.set(x, 92 + TALL[p.k || 0], z); if (fest) a.tag.visible = false; }
    });
    for (const a of [boss, ...troupe]) inkOn(a.ink, true);
    for (let i = o.crew.length; i < troupe.length; i++) troupe[i].g.visible = troupe[i].tag.visible = false;
    boss.g.scale.setScalar(o.mode === 'home' ? 2 : 1.7); { const n = o.fest; boss.g.position.z = n != null ? -85 : 0; Art.pose(boss, { t: n ? time : time * .8, rage: 1, fest: n || 0 }); if (n) gala(boss, n, 150, 0, -85, 3, dt, time, -1, 0); }
    cam.userData.on = 'stage'; cam.fov = 40; cam.aspect = W / H; const need = o.mode === 'home' ? 470 : 460, d = Math.max(need / (2 * Math.tan(.349)) , (o.mode === 'home' ? 520 : 470) / (2 * Math.tan(.349) * W / H * o.span)) + 60;
    stage.sc.fog.near = d + 250; stage.sc.fog.far = d + 1700; cam.position.set(-d, 120 + d * .06, Math.sin(time * .25) * 18); cam.lookAt(0, o.mode === 'home' ? 135 : 118, 0); cam.setViewOffset(W, H, W * (.5 - o.cx), H * (.5 - o.cy), W, H);
    stage.sun.position.set(-420, 620, -330); stage.sun.target.position.set(0, 0, 0); stage.sky.position.copy(cam.position); mow(lawn, 90, 0, -999, -999); pm.uniforms.k.value = R.getPixelRatio() * H / 2 / Math.tan(20 * Math.PI / 180); puffTick(dt); paint(stage.sc); pace(dt);
  }

  // Miniaturas para a loja, os mapas e o painel, feitas com os mesmos modelos. t: 'w0' arma, 'm0' macaco, 'g0' gorila, 'p0' mapa.
  const icons = {}, IC = {
    w: [S.WEAPONS.length, (i, k) => { const o = Art.weapon(i); o.rotation.set(.35, -.35, .1); k.position.set(0, i === 1 ? 45 : 14, 92); k.lookAt(0, i === 1 ? 3 : 1, 0); return o; }],
    m: [S.SKM.length, (i, k) => { const o = Art.monkey(2, i); Art.pose(o, {}); o.g.rotation.y = -1.15; const u = TALL[i]; k.position.set(0, 58 + u * .4, 138 + u * 2.4); k.lookAt(0, 34 + u * .55, 0); return o.g; }],
    g: [S.SKG.length, (i, k) => { const o = Art.gorilla(i); Art.pose(o, {}); o.g.rotation.y = -1.1; k.position.set(12, 105, 265); k.lookAt(6, 74, 0); return o.g; }],
    f: [S.FESTS.length, (i, k) => {
      const o = Art.monkey(2, 0), g = new T3.Group(), P = []; Art.pose(o, { cheer: 1, fest: i, t: [.26, .24, .76, .62, 1.14, .31, .26, 1.8, .13, .4, .4, .2, 0, 1.9, .5, 2.2, .14, .48, .37, .6, 2.6, 2.75][i] }); o.g.rotation.y = i === 3 ? -.5 : -1.2; g.add(o.g);
      const arc = (r, x, y, z, rx, col) => P.push([new T3.TorusGeometry(r, 1.8, 6, 30, 4.4), col, Art.at(x, y, z, 1, 1, 1, rx)]);
      if (i === 2) { arc(36, 0, 10, 0, Math.PI / 2, '#ffe14a'); arc(28, 0, 50, 0, Math.PI / 2, '#8ae4ff'); } if (i === 3) arc(48, 0, 62, -30, 0, '#ffe14a');
      if (i === 5) for (let j = 0; j < 9; j++) P.push([Art.cyl, j % 3 ? '#ffc21a' : '#fff0a0', Art.at((j * 31 % 82) - 41, 58 + (j * 23 % 42), 8, 5, 1.8, 5, 1.2, 0, j)]);
      if (i === 6) for (const [x, y, r, c] of [[-26, 84, 19, '#ff7ac0'], [28, 92, 15, '#ffd21f']]) for (let j = 0; j < 10; j++) { const q = j / 10 * TAU; P.push([Art.ball, j % 2 ? '#ffffff' : c, Art.at(x + Math.cos(q) * r, y + Math.sin(q) * r, -6, 2.8)]); }
      if (i === 7) P.push([Art.cone, '#ff7a1a', Art.at(0, 18, 0, 11, 40, 11, Math.PI)], [Art.cone, '#ffe27a', Art.at(0, 24, 6, 7, 26, 7, Math.PI)]);
      
      if (i === 8) for (const s of [1, -1]) for (let j = 0; j < 2; j++) arc(9 + j * 7, s * 30, 36, 6, 0, '#ffe14a');
      if (i === 9) for (let j = 0; j < 3; j++) P.push([Art.ball, '#ff5a36', Art.at(-34 + j * 34, 84 + (j % 2) * 9, 0, 4.6, 3.8, 3)], [Art.cyl, '#ff5a36', Art.at(-30 + j * 34, 94 + (j % 2) * 9, 0, 1.2, 20, 1.2)]);
      if (i === 10) for (const [x, y, r] of [[-30, 82, 1.1], [30, 88, .85], [0, 102, .7]]) P.push([Art.ball, '#ff4a7a', Art.at(x - 6 * r, y, 0, 8 * r, 8 * r, 5)], [Art.ball, '#ff4a7a', Art.at(x + 6 * r, y, 0, 8 * r, 8 * r, 5)], [Art.cone, '#ff4a7a', Art.at(x, y - 10 * r, 0, 13 * r, 18 * r, 5, Math.PI)]);
      if (i === 11) for (const [x, y, r] of [[-34, 70, 10], [32, 84, 13], [-20, 98, 7], [38, 40, 7], [-40, 30, 8]]) P.push([Art.ball, '#bfeaff', Art.at(x, y, 4, r)], [Art.ball, '#ffffff', Art.at(x - r * .35, y + r * .4, 4 + r * .8, r * .25)]);
      if (i === 12) { arc(40, 0, 22, 0, Math.PI / 2, '#7dffe0'); arc(30, 0, 12, 0, Math.PI / 2, '#ffe98a'); }
      if (i === 13) for (const s of [1, -1]) P.push([Art.cone, '#ffe14a', Art.at(s * 44, 76, 0, 9, 16, 5)], [Art.cyl, '#ffe14a', Art.at(s * 44, 56, 0, 3.4, 28, 3.4)]);
      const bar = (c, ...p) => P.push([Art.cyl, c, Art.at(...p)]);
      if (i === 16) for (const s of [1, -1]) for (let j = 0; j < 2; j++) bar('#ffe2ae', s * (46 + j * 9), 26 - j * 8, 0, 2, 22 - j * 6, 2, 0, 0, Math.PI / 2);
      if (P.length) g.add(Art.mesh(Art.merge(P))); const far = i > 16 ? 285 : i === 3 || i === 7 || i === 13 ? 250 : i > 4 && i !== 8 ? 215 : 190; k.position.set(0, 60, far); k.lookAt(0, [44, 40, 38, 60, 40, 52, 54, 58, 42, 52, 54, 54, 44, 54, 56, 50, 46, 62, 48, 48, 66, 50][i], 0); return g; }],
    b: [S.CHESTS.length * 2, (n, k) => { // dois por baú: fechado e aberto
      const B = new T3.BoxGeometry(1, 1, 1), H = new T3.CylinderGeometry(1, 1, 1, 18, 1, false, 0, Math.PI), at = Art.at, g = new T3.Group(), lid = new T3.Group(), z = Math.PI / 2, i = n % 2, v = n >> 1, [wood, belt, gold] = [['#9a5a26', '#7a431a', '#ffc21a'], ['#e8489a', '#7a2ad0', '#5fe0ff'], ['#ffb81a', '#d98a00', '#d8301a'], ['#5a2ab0', '#3a1680', '#ffd21f']][v], glow = ['#ffe98a', '#ffd9f2', '#fff6c8', '#d8b0ff'][v];
      g.add(Art.mesh(Art.merge([[B, wood, at(0, 15, 0, 60, 30, 40)], [B, belt, at(0, 15, 0, 60.6, 3, 40.6)], ...[-24, 24].map(x => [B, gold, at(x, 15, 0, 7, 31, 42)]), [B, gold, at(0, 29, 0, 62, 4, 42)], ...(i ? [[B, glow, at(0, 31.2, 0, 54, 1, 34)], ...Array.from({ length: 12 }, (_, j) => [Art.cyl, v === 1 ? ['#ffd21f', '#5fe0ff', '#ff6a8a', '#8aff6a'][j % 4] : v === 3 ? ['#ffd21f', '#d8b0ff', '#ffffff'][j % 3] : j % 3 ? '#ffc21a' : '#fff0a0', at((j * 17 % 46) - 23, 34 + (j % 4) * 2, (j * 11 % 26) - 13, 6, 2, 6, .5, 0, j)])] : [])])));
      lid.add(Art.mesh(Art.merge([[H, wood, at(0, 0, 20, 19, 60, 20, 0, 0, z)], ...[-24, 24].map(x => [H, gold, at(x, 0, 20, 20, 7, 21, 0, 0, z)]), [B, gold, at(0, 1, 20, 62, 4, 42)], [B, gold, at(0, 0, 41, 13, 15, 4)], [Art.cyl, '#5a3416', at(0, 0, 43.2, 2.6, 1.4, 2.6, z)],
        ...(v === 1 ? [[-13, 8, 38], [12, 13, 34], [-6, 18, 26], [16, 5, 39.5], [4, 9, 38]].map(([x, y, q], j) => [Art.ball, ['#ffd21f', '#8aff6a', '#ffffff', '#ffd21f', '#5fe0ff'][j], at(x, y, q, 3)]) : []),
        ...(v === 2 ? [[Art.ball, '#ff4a3a', at(0, 1, 43, 5.4, 6.4, 3)]] : []),
        ...(v === 3 ? [[Art.cyl, gold, at(0, 21, 20, 13, 6, 13)], ...Array.from({ length: 6 }, (_, j) => [Art.cone, gold, at(Math.cos(j / 6 * TAU) * 11, 28, 20 + Math.sin(j / 6 * TAU) * 11, 4, 11, 4)]), [Art.ball, '#ff4a7a', at(0, 21, 33, 3.4)], [Art.ball, '#5fe0ff', at(0, 1, 43, 5, 6, 3)]] : [])])));
      lid.position.set(0, 31, -20); lid.rotation.x = i ? -1.25 : 0; g.add(lid); g.rotation.y = -.4; k.position.set(0, 74, v === 3 ? 178 : 165); k.lookAt(0, i ? 33 : v === 3 ? 29 : 24, 0); return g; }],
    p: [S.MAPS.length, (i, k) => { k.position.set(0, 250, 620); k.lookAt(0, 78, 0); return Art.diorama(i); }]
  };
  // Loja e quadrinhos usam sempre a mesma luz, seja qual for o último mapa jogado.
  function plain(f) { const { uRim, uRimK } = Art.FX, c = uRim.value.clone(), k = uRimK.value; uRim.value.set('#fff0c8'); uRimK.value = .4; try { f(); } finally { uRim.value.copy(c); uRimK.value = k; } }
  function icon(t, c) {
    const q = t[0];
    if (!icons[q]) {
      const s = new T3.Scene(), k = new T3.PerspectiveCamera(30, 1, 1, 1500), l = new T3.DirectionalLight('#fff', 2.6), sh = R.shadowMap.enabled; l.position.set(-30, 60, 60); s.add(l, new T3.HemisphereLight('#fff', '#7a8a5a', 1.7)); R.shadowMap.enabled = false; R.setPixelRatio(1); R.setSize(200, 200, false); icons[q] = [];
      for (let i = 0; i < IC[q][0]; i++) { const o = IC[q][1](i, k); s.add(o); s.background = new T3.Color(q === 'p' ? Art.THEMES[i].sky[1] : q === 'w' ? '#0a4527' : '#1c7a4c'); plain(() => R.render(s, k)); const rt = document.createElement('canvas'); rt.width = rt.height = 200; rt.getContext('2d').drawImage(canvas, 0, 0, 200, 200); s.remove(o); icons[q].push(rt); }
      R.shadowMap.enabled = sh; const w = W, h = H; W = 0; size(w, h);
    }
    const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(icons[q][+t.slice(1)], 0, 0, c.width, c.height);
  }
  // Fotografa cenas avulsas (quadrinhos) com n por m pontos e devolve a tela ao tamanho de antes.
  function photo(n, m, f) {
    const w = W, h = H, c = document.createElement('canvas'); c.width = n; c.height = m; const x = c.getContext('2d', { willReadFrequently: true }); R.setPixelRatio(1); R.setSize(n, m, false); R.shadowMap.needsUpdate = true; lastSc = null;
    try { plain(() => f(R, () => { x.drawImage(canvas, 0, 0, n, m); return x.getImageData(0, 0, n, m); })); } finally { W = 0; size(w, h); }
  }
  apply();
  return { ok: true, quality, wave, rock, on: V0, photo, look, size, draw, show, icon, dust, spark, count: () => [pq.length, fx.length, cages.size], burst, word, ring, reset, topAt, rattle, land: () => level && level.tex.image, hurt: id => { const a = actors.get(id); if (a) a.hurt = .2; }, stats: () => R.info.render, mem: () => [R.info.memory.geometries, R.info.memory.textures, R.info.programs.length] };
})();
