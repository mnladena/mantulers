'use strict';
// Musik latar yang disintesis langsung. Satu lagu per tempat. Pengecualian: lagu menu memakai rekaman dari intro.js kalau tersedia.
// Lagu = akor per birama + pola 16 ketukan. Melodi ditulis sebagai derajat tangga nada (0 = nada dasar, 7 = oktaf), '.' = diam.

const MODES = { mayor: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], harmonik: [0, 2, 3, 5, 7, 8, 11], frigia: [0, 1, 3, 5, 7, 8, 10] };
// parts: lapisan per empat birama. b = bas, d = drum, a = arpeggio, p = pad, l = melodi.
const TRACKS = {
  menu: { vol: 1.4, bpm: 88, key: 57, mode: 'minor', chords: [0, 5, 2, 6], bass: '0...0...4...0.4.', arp: '0.2.4.2.0.2.4.7.', kick: 'x.......x.x.....', snare: '....x.......x...', hat: '..x...x...x...x.', swing: .12,
    lead: ['4...2...0.......', '..2.4...5...4...', '2.......4...2...', '1.......-1......'], parts: ['pa', 'pab', 'pabd', 'pabdl', 'abdl', 'pbd'] },
  cerita: { vol: 2, bpm: 70, key: 60, mode: 'mayor', chords: [0, 4, 5, 3], bass: '0.......4.......', arp: '0...2...4...7...', kick: '', snare: '', hat: '', swing: 0,
    lead: ['........4...2...', '......1.2.......', '........5...4...', '......2.0.......'], parts: ['pa', 'pal', 'pabl', 'pab'] },
  warung: { bpm: 92, key: 65, mode: 'mayor', chords: [1, 4, 0, 5], bass: '0..4..0...4.4...', arp: '..2...4..2...4..', kick: 'x..x..x...x.x...', snare: '', hat: 'x.x.x.xxx.x.x.xx', rim: '...x..x...x.x...', swing: .1,
    lead: ['5..4..2...4.....', '3...2.1.........', '2..4..7...6.....', '5...4.2.........'], parts: ['pbd', 'pbda', 'pbdl', 'pbdl', 'pba'] },
  gang: { bpm: 100, key: 52, mode: 'dorian', chords: [0, 3, 0, 6], bass: '0..0..7.0.4.6.4.', arp: '..0.2..4..0.2...', kick: 'x..x..x...x.....', snare: '....x.......x..x', hat: 'x.x.x.x.x.xxx.x.', swing: .16,
    lead: ['7.6.4...........', '5...4.2...4.....', '7.6.4...2.4.....', '3...2.1.0.......'], parts: ['bd', 'bda', 'bdl', 'bdal', 'ba', 'bdl'] },
  pasar: { bpm: 116, key: 57, mode: 'harmonik', chords: [0, 3, 4, 0], bass: '0...4.0...0.4...', arp: '0.2.4.2.0.2.4.2.', kick: 'x.....x.x.......', snare: '', hat: 'x.x.x.x.x.x.x.x.', tabla: '...d.d.t..d.d.tt', swing: 0,
    lead: ['4.5.4.2.4.......', '3.4.3.2.3.......', '6.5.4.6.7.......', '4.2.1.0.........'], parts: ['bd', 'bda', 'bdl', 'bdal', 'bda', 'pbdl'] },
  mal: { vol: 1.1, bpm: 104, key: 62, mode: 'mayor', chords: [0, 5, 1, 4], bass: '0...4...0...4.2.', arp: '..4...7...4...2.', kick: 'x.....x...x.....', snare: '....x.......x...', hat: 'x..xx..xx..xx..x', rim: '...x...x...x..x.', swing: .14,
    lead: ['7...4.5.4.......', '5...2.4.2.......', '3.4.5...7...5...', '4...1...2.......'], parts: ['pa', 'pab', 'pabd', 'pabdl', 'pbdl', 'bda'] },
  atap: { bpm: 108, key: 60, mode: 'mayor', chords: [0, 4, 5, 3], bass: '0.0...0.0.0...4.', arp: '0.4.7.4.2.4.7.4.', kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.xxx.x.x.xxx.x.', swing: 0,
    lead: ['4...5.4...2.....', '4...6.4...1.....', '2...4.5...4.....', '3.2.1.0.........'], parts: ['pa', 'pabd', 'pabdl', 'abdl', 'pab', 'pabdl'] },
  kolong: { vol: 1.2, bpm: 84, key: 45, mode: 'dorian', chords: [0, 6, 3, 0], bass: '0.....0.4...0...', arp: '0.....4.....2...', kick: 'x.......x.......', snare: '............x...', hat: '....x.......x.x.', tabla: 't..d....t.d.....', swing: .1,
    lead: ['4.....2.0.......', '........1...2...', '5.....4.2.......', '0...............'], parts: ['ba', 'bda', 'pbd', 'pbdl', 'pbdal', 'pa'] },
  pelabuhan: { vol: 1.1, bpm: 112, key: 55, mode: 'dorian', chords: [0, 6, 3, 4], bass: '0..4..0.0..4..2.', arp: '0.4.2.4.7.4.2.4.', kick: 'x..x..x.x..x....', snare: '......x.......x.', hat: 'x.xx.xx.xx.xx.x.', swing: 0,
    lead: ['4..5..4.2..0....', '1..2..1.-1......', '3..4..5.7..5....', '4..2..1.2.......'], parts: ['bd', 'bda', 'bdal', 'pbdl', 'ba', 'pbdal'] },
  stasiun: { bpm: 124, key: 50, mode: 'minor', chords: [0, 0, 5, 6], bass: '0.0.0.0.0.0.0.0.', arp: '0.2.4.7.0.2.4.7.', kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx', swing: 0,
    lead: ['7...........6...', '4...............', '5.......4...2...', '1.......-1......'], parts: ['bd', 'bda', 'pbda', 'pbdal', 'pa', 'bdal'] },
  pabrik: { bpm: 94, key: 48, mode: 'frigia', chords: [0, 1, 0, 6], bass: '0..0..0..0..1.0.', arp: '0...7...0...5...', kick: 'x..x....x..x..x.', snare: '....x.......x...', hat: '..x...x...x...x.', metal: 'x.......x..x....', swing: 0,
    lead: ['0.......1.......', '4.......3.1.....', '0.......1.......', '-1..............'], parts: ['bd', 'pbd', 'pbda', 'pbdl', 'bdal'] },
  boss: { bpm: 144, key: 52, mode: 'harmonik', chords: [0, 5, 3, 4], bass: '0.00.00.0.00.04.', arp: '0.2.4.2.7.4.2.4.', kick: 'x...x...x...x.x.', snare: '....x.......x..x', hat: 'xxxxxxxxxxxxxxxx', swing: 0,
    lead: ['7...6...4...2...', '5...4...2...0...', '3.4.5...7.......', '6...4...1.......'], parts: ['bd', 'bda', 'bdal', 'pbdl', 'bda', 'pbdal'] },
};

const Music = (() => {
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);
  const pitch = (track, degree) => { const s = MODES[track.mode], o = Math.floor(degree / 7); return track.key + s[(degree % 7 + 7) % 7] + 12 * o; };
  // Pola ditulis per karakter; '-' mendahului derajat negatif dan memakan satu ketukan.
  const at = (pattern, step) => { const c = pattern && pattern[step]; if (!c || c === '.' || c === '-') return null; return pattern[step - 1] === '-' ? -c : +c; };
  const on = (pattern, step) => !!pattern && pattern[step] !== undefined && pattern[step] !== '.';

  function voice(ctx, out, freq, t, length, { type = 'triangle', vol = .1, cutoff = 2400, attack = .005, slide = 1 }) {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(freq * slide, t + length * .7);
    f.type = 'lowpass'; f.frequency.value = cutoff;
    g.gain.value = 0; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + length);
    o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + length + .02);
  }
  const hiss = new WeakMap();
  function hit(ctx, out, t, length, vol, freq, type = 'highpass') {
    if (!hiss.has(ctx)) { const b = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate), d = b.getChannelData(0); let n = 1; for (let i = 0; i < d.length; i++) { n = n * 16807 % 2147483647; d[i] = n / 1073741823 - 1; } hiss.set(ctx, b); }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = hiss.get(ctx); f.type = type; f.frequency.value = freq; g.gain.value = 0; g.gain.setValueAtTime(vol, t); // mulai dari 0 agar tidak ada klik g.gain.exponentialRampToValueAtTime(.0001, t + length);
    s.connect(f).connect(g).connect(out); s.start(t, 0, length + .02);
  }

  // Menjadwalkan satu ketukan 1/16. Dipakai pemutar langsung dan pengujian offline.
  function playStep(ctx, out, name, n, t) {
    const track = TRACKS[name], step = n % 16, bar = Math.floor(n / 16), part = track.parts[Math.floor(bar / 4) % track.parts.length], chord = track.chords[bar % 4], len = 15 / track.bpm;
    if (step % 2) t += len * track.swing;
    if (part.includes('b')) { const d = at(track.bass, step); if (d !== null) voice(ctx, out, hz(pitch(track, chord + d) - 12), t, len * 2.4, { type: 'triangle', vol: .2, cutoff: 900 }); }
    if (part.includes('a')) { const d = at(track.arp, step); if (d !== null) voice(ctx, out, hz(pitch(track, chord + d) + 12), t, len * 1.8, { type: 'square', vol: .026, cutoff: 1900 }); }
    if (part.includes('l')) { const d = at(track.lead[bar % 4], step); if (d !== null) { voice(ctx, out, hz(pitch(track, d) + 12), t, len * 4, { type: 'square', vol: .05, cutoff: 1700, attack: .012 }); voice(ctx, out, hz(pitch(track, d) + 12) * 1.004, t + len * 1.5, len * 3, { type: 'triangle', vol: .022, cutoff: 1500 }); } }
    if (part.includes('p') && step === 0) for (const d of [0, 2, 4]) voice(ctx, out, hz(pitch(track, chord + d)), t, len * 17, { type: 'sawtooth', vol: .022, cutoff: 620, attack: .25 });
    if (part.includes('d')) {
      if (on(track.kick, step)) voice(ctx, out, 120, t, .16, { type: 'sine', vol: .3, slide: .35, cutoff: 4000 });
      if (on(track.snare, step)) { hit(ctx, out, t, .13, .11, 1500); voice(ctx, out, 190, t, .07, { type: 'triangle', vol: .08, slide: .7 }); }
      if (on(track.hat, step)) hit(ctx, out, t, step % 4 === 2 ? .06 : .03, .035, 7000);
      if (on(track.rim, step)) voice(ctx, out, 1250, t, .035, { type: 'square', vol: .035, cutoff: 5000 });
      if (on(track.metal, step)) { voice(ctx, out, 523, t, .22, { type: 'square', vol: .022, cutoff: 5000 }); voice(ctx, out, 741, t, .18, { type: 'square', vol: .018, cutoff: 5000 }); }
      const k = track.tabla && track.tabla[step]; // kendang: "dut" melengkung ke atas, "tak" pendek
      if (k === 'd') voice(ctx, out, 105, t, .2, { type: 'sine', vol: .24, slide: 1.55, cutoff: 3000 });
      if (k === 't') voice(ctx, out, 430, t, .06, { type: 'triangle', vol: .11, slide: .8, cutoff: 4000 });
    }
    return len;
  }

  let ctx = null, bus = null, track = null, gain = null, step = 0, next = 0, timer = 0, source = null;
  const tapes = {}; // rekaman: nama lagu -> AudioBuffer, atau null selama masih dibaca
  const TAPE_VOL = .35; // rekaman jauh lebih keras daripada lagu sintesis
  function spin() { // rekaman berputar tanpa jeda
    if (!tapes[track]) return;
    source = ctx.createBufferSource(); source.buffer = tapes[track]; source.loop = true; source.connect(gain); source.start();
  }
  function loadTape(name, base64) {
    tapes[name] = null;
    ctx.decodeAudioData(Uint8Array.from(atob(base64), c => c.charCodeAt(0)).buffer, buffer => { tapes[name] = buffer; if (track === name) spin(); }, () => { delete tapes[name]; }); // gagal dibaca: kembali ke lagu sintesis
  }
  function tick() {
    if (track in tapes) return;
    if (!track || ctx.state !== 'running') return;
    if (next < ctx.currentTime - .5) next = ctx.currentTime + .05; // tab sempat tidur
    while (next < ctx.currentTime + .25) next += playStep(ctx, gain, track, step++, next);
  }
  return {
    playStep,
    tape() { if (ctx && window.INTRO_WAV && !('menu' in tapes)) loadTape('menu', window.INTRO_WAV); },
    attach(context, out) { ctx = context; bus = out; this.tape(); clearInterval(timer); timer = setInterval(tick, 70); const name = track; track = null; if (name) this.play(name); },
    // Berganti lagu dengan memudar silang singkat. Lagu yang sama tidak diulang dari awal.
    play(name) {
      if (name === track) return;
      track = name;
      if (!ctx) return;
      const now = ctx.currentTime;
      if (source) { source.stop(now + .6); source = null; }
      if (gain) { const old = gain; old.gain.cancelScheduledValues(now); old.gain.setValueAtTime(old.gain.value, now); old.gain.linearRampToValueAtTime(0, now + .5); setTimeout(() => old.disconnect(), 900); }
      gain = ctx.createGain(); gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(name in tapes ? TAPE_VOL : TRACKS[name].vol || 1, now + .6); gain.connect(bus);
      step = 0; next = now + .1; spin();
    },
    get track() { return track; },
  };
})();

if (typeof module !== 'undefined') module.exports = { TRACKS, Music };
