'use strict';
// Tampilan, input, audio, dan layar menu. Semua aturan permainan ada di sim.js.

const $ = s => document.querySelector(s);
const canvas = $('#game'), panel = $('#panel'), bag = $('#bag'), tip = $('#tip');
const ctx = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

let run = null, fight = null;          // state permainan (lihat sim.js)
let drag = null, keys = null;          // bidikan pointer / keyboard
let wonTimer = 0, shake = 0, freeze = 0, slow = 0, redFlash = 0, whiteFlash = 0, heroHurt = 0;
let walk = 0, arrive = 0, iris = 0, banner = 0; // perpindahan antar ruangan
let pull = 0, swing = null, shotAngle = -Math.PI / 2, shotPower = 0, recoilX = 0, recoilY = 0, heroAt = { x: 110, y: 310 }; // ancang-ancang dan gerakan melepas bola
let demo = false, cut = null, tutor = null; // cuplikan di menu, adegan cerita, dan latihan
let bark = null, barkRest = 0, barkLow = false; // balon suara bos
let bits = [], floats = [], rings = [], stars = [], bolts = [], trail = [];

// ---------- Penyimpanan ----------

const store = {
  get(key) { try { return JSON.parse(localStorage.getItem('bns.' + key)); } catch { return null; } },
  set(key, value) { try { value === null ? localStorage.removeItem('bns.' + key) : localStorage.setItem('bns.' + key, JSON.stringify(value)); } catch { /* mode privat: main tanpa simpanan */ } },
};
const savedRun = () => { const r = store.get('run'); return r && r.v === 6 && CLASSES[r.cls] ? { ...newRun(r.cls), ...r } : null; };

// ---------- Audio (disintesis, tanpa file) ----------

let audio = null, sfx = null, musicBus = null, muted = !!store.get('mute');
const volume = { music: 6, sfx: 8, ...store.get('vol') };
const hushed = () => muted || !audio || demo; // cuplikan di menu berjalan tanpa suara
function setVolumes() {
  if (!audio) return;
  sfx.gain.value = muted ? 0 : volume.sfx / 8; musicBus.gain.value = muted ? 0 : volume.music / 8;
}
function tone(freq, length = .1, { type = 'triangle', vol = .12, slide = 1, delay = 0 } = {}) {
  if (hushed()) return;
  const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + length);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + length);
  o.connect(g).connect(sfx); o.start(t); o.stop(t + length);
}
function noise(length = .25, vol = .25) {
  if (hushed()) return;
  const buffer = audio.createBuffer(1, audio.sampleRate * length, audio.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
  const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
  f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = vol; s.buffer = buffer;
  s.connect(f).connect(g).connect(sfx); s.start();
}
const SCALE = [0, 2, 4, 7, 9];
const note = n => 330 * 2 ** ((SCALE[n % 5] + 12 * Math.floor(n / 5)) / 12);
const jingle = (notes, gap = .09) => notes.forEach((n, i) => tone(note(n), .22, { delay: i * gap }));
function wakeAudio() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!audio && Context) {
    audio = new Context();
    const master = audio.createDynamicsCompressor(); master.connect(audio.destination);
    sfx = audio.createGain(); musicBus = audio.createGain(); sfx.connect(master); musicBus.connect(master);
    setVolumes(); Music.attach(audio, musicBus);
  }
  if (audio && audio.state === 'suspended') audio.resume();
}
for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, wakeAudio, { capture: true });
document.addEventListener('visibilitychange', () => { if (audio) document.hidden ? audio.suspend() : audio.resume(); });
// Lagu mengikuti tempat: menu, adegan, warung, bos, atau babak yang sedang dijalani.
function chooseTrack() {
  if (cut && cut.boss) return 'boss';
  if (cut) return cut.scene === 'markas' || cut.scene === 'warung' ? 'warung' : 'cerita';
  if (!run || !fight || demo) return 'menu';
  if (!isFight(run.room)) return 'warung';
  return run.room === 'boss' && fight.phase !== 'door' && fight.phase !== 'leave' ? 'boss' : theme().scene;
}

// ---------- Efek dari event simulasi ----------

const GOLD = '#efcd6c', RED = '#e07466', ICE = '#b5dbe4', GREEN = '#aacf8b', BONE = '#f7f4ea', FIRE = '#e8a064';
const BODY = { geng: '#8f7cb8', drone: '#a3afc6', bom: '#ff9a3d', tameng: '#7f98bd', robot: '#cf8a5c', teknisi: '#7fb894', ninja: '#79c3cc', motor: '#d0695c', juragan: '#f4efe2', ekskavator: '#dfb660', kardus: '#b99a6c', mini: '#b99a6c', pemadam: '#c4655a', magnet: '#c4655a', dj: '#c98fae', sniper: '#7d977a', kereta: '#6f8bb0', inti: '#82a9cc', manekin: '#d9c9ba', satpam: '#5f6f98', tikus: '#8a8296', belut: '#5f9fae', kepiting: '#d0604a', camar: '#d5dae2', ratu: '#d9608c', buaya: '#6fa872', kapten: '#c9624a' };
const HEAT = ['#f5f3ea', '#f3e7b6', '#ecd083', '#e6b164', '#dd8d55', '#d06e50', '#c25562'];
const heatColor = heat => HEAT[Math.min(heat, HEAT.length - 1)];
const RAMP_FIRE = ['#564a60', '#a85148', '#d5804c', '#e5bb69', '#f5edd0'], RAMP_SMOKE = ['#4a456e', '#6b668f', '#9a94bc'];

// Butiran: posisi dalam satuan arena, ukuran dalam pixel. `ramp` mengganti warna seiring umur.
function bit(x, y, o) { bits.push({ x, y, vx: 0, vy: 0, drag: .92, life: 1, fade: .03, size: 1, ...o }); }
const few = n => calm ? Math.ceil(n / 3) : n;
function burst(x, y, color, n, speed = 3, more) {
  for (let i = few(n); i > 0; i--) {
    const a = Math.random() * 7, v = speed * (.3 + Math.random());
    bit(x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: 1 + Math.random() * 2 | 0, color, ...more });
  }
}
const flames = (x, y, n, speed) => burst(x, y, null, n, speed, { ramp: RAMP_FIRE, size: 3, fade: .035 });
const smoke = (x, y, n, speed = 1.6) => burst(x, y, null, n, speed, { ramp: RAMP_SMOKE, size: 3, fade: .022, rise: .25 });
// Tokoh pecah menjadi pixel-pixelnya sendiri.
function shatter(kind, x, y) {
  const { cells, w, h } = foeSprite(kind, 0), step = w > 40 ? 7 : 3;
  for (let i = 0; i < cells.length; i += calm ? step * 3 : step) if (cells[i] && cells[i] !== INK) {
    const dx = i % w - w / 2, dy = (i / w | 0) - h / 2, v = .12 + Math.random() * .22;
    bit(x + dx * PX, y + dy * PX, { vx: dx * v, vy: dy * v - .6, color: cells[i], size: 2, fade: .018 + Math.random() * .012, drag: .9 });
  }
}
function loot(x, y, n) { for (let i = few(n); i > 0; i--) { const a = Math.random() * 7; bit(x, y, { vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, color: GOLD, size: 2, fade: .012, home: 22 + i * 2 }); } }
function scorch(x, y, r) {
  const q = decals.getContext('2d');
  for (let i = r * r * 1.1; i > 0; i--) { const a = Math.random() * 7, d = r * Math.random() ** .7; q.fillStyle = Math.random() < .5 ? '#1a183033' : '#2a1c3c44'; q.fillRect(px(x) + Math.cos(a) * d | 0, py(y) + Math.sin(a) * d | 0, 2, 1); }
}
const say = (text, x, y, color = BONE, scale = 1) => floats.push({ text: String(text), x: x + (Math.random() - .5) * 18, y, color, scale, life: 1 });
const ring = (x, y, r, color) => rings.push({ x, y, r, color, life: 1 });
const star = (x, y, r, color) => stars.push({ x, y, r, color, life: 1 });
const buzz = ms => { if (!calm && !demo && store.get('buzz') !== false && navigator.vibrate) navigator.vibrate(ms); };
const jolt = n => { if (!calm) shake = Math.max(shake, n); };

const HIT_LOOK = { hit: [BONE, 1], crit: [GOLD, 2], block: ['#b9c6e8', 1], burn: [FIRE, 1], poison: [GREEN, 1], boom: [FIRE, 2], slam: ['#f3e2b8', 1] };
// Bunyi benturan mengikuti bolanya: kulit, senar raket, atau karet.
const knock = {
  sueb: k => { tone(130, .1, { slide: .45, vol: .14 * k }); noise(.04, .1 * k); },
  yono: k => { tone(760, .05, { slide: .55, vol: .13 * k }); noise(.03, .07 * k); },
  tikno: k => { tone(165, .09, { slide: .7, vol: .12 * k }); tone(330, .04, { vol: .04 * k }); },
};
const effects = {
  smash(e) { if (e.main) say('SMASH!', e.x, e.y - 16, ICE); ring(e.x, e.y, 26, ICE); star(e.x, e.y, 9, BONE); jingle([7, 11], .05); },
  slam(e) { star(e.x, e.y, 16, BONE); ring(e.x, e.y, 28, GOLD); burst(e.x, e.y, '#d9cdb5', 12, 5); smoke(e.x, e.y, 6); tone(85, .2, { slide: .4, vol: .2 }); noise(.12, .25); jolt(6); buzz(10); if (!calm) freeze = 2; },
  spread(e) { for (let k = 0; k <= 1; k += .12) flames(e.x + (e.x2 - e.x) * k, e.y + (e.y2 - e.y) * k, 2, 1); say('+' + e.n, e.x2, e.y2 - 20, FIRE); noise(.18, .12); },
  shoot() {
    const dx = Math.cos(shotAngle), dy = Math.sin(shotAngle), k = shotPower;
    knock[run.cls](1.2 + k * .5); tone(240 + k * 200, .14, { slide: 2.2, vol: .07 + k * .05 }); noise(.07 + k * .08, .1 + k * .15); buzz(12 + k * 25);
    recoilX = -dx * (2 + k * 5); recoilY = -dy * (2 + k * 5); if (!calm) freeze = k > .6 ? 3 : 1;
    star(ORIGIN.x, ORIGIN.y, 8 + k * 14, BONE); ring(ORIGIN.x, ORIGIN.y, 24 + k * 34, BONE);
    for (let i = few(6 + k * 14); i > 0; i--) { const a = shotAngle + Math.PI + (Math.random() - .5) * 1.4, v = 2 + Math.random() * 5 * (1 + k); bit(ORIGIN.x, ORIGIN.y + 6, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, ramp: RAMP_SMOKE, size: 2, fade: .05 }); }
  },
  bounce(e) {
    if (e.type === 'barier' && e.fresh) { tone(110, .16, { type: 'square', slide: 2.4, vol: .07 }); ring(e.x, e.y, 34, RED); jolt(3); }
    knock[run.cls](.6); tone(note(Math.min(24, e.heat)), .14, { vol: e.type === 'tepi' ? .07 : .1 });
    star(e.x, e.y, 5 + Math.min(6, e.heat), heatColor(e.heat)); burst(e.x, e.y, heatColor(e.heat), 4 + Math.min(10, e.heat * 2), 4);
    if (e.heat >= 3) flames(e.x, e.y, e.heat, 2.5);
    if (e.fresh && e.type === 'koin') { say('+2', e.x, e.y - 10, GOLD); loot(e.x, e.y, 4); tone(1400, .1, { type: 'square', vol: .03, delay: .04 }); }
    if (e.fresh && e.type === 'neon') { ring(e.x, e.y, 30, '#7fcbd3'); burst(e.x, e.y, '#7fcbd3', 12, 5); tone(1500, .2, { vol: .04 }); }
  },
  break(e) { burst(e.x, e.y, '#c4884a', 16, 5, { size: 3, fade: .02 }); burst(e.x, e.y, '#6e4320', 10, 4, { size: 2, fade: .02 }); smoke(e.x, e.y, 6); noise(.12, .25); },
  portal(e) { for (const [x, y] of [[e.x, e.y], [e.x2, e.y2]]) { ring(x, y, 40, '#96c6ba'); burst(x, y, '#96c6ba', 12, 4); } tone(700, .18, { slide: .4, vol: .07 }); },
  item(e) {
    say(ITEMS[e.type].text.replace(' untuk bola itu', ''), e.x, e.y - 18, e.type === 'nasi' ? GREEN : e.type === 'rompi' ? ICE : GOLD);
    ring(e.x, e.y, 34, BONE); burst(e.x, e.y, GOLD, 14, 4); jingle([4, 6, 8], .05);
  },
  spent(e) { smoke(e.x, e.y, 8); tone(160, .15, { slide: .5, vol: .06 }); },
  trick(e) { say(`PANAS ${e.heat}! +3`, e.x, e.y - 34, GOLD, 1); loot(e.x, e.y, 5); jingle([7, 9, 12], .05); },
  hit(e) {
    const crit = e.how === 'crit', [color, scale] = HIT_LOOK[e.how];
    say('-' + e.dmg, e.x, e.y - e.r, color, scale);
    if (e.how === 'hit' || crit) { star(e.x, e.y, crit ? 15 : 9, color); burst(e.x, e.y, color, crit ? 18 : 8, 5); }
    if (e.how === 'burn') flames(e.x, e.y, 8, 2); if (e.how === 'poison') burst(e.x, e.y, GREEN, 8, 2);
    if (e.how === 'block') { burst(e.x, e.y + e.r, '#b9c6e8', 8, 4); tone(700, .08, { type: 'square', vol: .04, slide: .8 }); }
    else { knock[run.cls](1); tone(crit ? 260 : 170, .12, { type: 'sawtooth', slide: .5, vol: crit ? .12 : .05 }); }
    if (crit && !calm) freeze = 3;
    jolt(crit ? 6 : 2);
  },
  kill(e) {
    const big = BIG[e.kind]; shatter(e.kind, e.x, e.y); smoke(e.x, e.y, big ? 30 : 10, big ? 4 : 2.2); ring(e.x, e.y, e.r * 2.2, BONE); star(e.x, e.y, big ? 34 : 18, BONE); loot(e.x, e.y, big ? 24 : 5);
    scorch(e.x, e.y + 10, big ? 20 : 8); noise(.18, .2); if (!calm) freeze = big ? 14 : 5; jolt(big ? 16 : 6); if (big) whiteFlash = 1;
  },
  boom(e) { ring(e.x, e.y, 120, '#f5edd0'); ring(e.x, e.y, 90, FIRE); star(e.x, e.y, 36, '#f5edd0'); flames(e.x, e.y, 44, 8); smoke(e.x, e.y, 22, 5); scorch(e.x, e.y, 26); noise(.4, .4); jolt(12); if (!calm) whiteFlash = .5; },
  heal(e) { say('+' + e.n, e.x, e.y - 10, GREEN); burst(e.x, e.y, GREEN, 8, 1.5, { rise: .8 }); tone(520, .15, { slide: 1.5, vol: .05 }); },
  freeze(e) { say('BEKU', e.x, e.y - 16, ICE); ring(e.x, e.y, 34, ICE); burst(e.x, e.y, ICE, 16, 4); tone(1200, .2, { slide: .6, vol: .05 }); },
  catch(e) { say(`+${e.n} BLOCK`, e.x, e.y - 18, ICE); ring(HERO.x, HERO.y, 40, ICE); tone(440, .12, { slide: 1.5 }); },
  summon(e) { ring(e.x, e.y, 40, '#8f7cb8'); smoke(e.x, e.y, 12); tone(120, .25, { slide: 1.8, vol: .08 }); },
  skill(e) {
    const { id } = e, balls = calm ? e.balls.slice(0, 3) : e.balls;
    for (const b of balls) {
      if (id === 'dunk') { ring(b.x, b.y, 110, FIRE); ring(b.x, b.y, 80, '#f5edd0'); flames(b.x, b.y, 40, 8); scorch(b.x, b.y, 16); }
      else if (id === 'turbo') { flames(b.x, b.y, 16, 4); ring(b.x, b.y, 40, FIRE); }
      else { ring(b.x, b.y, 44, GOLD); star(b.x, b.y, 18, BONE); burst(b.x, b.y, id === 'tendangan' ? '#7fb894' : '#aed2db', 16, 6); }
    }
    if (id === 'setrum') for (const f of fight.enemies) if (solid(f) || fight.tick - f.hurtAt < 2) for (let k = 0; k < 1; k += .05) bit(e.balls[0].x + (f.x - e.balls[0].x) * k + (Math.random() - .5) * 16, e.balls[0].y + (f.y - e.balls[0].y) * k + (Math.random() - .5) * 16, { color: k * 20 & 1 ? '#f5edd0' : ICE, size: 2, fade: .07 });
    if (id === 'pagar') { ring(HERO.x, HERO.y, 70, ICE); burst(HERO.x, HERO.y, ICE, 20, 5); }
    noise(.2, .18); tone(id === 'pagar' ? 180 : 300, .25, { slide: id === 'esmambo' ? .5 : 2, vol: .12 }); jolt(6);
  },
  wave() { say('GELOMBANG KEDUA!', 200, 260, GOLD); tone(140, .4, { type: 'sawtooth', slide: 1.8, vol: .08 }); jolt(7); },
  douse(e) { say('DINGIN', e.x, e.y - 22, ICE); smoke(e.x, e.y, 14, 2.5); burst(e.x, e.y, ICE, 14, 4); noise(.25, .12); },
  buff(e) { say('+1', e.x + 18, e.y - 14, RED); burst(e.x, e.y, '#c98fae', 6, 2, { rise: .6 }); tone(330, .1, { slide: 1.4, vol: .04 }); },
  steal(e) { say(`-${e.n} KOIN`, HERO.x, 530, GOLD); burst(HERO.x, HERO.y, GOLD, 8, 4); tone(900, .2, { type: 'square', slide: .4, vol: .04 }); },
  shift() { say('PINDAH JALUR', 200, 300, BONE); for (const w of fight.walls) smoke((w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2, 4); noise(.3, .25); tone(220, .4, { type: 'square', slide: .7, vol: .05 }); jolt(8); },
  dive(e) { say('MENYELAM', e.x, e.y, ICE); ring(e.x, e.y, 70, '#6fb0b8'); burst(e.x, e.y, '#8fc8cc', 22, 5); noise(.3, .14); tone(220, .35, { slide: .4, vol: .08 }); },
  crate(e) { ring(e.x, e.y, 46, '#c9965c'); smoke(e.x, e.y, 14, 3); burst(e.x, e.y, '#c4884a', 12, 4); tone(80, .2, { slide: .5, vol: .18 }); noise(.12, .22); jolt(7); },
  zap(e) { say('-2 PANTULAN', e.x, e.y - 22, GOLD); for (let i = 0; i < 10; i++) bit(e.x + (Math.random() - .5) * 40, e.y + (Math.random() - .5) * 40, { color: i % 2 ? '#f5edd0' : GOLD, size: 2, fade: .07 }); tone(980, .12, { type: 'square', slide: .5, vol: .05 }); },
  snatch(e) { say(e.n ? 'NYOLONG +' + e.n : 'NYOLONG', e.x2, e.y2 - 16, GOLD); for (let k = 0; k < 1; k += .1) bit(e.x + (e.x2 - e.x) * k, e.y + (e.y2 - e.y) * k, { color: '#f4f4f0', size: 2, fade: .05 }); tone(1100, .16, { slide: 1.5, vol: .05 }); },
  attack(e) {
    star(e.x, e.y, 10, e.big ? FIRE : RED); bolts.push({ x: e.x, y: e.y, life: 1, color: e.big ? FIRE : BODY[e.kind], size: e.big ? 5 : 2 });
    if (e.soaked) { say('TAHAN ' + e.soaked, 290, 556, ICE); ring(HERO.x, HERO.y, 34, ICE); }
    if (!e.dmg) return tone(600, .08, { type: 'square', vol: .04 });
    say('-' + e.dmg, HERO.x, 528, RED, 2); redFlash = 1; heroHurt = 12; burst(HERO.x, HERO.y, RED, 14, 5); jolt(e.big ? 16 : 7); noise(.14, .22);
  },
  revive() { say('BANGKIT!', 200, 480, GOLD, 2); ring(200, 560, 170, GOLD); loot(200, 500, 20); jingle([0, 4, 7, 10]); },
  doors() { for (const d of fight.doors) { smoke(d.x, 10, 10, 3); ring(d.x, 14, 44, GOLD); } tone(120, .5, { type: 'sawtooth', slide: 1.8, vol: .06 }); noise(.35, .15); jingle([4, 7, 9], .1); jolt(4); },
  won() { wonTimer = 60; slow = calm ? 0 : 36; jingle([2, 4, 5, 7]); },
  lost() { wonTimer = 70; jingle([4, 2, 1, 0], .16); jolt(16); smoke(HERO.x, HERO.y, 24, 4); },
};

// ---------- Gambar ----------

// Arena digambar ke kanvas kecil, lalu diperbesar dengan kelipatan bulat supaya pixel tetap tajam.
const low = newCanvas(VW, VH), g = low.getContext('2d'), decals = newCanvas(VW, VH);
g.imageSmoothingEnabled = false;
const theme = () => PLACES[run ? actOf(run) : 0];

function box(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function disc(x, y, r, c) { g.fillStyle = c; for (let d = -r; d <= r; d++) { const half = Math.floor(Math.sqrt(r * r - d * d) + .35); g.fillRect(x - half, y + d, half * 2 + 1, 1); } }
function hoop(x, y, r, c, t = 1, dashes = 0, turn = 0) {
  g.fillStyle = c;
  for (let i = 0, n = Math.ceil(r * 7); i < n; i++) if (!dashes || Math.floor(i / n * dashes * 2 + turn) % 2 === 0) g.fillRect(Math.round(x + Math.cos(i / n * 6.2832) * r), Math.round(y + Math.sin(i / n * 6.2832) * r), t, t);
}
function glow(x, y, r, c, a) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; for (const k of [1, .66, .36]) disc(x, y, Math.round(r * k), c); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
const words = new Map();
function text(s, x, y, color = BONE, scale = 1, rim = INK) {
  const key = s + color + scale + rim;
  if (!words.has(key)) { if (words.size > 500) words.clear(); words.set(key, textImage(String(s), color, scale, rim)); }
  const img = words.get(key); g.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height / 2));
}

function drawFoe(e, i) {
  if (e.hp <= 0) return;
  const t = fight.tick, big = !!BIG[e.kind], walking = Math.hypot(e.tx - e.x, e.ty - e.y) > 2, f = (walking ? t >> 2 : (t >> 4) + i) & 1;
  const age = t - e.hurtAt, born = Math.min(1, (t - e.bornAt + 1) / 14), r = Math.round(e.r / PX);
  e.sx = e.sx === undefined ? e.x : e.sx + (e.x - e.sx) * .35; e.sy = e.sy === undefined ? e.y : e.sy + (e.y - e.sy) * .35; // dorongan terlihat meluncur, bukan melompat
  const cx = px(e.sx) + (age < 8 ? (t & 2 ? 1 : -1) : 0), cy = py(e.sy), lift = Math.round((1 - born) * 26) + (e.kind === 'drone' || e.kind === 'camar' ? 4 + Math.round(Math.sin(t * .1 + i)) : 0);
  const hot = e.kind === 'ekskavator' ? slams(fight, e) : e.kind === 'inti' ? coreHot(fight) : e.kind === 'bom' && e.fuse === 1, s = foeSprite(e.kind, f, hot);
  const x = cx - (big ? 36 : 16), y = cy - (big ? 36 : 18) - lift;
  g.globalAlpha = .3; disc(cx, cy + 1, r, INK); g.globalAlpha = 1;
  hoop(cx, cy, r, e.elite ? GOLD : '#d27a80', 1, 4, t * .02);
  if (e.kind === 'magnet' && !e.frozen) for (const k of [0, .5]) { const z = 1 - (t * .012 + k) % 1; g.globalAlpha = .45 * z; hoop(cx, cy, Math.round(z * PULL / PX), '#b98fa0', 1, 10); g.globalAlpha = 1; }
  if (e.kind === 'sniper' && e.locked && !e.frozen && fight.phase !== 'flight') { const hx = px(HERO.x), hy = py(HERO.y); for (let k = t * .01 % .04; k < 1; k += .04) box(Math.round(cx + (hx - cx) * k), Math.round(cy + (hy - cy) * k), 1, 1, RED); hoop(hx, hy, 14, RED, 1, 4, t * .04); }
  if (e.kind === 'inti') { hoop(cx, cy, r + 5, hot ? FIRE : '#82a9cc', 2, 6, t * .04); text(hot ? 'PANAS 4+' : 'PANAS <4', cx, cy + 41, hot ? FIRE : ICE); }
  if (e.kind === 'satpam' && !e.frozen) { g.globalAlpha = .5; hoop(cx, cy, Math.round(GUARD / PX), '#8fa6d0', 1, 16, t * .02); g.globalAlpha = 1; }
  if (guardedBy(fight, e)) hoop(cx, cy, r + 3, '#8fa6d0', 1, 6, -t * .03);
  if (e.kind === 'ratu') { const k = Math.round((1 - bargain(e)) * 100); text(k > 0 ? `DISKON ${k}%` : k ? `NAIK ${-k}%` : 'HARGA PAS', cx, cy + 41, k > 0 ? '#eda3bf' : GOLD); }
  if (e.kind === 'buaya' && e.ethereal) for (const k of [0, .5]) { const z = (t * .012 + k) % 1; g.globalAlpha = .6 * (1 - z); hoop(cx, cy + 8, 12 + z * 26, '#8fc8cc', 1); g.globalAlpha = 1; }
  if (warded(fight, e)) { hoop(cx, cy, r + 5, GOLD, 2, 8, t * .05); glow(cx, cy, r + 4, '#6a5a1a', .25); }
  if (e.elite) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(s.tint(GOLD), x + dx, y + dy);
  g.globalAlpha = e.ethereal ? .38 : born;
  g.drawImage(s.image, x + (e.ethereal && t % 40 < 4 ? 3 : 0), y);
  if (age < 5) g.drawImage(s.tint('#ffffff'), x, y);
  if (e.frozen) { g.globalAlpha = .6; g.drawImage(s.tint(ICE), x, y); }
  g.globalAlpha = 1;
  if (e.kind === 'bom') text(e.fuse, cx, cy + 5 - lift, hot ? RED : GOLD, 1, null);

  const w = big ? 64 : e.elite ? 30 : 22, bx = cx - w / 2, by = cy - (big ? 40 : 23);
  box(bx - 1, by - 1, w + 2, 5, INK); box(bx, by, w, 3, '#5a2a4e'); const fill = Math.ceil(w * e.hp / e.maxHP);
  box(bx, by, fill, 3, e.elite || big ? '#d8aa57' : '#c95f50'); box(bx, by, fill, 1, e.elite || big ? '#ecdaa5' : '#e5a596');
  text(e.hp, cx, by - 4);
  const n = intent(run, fight, e), tx = Math.min(VW - 18, cx + r + 4), ty = cy + (big ? 20 : 9);
  if (n) { const tw = textWidth(String(n)) + 4; box(tx - 1, ty - 6, tw + 2, 11, INK); box(tx, ty - 5, tw, 9, '#b54d4d'); text(n, tx + tw / 2 + .5, ty, BONE, 1, null); }
  if (e.burn) text(e.burn, Math.max(17, cx - r - 6), cy - 3, FIRE);
  if (e.poison) text(e.poison, Math.max(17, cx - r - 6), cy + 6, GREEN);
}

function drawWalls() {
  const up = fight.walls.filter(w => standing(w) || w.type === 'sinar').map(w => [w, wallSprite(w)]), put = (w, s, img, dx = 0, dy = 0) => g.drawImage(img, px(w.x1) + s.ox + dx, py(w.y1) + s.oy + dy);
  g.globalAlpha = .3; for (const [w, s] of up) put(w, s, s.rim, 1, 4); g.globalAlpha = 1;
  for (const [w] of up) if (w.type === 'putar') { // bayangan posisi giliran berikutnya
    const a = w.angle + Math.PI / 4; for (let d = -SPIN; d <= SPIN; d += 7) box(px(w.cx + Math.cos(a) * d), py(w.cy + Math.sin(a) * d), 1, 1, BONE);
  }
  const dots = (x1, y1, x2, y2, c) => { for (let k = .14; k < .9; k += .18) box(px(x1 + (x2 - x1) * k), py(y1 + (y2 - y1) * k), 1, 1, c); };
  for (const [w] of up) if (w.type === 'sinar' && !w.on) dots(w.x1, w.y1, w.x2, w.y2, '#d98c98');
  if (alive(fight).some(e => e.kind === 'kereta')) for (const [w] of up) dots(W - w.x1, w.y1, W - w.x2, w.y2, BONE); // posisi dinding giliran berikutnya
  for (const [w, s] of up) put(w, s, s.rim);
  for (const [w, s] of up) put(w, s, s.top);
  for (const [w] of up) if (w.type === 'neon' && !w.lit || w.type === 'sinar' && w.on) for (const k of [.2, .5, .8]) glow(px(w.x1 + (w.x2 - w.x1) * k), py(w.y1 + (w.y2 - w.y1) * k), 8, w.type === 'neon' ? '#1f5f6e' : '#6e2a3a', .2 + Math.sin(fight.tick * .12) * .05);
}
function drawPortals() {
  for (const p of fight.portals) {
    const x = px(p.x), y = py(p.y), t = fight.tick;
    disc(x, y, 10, INK); hoop(x, y, 9, GOLD, 1, 8, t * .06); disc(x, y, 7, '#12304a');
    for (let i = 0; i < 22; i++) { const a = i * .5 + t * .08; box(Math.round(x + Math.cos(a) * i * .3), Math.round(y + Math.sin(a) * i * .3), 1, 1, i % 2 ? '#96c6ba' : '#35a6b5'); }
    glow(x, y, 13, '#1a5a5a', .3);
  }
}
function drawItems() {
  for (const it of fight.items) {
    const x = px(it.x), y = py(it.y), up = Math.round(Math.sin(fight.tick * .08) * 1.5), s = thingSprite(it.type);
    g.globalAlpha = .3; disc(x, y + 6, 5, INK); g.globalAlpha = 1; glow(x, y, 11, '#6a5a2a', .22); hoop(x, y, 9, BONE, 1, 6, fight.tick * .03); g.drawImage(s.image, x - 7, y - 8 + up);
  }
}
const NPC = { x: 96, y: 256 }; // di sisi kiri, tidak menghalangi jalan ke pintu
function drawDoors() {
  if (!fight.doors) return;
  for (const [i, d] of fight.doors.entries()) {
    const x = px(d.x), on = fight.chosen === i, bob = fight.tick >> 4 & 1;
    g.globalAlpha = .16; for (let k = 0; k < 5; k++) box(x - 15 - k * 3, 26 + k * 6, 31 + k * 6, 6, '#f3dc9a'); g.globalAlpha = 1;
    const type = doorLook(d.type);
    g.drawImage(doorSprite(type).image, x - 24, -1); text(ROOM_NAME[type], x, 6, BONE, 1, null);
    const icon = iconSprite(type, on ? '#ffffff' : INK, null).image; box(x - 8, 30 + bob, 17, 15, INK); box(x - 7, 31 + bob, 15, 13, on ? '#7fb27e' : '#ecd9a0'); g.drawImage(icon, x - 5, 32 + bob);
  }
}
// Lapak tiap tokoh, supaya jasanya terbaca sebelum bicara.
const STALLS = {
  shop(x, y) { table(x, y, '#a8794c'); for (const [i, k] of ['nasipadang', 'kopi', 'gorengan'].entries()) g.drawImage(artSprite(k).image, x - 30 + i * 21, y - 8, 18, 18); },
  cards(x, y) { box(x - 40, y - 4, 80, 34, '#3f3470'); box(x - 38, y - 2, 76, 30, '#5a4a94'); for (let i = 0; i < 5; i++) { const c = ['#8d97a8', '#8d97a8', '#5f93bd', '#9a78c2', '#dfb04e'][i], cx = x - 34 + i * 14, cy = y + 3 - (i === (fight.tick >> 5) % 5 ? 2 : 0); box(cx, cy, 12, 17, INK); box(cx + 1, cy + 1, 10, 15, CREAM); box(cx + 2, cy + 2, 8, 8, c); } },
  coach(x, y) { for (const d of [-30, -14, 2]) { box(x + d, y + 16, 9, 3, '#b55f3a'); box(x + d + 2, y + 9, 5, 7, '#d9774a'); box(x + d + 2, y + 12, 5, 2, CREAM); } box(x + 24, y - 34, 3, 62, '#6b4a34'); box(x + 18, y - 34, 18, 3, '#6b4a34'); box(x + 30, y - 28 + Math.round(Math.sin(fight.tick * .05)), 12, 30, INK); box(x + 31, y - 27 + Math.round(Math.sin(fight.tick * .05)), 10, 28, '#b0564c'); },
  treasure(x, y) { for (const [dx, dy] of [[-36, 8], [-20, 10], [-28, -5], [18, 9]]) g.drawImage(prop('peti').image, x + dx, y + dy); },
  rest(x, y) { // tenda dan api unggun
    const t = fight.tick; g.globalAlpha = .3; box(x + 16, y + 17, 56, 4, INK); g.globalAlpha = 1; g.drawImage(tentSprite().image, x + 12, y - 26); glow(x - 24, y + 12, 24, '#80401a', .28 + Math.sin(t * .15) * .05);
    for (let i = 0; i < 5; i++) { const n = [4, 7, 10, 7, 4][i] + Math.round(Math.sin(t * .22 + i * 1.9) * 2); box(x - 32 + i * 3, y + 14 - n, 4, n, '#e0703f'); box(x - 31 + i * 3, y + 14 - (n >> 1), 2, n >> 1, '#f3dc9a'); } g.drawImage(logSprite().image, x - 36, y + 9);
    for (let i = 0; i < 3; i++) { const k = (t * .6 + i * 14) % 42; box(x - 25 + Math.round(Math.sin(k * .2 + i) * 4), y + 4 - k, 1, 1, k < 26 ? '#f0c050' : '#a85148'); }
  },
  loan(x, y) { table(x, y, '#5a4a6e'); for (let i = 0; i < 4; i++) box(x - 28 + i * 9, y + 1 - i % 2 * 3, 7, 5 + i % 2 * 3, i % 2 ? '#dfb04e' : '#c9983e'); box(x + 14, y - 4, 14, 10, '#7a5238'); },
  event() {},
};
function table(x, y, c) { box(x - 35, y + 6, 70, 20, INK); box(x - 34, y + 7, 68, 18, c); box(x - 34, y + 7, 68, 3, shade(c, .25)); }
function drawCalm() {
  if (isFight(run.room)) return;
  const x = px(NPC.x), y = py(NPC.y), who = ROOM_NPC[run.room], bob = fight.tick >> 5 & 1;
  if (who) g.drawImage(npcSprite(who).image, x - 16, y - 30 + bob);
  STALLS[run.room](x, y);
  if (!who && roomPanel) { // hilang setelah pilihannya diambil
    g.globalAlpha = .3; disc(x, y + 14, 16, INK); g.globalAlpha = 1; glow(x, y, 24, '#5a4a2a', .25); g.drawImage(artSprite(calmEvent.art).image, x - 21, y - 24 - bob, 42, 42); }
  if (who) { text(NAMES[who].toUpperCase(), x, y + 38, GOLD); text(ROLES[who].toUpperCase(), Math.max(x, 14 + textWidth(ROLES[who]) / 2 + 2), y + 48, '#d5d9e2'); }
  if (roomPanel) { box(x - 5, y - 44 - bob, 11, 13, INK); box(x - 4, y - 43 - bob, 9, 11, GOLD); text('!', x + .5, y - 37 - bob, INK, 1, null); }
}
function drawHero(shot) {
  const want = heroPose(shot), door = fight.phase === 'leave' && fight.doors[fight.chosen], k = door ? Math.min(1, walk / 34) : 0, ease = swing ? .75 : .28;
  heroAt.x += (want.x - heroAt.x) * ease; heroAt.y += (want.y - heroAt.y) * ease;
  const x = Math.round(heroAt.x * (1 - k) + (door ? px(door.x) : 0) * k), y = Math.round((heroAt.y + arrive * 34) * (1 - k) + 24 * k) - (k && k < 1 ? walk >> 2 & 1 : 0);
  const moving = Math.hypot(want.x - heroAt.x, want.y - heroAt.y) > 1.5 || k && k < 1, s = heroSprite(run.cls, (moving ? fight.tick >> 2 : fight.tick >> 4) & 1, true, want.pose);
  g.globalAlpha = .3; disc(x, y + 2, 10, INK); g.globalAlpha = 1; if (!fight.doors) hoop(px(HERO.x), py(HERO.y), 11, fight.block ? ICE : '#82a9cc', 1, 4, -fight.tick * .02);
  if (fight.phase === 'lost') g.globalAlpha = .45;
  g.drawImage(s.image, x - 16, y - 18); if (heroHurt > 6) g.drawImage(s.tint(RED), x - 16, y - 18);
  g.globalAlpha = 1;
  const w = 34, hx = px(HERO.x), fill = Math.ceil(w * run.hp / run.maxHP); box(hx - w / 2 - 1, 323, w + 2, 6, INK); box(hx - w / 2, 324, w, 4, '#3a4a42'); box(hx - w / 2, 324, fill, 4, '#7fb27e'); box(hx - w / 2, 324, fill, 1, '#bcdab5');
}
const mask = newCanvas(VW, VH);
function drawTwist() {
  const t = fight.tick;
  if (fight.twist === 'hujan') for (let i = 0; i < 95; i++) { const y = (i * 53 + t * 6) % 360 - 20, x = (i * 37 + 400 - t * 1.5 + y * -.2) % 230; g.globalAlpha = .6; box(Math.round(x), Math.round(y), 1, 8, '#d3e6f2'); if (i % 5 === 0) { g.globalAlpha = .35 * (1 - (t + i * 7) % 24 / 24); hoop(i * 71 % 190 + 15, i * 97 % 280 + 30, (t + i * 7) % 24 / 5 + 1, '#cfe4f0'); } g.globalAlpha = 1; }
  if (fight.twist === 'gelap' && fight.phase !== 'door' && fight.phase !== 'leave') { // gelap, kecuali di sekitar sumber cahaya
    const m = mask.getContext('2d'); m.globalCompositeOperation = 'source-over'; m.globalAlpha = 1; m.clearRect(0, 0, VW, VH); m.fillStyle = '#12141de0'; m.fillRect(0, 0, VW, VH); m.globalCompositeOperation = 'destination-out';
    const light = (x, y, r) => { for (const k of [1, .75, .5]) { m.globalAlpha = .5; m.beginPath(); for (let d = -r * k | 0; d <= r * k; d += 2) { const half = Math.sqrt((r * k) ** 2 - d * d) & ~1; m.rect(x - half, y + d, half * 2, 2); } m.fill(); } };
    light(px(ORIGIN.x), py(ORIGIN.y), 62); for (const b of fight.balls) light(px(b.x), py(b.y), 46); for (const e of alive(fight)) light(px(e.x), py(e.y), e.burn ? 30 : 17); for (const it of fight.items) light(px(it.x), py(it.y), 14); for (const w of fight.walls) if (w.type === 'neon') light(px((w.x1 + w.x2) / 2), py((w.y1 + w.y2) / 2), 24);
    g.drawImage(mask, 0, 0);
  }
}
const handSprite = () => cached('hand', () => sprite(18, 22, p => { p.block(6, 2, 4, 12, '#f1d9be'); p.block(9, 8, 4, 8, '#f1d9be'); p.block(12, 9, 4, 7, '#f1d9be'); p.block(3, 11, 13, 9, '#f1d9be'); p.rect(1, 10, 4, 5, '#f1d9be'); p.rect(4, 19, 11, 2, '#5f86ad'); }));
function drawHand() {
  if (!tutor || !TUTOR[tutor.step].hand || drag || !canAim()) return;
  const k = fight.tick % 100, go = Math.min(1, Math.max(0, (k - 18) / 46)), x = 110 + go * 9, y = 150 + go * 52; if (k > 82) return;
  g.globalAlpha = .5; hoop(110, 148, 8, BONE, 1, 6); for (let i = 0; i < go * 6; i++) box(Math.round(110 + i * 1.6), 150 + i * 9, 2, 2, BONE); g.globalAlpha = 1; g.drawImage(handSprite().image, Math.round(x - 7), Math.round(y));
}
function drawCut() {
  const image = cutPage(cut), size = Math.max(1, Math.round(canvas.clientWidth * (devicePixelRatio || 1) / CW));
  if (canvas.width !== CW * size) { canvas.width = CW * size; canvas.height = CH * size; }
  ctx.imageSmoothingEnabled = false; ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
}

// Pola bola mengikuti pemain, garis tepinya mengikuti panas.
function drawBall(b) {
  const x = px(b.x), y = py(b.y), small = b.power < .6 && b.n > 0, r = Math.round(b.r / PX), hot = b.charged ? ICE : heatColor(b.heat);
  const s = ballSprite(has(run, 'bowling') && !small ? 'bowling' : BALL_OF[run.cls], r, (b.roll || 0) / r, Math.atan2(b.vy, b.vx), b.n), at = r + 2;
  g.globalAlpha = .3; disc(x + 1, y + 3, r, INK); g.globalAlpha = 1;
  if (b.heat >= 2 || b.charged) glow(x, y, r + 3 + Math.min(5, b.heat), b.charged ? '#2a5f6c' : '#6e4226', .3);
  if (b.heat || b.charged) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(s.tint(hot), x - at + dx, y - at + dy);
  g.drawImage(s.image, x - at, y - at);
}

// Cara tiap pemain melepas bola. CONTACT = tick dari jari dilepas sampai bola melesat.
const CONTACT = { sueb: 8, yono: 8, tikno: 9 };
const canAim = () => fight.phase === 'aim' && !swing && !demo;
const pullNow = () => keys !== null ? .75 : drag ? Math.max(0, Math.min(1, (Math.hypot(drag.x - drag.sx, drag.y - drag.sy) - 14) / 96)) : 0;
function launch(angle, power) { shotAngle = angle; shotPower = power; swing = { t: 0 }; }
function stepSwing() {
  if (!swing) return;
  const at = CONTACT[run.cls];
  if (++swing.t === at && shoot(run, fight, shotAngle, Math.round(3 + shotPower * 4)) && !demo) store.set('aimed', true);
  if (swing.t > at + 14) swing = null;
}
// Posisi dan pose pemain: berdiri di belakang bola sesuai arah bidik, lalu bergerak ke bola saat dilepas.
function heroPose(shot) {
  const at = CONTACT[run.cls], a = swing ? shotAngle : shot, go = swing ? Math.min(1, swing.t / at) : 0, k = swing ? shotPower : pull;
  const home = { x: px(HERO.x), y: fight.doors ? 236 : py(HERO.y) + 3 };
  if (a === null || swing && swing.t > at + 8) return { ...home, pose: '' };
  const far = { sueb: 21 + k * 15, yono: 24 + k * 6, tikno: 22 + k * 5 }[run.cls], near = { sueb: 13, yono: 19, tikno: 17 }[run.cls], d = far + (near - far) * go;
  const pose = run.cls === 'sueb' ? swing ? swing.t >= at - 2 ? 'tendang' : '' : k > .12 ? 'ayun' : '' : run.cls === 'yono' ? 'raket' : 'angkat';
  return { x: Math.max(24, Math.min(196, px(ORIGIN.x) - Math.cos(a) * d)), y: Math.min(312, py(ORIGIN.y) - Math.sin(a) * d), pose };
}
// Raket Pak Yono: ditarik ke belakang, diayun melewati bola, lalu lanjut sampai seberang badan. `go` = 0 ancang-ancang, 1 kena bola, 2 selesai.
function drawRacket(a, k, go) {
  const side = { x: -Math.sin(a), y: Math.cos(a) }, hx = heroAt.x + side.x * 8 + Math.cos(a) * 3, hy = heroAt.y + side.y * 8 + Math.sin(a) * 3;
  const meet = Math.atan2(py(ORIGIN.y) - hy, px(ORIGIN.x) - hx), back = a + .7 + k * 1.7, th = go <= 1 ? back + (meet - back) * go * go : meet - (go - 1) * 1.9, c = Math.cos(th), s = Math.sin(th);
  const at = (d, w) => [hx + c * d - s * w, hy + s * d + c * w], head = [];
  for (let i = 0; i < 30; i++) head.push(at(17 + Math.cos(i * .2094) * 7, Math.sin(i * .2094) * 5.4));
  const dot = ([x, y], t, color) => box(Math.round(x - t / 2), Math.round(y - t / 2), t, t, color);
  for (let d = 0; d < 11; d++) dot(at(d, 0), 4, INK); for (const p of head) dot(p, 4, INK);
  g.globalAlpha = .8; for (let d = 12; d < 23; d += 2) for (let w = -4; w < 5; w += 2) if (((d - 17) / 6.4) ** 2 + (w / 4.8) ** 2 < 1) dot(at(d, w), 1, CREAM); g.globalAlpha = 1;
  for (let d = 0; d < 11; d++) dot(at(d, 0), 2, d < 7 ? '#8a5a34' : RED); for (const p of head) dot(p, 2, '#cf5a4c');
}
function drawLauncher(shot) {
  const ready = fight.phase === 'aim', o = { x: px(ORIGIN.x), y: py(ORIGIN.y) }, at = CONTACT[run.cls], before = ready && (!swing || swing.t < at), aiming = shot !== null && !swing;
  pull += ((ready && !swing ? pullNow() : 0) - pull) * .5;
  const c = pull > .96 ? '#cf6a58' : pull > .5 ? '#d8aa57' : '#c3c8d4', jitter = pull > .96 && !calm ? Math.round(Math.random() * 2 - 1) : 0;
  if (run.cls === 'yono' && (aiming || swing && swing.t < at + 10)) drawRacket(swing ? shotAngle : shot, swing ? shotPower : pull, swing ? swing.t / at : 0);
  if (before) {
    let x = o.x, y = o.y;
    if (run.cls === 'yono') y -= swing ? Math.sin(swing.t / at * Math.PI) * 9 : 0; // bola dilambungkan sedikit sebelum dipukul
    if (run.cls === 'tikno') { // didribel, diangkat, lalu dilempar
      const hand = { x: heroAt.x, y: heroAt.y - 21 }, idle = { x: heroAt.x + 13, y: heroAt.y + 11 - Math.abs(Math.sin(fight.tick * .11)) * 13 }, k = swing ? swing.t / at : 0;
      const from = aiming || swing ? hand : idle; x = from.x + (o.x - from.x) * k; y = from.y + (o.y - from.y) * k - Math.sin(k * Math.PI) * 6;
      if (!aiming && !swing) { g.globalAlpha = .28; disc(Math.round(idle.x), Math.round(heroAt.y + 15), 4, INK); g.globalAlpha = 1; }
    }
    drawBall({ ...makeBalls(run, shot ?? shotAngle)[0], x: (x + jitter - OX) * PX, y: (y - OY) * PX, roll: run.cls === 'tikno' ? fight.tick * .4 : 0 });
  }
  if (aiming) { // cincin tenaga di sekitar titik lepas
    g.globalAlpha = .4; hoop(o.x, o.y, 12, INK, 2); g.globalAlpha = 1;
    for (let i = 0, n = Math.round(76 * pull); i < n; i++) { const q = -1.5708 + i / 76 * 6.2832; box(Math.round(o.x + Math.cos(q) * 12), Math.round(o.y + Math.sin(q) * 12), 2, 2, c); }
  }
  if (drag && !swing) { // joystick di bawah jari
    const sx = px(drag.sx), sy = py(drag.sy), d = Math.hypot(drag.x - drag.sx, drag.y - drag.sy), k = Math.min(1, 46 / (d / PX || 1)), kx = Math.round(sx + (drag.x - drag.sx) / PX * k), ky = Math.round(sy + (drag.y - drag.sy) / PX * k);
    g.globalAlpha = .35; hoop(sx, sy, 10, BONE, 1, 8); for (let i = 1; i < 6; i++) box(Math.round(sx + (kx - sx) * i / 6), Math.round(sy + (ky - sy) * i / 6), 2, 2, BONE); disc(kx, ky, 6, c); g.globalAlpha = .8; hoop(kx, ky, 7, BONE); g.globalAlpha = 1;
    if (d < 14 && drag.armed) text('BATAL', o.x, o.y - 20, '#d5d9e2');
  }
}

function aim() {
  if (keys !== null) return keys;
  if (!drag) return null;
  const dx = drag.x - drag.sx, dy = drag.y - drag.sy;
  if (Math.hypot(dx, dy) < 14) return null; // tarikan pendek = batal
  return clampAngle(Math.atan2(Math.min(-.01, -dy), -dx));
}
const clampAngle = a => Math.min(-.08, Math.max(-Math.PI + .08, a));

let plan = null, planKey = '';
function drawAim(angle) {
  const key = angle + '/' + fight.turn;
  if (key !== planKey) { planKey = key; plan = preview(run, fight, angle); }
  const { path, hits } = plan;
  let walked = -(fight.tick * .6 % 12); // titik berjalan searah bola
  for (let i = 1; i < path.length; i++) if (!path[i].jump) {
    const a = path[i - 1], b = path[i], len = Math.hypot(b.x - a.x, b.y - a.y), c = heatColor(b.n);
    g.globalAlpha = Math.max(.45, 1 - b.n * .12);
    for (; walked < len; walked += 12) if (walked >= 0) { const x = px(a.x + (b.x - a.x) * walked / len), y = py(a.y + (b.y - a.y) * walked / len); box(x - 2, y - 2, 4, 4, INK); box(x - 1, y - 1, 2, 2, c); }
    walked -= len;
  }
  g.globalAlpha = 1;
  const end = path[path.length - 1]; hoop(px(end.x), py(end.y), 5, INK, 2); hoop(px(end.x), py(end.y), 5, GOLD);
  for (const e of alive(fight)) {
    const sum = hits.reduce((n, p) => p.id === fight.enemies.indexOf(e) ? n + p.dmg : n, 0), up = fight.tick >> 3 & 1;
    if (sum) text(sum >= e.hp ? 'KO!' : '-' + sum, px(e.x), py(e.y) - (BIG[e.kind] ? -8 : 36) - up, GOLD, BIG[e.kind] ? 2 : 1);
  }
}

// Balon suara bos, di bawah badannya. Hilang selama pemain membidik supaya tidak menutupi garis bidik.
const bossNow = () => fight.enemies.find(e => e.boss && e.hp > 0);
const PITCH = { motor: 150, juragan: 190, ratu: 420, ekskavator: 90, buaya: 120, kapten: 165, kereta: 210, inti: 300 };
function speak(mood, sure) {
  const b = bossNow();
  if (!b || demo || barkRest > 0 && !sure) return;
  const list = BOSS_BARK[b.kind][mood], fresh = list.filter(t => !bark || t !== bark.full), full = pick(fresh.length ? fresh : list), lines = [''];
  for (const w of full.split(' ')) { const i = lines.length - 1; if (textWidth(lines[i] + ' ' + w) > 112) lines.push(w); else lines[i] = (lines[i] + ' ' + w).trim(); }
  bark = { full, lines, t: 0 }; barkRest = 230;
  for (let i = 0; i < 4; i++) tone(PITCH[b.kind] * (1 + (i * 3 % 4) * .08), .05, { type: 'square', vol: .025, delay: i * .07 });
}
// Memilih ucapan dari kejadian pertarungan. Ucapan `block` sekaligus petunjuk cara mengalahkannya.
function listen(e) {
  const b = bossNow(); if (!b) return;
  if (e.t === 'hit' && fight.enemies[e.id] === b) {
    if (!barkLow && b.hp < b.maxHP * .35) { barkLow = true; speak('low', true); }
    else if (e.how === 'block') speak('block'); else if (e.how === 'crit' || e.dmg > b.maxHP * .12) speak('hurt');
  } else if (e.t === 'attack' && e.kind === b.kind) speak(e.big ? 'skill' : 'attack');
  else if (['steal', 'shift', 'crate', 'dive'].includes(e.t) || e.t === 'summon' && fight.phase === 'enemy') speak('skill');
}
function drawBark() {
  const b = bossNow(); if (!bark || bark.t > 150 || !b || drag || keys !== null) return;
  const w = Math.max(...bark.lines.map(textWidth)) + 12, h = bark.lines.length * 10 + 7, bx = px(b.sx === undefined ? b.x : b.sx), x = Math.round(Math.max(14, Math.min(206 - w, bx - w / 2))), y = py(b.y) + (['inti', 'ratu'].includes(b.kind) ? 51 : 43) + Math.max(0, 4 - bark.t);
  box(x, y - 1, w, h + 2, INK); box(x - 1, y, w + 2, h, INK); box(x, y, w, h, CREAM);
  const at = Math.max(x + 6, Math.min(x + w - 7, bx)); for (let i = 0; i < 5; i++) { box(at - i - 1, y - 5 + i, i * 2 + 3, 1, INK); if (i) box(at - i, y - 5 + i, i * 2 + 1, 1, CREAM); } // ekor balon
  bark.lines.forEach((line, i) => text(line, x + w / 2, y + 9 + i * 10, INK, 1, null));
}

function drawAmbient(scene) {
  const t = fight.tick;
  if (scene === 'mal') for (let i = 0; i < 6; i++) { const k = (t + i * 37) % 120, n = k < 8 ? 2 : 1, x = 24 + i * 61 % 176, y = 40 + i * 97 % 260; if (k < 16) { box(x - n, y, n * 2 + 1, 1, '#e8dce6'); box(x, y - n, 1, n * 2 + 1, '#e8dce6'); } } // kilap lantai
  if (scene === 'kolong') for (let i = 0; i < 5; i++) { const k = (t + i * 29) % 90; g.globalAlpha = .5 * (1 - k / 90); hoop(94 + i * 17 % 34, 50 + i * 59, 1 + k / 12, '#8fc8cc'); g.globalAlpha = 1; } // tetesan air
  if (scene === 'pelabuhan') for (let i = 0; i < 12; i++) box((i % 2 ? 212 : 3) + Math.round(Math.sin(t * .04 + i) * 2), 22 + i * 25, 5, 1, '#8fc0d0'); // ombak
  if (scene === 'pasar') {
    for (const [i, x] of [30, 72, 148, 190].entries()) glow(x, 18, 17, '#80401a', .2 + Math.sin(t * .09 + i * 2) * .04);
    for (let i = 0; i < 9; i++) { const x = 20 + (i * 47 + t * .12) % 180, y = 40 + (i * 71) % 250 + Math.sin(t * .03 + i) * 8; if ((t + i * 30) % 90 < 60) { box(Math.round(x), Math.round(y), 1, 1, '#ecdaa5'); glow(Math.round(x), Math.round(y), 3, '#6a5a1a', .25); } }
  }
  if (scene === 'pabrik') for (let i = 0; i < 4; i++) { const x = Math.round((i * 62 + t * .25) % 248) - 24; g.save(); g.beginPath(); g.rect(12, 150, 196, 24); g.clip(); g.globalAlpha = .55; g.drawImage(prop('peti').image, x, 154); g.restore(); } // kardus di ban berjalan
  if (scene === 'atap') { // bayangan awan dan burung
    g.globalAlpha = .1; for (const [x0, y, r] of [[0, 90, 26], [34, 100, 20], [-28, 104, 18], [150, 230, 24], [178, 240, 18]]) disc(Math.round((x0 + t * .15) % 300) - 40, y, r, INK); g.globalAlpha = 1;
    for (let i = 0; i < 3; i++) { const x = Math.round((t * .5 + i * 13) % 420) - 60, y = 130 + i * 9 - Math.round(t * .1 % 40), f = t >> 3 & 1; g.globalAlpha = .25; box(x - 3, y - f, 3, 1, INK); box(x, y, 1, 1, INK); box(x + 1, y - f, 3, 1, INK); g.globalAlpha = 1; }
  }
}

function drawStatus() {
  if (demo) return;
  const n = alive(fight).length, t = fight.tick; // pil jumlah musuh
  if (n) box(92, 1, 36, 15, INK), box(91, 2, 38, 13, INK), box(92, 2, 36, 12, '#3d4459'), g.drawImage(iconSprite('sword', '#aed2db').image, 95, 3), text(n, 116, 9);
  if (fight.limit && n) text(`TEMBAKAN ${Math.min(fight.turn, fight.limit)}/${fight.limit}`, 110, 24, GOLD);
  if (fight.twist === 'waktu' && n) text(fight.turn <= 4 ? `GILIRAN ${fight.turn}/4` : 'WAKTU HABIS', 110, 24, fight.turn <= 4 ? GOLD : RED);
  if (banner > 0) { // papan nama ruangan
    const up = Math.min(1, banner / 12), big = run.room === 'boss' ? ENEMIES[theme().boss].name.toUpperCase() : fight.twist ? TWISTS[fight.twist].name : run.room === 'bonus' ? 'GUDANG CELENGAN' : ROOM_NAME[run.room];
    g.globalAlpha = .85 * up; box(0, 136, VW, 34, INK); g.globalAlpha = up; text(`${theme().name.toUpperCase()}  ${spot(run.floor).step}/${theme().rooms}`, 110, 144, '#c3c8d4'); text(big, 110, 158, GOLD, big.length > 17 ? 1 : 2); g.globalAlpha = 1;
  }
  const plate = (x, icon, color, value, tint) => { g.globalAlpha = .75; box(x, 296, 38, 17, INK); g.globalAlpha = 1; g.drawImage(iconSprite(icon, color).image, x + 3, 299); text(value, x + 26, 305, tint); };
  if (fight.phase === 'aim') { const danger = incoming(run, fight); plate(16, 'sword', RED, danger, danger > fight.block ? '#e79a8e' : GREEN); }
  if (fight.block) plate(166, 'shield', '#82a9cc', fight.block, ICE);
  if (fight.phase === 'flight' && fight.balls.length && !fight.doors) {
    const { heat } = fight.balls[0], name = SKILLS[run.skill].name.toUpperCase(), w = Math.max(54, textWidth(name) + 8);
    g.globalAlpha = .75; box(14, 276, w, fight.skills ? 38 : 20, INK); g.globalAlpha = 1;
    text(`PANAS ${heat}`, 14 + w / 2, 282, heatColor(heat)); text('x' + (1 + heat * run.heatStep).toFixed(2), 14 + w / 2, 291);
    if (fight.skills) { box(16, 297, w - 4, 15, t >> 4 & 1 ? GOLD : '#d8aa57'); text(name, 14 + w / 2, 305, INK, 1, null); }
  }
}

function draw() {
  if (cut) return drawCut();
  const size = Math.max(1, Math.min(6, Math.ceil(canvas.clientWidth * (devicePixelRatio || 1) / VW))), { scene } = theme();
  if (canvas.width !== VW * size) { canvas.width = VW * size; canvas.height = VH * size; }
  g.drawImage(floorImage(scene), 0, 0);
  if (fight) {
    g.drawImage(decals, 0, 0); drawAmbient(scene); drawDoors(); drawCalm(); drawPortals(); drawWalls(); drawItems();
    fight.enemies.map((e, i) => [e, i]).sort((a, b) => a[0].y - b[0].y).forEach(([e, i]) => drawFoe(e, i));
    const shot = canAim() ? aim() : null; drawHero(shot); drawLauncher(shot);
    for (const [i, t] of trail.entries()) { const k = (i + 1) / trail.length; g.globalAlpha = k * .35; disc(px(t.x), py(t.y), Math.round(t.r / PX * k), t.color); } g.globalAlpha = 1;
    for (const r of rings) { g.globalAlpha = Math.min(1, r.life * 1.4); hoop(px(r.x), py(r.y), r.r / PX * (1 - r.life ** 2 * .85), r.color, r.life > .5 ? 2 : 1); } g.globalAlpha = 1;
    for (const b of bits) { g.globalAlpha = b.ramp === RAMP_SMOKE ? .45 : 1; const z = b.ramp === RAMP_SMOKE ? Math.round(b.size + (1 - b.life) * 3) : b.life < .3 ? 1 : Math.round(b.size); box(px(b.x) - (z >> 1), py(b.y) - (z >> 1), z, z, b.ramp ? b.ramp[Math.min(b.ramp.length - 1, Math.max(0, b.life * b.ramp.length | 0))] : b.color); }
    g.globalAlpha = 1;
    for (const s of stars) { const x = px(s.x), y = py(s.y), n = Math.round(s.r * s.life); box(x - n, y, n * 2 + 1, 1, s.color); box(x, y - n, 1, n * 2 + 1, s.color); disc(x, y, Math.round(n * .45), BONE); const d = Math.round(n * .55); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(x + a * d, y + b * d, 2, 2, s.color); }
    for (const b of fight.balls) { drawBall(b); if (b.power >= .7) text(b.left, px(b.x), py(b.y) - 10); }
    if (shot !== null) drawAim(shot);
    for (const b of bolts) { const k = 1 - b.life, x = px(b.x + (HERO.x - b.x) * k), y = py(b.y + (HERO.y - b.y) * k); glow(x, y, b.size + 4, '#803a1a', .3); disc(x, y, b.size + 1, INK); disc(x, y, b.size, b.color); box(x - 1, y - 1, 1, 1, BONE); }
    drawBark(); drawTwist(); drawStatus(); drawHand();
    for (const f of floats) if (f.life > .2 || fight.tick & 2) { const w = textWidth(f.text) * f.scale / 2; text(f.text, Math.max(12 + w, Math.min(208 - w, px(f.x))), Math.max(24, py(f.y)), f.color, f.scale); }
    if (redFlash > 0) { g.globalAlpha = redFlash * .22; for (let i = 0; i < 5; i++) { const d = i * 5; box(0, 0, VW, 22 - d, RED); box(0, VH - 22 + d, VW, 22 - d, RED); box(0, 0, 22 - d, VH, RED); box(VW - 22 + d, 0, 22 - d, VH, RED); } g.globalAlpha = 1; }
    if (whiteFlash > 0) { g.globalAlpha = whiteFlash * .6; box(0, 0, VW, VH, BONE); g.globalAlpha = 1; }
  }
  if (iris > 0) { // tirai lingkaran saat berpindah ruangan
    const r = Math.round((1 - iris) ** 1.5 * 230), cx = px(HERO.x), cy = fight && fight.phase === 'leave' ? 24 : 290;
    for (let y = 0; y < VH; y++) { const d = y - cy, half = Math.abs(d) < r ? Math.floor(Math.sqrt(r * r - d * d)) : -1, x = fight && fight.phase === 'leave' ? px(fight.doors[fight.chosen].x) : cx; if (half < 0) box(0, y, VW, 1, INK); else { box(0, y, x - half, 1, INK); box(x + half, y, VW, 1, INK); } }
  }
  const wobble = () => Math.round((Math.random() - .5) * shake / PX) * size;
  ctx.imageSmoothingEnabled = false; ctx.fillStyle = INK; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(low, Math.round(recoilX) * size + (shake ? wobble() : 0), Math.round(recoilY) * size + (shake ? wobble() : 0), canvas.width, canvas.height);
}

function animate() {
  const t = fight.tick;
  shake = shake < .6 ? 0 : shake * .87; redFlash = Math.max(0, redFlash - .05); whiteFlash = Math.max(0, whiteFlash - .12);
  recoilX *= .78; recoilY *= .78;
  if (heroHurt) heroHurt--;
  if (bark) bark.t++; if (barkRest > 0) barkRest--; else if (canAim() && !drag && keys === null && t % 420 === 419) speak('idle');
  for (const b of bits) {
    if (b.home && --b.home < 12) { const dx = HERO.x - b.x, dy = HERO.y - b.y, d = Math.hypot(dx, dy) || 1; b.vx = dx / d * 11; b.vy = dy / d * 11; if (d < 14) b.life = 0; }
    b.x += b.vx; b.y += b.vy - (b.rise || 0); b.vx *= b.drag; b.vy *= b.drag; b.life -= b.fade;
  }
  for (const f of floats) { f.y -= f.life > .85 ? 2.6 : .5; f.life -= .02; }
  for (const r of rings) r.life -= .05;
  for (const s of stars) s.life -= .12;
  for (const b of bolts) { b.life -= .1; const k = 1 - b.life; bit(b.x + (HERO.x - b.x) * k, b.y + (HERO.y - b.y) * k, { color: b.color, size: 2, fade: .08 }); }
  [bits, floats, rings, stars, bolts] = [bits, floats, rings, stars, bolts].map(list => list.filter(x => x.life > 0));
  for (const b of fight.balls) {
    b.roll = (b.roll || 0) + SPEED / STEPS * fight.pace / PX;
    trail.push({ x: b.x, y: b.y, r: b.r, color: b.charged ? ICE : heatColor(b.heat) });
    if ((b.heat >= 3 || run.cls === 'tikno' && b.heat) && !calm) if (t % 2 === 0) bit(b.x, b.y, { vx: (Math.random() - .5) * 2, vy: (Math.random() - .5) * 2, ramp: RAMP_FIRE, size: 2, fade: .13 });
  }
  trail.splice(0, Math.max(0, trail.length - fight.balls.length * 4));
  for (const e of alive(fight)) {
    const x = e.x + (Math.random() - .5) * e.r * 1.4, y = e.y + (Math.random() - .3) * e.r;
    if (e.burn && t % 5 === 0) bit(x, y, { ramp: RAMP_FIRE, size: 3, fade: .04, rise: 1 });
    if (e.poison && t % 12 === 0) bit(x, y, { color: GREEN, size: 2, fade: .03, rise: .7 });
    if (e.frozen && t % 10 === 0) bit(x, y, { color: BONE, size: 1, fade: .03 });
    if (e.kind === 'bom' && t % 6 === 0) bit(e.x + 11, e.y - 33, { vx: Math.random() - .5, ramp: RAMP_FIRE, size: 2, fade: .07, rise: 1 });
    if (e.kind === 'ekskavator' && t % 14 === 0) bit(e.x + (t % 28 ? -27 : 27), e.y - 58, { ramp: RAMP_SMOKE, size: 2, fade: .025, rise: 1 });
    if (e.kind === 'teknisi' && t % 22 === 0) bit(x, y, { color: GREEN, size: 1, fade: .03, rise: .8 });
    if (e.kind === 'dj' && t % 18 === 0) bit(e.x + (t % 36 ? -24 : 24), e.y - 10, { color: t % 54 ? '#c98fae' : ICE, size: 2, fade: .02, rise: 1, vx: Math.random() - .5 });
    if (e.kind === 'kereta' && t % 12 === 0) bit(e.x, e.y - 74, { ramp: RAMP_SMOKE, size: 3, fade: .02, rise: 1.2, vx: Math.random() - .5 });
    if (Math.hypot(e.tx - e.x, e.ty - e.y) > 8) bit(e.x, e.y + e.r * .8, { ramp: RAMP_SMOKE, size: 2, fade: .05 });
  }
  if (theme().scene === 'gang' && t % 16 === 0) bit(300 + Math.random() * 30, 490, { ramp: RAMP_SMOKE, size: 2, fade: .015, rise: .7, vx: .2, drag: 1 });
}

// ---------- HUD ----------

// Menyalin gambar pixel ke elemen halaman dengan pembesaran bulat.
function art(image, scale) {
  const c = newCanvas(image.width, image.height); c.getContext('2d').drawImage(image, 0, 0);
  c.className = 'art'; c.style.width = image.width * scale + 'px'; c.style.height = image.height * scale + 'px'; c.setAttribute('aria-hidden', 'true');
  return c;
}
function refreshHUD() {
  if (!run) return;
  const hp = `${run.hp}/${run.maxHP}`, level = `Ruangan ${Math.max(1, run.floor)}  Lv ${run.level}`;
  $('#xp').style.transform = `scaleX(${run.xp / xpNeed(run.level)})`;
  if ($('#hp span').textContent !== hp) { $('#hp span').textContent = hp; $('#hp i').style.transform = `scaleX(${run.hp / run.maxHP})`; $('#hp').classList.toggle('low', run.hp < run.maxHP * .3); }
  if ($('#hp b').textContent !== level) $('#hp b').textContent = level;
  if ($('#gold span').textContent !== String(run.gold)) $('#gold span').textContent = run.gold;
}
function refreshMute() {
  $('#mute').innerHTML = `<svg viewBox="0 0 12 12" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true"><path d="M1 4h2v4H1zM3 3h1v6H3zM4 2h1v8H4zM5 1h1v10H5z${muted ? 'M7 4h1v1H7zM8 5h1v2H8zM9 4h1v1H9zM7 7h1v1H7zM9 7h1v1H9z' : 'M7 4h1v4H7zM9 2h1v8H9z'}"/></svg>`;
  $('#mute').setAttribute('aria-pressed', String(!muted));
}
$('#mute').onclick = () => { muted = !muted; store.set('mute', muted); refreshMute(); setVolumes(); };
$('#gold').prepend(art(iconSprite('coin', GOLD).image, 2));

// ---------- Layar ----------

function h(tag, props, ...kids) { const el = Object.assign(document.createElement(tag), props); el.append(...kids.flat()); return el; }
const card = (title, text, onclick, side = '', disabled = false) =>
  h('button', { className: 'card', onclick, disabled }, h('b', {}, title, side ? h('em', {}, side) : ''), h('span', {}, text));
const go = (text, onclick, quiet) => h('button', { className: 'go' + (quiet ? ' quiet' : ''), onclick }, text);
const TAGS = { serang: 'Serang', tahan: 'Tahan', pulih: 'Pulih', bola: 'Bola' };
// Kartu pilihan berilustrasi. Setelah dipilih, kartu terangkat dan sisanya jatuh sebelum layar berganti.
// `market` = kartu dagangan: dibeli satu per satu, layarnya tetap.
function deal(cards, market) {
  const row = h('div', { className: 'deal' + (market ? ' market' : '') + (market && chat.bought ? ' still' : '') }, cards.map((c, i) => {
    const look = c.unique ? 'unique' : c.rarity !== undefined ? 'r' + c.rarity : '', kind = c.unique ? 'Unik' : c.rarity !== undefined ? RARITY[c.rarity].name : TAGS[c.tag];
    const el = h('button', { className: `buff ${c.tag} ${look}`, disabled: !!c.closed, onclick() {
      if (market) return c.take();
      if (row.classList.contains('done')) return;
      row.classList.add('done'); el.classList.add('picked'); jingle(c.unique || c.rarity > 1 ? [2, 4, 7, 9] : [2, 4, 7], .06); buzz(15);
      setTimeout(c.take, calm ? 0 : 480);
    } }, h('i', {}, art(artSprite(c.art).image, 3)), h('b', {}, c.name), h('span', {}, c.text), h('em', {}, kind), market ? h('strong', {}, c.sold ? 'Terjual' : `${c.price} koin`) : '');
    el.style.setProperty('--i', i); return el;
  }));
  row.style.setProperty('--n', cards.length);
  return row;
}
const heading = (title, text) => [h('h2', {}, title), h('p', { className: 'sub' }, text)];
const gap = () => h('div', { className: 'grow' });

function show(...kids) {
  document.body.classList.toggle('menu', !run || demo); panel.className = ''; $('#exits').hidden = true;
  panel.replaceChildren(...kids.flat()); panel.hidden = false; panel.scrollTop = 0; panel.focus({ preventScroll: true });
  tip.textContent = ''; refreshHUD();
}

const portrait = (cls, scale = 2) => art(heroSprite(cls, 0, false).image, scale);
const ballArt = cls => art(cached('ballart-' + cls, () => sprite(28, 28, q => paintBall(q, 14, 14, 11, BALL_OF[cls], .5, .6))).image, 2);

// Pilih pemain: tiga potret, satu lembar keterangan yang berganti sesuai pilihan.
function selectScreen() {
  stopDemo();
  const box = h('div', { className: 'picker' }), facts = (name, text, pic) => h('div', { className: 'fact' }, pic, h('p', {}, h('b', {}, name), text));
  const choose = cls => {
    store.set('cls', cls); const c = CLASSES[cls], s = SKILLS[c.skill];
    box.replaceChildren(
      h('div', { className: 'faces' }, Object.keys(CLASSES).map(id => {
        const el = h('button', { className: 'face', ariaLabel: CLASSES[id].name, onclick: () => { choose(id); knock[id](1); box.querySelector('[aria-pressed=true]').focus(); } }, portrait(id, 2)); el.setAttribute('aria-pressed', String(id === cls)); return el;
      })),
      h('div', { className: 'sheet' }, h('h3', {}, `${HERO_NAMES[cls]}, ${c.name}`, h('em', {}, c.stats.maxHP + ' HP')), h('p', {}, c.text), facts(c.ball, c.ballText, ballArt(cls)), facts('Jurus: ' + s.name, s.text, art(artSprite(s.art).image, 2))),
      h('div', { className: 'start' }, go('Kembali', titleScreen, true), go('Berangkat!', () => depart(cls))));
  };
  choose(CLASSES[store.get('cls')] ? store.get('cls') : 'sueb');
  show(heading('Siapa yang berangkat?', 'Setiap pemain punya bola dan gerakan sendiri.'), box);
}

// Menu utama. Di belakangnya, permainan memainkan dirinya sendiri sebagai cuplikan.
function startDemo() {
  demo = true; run = newRun(pick(Object.keys(CLASSES))); run.floor = pick([1, 2, 4, 8, 10, 14, 16, 22, 29, 36]); run.room = 'fight'; run.multi = 2; run.hp = run.maxHP = 999;
  fight = newFight(run, 'fight'); resetView(); iris = 0; arrive = 0;
}
function stopDemo() { if (demo) { demo = false; run = fight = null; } }
function playDemo() {
  if (fight.phase === 'aim' && !swing && fight.tick % 50 === 49) { let best = -1.5, top = -1; for (let i = 0; i < 8; i++) { const a = -.3 - Math.random() * 2.5, s = preview(run, fight, a).hits.reduce((n, p) => n + p.dmg, 0); if (s > top) { top = s; best = a; } } launch(best, .6 + Math.random() * .4); }
  if (fight.phase === 'flight' && fight.elapsed === 45) useSkill(run, fight);
}
const logo = newCanvas(LOGO_W, LOGO_H); logo.className = 'art'; logo.setAttribute('aria-hidden', 'true');
function titleScreen() {
  stopDemo(); const saved = savedRun(), best = store.get('best'), bolts = store.get('bolts') || 0, levels = store.get('talents') || {};
  startDemo();
  const ready = Object.keys(TALENTS).some(id => (levels[id] || 0) < TALENTS[id].max && talentCost(id, levels[id] || 0) <= bolts);
  const small = (icon, label, act, dot) => h('button', { className: 'mini' + (dot ? ' dot' : ''), onclick: act }, art(iconSprite(icon, '#f5f3ea').image, 2), h('span', {}, label, dot ? h('span', { className: 'sr' }, ', peningkatan tersedia') : ''));
  show(
    h('div', { className: 'logo' }, logo, h('h1', { className: 'sr' }, 'Mantulers')),
    h('p', { className: 'tagline' }, 'Kota tanpa ujung. Pantulan tanpa batas.'), gap(),
    best ? h('p', { className: 'tagline' }, `Rekor: ruangan ${best.floor}, ${best.score} poin`) : [],
    saved ? [h('p', { className: 'tagline' }, `${HERO_NAMES[saved.cls]} menunggu di ruangan ${saved.floor}`), big('Lanjutkan', () => { stopDemo(); run = saved; startRoom(); }), go('Main baru', play, true)] : big('Main', play),
    h('nav', { className: 'minis', ariaLabel: 'Menu' }, small('home', 'Markas', baseScreen, ready), small('cards', 'Catatan', notesScreen), small('event', 'Cara main', guideScreen), small('gear', 'Setelan', settingsScreen)),
  );
  panel.classList.add('home'); document.body.classList.add('menu');
}
const big = (text, act) => { const el = go(text, act); el.classList.add('cta'); return el; };
function play() { if (store.get('prologue')) return selectScreen(); prologue(selectScreen); }
function prologue(done) {
  stopDemo(); store.set('prologue', true);
  const scenes = [...PROLOGUE], next = () => { const s = scenes.shift(); if (s) playCut(s.scene, '', s.lines, next, done); else done(); };
  next();
}
// Adegan layar penuh dengan dialog di bawahnya. `skip` melewati seluruh rangkaian.
function playCut(scene, title, lines, done, skip = done, note = '', panels = null) {
  cut = { scene, title, note, t: 0, lineAt: [], boss: !!panels, panels: panels || (title ? panelsFor(scene, lines, run ? run.cls : 'sueb') : (STORYBOARD[scene] || (() => panelsFor(scene, lines, run ? run.cls : 'sueb')))()) }; document.body.classList.add('cut'); panel.hidden = true; $('#exits').hidden = true; document.body.classList.toggle('menu', !run || !fight); tip.textContent = '';
  const end = act => () => { cut = null; document.body.classList.remove('cut'); act(); };
  talk(lines, end(done), [], end(skip));
}
// Adegan bos: datang, kalah, atau menang melawan pemain.
const bossCut = (kind, part, lines, done) => playCut('bos', { datang: NAMES[kind], kalah: `${NAMES[kind]} kalah`, menang: 'Kamu tumbang' }[part], lines, done, done, part === 'menang' ? `oleh ${NAMES[kind]}` : ROLES[kind], bossPanels(kind, part, run.cls));
// Obrolan di warung, lalu latihan kalau ini pertama kali.
function depart(cls) {
  run = newRun(cls, store.get('talents') || {}); fight = null;
  const n = store.get('departs') || 0; store.set('departs', n + 1);
  playCut('markas', 'Warung Bu Tari', n ? HUB[(n - 1) % HUB.length] : [['hero', INTRO[cls]], ['tari', 'Ati-ati. Gorengannya Ibu sisain tiga. Kalau telat pulang, ya jadi dua.']], () => store.get('tutor') ? begin() : tutorial(begin));
}
function begin() { const { cls } = run; run = newRun(cls, store.get('talents') || {}); enterRoom(run, 0); startRoom(); }
const startRun = depart;

function guide() {
  const item = (name, text) => h('li', {}, h('strong', {}, name + ': '), text);
  return h('ul', {}, item('Panas', 'Naik 1 setiap bola memantul di dinding. Makin panas, makin besar damage-nya'), item('Jatah pantulan', 'Angka di atas bola. Habis berarti bola padam. Musuh yang tumbang tidak memakan jatah'),
    item('Serangan dan block', 'Angka merah di samping musuh adalah serangannya di akhir giliran. Block menahannya'), item('Jurus', 'Ketuk layar saat bola terbang, sekali per giliran'),
    item('Pembatas jalan', 'Merah putih. +2 panas dan gratis, sekali per giliran'), item('Mesin koin', '+2 koin, sekali per giliran'), item('Neon', 'Pukulan berikutnya pasti kritis'), item('Papan kayu', 'Pecah setelah dua pantulan'),
    item('Palang putar', 'Berputar setiap giliran. Titik-titik menunjukkan posisi berikutnya'), item('Pintu sinar', 'Menyala dan padam bergantian setiap giliran. Saat padam, bola lewat'), item('Gorong-gorong', 'Keluar di pasangannya, arah tetap'),
    Object.values(ITEMS).map(it => item(it.name, it.text + ', lewati dengan bola')), item('Dirimu', 'Bola yang kembali kepadamu memberi block'), item('Tumbang dengan panas 5', '+3 koin'));
}
function guideScreen() {
  stopDemo();
  const rooms = ['cards', 'coach', 'shop', 'treasure', 'rest', 'loan', 'event', 'bonus', 'elite', 'boss'].map(k => h('li', { className: 'way' }, art(iconSprite(k, INK, null).image, 2), h('span', {}, h('strong', {}, title(ROOM_NAME[k]) + ': '), ROOM_HINT[k])));
  show(heading('Cara main', 'Pantulkan dulu, baru pukul.'), big('Latihan interaktif', () => { run = newRun(store.get('cls') || 'sueb'); tutorial(titleScreen); }),
    h('div', { className: 'sheet list' }, h('h3', {}, 'Pintu'), h('ul', {}, rooms), h('h3', {}, 'Arena'), guide()), go('Kembali', titleScreen, true));
}
const title = s => s[0] + s.slice(1).toLowerCase();
function settingsScreen() {
  stopDemo();
  const slide = (label, key) => h('label', { className: 'slide' }, label, h('input', { type: 'range', min: 0, max: 10, value: volume[key], oninput: e => { volume[key] = +e.target.value; store.set('vol', volume); setVolumes(); if (key === 'sfx') tone(520, .12); } }));
  const buzzBox = h('input', { type: 'checkbox', checked: store.get('buzz') !== false, onchange: e => { store.set('buzz', e.target.checked); buzz(20); } });
  let sure = false; const wipe = go('Hapus semua data', () => { if (!sure) { sure = true; wipe.textContent = 'Yakin? Semua kemajuan hilang'; return; } for (const k of ['run', 'best', 'bolts', 'talents', 'chapter', 'seen', 'known', 'met', 'aimed', 'tutor', 'prologue', 'departs', 'cls', 'falls']) store.set(k, null); titleScreen(); }, true);
  show(heading('Setelan', 'Disimpan di perangkat ini.'), h('div', { className: 'sheet' }, slide('Musik', 'music'), slide('Efek suara', 'sfx'), h('label', { className: 'slide' }, 'Getar', buzzBox)), go('Putar ulang prolog', () => prologue(titleScreen), true), wipe, gap(), go('Kembali', titleScreen));
}

// ---------- Latihan ----------

const TUTOR_MAP = ['........', '........', '........', '........', '/......\\', '...e....', '........', '.e....e.', '........', '........'];
const TUTOR = [
  { hand: true, text: 'Tempel jarimu di mana aja, tarik ke bawah, terus lepas!', done: () => fight.phase === 'flight' },
  { text: 'Liat titik-titik tadi? Itu jalur bolanya. Nggak pernah bohong, kok.', done: () => fight.phase !== 'flight' },
  { text: 'Awas, mereka bales! Angka merah di sampingnya itu besar serangannya.', done: () => fight.phase === 'aim' && tutor.t > 150 },
  { text: 'Sekarang incer pembatas merah putih dulu. Makin sering mantul, bolanya makin panas, makin sakit!', done: () => tutor.hot },
  { text: 'Tembak lagi, yuk. Pas bolanya masih terbang, ketuk layar buat ngeluarin jurus!', done: () => tutor.skilled },
  { text: 'Mantap, udah bisa semua! Beresin sisanya.', done: () => false },
];
function tutorial(done) {
  const { cls } = run; run = newRun(cls); run.floor = 1; run.room = 'fight';
  fight = newFight(run, 'fight'); Object.assign(fight, buildRoom(TUTOR_MAP), { enemies: [], items: [], reserve: [], twist: null });
  for (const w of fight.walls) { w.type = 'barier'; w.hp = 0; }
  for (const s of fight.slots) spawn(run, fight, 'geng', s); for (const e of fight.enemies) { e.hp = e.maxHP = 62; e.atk = 2; }
  tutor = { step: 0, t: 0, done, hot: false, skilled: false }; resetView(); coach();
}
function coach() {
  const el = $('#coach'); el.hidden = !tutor; if (!tutor) return;
  el.replaceChildren(h('p', { ariaLive: 'polite' }, TUTOR[tutor.step].text), h('div', {}, h('span', { className: 'dots', ariaLabel: `Langkah ${tutor.step + 1} dari ${TUTOR.length}` }, TUTOR.map((_, i) => h('i', { className: i <= tutor.step ? 'on' : '' }))), h('button', { onclick: endTutorial }, 'Lewati latihan')));
}
function stepTutor() {
  tutor.t++; run.hp = run.maxHP; fight.items = [];
  if (TUTOR[tutor.step].done()) { tutor.step++; tutor.t = 0; jingle([4, 7], .07); coach(); }
}
function endTutorial() {
  const { done } = tutor; tutor = null; coach(); store.set('tutor', true); drag = keys = swing = null; wonTimer = slow = 0;
  talk([['deni', 'Nah, gitu dong! Inget, pantulin dulu, baru hajar. Sisanya nanti juga ketemu di jalan.']], done);
}

// ---------- Alur ruangan ----------

// Sesudah bos, satu-satunya pintu adalah jalan keluar menuju tempat berikutnya.
const doorLook = type => placeDone(run) ? 'exit' : type;
const exitHint = () => `Dari ${theme().name}` + (actOf(run) + 1 < PLACES.length ? ` ke ${PLACES[actOf(run) + 1].name}` : ' ke lapisan berikutnya');
const ROOM_NAME = { exit: 'KELUAR', fight: 'LAWAN', elite: 'PREMAN', shop: 'WARUNG', treasure: 'PAKET', rest: 'KEMAH', boss: 'BOS', loan: 'RENTENIR', event: 'KEJADIAN', cards: 'KARTU', coach: 'PELATIH', bonus: 'GUDANG' };
const ROOM_HINT = { fight: 'Pengalaman dan koin', elite: 'Lawan berat, hadiah barang unik', shop: 'Makanan dan barang titipan', treasure: 'Ambil satu barang unik', rest: 'Tidur di tenda atau latihan', boss: 'Penjaga tempat ini', loan: 'Barang unik, dibayar HP maksimum', event: 'Cerita dengan dua pilihan', cards: 'Beli kartu sampai Legenda', coach: 'Kuatkan atau ganti jurus', bonus: 'Pecahkan celengan, tanpa serangan' };
const ROOM_NPC = { shop: 'tari', treasure: 'ujang', rest: 'broto', loan: 'bram', cards: 'gina', coach: 'deni' };
let chat = { text: '', bought: false }; // ucapan terakhir tokoh di layar dagangannya
let roomPanel = null, calmEvent = null; // layar tokoh di ruangan tenang, dan kejadian yang sedang terjadi

function resetView() {
  panel.hidden = !demo; drag = keys = roomPanel = calmEvent = swing = null; wonTimer = walk = 0; iris = 1; arrive = 1; banner = 0; pull = 0; heroAt = { x: px(HERO.x), y: py(HERO.y) + 3 };
  bits = []; floats = []; rings = []; stars = []; bolts = []; trail = []; planKey = ''; bark = null; barkRest = 90; barkLow = false; slow = freeze = shake = redFlash = whiteFlash = heroHurt = recoilX = recoilY = 0;
  decals.getContext('2d').clearRect(0, 0, VW, VH); document.body.classList.toggle('menu', demo); $('#exits').hidden = true;
}
function startRoom() {
  store.set('run', run);
  const { act, loop, step } = spot(run.floor), first = step === 1, trip = TRAVEL[act], from = PLACES[(act || PLACES.length) - 1].name;
  if (first && run.floor > 1) return playCut(trip.scene, `Keluar dari ${from}`, trip.lines, () => openRoom(act, loop, first), undefined, act ? `menuju ${PLACES[act].name}` : `menuju lapisan ke-${loop + 1}`);
  openRoom(act, loop, first);
}
function openRoom(act, loop, first) {
  fight = isFight(run.room) ? newFight(run, run.room) : calmRoom(run, run.room);
  resetView(); canvas.focus({ preventScroll: true });
  const lines = [];
  if (first && loop) lines.push(['radio', RADIO[act][Math.min(loop - 1, 1)]]);
  if (first && act === 0 && NIGHT_RULES[loop]) lines.push(['radio', `Ini putaran ke-${loop + 1}. Kondisi ekspedisinya: ${NIGHT_RULES[loop]}`]);
  if (!isFight(run.room)) return talk(lines, openCalm);
  const start = () => { panel.hidden = true; meetFoes(() => { resume(); banner = fight.twist || run.room !== 'fight' ? 130 : 90; roomTip(); if (run.pending) levelUp(resume); }); };
  if (run.room !== 'boss') return talk(lines, start);
  const kind = BOSSES[act], b = BOSS_TALK[kind]; bossCut(kind, 'datang', [[kind, loop ? b.again : b.first], ['hero', b[run.cls]]], start);
}
// Musuh dengan kemampuan unik dikenalkan sekali saja, sebelum pertarungan pertamanya dimulai.
function meetFoes(done) {
  const known = store.get('known') || [], fresh = [...new Set([...fight.enemies, ...fight.reserve].map(e => e.kind))].filter(k => FOE_INTRO[k] && !known.includes(k)).sort((a, b) => !!BIG[b] - !!BIG[a]);
  if (!fresh.length) return done();
  const page = i => { // satu musuh per layar
    const k = fresh[i], [skill, counter] = FOE_INTRO[k], last = i === fresh.length - 1, img = foeSprite(k, 0).image;
    show(heading(BIG[k] ? 'Awas, bos!' : 'Musuh baru!', fresh.length > 1 ? `${i + 1} dari ${fresh.length}. Cuma dijelaskan sekali.` : 'Cuma dijelaskan sekali.'),
      h('div', { className: 'scene foe' + (BIG[k] ? ' boss' : '') }, art(img, BIG[k] ? 2 : 3)), h('div', { className: 'sheet told' }, h('h3', {}, ENEMIES[k].name), h('p', {}, skill)), h('div', { className: 'sheet counter' }, h('b', {}, 'Cara lawan'), h('p', {}, counter)),
      gap(), go(last ? 'Siap!' : 'Berikutnya', () => { store.set('known', [...known, ...fresh.slice(0, i + 1)]); last ? done() : page(i + 1); }));
  };
  page(0);
}
function roomTip() {
  const s = SKILLS[run.skill]; // suasana dulu; kalau tidak ada, ingatkan jurus
  if (fight.twist) tip.textContent = TWISTS[fight.twist].text;
  else tip.textContent = `${s.name}: ketuk saat bola terbang. ${s.text}`;
}
// Menutup layar dan kembali ke arena yang sama.
function resume() { panel.hidden = true; refreshHUD(); canvas.focus({ preventScroll: true }); if (fight.phase === 'door') showExits(); }

// Pilihan jalan: tombol di bawah, sama dengan pintu di tembok atas.
function showExits() {
  const el = $('#exits'), who = ROOM_NPC[run.room];
  el.replaceChildren(...[
    roomPanel && h('button', { className: 'talkto', onclick: roomPanel }, art(who ? npcSprite(who).image : artSprite(calmEvent.art).image, 1), h('span', {}, who ? `${GREET[who].cta}, ${NAMES[who]}` : calmEvent.title)),
    h('p', {}, placeDone(run) ? `${theme().name} sudah aman` : 'Pilih jalan berikutnya'),
    h('div', { className: 'ways' }, fight.doors.map((d, i) => h('button', { className: doorLook(d.type), onclick: () => leaveThrough(i) }, art(iconSprite(doorLook(d.type), INK, null).image, 2), h('b', {}, title(ROOM_NAME[doorLook(d.type)])), h('span', {}, placeDone(run) ? exitHint() : ROOM_HINT[d.type])))),
  ].filter(Boolean));
  el.hidden = false; tip.textContent = '';
}
function leaveThrough(i) { if (fight.phase !== 'door') return; $('#exits').hidden = true; fight.chosen = i; fight.phase = 'leave'; tone(260, .2, { slide: 1.6 }); }
function nextRoom() { enterRoom(run, fight.chosen); startRoom(); }

// Setelah pertarungan: pulih, barang unik, naik level, cerita, lalu pintu terbuka.
function afterFight() {
  if (demo) return startDemo();
  if (tutor) return endTutorial();
  if (fight.phase === 'lost') { // bos pamer, atau warga datang menolong, lalu pemain menjawab
    const boss = fight.enemies.find(e => e.boss), n = store.get('falls') || 0, own = FALL_HERO[run.cls]; store.set('falls', n + 1);
    const answer = ['hero', own[n % own.length]];
    return boss ? bossCut(boss.kind, 'menang', [[boss.kind, BOSS_END[boss.kind].win], answer], overScreen) : talk([FALL_HELP[n % FALL_HELP.length], answer], overScreen);
  }
  const { type } = fight; twistReward(run, fight);
  const healed = type === 'bonus' ? 0 : recover(run, type), gain = `+${fight.earned} koin.${healed ? ` Pulih ${healed} HP.` : ''}`, steps = [];
  if (type === 'boss') { const kind = theme().boss, end = BOSS_END[kind]; steps.push(done => bossCut(kind, 'kalah', [[kind, end.beaten], ['hero', end[run.cls]]], done)); }
  if (type === 'boss') steps.push(done => relicScreen('Bos tumbang', `${gain} HP maksimum +10.`, 3, done));
  if (type === 'elite') steps.push(done => relicScreen('Preman tumbang', gain, 3, done));
  steps.push(done => levelUp(done, gain));
  if (run.floor % LOOP === 0) steps.push(noteCut);
  const step = () => { const next = steps.shift(); if (next) return next(step); openDoors(run, fight); resume(); say(gain, 200, 360, GOLD); };
  step();
}
// Catatan ekspedisi: satu yang baru tiap kali INTI kalah, lalu celetukan bergantian.
function noteCut(done) {
  const n = store.get('chapter') || 0, note = CHAPTERS[n]; store.set('chapter', n + 1);
  playCut('inti', note ? note.title : 'Kabar ekspedisi', note ? note.lines : AFTER[(n - CHAPTERS.length) % AFTER.length], done, done, note ? `catatan ${n + 1} dari ${CHAPTERS.length}` : `INTI sudah kalah ${n + 1} kali`);
}

// ---------- Dialog ----------

// Tokoh yang punya potret close-up memakainya; bos memakai sprite-nya.
const portraitOf = (who, words) => { const id = who === 'hero' ? run.cls : who; if (!FACES[id] && id !== 'inti') return art(faceOf(who), faceOf(who).width > 40 ? 1 : 2); const c = newCanvas(72, 76), q = c.getContext('2d'); facePanel(id, moodOf(words), { zoom: .94, flip: who !== 'hero' })(q, 72, 76, 0); return art(c, 1); };
const faceOf = who => who === 'hero' ? heroSprite(run.cls, 0, false).image : who === 'radio' ? artSprite('radio').image : FOES[who] ? foeSprite(who, 0).image : npcSprite(who).image;
// `choices` = tombol di kalimat terakhir: { label, act }. `skip` = tindakan tombol Lewati.
function talk(lines, done, choices = [], skip) {
  const box = $('#talk');
  if (!lines.length) { box.hidden = true; return done(); }
  let i = 0, shown = 0, timer = 0;
  const words = () => typeof lines[i][1] === 'string' ? lines[i][1] : lines[i][1][run.cls];
  // Sisa kalimat tetap memakan tempat tetapi tidak terlihat, supaya kotak dan barisnya tidak bergeser saat diketik.
  const type = () => text.replaceChildren(words().slice(0, shown), h('span', { className: 'unsaid' }, words().slice(shown)));
  const name = h('b'), role = h('small'), text = h('p', { ariaLive: 'polite' }), face = h('i'), more = h('div', { className: 'choices' });
  const close = act => { clearInterval(timer); box.hidden = true; canvas.focus({ preventScroll: true }); act(); };
  const next = h('button', { className: 'next', onclick: () => {
    if (shown < words().length) { shown = words().length; type(); return reveal(); }
    if (++i < lines.length) return line();
    i--; if (!choices.length) close(done);
  } }, face, h('span', {}, name, role, text));
  const reveal = () => { if (i === lines.length - 1 && choices.length && !more.children.length) { more.append(...choices.map((c, n) => go(c.label, () => close(c.act), n > 0))); more.firstChild.focus({ preventScroll: true }); } };
  const line = () => {
    const [who] = lines[i], full = words(); shown = calm ? full.length : 0; type();
    name.textContent = who === 'hero' ? HERO_NAMES[run.cls] : NAMES[who]; role.textContent = who === 'hero' ? CLASSES[run.cls].name : ROLES[who];
    if (cut) cut.lineAt[i] = cut.t; else face.replaceChildren(portraitOf(who, full)); // di adegan, wajahnya sudah ada di panel box.className = who === 'hero' ? 'me' : '';
    clearInterval(timer); if (calm) return reveal();
    let rest = 0;
    timer = setInterval(() => { if (shown >= full.length) { clearInterval(timer); return reveal(); } if (rest-- > 0) return; shown = Math.min(full.length, shown + 2); const said = full.slice(0, shown); type(); rest = /[.!?]\s?$/.test(said) ? 8 : /,\s?$/.test(said) ? 4 : 0; // jeda napas di tanda baca
      if (shown % 6 === 0) tone(who === 'hero' ? 320 : who === 'inti' ? 140 : 230, .03, { type: 'square', vol: .012 }); }, 28);
  };
  box.replaceChildren(...[next, more, !choices.length && h('button', { className: 'skip', onclick: () => close(skip || done) }, 'Lewati')].filter(Boolean));
  box.hidden = false; drag = null; line(); next.focus({ preventScroll: true });
}

// ---------- Layar pilihan ----------

function levelUp(done, note = '') {
  if (!run.pending) return done();
  run.pending--;
  boonScreen(`Level ${run.level - run.pending}`, `${note} Pilih satu kartu.`.trim(), () => levelUp(done));
}
function boonScreen(title, text, done) {
  const again = () => boonScreen(title, text, done);
  show(heading(title, text), gap(), deal(boonChoices(run).map(b => ({ ...b, take() { b.apply(run); done(); } }))), gap(),
    run.rerolls ? go(`Kocok ulang (${run.rerolls})`, () => { run.rerolls--; tone(500, .15, { slide: 1.5 }); again(); }, true) : []);
}
function relicScreen(title, text, n, done) {
  const ids = relicChoices(run, n);
  if (!ids.length) return boonScreen(title, `${text} Tasmu penuh, jadi pilih satu kartu.`, done);
  show(heading(title, `${text} Pilih satu barang unik (${run.relics.length}/${BAG}).`), gap(), deal(ids.map(id => ({ ...RELICS[id], art: id, unique: true, take() { gainRelic(run, id); done(); } }))), gap());
}

// Ruangan tenang: tokohnya menyapa dan menjelaskan jasanya dulu, lalu pemain memutuskan.
function openCalm() {
  const who = ROOM_NPC[run.room];
  const once = make => () => make(key => { // sekali pakai, lalu tokohnya menanggapi pilihan
    roomPanel = null; panel.hidden = true;
    talk(who ? REACT[who][key] || REACT[who].done : [], () => levelUp(resume));
  });
  if (who) chat = { text: REACT[who].hi, bought: false };
  if (run.room === 'shop') { const stock = shopStock(); roomPanel = () => shopScreen(stock); }
  if (run.room === 'cards') { const stock = cardStock(run); roomPanel = () => cardScreen(stock); }
  if (run.room === 'coach') { const others = sample(Object.keys(SKILLS).filter(id => id !== run.skill), 2); roomPanel = () => coachScreen(others); }
  if (run.room === 'treasure') roomPanel = once(done => relicScreen('Paket nyasar', '"Ambil aja satu, Kak. Daripada numpuk."', 2, done));
  if (run.room === 'rest') roomPanel = once(restScreen);
  if (run.room === 'loan') { const [id] = relicChoices(run, 1); roomPanel = once(done => loanScreen(id, done)); }
  if (run.room === 'event') { calmEvent = pickEvent(run); roomPanel = once(done => eventScreen(calmEvent, done)); return roomPanel(); }
  const met = store.get('met') || [], greet = GREET[who], line = met.includes(who) ? greet.again : greet.first;
  store.set('met', [...new Set([...met, who])]);
  talk([[who, line]], resume, [{ label: greet.cta, act: roomPanel }, { label: 'Lewat saja', act: () => passBy(who) }]);
}
const thumb = (key, el) => { el.classList.add('thumb'); el.prepend(art(artSprite(key).image, 2)); return el; };
const pay = (price, act, again, line) => { run.gold -= price; act(); chat = { text: line, bought: true }; tone(900, .12, { type: 'square', vol: .04, slide: 1.5 }); buzz(12); again(); };
// Pergi setelah membeli = pamitan. Tidak membeli apa-apa = celetukan singkat tanpa menghentikan permainan.
const passBy = who => { resume(); tip.textContent = `${NAMES[who]}: "${REACT[who].pass}"`; };
const leave = () => go('Kembali ke jalan', () => {
  const who = ROOM_NPC[run.room];
  if (!chat.bought) return passBy(who);
  chat = { text: REACT[who].hi, bought: false }; panel.hidden = true; talk(REACT[who].bye, () => levelUp(resume));
});
const chatter = () => h('div', { className: 'chatter', ariaLive: 'polite' }, h('i', {}, portraitOf(ROOM_NPC[run.room], chat.text)), h('p', {}, chat.text));

function cardScreen(stock) {
  show(heading('Kartu Ses Gina', `Kamu punya ${run.gold} koin.`), chatter(), gap(),
    deal(stock.map(c => ({ ...c, price: RARITY[c.rarity].price, sold: c.sold, closed: c.sold || run.gold < RARITY[c.rarity].price, take() { pay(RARITY[c.rarity].price, () => { c.apply(run); c.sold = true; }, () => cardScreen(stock), REACT.gina.buy[c.rarity]); } })), true), gap(),
    h('div', { className: 'start' }, go('Kocok, 15 koin', () => { if (run.gold < 15) return; pay(15, () => { stock.splice(0, 3, ...cardStock(run)); }, () => cardScreen(stock), REACT.gina.shuffle); }, true), leave()));
}
function coachScreen(others) {
  const s = SKILLS[run.skill], price = skillPrice(run), row = (art, name, text, cost, act, line) => thumb(art, card(name, text, () => { if (run.gold >= cost) pay(cost, act, () => coachScreen(others), line); }, `${cost} koin`, run.gold < cost));
  show(heading('Latihan Coach Deni', `Kamu punya ${run.gold} koin. Jurusmu: ${s.name} level ${run.skillLv}.`), chatter(),
    h('h3', { className: 'part' }, 'Kuatkan'), row(s.art, `${s.name} level ${run.skillLv + 1}`, `${s.text} Kekuatan +35%.`, price, () => { run.skillLv++; }, REACT.deni.up),
    h('h3', { className: 'part' }, 'Ganti jurus, level tetap'), others.map((id, i) => row(SKILLS[id].art, SKILLS[id].name, SKILLS[id].text, 40, () => { others[i] = run.skill; run.skill = id; }, REACT.deni.swap)), gap(), h('div', { className: 'start solo' }, leave()));
}
function restScreen(done) {
  const n = run.maxHP * .45;
  show(heading('Kemah Bu Broto', '"Nih, tendanya. Satu aja ya, tidur apa latihan!"'), gap(),
    deal([
      { name: 'Tidur di tenda', text: `Pulih ${Math.round(n)} HP. Sekarang ${run.hp}/${run.maxHP}.`, tag: 'pulih', art: 'tidur', take() { heal(run, n); done('tidur'); } },
      { name: 'Latihan', text: '+3 damage untuk sisa perjalanan.', tag: 'serang', art: 'latihan', take() { run.damage += 3; done('latihan'); } },
    ]), gap());
}
function loanScreen(id, done) {
  const price = loanPrice(run);
  show(heading('Om Bram', id ? `"Bagus, kan? Bunganya cuma ${price} HP maksimum, kok. Cuma. Selamanya."` : '"Waduh, tasmu udah penuh. Orang kaya gini ngapain nyari Om?"'), gap(),
    id ? deal([{ ...RELICS[id], art: id, unique: true, take() { takeLoan(run, id); redFlash = 1; done('take'); } }]) : [], gap(), go('Tidak, terima kasih', () => done(id ? 'refuse' : 'full'), true));
}
function eventScreen(ev, done) {
  const scene = (k = 4) => h('div', { className: 'scene' }, art(artSprite(ev.art).image, k));
  const told = text => h('div', { className: 'sheet told' }, h('p', {}, text));
  show(h('h2', {}, ev.title), scene(), told(ev.text), gap(),
    ev.options.map(o => card(o.label, o.hint, () => {
      const before = JSON.parse(JSON.stringify(run)), result = o.take(run), list = changes(before, run); jingle([2, 5, 7], .07); refreshHUD();
      show(h('h2', {}, ev.title), scene(2), told(result), h('h3', { className: 'part' }, 'Hasilnya'),
        h('ul', { className: 'gains' }, list.length ? list.map((c, i) => { const li = h('li', { className: c.good ? '' : 'bad' }, h('b', {}, c.value), h('span', {}, c.label)); li.style.setProperty('--i', i); return li; }) : h('li', { className: 'none' }, h('span', {}, 'Tidak ada yang berubah.'))), gap(), go('Lanjut', done));
    }, '', o.ok && !o.ok(run))));
}
function shopStock() {
  return [
    { name: 'Nasi Warteg', text: 'Pulih 40 HP', art: 'warteg', price: 20, buy: () => heal(run, 40) },
    { name: 'Rantang Titipan', text: '+12 HP maksimum, pulih 12', art: 'nasipadang', price: 35, buy: () => { run.maxHP += 12; heal(run, 12); } },
    { name: 'Kopi Hitam', text: '+6 pengalaman', art: 'kopi', price: 30, buy: () => gainXP(run, 6) },
    ...relicChoices(run, 1).map(id => ({ name: RELICS[id].name, text: RELICS[id].text, art: id, price: 55, line: REACT.tari.item, ok: () => run.relics.length < BAG, buy: () => gainRelic(run, id) })),
  ];
}
function shopScreen(stock) {
  show(heading('Warung Bu Tari', `Kamu punya ${run.gold} koin.`), chatter(),
    stock.map(item => { const closed = item.sold || run.gold < item.price || item.ok && !item.ok(); return thumb(item.art, card(item.name, item.text, () => { if (!closed) pay(item.price, () => { item.buy(); item.sold = true; }, () => shopScreen(stock), item.line || REACT.tari.food); }, item.sold ? 'Terjual' : `${item.price} koin`, closed)); }),
    gap(), h('div', { className: 'start solo' }, leave()));
}

function overScreen() {
  const points = score(run), best = store.get('best'), record = !best || points > best.score, won = boltsOf(run), { cls } = run;
  if (record) store.set('best', { score: points, floor: run.floor });
  store.set('run', null); store.set('bolts', (store.get('bolts') || 0) + won);
  const fact = (name, value) => h('div', {}, h('dt', {}, name), h('dd', {}, String(value)));
  show(
    h('h1', {}, run.hp ? 'Pulang dulu' : 'Kamu tumbang'), h('p', { className: 'sub' }, run.hp ? 'Bu Tari udah nyiapin teh. Tenang, kotanya nggak ke mana-mana.' : DEATH[cls]),
    h('dl', { className: 'facts' }, fact('Ruangan', run.floor), fact('Musuh', run.kills), fact('Level', run.level), fact('Poin', points), fact('Putaran', loopOf(run) + 1), fact('Baut', '+' + won)),
    h('p', { className: 'sub lead' }, record ? 'Rekor baru!' : `Rekor masih ${best.score} poin, ruangan ${best.floor}.`), gap(),
    big('Ekspedisi berikutnya', () => depart(cls)), go('Belanja di markas', baseScreen, true), go('Menu utama', titleScreen, true),
  );
}

// ---------- Markas dan catatan ----------

function baseScreen() {
  stopDemo(); run = fight = null;
  const levels = store.get('talents') || {}, bolts = store.get('bolts') || 0;
  show(heading('Markas', `Meja pojok di warung Bu Tari. Bautmu ada ${bolts}.`),
    Object.entries(TALENTS).map(([id, t]) => {
      const n = levels[id] || 0, full = n >= t.max, price = talentCost(id, n);
      const el = thumb(t.art, card(t.name, t.text, () => {
        if (full || bolts < price) return;
        store.set('bolts', bolts - price); store.set('talents', { ...levels, [id]: n + 1 }); jingle([2, 4, 7], .06); baseScreen();
      }, full ? 'Penuh' : `${price} baut`, full || bolts < price));
      el.append(h('span', { className: 'pips', ariaLabel: `Tingkat ${n} dari ${t.max}` }, Array.from({ length: t.max }, (_, i) => h('i', { className: i < n ? 'on' : '' })))); return el;
    }), h('div', { className: 'start' }, go('Menu utama', titleScreen, true), go('Main', play)));
}
function notesScreen() {
  stopDemo(); run = fight = null;
  const n = store.get('chapter') || 0, cls = store.get('cls') || 'sueb', said = (who, t) => h('p', {}, h('strong', {}, (who === 'hero' ? HERO_NAMES[cls] : NAMES[who]) + ': '), typeof t === 'string' ? t : t[cls]);
  show(heading('Catatan ekspedisi', 'Satu catatan terbuka setiap kali INTI dikalahkan, di ruangan ke-' + LOOP + ', ' + LOOP * 2 + ', dan seterusnya.'),
    h('div', { className: 'sheet' }, h('h3', {}, 'Kota yang Mekar'), PROLOGUE.flatMap(s => s.lines).map(([who, t]) => said(who, t))), go('Putar prolog', () => prologue(notesScreen), true),
    CHAPTERS.map((c, i) => i < n ? h('div', { className: 'sheet' }, h('h3', {}, `${i + 1}. ${c.title}`), c.lines.map(([who, t]) => said(who, t)))
      : h('div', { className: 'sheet shut' }, h('h3', {}, `${i + 1}. ???`), h('p', {}, i === n ? 'Kalahkan INTI sekali lagi.' : 'Belum terdengar.'))),
    go('Kembali', titleScreen, true));
}

$('#bagButton').onclick = () => {
  if (!run || demo || cut || !$('#talk').hidden) return;
  const item = (name, text) => h('li', {}, h('strong', {}, name + ': '), String(text));
  const c = CLASSES[run.cls], s = SKILLS[run.skill];
  const stats = [['Damage', run.damage], ['Bola', run.multi], ['Kritis', pct(run.crit)], ['Jatah pantulan', run.bounces], ['Damage per panas', '+' + pct(run.heatStep)], ['Block awal', run.block],
    ['Bakar', run.burn], ['Racun', run.poison], ['Peluang beku', pct(run.freeze)], ['Pulih per musuh', run.heal], ['Pulih per pertarungan', run.meal], ['Pulih per pukulan panas', run.sip], ['Serangan musuh', run.armor && '-' + run.armor]].filter(([, v]) => v && v !== '0%');
  const kinds = fight ? [...new Set(alive(fight).map(e => e.kind))] : [];
  let sure = false;
  const quit = go('Akhiri run', () => {
    if (!sure) { sure = true; quit.textContent = 'Yakin? Ketuk lagi'; return; }
    bag.close(); $('#exits').hidden = true; if (tutor) return endTutorial(); overScreen();
  }, true);
  bag.replaceChildren(
    h('h2', {}, `${HERO_NAMES[run.cls]}, ruangan ${Math.max(1, run.floor)}`),
    h('ul', {}, item(c.ball, c.ballText), item(`${s.name} level ${run.skillLv}`, s.text), stats.map(s => item(...s))),
    h('h2', {}, `Barang unik (${run.relics.length}/${BAG})`),
    run.relics.length ? h('ul', {}, run.relics.map(id => { const li = item(RELICS[id].name, RELICS[id].text); li.className = 'foe'; li.prepend(art(artSprite(id).image, 2)); return li; })) : h('p', {}, 'Belum ada. Cari di paket, warung, preman, dan bos.'),
    ...(kinds.length ? [h('h2', {}, 'Musuh di sini'), h('ul', {}, kinds.map(k => { const li = item(ENEMIES[k].name, ENEMIES[k].text); li.className = 'foe'; li.prepend(art(foeSprite(k, 0).image, BIG[k] ? 1 : 2)); return li; }))] : []),
    h('h2', {}, 'Arena'),
    guide(),
    h('div', { className: 'row' }, quit, go('Tutup', () => bag.close())),
  );
  bag.showModal(); bag.scrollTop = 0;
};

// ---------- Input ----------

function toArena(e) { const r = canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) * VW / r.width - OX) * PX, y: ((e.clientY - r.top) * VH / r.height - OY) * PX }; }
// Ketukan tanpa tarikan: pintu untuk lewat, tokoh untuk bicara lagi.
function poke({ sx, sy }) {
  if (fight.phase !== 'door') return;
  const i = fight.doors.findIndex(d => sy < 60 && Math.abs(sx - d.x) < 56);
  if (i >= 0) leaveThrough(i); else if (roomPanel && Math.hypot(sx - NPC.x, sy - NPC.y) < 60) roomPanel();
}
function fire() {
  const shot = aim(), power = pullNow(); drag = keys = null;
  if (shot !== null) launch(shot, power);
}
canvas.onpointerdown = e => {
  if (!fight || e.button || demo) return;
  if (fight.phase === 'door') { const p = toArena(e); return poke({ sx: p.x, sy: p.y }); }
  if (fight.phase === 'flight') return void useSkill(run, fight);
  if (!canAim() || drag) return;
  const p = toArena(e); keys = null; drag = { id: e.pointerId, sx: p.x, sy: p.y, x: p.x, y: p.y };
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = e => {
  if (!drag || drag.id !== e.pointerId) return;
  Object.assign(drag, toArena(e));
  const notch = Math.round(pullNow() * 10); // bunyi ancang-ancang setiap tarikan bertambah atau berkurang
  if (notch !== drag.notch) { tone(120 + notch * 26, .05, { vol: .035 + notch * .004, slide: notch > (drag.notch || 0) ? 1.25 : .8 }); buzz(notch === 10 ? 18 : 4); drag.notch = notch; if (notch) drag.armed = true; }
};
canvas.onpointerup = e => { if (drag && drag.id === e.pointerId) { Object.assign(drag, toArena(e)); fire(); } };
canvas.onpointercancel = () => drag = null;
canvas.onkeydown = e => {
  if (!fight || demo) return;
  const step = { ArrowLeft: -.03, ArrowRight: .03, ArrowUp: .004, ArrowDown: -.004 }[e.key];
  if (!step && e.key !== ' ') return;
  e.preventDefault();
  if (fight.phase === 'flight') { if (e.key === ' ' && !e.repeat) useSkill(run, fight); return; }
  if (!canAim()) return;
  if (!step) { if (keys !== null && !e.repeat) fire(); return; }
  drag = null; keys = clampAngle((keys === null ? -Math.PI / 2 : keys) + step);
};

// ---------- Loop ----------

// Timestep tetap 60 Hz: fisika sama di semua refresh rate.
function frame60() {
  if (freeze > 0) { freeze--; return; }
  if (slow > 0 && --slow % 3) return; // gerak lambat saat musuh terakhir tumbang
  stepSwing(); tick(run, fight);
  for (const e of fight.events.splice(0)) {
    if (tutor) { if (e.t === 'skill') tutor.skilled = true; if (e.t === 'hit' && fight.balls.some(b => b.heat)) tutor.hot = true; }
    effects[e.t](e); listen(e);
  }
  if (demo) playDemo(); if (tutor) stepTutor();
  animate();
  if (wonTimer && !--wonTimer) return afterFight();
  if (banner > 0) banner--;
  if (fight.phase === 'leave') { walk++; if (walk > 26) iris = Math.min(1, iris + .06); if (walk > 46) nextRoom(); }
  else { iris = Math.max(0, iris - .05); arrive = Math.max(0, arrive - .045); }
}
let last = 0, acc = 0;
function loop(now) {
  acc += Math.min(100, now - (last || now)); last = now;
  const live = () => !cut && fight && (panel.hidden || demo) && !bag.open && ($('#talk').hidden || iris > 0);
  for (; acc >= 1000 / 60; acc -= 1000 / 60) { if (cut) cut.t++; else if (live()) frame60(); }
  if (!live()) shake = recoilX = recoilY = 0; // getaran hanya mereda di frame60, jadi tanpa ini layar bergoyang terus selama dialog
  if (panel.hidden || demo) { draw(); if (!demo) refreshHUD(); }
  if (logo.isConnected && !panel.hidden) paintLogo(logo.getContext('2d'), Math.floor(now / 1000 * 60), calm);
  Music.play(chooseTrack());
  requestAnimationFrame(loop);
}
refreshMute(); titleScreen(); requestAnimationFrame(loop);
