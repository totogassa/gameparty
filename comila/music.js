// Comila: a banda. Cada mapa tem uma música própria, tocada nota por nota pelo navegador (sem arquivos de áudio).
const Music = (() => {
  // Uma nota por colcheia, compassos de 8. As oito primeiras são dos mapas; depois, tela inicial e lobby. ch: acordes (m = menor). k, s, h: bumbo, caixa e chimbal. comp: batida do violão.
  const SONGS = [
    { name: 'Os Bananeiros', bpm: 126, lead: 'marimba', ch: 'C Am F G C Am G C', k: 'x..xx..x', s: '..x...x.', h: 'xxxxxxxx', comp: 'x..x.xx.',
      m: 'E5 . G5 . A5 G5 E5 . C5 . E5 . A4 . . . F5 . A5 . C6 A5 F5 . G5 . F5 E5 D5 . . . E5 . G5 . A5 G5 E5 C6 B5 A5 . E5 . A5 . . F5 A5 G5 F5 E5 D5 B4 D5 C5 . . G5 C6 . . .' },
    { name: 'Swing do Coqueiro', bpm: 104, lead: 'horn', ch: 'G C D G G C D G', k: 'x...x...', s: '....x...', h: '.x.x.x.x', comp: '..x...x.',
      m: 'B4 . D5 . G5 . E5 D5 C5 . E5 . G5 . . . A4 . D5 . F#5 . E5 D5 B4 . . . D5 . . . G5 . F#5 E5 D5 . B4 . E5 . D5 C5 E5 . G5 . F#5 . E5 . D5 . C5 A4 G4 . . . . . . .' },
    { name: 'Lava Rock', bpm: 148, lead: 'rock', ch: 'Em Em C D Em G C B', k: 'x.x.x..x', s: '..x...x.', h: 'x.x.x.x.', comp: 'xxxxxxxx',
      m: 'E4 E4 G4 E4 A4 . G4 . E4 E4 G4 E4 B4 . A4 . C5 . B4 . G4 . E4 . D4 . F#4 . A4 . . . E5 . D5 B4 . A4 B4 . G4 A4 B4 . D5 . B4 . C5 B4 A4 G4 A4 . G4 . F#4 . . B4 D#5 . . .' },
    { name: 'Banana Gelada', bpm: 112, lead: 'bell', ch: 'F Dm Bb C F Dm C F', k: 'x...x...', s: '..x...x.', h: 'x.xxx.xx', comp: 'x.x.x.x.',
      m: 'C6 . A5 . F5 . A5 . D6 . . A5 F5 . . . Bb5 . D6 . F6 . D6 . C6 . Bb5 A5 G5 . . . A5 C6 F6 . E6 . C6 . D6 C6 A5 . F5 . A5 . G5 . Bb5 A5 G5 . E5 . F5 . . C6 F6 . . .' },
    { name: 'Macacos Místicos', bpm: 98, lead: 'marimba', ch: 'Am Am F E Am Dm E Am', k: 'x..x..x.', s: '....x..x', h: '..x...x.', comp: 'x...x.x.',
      m: 'A4 . C5 B4 A4 . E5 . . . F5 E5 D#5 . E5 . F5 . E5 C5 A4 . C5 . B4 . G#4 . E4 . . . A4 . C5 E5 A5 . G#5 A5 F5 . D5 . A5 . F5 . E5 F5 E5 D5 B4 . G#4 . A4 . . . . . . .' },
    { name: 'Cactos do Ritmo', bpm: 108, lead: 'horn', ch: 'E F E Dm E F Dm E', k: 'x..x..x.', s: '...x..x.', h: 'x.xxx.xx', comp: 'x..x..x.',
      m: 'E5 . F5 . G#5 F5 E5 . F5 . A5 . G#5 . F5 . E5 . . G#5 B5 . A5 G#5 A5 . F5 . D5 . . . E5 . F5 . G#5 F5 E5 . C6 . B5 A5 . G#5 F5 . A5 G#5 F5 E5 D5 . F5 . E5 . . B4 E5 . . .' },
    { name: 'Banda Açucarada', bpm: 134, lead: 'bell', ch: 'C G Am F C G F C', k: 'x...x...', s: '..x...x.', h: 'xxxxxxxx', comp: '..x...x.',
      m: 'G5 . E5 G5 C6 . G5 . B5 . G5 . D5 . G5 . A5 . C6 . E6 . C6 . A5 . F5 . A5 . . . G5 E5 G5 C6 E6 . D6 C6 D6 . B5 . G5 . B5 . C6 . A5 . F5 A5 C6 . C6 . G5 . C6 . . .' },
    { name: 'Os Sem Gravidade', bpm: 92, lead: 'flute', ch: 'Am F C G Am F E Am', k: 'x.....x.', s: '....x...', h: 'x.x.x.x.', comp: 'x..x....',
      m: 'A4 . E5 . . . D5 C5 A4 . C5 . F5 . . . G5 . E5 . C5 . D5 . B4 . D5 . G5 . . . A5 . G5 E5 . . C5 D5 F5 . E5 . C5 . A4 . B4 . D5 . E5 . G#4 . A4 . . E5 A5 . . .' },
    { name: 'Tela inicial', bpm: 118, lead: 'marimba', ch: 'F G Em Am F G C C Am Em F C Dm Am F G', k: 'x..xx...', s: '..x...x.', h: 'x.xxx.xx', comp: '..x..xx.',
      m: 'A4 . C5 . F5 . E5 C5 B4 . D5 . G5 . F5 D5 E5 . G5 . B4 . E5 . A5 . G5 E5 C5 . . . A4 C5 F5 . A5 . G5 F5 G5 . F5 D5 B4 . D5 . E5 . C5 . G4 . C5 E5 C5 . . G5 C5 . . . E5 . A5 . E5 . C5 . B4 . E5 . G5 . E5 . A4 . C5 . F5 . A5 . G5 . E5 . C5 . . . D5 . F5 . A5 . F5 D5 E5 . C5 . A4 . C5 E5 F5 . E5 . C5 . A4 . B4 . D5 . G5 . . .' },
    { name: 'Lobby', bpm: 94, lead: 'flute', ch: 'G Em C D Bm Em C D C D G Em C D G G', k: 'x....x..', s: '....x...', h: 'x.x.x.xx', comp: 'x..x..x.',
      m: 'D5 . B4 . G4 . B4 D5 E5 . . D5 B4 . . . C5 . E5 . G5 . E5 . F#5 . E5 D5 A4 . . . D5 . F#5 . B5 . A5 F#5 G5 . . F#5 E5 . B4 . E5 . D5 C5 E5 . G5 . A5 . F#5 . D5 . . . E5 . G5 . E5 . C5 . D5 . F#5 . A5 . F#5 . B5 . A5 G5 D5 . . . G5 . E5 . B4 . E5 . C5 . E5 . G5 . A5 . A5 . F#5 . E5 . D5 . G5 . D5 . B4 . D5 . G4 . . . . . . .' }
  ];
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, hz = n => 440 * 2 ** ((n - 69) / 12);
  const semi = s => N[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0), midi = s => s === '.' ? 0 : semi(s) + 12 * (+s.at(-1) + 1);
  for (const s of SONGS) { s.n = s.m.split(' ').map(midi); s.c = s.ch.split(' ').map(c => [48 + semi(c), c.endsWith('m') ? 3 : 4]); }
  let bus = null, pan = null, noise = null, at = 0, step = 0, cur = -1, beat = 0, t0 = 0, len = .25;
  function setup(ac) {
    bus = ac.createGain(); bus.gain.value = 0; pan = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); const c = ac.createDynamicsCompressor(); bus.connect(pan).connect(c).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * .25, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function tone(ac, t, f, d, v, type, cut = 0, to = 0) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); let e = o;
    if (cut) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; o.connect(q); e = q; } e.connect(g).connect(bus); o.start(t); o.stop(t + d + .02);
  }
  function hiss(ac, t, d, v, f) { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; q.type = 'highpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(q).connect(g).connect(bus); s.start(t); s.stop(t + d + .02); }
  function play(ac, S, i, t, L) {
    const b = i % 8, [r, third] = S.c[i >> 3], n = S.n[i]; let hold = 1; while (hold < 4 && S.n[(i + hold) % S.n.length] === 0) hold++;
    if (n) { const f = hz(n), d = L * hold;
      if (S.lead === 'marimba') { tone(ac, t, f, .34, .26, 'sine'); tone(ac, t, f * 4, .07, .07, 'sine'); tone(ac, t, f, .16, .07, 'triangle'); }
      if (S.lead === 'horn') { tone(ac, t, f, d * .95, .15, 'sawtooth', 1500); tone(ac, t, f * 1.005, d * .95, .08, 'square', 1100); }
      if (S.lead === 'flute') { tone(ac, t, f, d * .98, .2, 'triangle', 2200); tone(ac, t, f * 2, d * .6, .035, 'sine'); }
      if (S.lead === 'rock') { tone(ac, t, f, d * .95, .12, 'square', 2400); tone(ac, t, f * 1.007, d * .95, .11, 'sawtooth', 2600); }
      if (S.lead === 'bell') { tone(ac, t, f, .75, .19, 'sine'); tone(ac, t, f * 2.76, .22, .045, 'sine'); }
    }
    if (S.comp[b] === 'x') for (const k of S.lead === 'rock' ? [0, 7] : [12, 12 + third, 19]) tone(ac, t, hz(r + k), S.lead === 'rock' ? .13 : .2, S.lead === 'rock' ? .07 : .05, S.lead === 'rock' ? 'sawtooth' : 'triangle', 1500);
    if (b % 4 === 0 || b === 3 || b === 6) tone(ac, t, hz(r - 12 + (b === 3 ? 7 : 0)), L * 1.6, .24, 'triangle');
    if (S.k[b] === 'x') tone(ac, t, 130, .16, .42, 'sine', 0, 42); if (S.s[b] === 'x') hiss(ac, t, .13, .15, 1400); if (S.h[b] === 'x') hiss(ac, t, .04, .055, 7000);
  }
  // Chamado a cada quadro. o: { map, vol (0 a 1), pan (-1 a 1), fast } ou null para parar.
  function tick(ac, o, time) {
    const S = SONGS[o ? o.map : 0]; len = 30 / S.bpm / (o && o.fast ? 1.18 : 1);
    if (!ac || ac.state !== 'running') { beat = time / (len * 2); return; }
    if (!bus) setup(ac); const now = ac.currentTime; bus.gain.setTargetAtTime(o ? o.vol * .8 : 0, now, .12); if (!o) { cur = -1; beat = time / (len * 2); return; }
    if (pan.pan) pan.pan.setTargetAtTime(o.pan, now, .1);
    if (cur !== o.map) { cur = o.map; step = 0; at = now + .1; } else if (at < now - .3) at = now + .05;
    while (at < now + .16) { if (o.vol > 0) play(ac, S, step % S.n.length, at, len); t0 = at; step++; at += len; }
    beat = Math.max(0, (step - (at - now) / len) / 2);
  }
  return { SONGS, tick, get beat() { return beat; } };
})();
if (typeof module !== 'undefined') module.exports = Music;
