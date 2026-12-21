'use strict';
// Ilustrasi diam untuk prolog dan adegan perjalanan. Tiap adegan digambar sekali di ruang selebar 180 satuan, lalu disimpan.

const CW = 330, CH = 495; // halaman adegan, lebih halus daripada arena

// Dibungkus supaya nama-nama pendek di dalamnya tidak bentrok dengan file lain.
const scenePlate = (() => {
// Alat gambar satu ilustrasi. `layer` memberi kuas vektor, `face` menaruh potret dengan pusat wajah di (x, y).
function stage(w, h) {
  const c = newCanvas(w, h), q = c.getContext('2d'), k = w / 180, H = h / k;
  return {
    c, q, k, H,
    sky(...colors) { q.drawImage(ditherSky(w, h, colors), 0, 0); },
    layer(draw) { const p = easel(w, h, k); draw(p); q.drawImage(p.image(), 0, 0); },
    glow(x, y, r, color, power = 1) { // cahaya bulat dengan dithering
      q.fillStyle = color; const X = x * k, Y = y * k, R = r * k;
      for (let j = Math.max(0, Y - R | 0); j < Math.min(h, Y + R); j++) for (let i = Math.max(0, X - R | 0); i < Math.min(w, X + R); i++) { const d = Math.hypot(i - X, j - Y) / R; if (d < 1 && (1 - d) * power > (BAYER[j % 4 * 4 + i % 4] + .5) / 16) q.fillRect(i, j, 1, 1); }
    },
    face(who, mood, x, y, size, flip) {
      const drawn = who !== 'kereta' && drawnFace(who, mood); // kereta di latar tetap lokomotif; PNG-nya cuma masinis
      if (drawn) { const z = size * k < 112 ? 1 : 2, W = 101 * z, X = Math.round(x * k - (flip ? 54 : 47) * z), Y = Math.round(y * k - 55 * z), H = 100 * z; q.save(); q.imageSmoothingEnabled = false; if (flip) { q.translate(2 * X + W, 0); q.scale(-1, 1); } q.drawImage(drawn, 0, 99, 101, 1, X, Y + H, W, h); q.drawImage(drawn, X, Y, W, H); q.restore(); return; }
      const n = Math.round(size * k), img = faceImage(who, mood, n, flip), cx = (flip ? FACE_BOX.w - 50 - FACE_BOX.x : 50 + FACE_BOX.x) / 100 * n, X = Math.round(x * k - cx), Y = Math.round(y * k - (48 + FACE_BOX.y) / 100 * n), cut = img.height - Math.ceil(n * .07); q.drawImage(img, 0, cut, img.width, 1, X, Y + cut, img.width, h); q.drawImage(img, 0, 0, img.width, cut, X, Y, img.width, cut); }, // badan diteruskan ke bawah supaya tidak melayang
    say(s, x, y, color, scale = 1) { small(q, s, x * k, y * k, color, scale); },
  };
}
const box4 = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], SHARP = { sharp: true };
// Deretan gedung dengan jendela menyala dan tepi yang terkena cahaya.
function skyline(p, base, height, color, lit, seed, step = 17) {
  const rnd = seeded(seed);
  for (let x = -6; x < 186; x += step) {
    const w = step - 1 + rnd() * 5, h = height * (.45 + rnd() * .6), y = base - h; p.shape(box4(x, y, w, h + 60), color, SHARP); p.line([[x, y], [x, base + 40]], shade(color, .22), .8, SHARP); p.line([[x, y], [x + w, y]], shade(color, .3), .8, SHARP);
    if (rnd() < .4) p.line([[x + w * .6, y], [x + w * .6, y - 5 - rnd() * 5]], color, .9, SHARP); else if (rnd() < .5) p.shape(box4(x + 3, y - 4, 6, 4), color, SHARP);
    for (let j = y + 4; j < base + 20; j += 4.6) for (let i = x + 2.6; i < x + w - 3; i += 3.8) if (rnd() < .42) p.shape(box4(i, j, 1.9, 2.5), rnd() < .3 ? shade(lit, .4) : lit, SHARP);
  }
}
function moon(S, x, y, r, glow = '#f6d9a0') { S.glow(x, y, r * 2.1, glow, .75); S.layer(p => { p.oval(x, y, r, r, '#fff3cf'); p.shape([[x + r * .2, y - r], [x + r, y - r * .4], [x + r, y + r * .6], [x, y + r], [x + r * .55, y + r * .2]], '#ecd3a0', { on: ['#fff3cf'] }); for (const [a, b, c] of [[-.4, -.3, .16], [.1, .25, .22], [-.35, .4, .1], [.3, -.45, .12]]) p.oval(x + a * r, y + b * r, c * r, c * r * .8, '#e3c893'); }); }
const stars = (S, n, low, seed = 5) => { const r = seeded(seed); for (let i = 0; i < n; i++) { const x = r() * S.c.width | 0, y = r() * low * S.k | 0, big = r() < .16; paint(S.q, x, y, 1, 1, '#fff6dc'); if (big) { paint(S.q, x - 1, y, 3, 1, '#fff6dc'); paint(S.q, x, y - 1, 1, 3, '#fff6dc'); } } };
const cloud = (p, x, y, s, c) => p.shape([[x - 22 * s, y], [x - 15 * s, y - 4 * s], [x - 7 * s, y - 5 * s], [x, y - 9 * s], [x + 9 * s, y - 6 * s], [x + 17 * s, y - 4 * s], [x + 25 * s, y], [x + 8 * s, y + 2 * s], [x - 8 * s, y + 1.6 * s]], c);
const lamp = (S, x, y, color = '#ffd27a') => { S.glow(x, y + 4, 30, color, .6); S.layer(p => { p.line([[x, 0], [x, y - 3]], RIM, .9, SHARP); p.shape([[x - 6, y + 2], [x - 3, y - 4], [x + 3, y - 4], [x + 6, y + 2]], '#b0443c', { rim: RIM, sharp: true }); p.oval(x, y + 3.4, 3, 2.4, '#fff6cf', { rim: RIM }); }); };
// Garis kecepatan mendatar atau miring.
function streaks(S, n, color, slope = 0, seed = 9) { const r = seeded(seed), { width: w, height: h } = S.c; S.q.fillStyle = color; for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, l = 20 + r() * 70; for (let d = 0; d < l; d++) S.q.fillRect(x + d | 0, y + d * slope | 0, 1, 1); } }

const PLATES = {
  // Kota mekar: rumah bertumpuk jadi menara miring di depan bulan raksasa.
  kota(S) {
    S.sky('#120f33', '#2c1f5e', '#6a2f7e', '#c8567a', '#ffb07a'); stars(S, 60, 45); moon(S, 112, 44, 33);
    S.layer(p => { cloud(p, 34, 30, 1.1, '#7a4a94'); cloud(p, 164, 26, .9, '#8a4f92'); cloud(p, 150, 62, 1.2, '#d97a8a'); skyline(p, S.H - 4, 44, '#43306e', '#f7a86a', 11, 15); });
    S.layer(p => { // tiap lantai berasal dari rumah yang berbeda, dan sambungannya masih menyala
      const floors = [['#8a3560', 34, 0], ['#3f7a86', 28, 5], ['#b5563f', 32, -4], ['#5a4a9a', 25, 4], ['#c98a3a', 29, -3], ['#4a7a5a', 21, 3]]; let y = 108;
      floors.forEach(([wall, w, dx], i) => {
        const h = 17, x = 112 + dx - w / 2; y -= h; p.shape(box4(x, y, w, h), wall, { rim: RIM, sharp: true }); p.shape(box4(x + w * .72, y, w * .28, h), shade(wall, -.3), { on: [wall], sharp: true });
        for (let j = 0; j < 3; j++) p.shape(box4(x + 3 + j * (w - 8) / 2.6, y + 5, 4.4, 6.4), (i + j) % 4 ? '#ffcf7a' : '#2a2148', { rim: RIM, sharp: true }); p.shape(box4(x - 2, y + h - 2, w + 4, 2.4), '#fff0a8', { rim: '#ff9a4a', sharp: true });
        if (i % 2) { p.shape([[x - 2, y + 3], [x - 9, y + 7], [x - 2, y + 7]], '#e8404a', { rim: RIM, sharp: true }); p.shape(box4(x - 8, y + 13, 8, 2), '#c98a5a', { rim: RIM, sharp: true }); } else { p.line([[x + w, y + 12], [x + w + 8, y + 12], [x + w + 8, y + 8]], '#c98a5a', 1.2, SHARP); }
      });
      p.shape([[99, y + 1], [115, y - 10], [130, y + 1]], '#e0556a', { rim: RIM, sharp: true }); p.line([[121, y - 5], [121, y - 14]], RIM, 1.1, SHARP); p.line([[117, y - 12], [125, y - 12]], RIM, 1, SHARP);
    });
    S.layer(p => { skyline(p, S.H + 22, 46, '#1c1538', '#ffc46a', 23, 21); // atap-atap di depan
      const y = S.H - 12; p.shape([[-4, y + 20], [-4, y - 2], [20, y - 12], [46, y], [46, y + 20]], '#120d26', { sharp: true }); p.line([[-4, y - 2], [20, y - 12], [46, y]], '#d97a8a', 1, SHARP); p.line([[8, y - 8], [8, y - 24]], '#120d26', 1.2, SHARP); for (const d of [0, 4, 8]) p.line([[3 + d * .3, y - 23 + d], [13 - d * .3, y - 23 + d]], '#120d26', 1, SHARP);
      p.oval(31, y - 9.5, 3.6, 3, '#120d26'); p.oval(35, y - 12.6, 2.2, 2, '#120d26'); p.shape([[33.4, y - 14], [33.8, y - 17], [35, y - 14.4]], '#120d26', SHARP); p.shape([[35.2, y - 14.4], [36.6, y - 17], [36.8, y - 13.8]], '#120d26', SHARP); p.line([[28, y - 8], [25, y - 12], [26.6, y - 15]], '#120d26', 1.1); // kucing
      for (const [a, b, s] of [[62, 20, 1], [70, 25, .8], [56, 27, .7]]) { p.line([[a - 4 * s, b - 2 * s], [a, b], [a + 4 * s, b - 2 * s]], '#1c1538', 1.1); } });
  },
  // Peta resmi yang menyerah: jalan-jalan barunya sudah keluar dari kertas.
  peta(S) {
    const H = S.H, rnd = seeded(19); S.sky('#2c1a2e', '#5a3038', '#8a4f3a'); S.glow(90, H * .45, 96, '#ffc46a', .5);
    S.layer(p => {
      for (let y = 8; y < H; y += 15) p.line([[-4, y], [184, y + 2]], '#44242e', .9, SHARP);
      const paper = [[34, 10], [148, 5], [152, H - 13], [30, H - 8]], roads = [[[34, 30], [148, 26]], [[33, 56], [150, 54]], [[32, 80], [151, 78]], [[62, 9], [60, H - 10]], [[96, 7], [98, H - 11]], [[126, 6], [128, H - 12]]];
      p.shape(paper.map(([x, y]) => [x + 3, y + 4]), '#1e1220', SHARP); p.shape(paper, '#f4e6c0', { rim: RIM, sharp: true }); for (const x of [72, 110]) p.line([[x, 8], [x, H - 10]], '#dcc894', 1, { on: ['#f4e6c0'], sharp: true });
      for (const r of roads) p.line(r, '#c9a86a', 4.4, { on: ['#f4e6c0', '#dcc894'], sharp: true }); for (let i = 0; i < 26; i++) { const x = 38 + rnd() * 104, y = 12 + rnd() * (H - 32); p.shape(box4(x, y, 5 + rnd() * 4, 4 + rnd() * 3), ['#7aa0a8', '#c97a5a', '#8aa86a'][i % 3], { on: ['#f4e6c0'], sharp: true }); }
      for (const r of [[[148, 26], [160, 18], [172, 22], [186, 10]], [[150, 54], [164, 60], [170, 50], [186, 54]], [[128, H - 12], [134, H - 4], [150, H + 4]], [[151, 78], [166, 84], [186, 78]], [[34, 30], [22, 24], [14, 34], [-5, 28]], [[32, 80], [18, 74], [10, 84], [-5, 80]], [[33, 56], [20, 50], [-5, 54]]]) { p.line(r, '#ff7a3a', 4.6, SHARP); p.line(r, '#ffe27a', 2.2, SHARP); }
      for (const [x, y] of [[172, 22], [170, 50], [14, 34], [10, 84], [166, 84]]) { p.shape([[x - 6, y - 2], [x, y - 8], [x + 6, y - 2]], '#e0406a', { rim: RIM, sharp: true }); p.shape(box4(x - 4.6, y - 2, 9.2, 7), '#fff0c8', { rim: RIM, sharp: true }); p.shape(box4(x - 1.4, y + 1, 3, 4), '#5a3038', SHARP); }
      p.shape([[56, H * .4], [124, H * .34], [126, H * .56], [58, H * .62]], '#f4e6c0', { rim: '#c8283a', sharp: true });
    });
    S.say('MENYERAH', 91, H * .48, '#ff4a5a', 2);
  },
  // Jalan buntu yang mendadak tembus ke distrik lain.
  buntu(S) {
    const H = S.H; S.sky('#1c1430', '#3a2450'); const hole = [[62, H + 4], [54, H * .72], [64, H * .58], [56, H * .4], [72, H * .3], [86, H * .16], [102, H * .24], [118, H * .2], [122, H * .42], [134, H * .54], [124, H * .7], [130, H + 4]];
    S.layer(p => { p.shape(hole, '#ffb45a', SHARP); p.oval(98, H * .46, 13, 13, '#fff3cf'); skyline(p, H * .8, H * .34, '#8a3a6a', '#ffe9a0', 61, 12); p.shape([[60, H + 5], [90, H * .78], [102, H * .78], [132, H + 5]], '#5a2a54', SHARP); p.line([[96, H + 4], [96, H * .8]], '#ffe27a', 1.4, SHARP); });
    S.layer(p => {
      const wall = '#9a4a48'; p.shape(box4(-5, -5, 190, H + 10), wall, { holes: [hole], sharp: true }); for (let r = 0, y = 0; y < H + 6; y += 8, r++) { p.line([[-5, y], [185, y]], '#6a303c', 1, { on: [wall], sharp: true }); for (let x = r % 2 ? -2 : 6; x < 186; x += 16) p.line([[x, y], [x, y + 8]], '#6a303c', 1, { on: [wall], sharp: true }); }
      p.line([...hole], '#fff0a8', 2.4, SHARP); for (const [x, y, s] of [[46, H * .86, 5], [140, H * .84, 6], [150, H * .92, 4], [36, H * .94, 4], [48, H * .3, 3.4], [136, H * .34, 3.6]]) p.shape([[x - s, y + s * .4], [x - s * .4, y - s * .7], [x + s, y - s * .4], [x + s * .7, y + s * .7]], '#c86a58', { rim: RIM, sharp: true });
      p.shape([[4, 12], [44, 16], [43, 34], [3, 30]], '#f4f0e0', { rim: RIM, sharp: true });
    });
    S.say('BUNTU', 24, 23, '#d8343a', 1);
  },
  // Ruang INTI: pilar mesin, lantai bergaris perspektif, dan mata di tengah.
  inti(S) {
    const m = S.H * .46; S.sky('#0a0716', '#2a0f34', '#7a1540'); rays(S.q, S.c.width, S.c.height, 90 * S.k, m * S.k, '#a82450', 0, 40); S.glow(90, m, 74, '#ff5a4a', .8);
    S.layer(p => {
      const y = S.H * .78; p.shape([[-5, S.H + 5], [-5, y], [185, y], [185, S.H + 5]], '#160c24', SHARP); for (let i = -9; i < 10; i++) p.line([[90 + i * 7, y], [90 + i * 34, S.H + 4]], '#ff5a7a', .8, SHARP); for (const t of [0, .12, .3, .58, 1]) p.line([[-4, y + t * (S.H - y)], [184, y + t * (S.H - y)]], '#ff5a7a', .8, SHARP);
      for (const s of [0, 1]) { const f = x => s ? 180 - x : x; for (const [x, w, c] of [[-4, 24, '#2c2444'], [22, 14, '#231b38'], [38, 9, '#1b142e']]) { p.shape([[f(x), -4], [f(x + w), -4], [f(x + w), S.H * .9], [f(x), S.H * .96]], c, { rim: '#0a0716', sharp: true }); p.line([[f(x + w - 1.4), 0], [f(x + w - 1.4), S.H * .88]], '#e0506a', .9, SHARP); for (let j = 8; j < S.H * .85; j += 9) p.shape([[f(x + 3), j], [f(x + w - 4), j], [f(x + w - 4), j + 3], [f(x + 3), j + 3]], (j + x) % 4 ? '#ffb04a' : '#57406a', SHARP); } p.line([[f(40), 2], [f(58), 12], [f(66), m - 20]], '#15101f', 4); p.line([[f(20), S.H * .3], [f(48), S.H * .36], [f(64), m]], '#15101f', 3); }
    });
    const e = eyeImage(Math.round(S.H * .33 * S.k), false); S.q.drawImage(e, Math.round(90 * S.k - e.width / 2), Math.round(m * S.k - e.height / 2));
  },
  // Gang malam: bola memantul tiga kali lalu memecahkan lampu.
  pantul(S) {
    S.sky('#141238', '#33285e', '#5f3f78'); const H = S.H; stars(S, 26, H * .4, 3);
    S.layer(p => {
      skyline(p, H * .66, H * .3, '#2a2250', '#f0b060', 31, 13);
      for (const s of [0, 1]) { const f = x => s ? 180 - x : x, a = s ? '#7a3a44' : '#9a4a48', b = s ? '#5f2c3a' : '#7a3840'; p.shape([[f(-5), -5], [f(58), H * .2], [f(58), H * .72], [f(-5), H + 5]], a, { rim: RIM, sharp: true }); for (let r = 1; r < 13; r++) { const t = r / 13; p.line([[f(-5), -5 + (H + 10) * t], [f(58), H * .2 + H * .52 * t]], b, .9, SHARP); } for (let c = 0; c < 9; c++) for (let r = 0; r < 13; r++) { const u = (c + (r % 2) * .5) / 9, x = -5 + 63 * u, top = -5 + (H * .2 + 5) * u, span = (H + 10) + (H * .52 - H - 10) * u; p.line([[f(x), top + span * r / 13], [f(x), top + span * (r + 1) / 13]], b, .9, { on: [a], sharp: true }); } }
      p.shape([[-5, H + 5], [58, H * .72], [122, H * .72], [185, H + 5]], '#3b3350', { rim: RIM, sharp: true }); p.shape([[60, H + 5], [84, H * .73], [98, H * .73], [128, H + 5]], '#51466a', { on: ['#3b3350'], sharp: true });
      p.shape(box4(12, H * .3, 20, 16), '#ffcf7a', { rim: RIM, sharp: true }); p.line([[22, H * .3], [22, H * .3 + 16]], RIM, 1.2, SHARP); p.shape(box4(150, H * .42, 17, 15), '#352a4a', { rim: RIM, sharp: true });
      for (const [x, c] of [[70, '#e0506a'], [82, '#f1efe6'], [93, '#5fa0b0'], [104, '#f2b632']]) p.shape([[x, H * .27], [x + 8, H * .27], [x + 8.6, H * .36], [x + 4, H * .345], [x - .6, H * .36]], c, { rim: RIM, sharp: true }); p.line([[56, H * .245], [90, H * .275], [124, H * .245]], RIM, .8);
    });
    const path = [[78, H * .84], [152, H * .62], [34, H * .44], [128, H * .2]]; // jejak pantulan
    S.layer(p => { for (const [w, c] of [[5, '#ff7a3a'], [3, '#ffc83a'], [1.2, '#fffbe0']]) p.line(path, c, w, SHARP); for (const [x, y] of path.slice(1, 3)) p.shape(Array.from({ length: 16 }, (_, i) => [x + Math.cos(i * .3927) * (i % 2 ? 4 : 10), y + Math.sin(i * .3927) * (i % 2 ? 4 : 10)]), '#fffbe0', { rim: '#ff7a3a', sharp: true }); });
    S.glow(128, H * .2, 46, '#ffe9a0', 1);
    S.layer(p => { const [x, y] = path[3]; p.line([[x + 22, H * .74], [x + 22, y + 3], [x + 14, y - 2], [x + 4, y - 2]], RIM, 3, SHARP); p.shape(Array.from({ length: 24 }, (_, i) => [x + Math.cos(i * .2618) * (i % 2 ? 9 : 20 + i * 7 % 6), y + Math.sin(i * .2618) * (i % 2 ? 9 : 20 + i * 7 % 6)]), '#ff9a3a', { rim: RIM, sharp: true }); p.shape(Array.from({ length: 24 }, (_, i) => [x + Math.cos(i * .2618) * (i % 2 ? 7 : 14), y + Math.sin(i * .2618) * (i % 2 ? 7 : 14)]), '#fff3b0', SHARP); for (let i = 0; i < 9; i++) { const a = i * .7, d = 24 + i * 5 % 9; p.shape([[x + Math.cos(a) * d, y + Math.sin(a) * d], [x + Math.cos(a + .1) * (d + 5), y + Math.sin(a + .1) * (d + 5)], [x + Math.cos(a - .12) * (d + 4), y + Math.sin(a - .12) * (d + 4)]], '#d8f0f8', { rim: RIM, sharp: true }); } paintBall({ set: (a, b, c) => p.put(Math.round(a), Math.round(b), c) }, Math.round(x * S.k), Math.round(y * S.k), Math.round(8 * S.k), 'futsal', .5, .6); });
  },
  // Warung Bu Tari.
  warung(S) {
    const H = S.H; S.sky('#4a2430', '#8a4a3a', '#b8703f');
    S.layer(p => {
      for (let x = 0; x < 180; x += 12) p.line([[x, 0], [x, H]], '#6b3a34', .9, SHARP);
      for (const y of [H * .3, H * .52]) { p.shape(box4(6, y, 168, 3.6), '#6a3a24', { rim: RIM, sharp: true }); p.line([[6, y + .6], [174, y + .6]], '#c98a52', .9, SHARP); }
      const jar = (x, y, c) => { p.shape([[x, y], [x, y - 11], [x + 1.6, y - 13], [x + 8, y - 13], [x + 9.6, y - 11], [x + 9.6, y]], '#cfe6e4', { rim: RIM, sharp: true }); p.shape(box4(x + 1, y - 8, 7.6, 7.4), c, SHARP); p.shape(box4(x + .8, y - 15, 8, 2.8), '#c9463c', { rim: RIM, sharp: true }); p.line([[x + 2, y - 11], [x + 2, y - 2]], '#ffffff', .9, SHARP); }, bottle = (x, y, c) => { p.shape([[x, y], [x, y - 9], [x + 1.8, y - 12], [x + 1.8, y - 16], [x + 4, y - 16], [x + 4, y - 12], [x + 5.8, y - 9], [x + 5.8, y]], c, { rim: RIM, sharp: true }); p.shape(box4(x + .6, y - 7, 4.8, 3.6), '#f6ecd0', SHARP); };
      ['#e0a33a', '#c9463c', '#f0dba0'].forEach((c, i) => jar(12 + i * 13, H * .3, c)); ['#3f8f5a', '#b5562a', '#e0b040', '#3f7fa8', '#c9463c'].forEach((c, i) => bottle(126 + i * 9, H * .3, c)); ['#7a4a2a', '#e8c46a'].forEach((c, i) => jar(10 + i * 13, H * .52, c)); ['#c9463c', '#3f8f5a', '#e0b040'].forEach((c, i) => bottle(146 + i * 9, H * .52, c));
      p.shape(box4(130, H * .37, 13, 10), '#f6ecd0', { rim: RIM, sharp: true }); p.line([[132, H * .37 + 3], [141, H * .37 + 3]], '#c9463c', 1, SHARP); p.line([[132, H * .37 + 6], [139, H * .37 + 6]], '#8a7a62', .9, SHARP);
      for (let i = 0; i < 12; i++) { const c = i % 2 ? '#f6ecd0' : '#c8404a'; p.shape([[i * 16 - 6, -3], [i * 16 + 10, -3], [i * 16 + 10, 10], [i * 16 + 2, 15], [i * 16 - 6, 10]], c, { rim: RIM }); }
    });
    lamp(S, 44, 24); lamp(S, 136, 24); S.face('tari', 'biasa', 90, H * .5, 74);
    S.layer(p => {
      const y = H * .84; p.shape(box4(-5, y, 190, 40), '#a8643a', { rim: RIM, sharp: true }); p.shape(box4(-5, y, 190, 3.4), '#e8b070', SHARP); for (let x = 4; x < 180; x += 22) p.line([[x, y + 4], [x, H + 5]], '#7a4426', 1, SHARP);
      const bowl = (x, c, top) => { p.oval(x, y - 6, 13, 4, c, { rim: RIM }); top(x, y - 8); p.shape([[x - 13, y - 5], [x + 13, y - 5], [x + 8, y + 3], [x - 8, y + 3]], '#f6f0e4', { rim: RIM }); p.line([[x - 11, y - 2], [x + 11, y - 2]], '#4f76c8', 1.4); };
      bowl(28, '#f6f0e4', (x, t) => { p.oval(x, t - 1, 9, 6, '#fffdf4', { rim: RIM }); p.oval(x - 5, t + 1, 4, 2.4, '#a8502a', { rim: RIM }); p.oval(x + 5, t + .6, 4, 2.4, '#5fa050', { rim: RIM }); p.oval(x, t - 2, 2.6, 2, '#ffc83a'); }); bowl(152, '#e0a33a', (x, t) => { for (const [a, b] of [[-6, 0], [0, -2], [6, 0], [-3, -4], [3, -4]]) p.oval(x + a, t + b, 4.4, 3, '#d9963a', { rim: RIM }); });
      p.shape([[122, y + 1], [123, y - 11], [133, y - 11], [134, y + 1]], '#8a4a2a', { rim: RIM, sharp: true }); p.shape(box4(121.6, y - 12.6, 12.8, 2.8), '#f6f0e4', { rim: RIM, sharp: true });
      for (const x of [26, 34, 150, 128]) p.line([[x, y - 20], [x + 2.4, y - 24], [x - .6, y - 28], [x + 2, y - 33]], '#f6e4d4', 1);
    });
  },
  becak(S, cls) {
    const H = S.H; S.sky('#1d1440', '#4a2470', '#a03a7a', '#f08a6a'); stars(S, 30, 30); moon(S, 152, 22, 11);
    S.layer(p => { skyline(p, H * .74, 42, '#39205e', '#ffb45a', 41, 16); p.line([[-4, 12], [40, 24], [92, 14], [140, 26], [184, 14]], RIM, .9); });
    for (const [x, y, c] of [[16, 21, '#ff6a4a'], [44, 28, '#ffc83a'], [70, 23, '#5fd0c0'], [112, 24, '#ff6a9a'], [140, 30, '#ffc83a'], [166, 24, '#ff6a4a']]) { S.glow(x, y, 15, c, .7); S.layer(p => { p.oval(x, y, 4.6, 5.4, c, { rim: RIM }); p.line([[x - 1.6, y - 3], [x - 1.6, y + 3]], '#fff3cf', 1); p.shape(box4(x - 2, y - 7, 4, 2), '#f7c331', { rim: RIM, sharp: true }); }); }
    S.layer(p => { p.shape(box4(-5, H * .86, 190, 30), '#2c2448', { rim: RIM, sharp: true }); for (let x = -4; x < 180; x += 40) p.shape([[x, H * .95], [x + 22, H * .95], [x + 18, H * .98], [x - 4, H * .98]], '#f0c060', SHARP); p.oval(138, H * .9, 17, 17, RIM); p.oval(138, H * .9, 14, 14, '#4a3a6a'); p.oval(138, H * .9, 12.6, 12.6, '#241a3a'); for (let i = 0; i < 9; i++) p.line([[138, H * .9], [138 + Math.cos(i * .7) * 13, H * .9 + Math.sin(i * .7) * 13]], '#b9b0d0', .8, SHARP); });
    S.face('ujang', 'biasa', 136, H * .52, 62); S.layer(p => { p.line([[104, H * .84], [122, H * .8]], RIM, 5, SHARP); p.line([[104, H * .84], [122, H * .8]], '#b4bccb', 2.6, SHARP); p.oval(123, H * .795, 3.4, 3, '#cf9062', { rim: RIM }); });
    S.layer(p => { p.shape([[22, H * .24], [96, H * .24], [100, H * .9], [16, H * .9]], '#7a2438', { rim: RIM, sharp: true }); }); S.face(cls, cls === 'sueb' ? 'teriak' : 'biasa', 60, H * .52, 62);
    S.layer(p => { const top = H * .13; for (let i = 0; i < 8; i++) p.shape([[14 + i * 11.4, top + 10], [18 + i * 10.4, top], [28.6 + i * 10.4, top], [25.4 + i * 11.4, top + 10], [19.7 + i * 11.4, top + 14]], i % 2 ? '#f6ecd0' : '#e0404a', { rim: RIM, sharp: true }); p.line([[18, top + 10], [17, H * .8]], '#f7c331', 2.2, SHARP); p.line([[102, top + 10], [103, H * .8]], '#f7c331', 2.2, SHARP);
      p.shape([[8, H * .78], [108, H * .78], [100, H + 4], [18, H + 4]], '#d8404a', { rim: RIM, sharp: true }); p.shape([[8, H * .78], [108, H * .78], [107, H * .815], [9, H * .815]], '#f7c331', { rim: RIM, sharp: true }); p.shape([[28, H * .87], [88, H * .87], [84, H + 4], [32, H + 4]], '#f6ecd0', { rim: RIM, sharp: true }); p.oval(58, H * .97, 9, 8, '#ff9a3a', { rim: RIM }); p.shape([[30, H + 4], [42, H * .92], [52, H + 4]], '#3f8f74', { rim: RIM, sharp: true }); p.shape([[62, H + 4], [74, H * .9], [86, H + 4]], '#2f6f8f', { rim: RIM, sharp: true }); });
  },
  eskalator(S, cls) {
    const H = S.H; S.sky('#2a1f4a', '#6a4a8a', '#c88ab0');
    S.layer(p => { for (let i = 0; i < 4; i++) { const x = i * 47 - 6, c = ['#e0447c', '#2f9fa8', '#e8a030', '#7a5fd0'][i]; p.shape(box4(x, 12, 42, 46), '#1f1838', { rim: RIM, sharp: true }); p.shape(box4(x + 2, 23, 38, 33), '#f6d8c0', SHARP); p.shape([[x + 24, 23], [x + 34, 23], [x + 18, 56], [x + 8, 56]], '#fff3e4', SHARP); p.shape(box4(x, 11, 42, 11), c, { rim: RIM, sharp: true }); p.oval(x + 20, 34, 3.4, 4, '#d9c0b0', { rim: RIM }); p.shape([[x + 13, 56], [x + 15, 41], [x + 25, 41], [x + 28, 56]], c, { rim: RIM }); } p.shape(box4(-4, 57, 190, 4), '#b98ac0', { rim: RIM, sharp: true }); });
    ['50%', '70%', '90%', '120%'].forEach((s, i) => S.say(s, i * 47 + 15, 16.6, '#fff6dc'));
    const y = x => H * 1.2 - x * .4; S.layer(p => { p.shape([[-5, y(-5) - 22], [185, y(185) - 22], [185, H + 20], [-5, H + 20]], '#4a4468', { rim: RIM, sharp: true }); for (let x = -10; x < 190; x += 15) { const t = y(x) - 10; p.shape([[x, t], [x + 15, t], [x + 15, t + 40], [x, t + 40]], '#6a6790', { rim: RIM, sharp: true }); p.shape(box4(x, t, 15, 2.4), '#e8ecf8', SHARP); p.shape(box4(x, t + 2.4, 15, 1.4), '#f7c331', SHARP); } });
    S.face('ujang', 'biasa', 46, H * .6, 62); S.face(cls, 'biasa', 122, H * .42, 62);
    S.layer(p => { const r = d => [[-5, y(-5) + d], [185, y(185) + d]], band = (a, b, c) => p.shape([...r(a), ...r(b).reverse()], c, { rim: RIM, sharp: true }); band(-4, 60, '#3f9fc0'); p.shape([...r(8), ...r(14).reverse()], '#9fe0f0', SHARP); p.shape([[40, y(40)], [58, y(58)], [38, H + 10], [20, H + 10]], '#7fcbe0', SHARP); p.shape([[128, y(128)], [136, y(136)], [116, H + 10], [108, H + 10]], '#7fcbe0', SHARP); band(-9, -2, '#2a2440'); p.line(r(-8), '#ff6a9a', 1.6, SHARP); });
  },
  lift(S, cls) {
    const H = S.H; S.sky('#171a30', '#2c3456', '#4a5580');
    S.layer(p => { p.shape(box4(14, 8, 152, H), '#7a5a3a', { rim: RIM, sharp: true }); for (let x = 14; x < 166; x += 15) { p.line([[x, 8], [x, H]], '#5a3f28', 1.2, SHARP); p.line([[x + 1.4, 8], [x + 1.4, H]], '#9a744c', .8, SHARP); } for (const y of [H * .5, H * .9]) p.shape(box4(14, y, 152, 4), '#4a3322', { rim: RIM, sharp: true }); p.shape(box4(20, 22, 22, 17), '#f7c331', { rim: RIM, sharp: true }); p.line([[25, 35], [31, 25], [37, 35], [25, 35]], RIM, 1.6, SHARP); p.line([[31, 29], [31, 32]], RIM, 1.6, SHARP); p.shape(box4(146, 30, 12, 24), '#8d97ab', { rim: RIM, sharp: true }); for (const [j, c] of [[35, '#ffc83a'], [42, '#f1efe6'], [49, '#f1efe6']]) p.oval(152, j, 2.2, 2.2, c, { rim: RIM }); });
    S.glow(90, 12, 70, '#ffe0a0', .55); S.face('broto', 'biasa', 122, H * .58, 64); S.face(cls, 'biasa', 62, H * .56, 64, true);
    S.layer(p => { // rangka dan teralis
      for (const x of [-4, 166]) p.shape(box4(x, -4, 18, H + 10), '#5d6a8c', { rim: RIM, sharp: true }); p.line([[12, 0], [12, H]], '#a9b6d4', 1.2, SHARP); p.line([[168, 0], [168, H]], '#a9b6d4', 1.2, SHARP); for (let y = 8; y < H; y += 16) for (const x of [5, 175]) p.oval(x, y, 1.8, 1.8, '#c5cde0', { rim: RIM }); p.shape(box4(-4, -4, 190, 13), '#4a5575', { rim: RIM, sharp: true }); p.shape(box4(66, -1, 48, 15), '#15101f', { rim: RIM, sharp: true });
      for (let i = 0; i < 5; i++) { const a = 14 + i * 5; p.line([[a, 10], [a, H]], '#39425e', 1.3, SHARP); const b = 166 - i * 5; p.line([[b, 10], [b, H]], '#39425e', 1.3, SHARP); } for (let y = 4; y < H; y += 20) for (const [a, b] of [[14, 34], [146, 166]]) { p.line([[a, y], [b, y + 20]], '#39425e', 1.1, SHARP); p.line([[b, y], [a, y + 20]], '#39425e', 1.1, SHARP); } });
    S.say('LT 12', 90, 6.6, '#ff8a4a', 2);
  },
  pipa(S, cls) {
    const H = S.H, cx = 90, cy = H * .44; S.sky('#0b2a33', '#0b2a33');
    S.layer(p => { for (let i = 9; i > 0; i--) { const r = 8 + (i / 9) ** 1.7 * 130, c = blend('#0d2b35', '#3f9a94', i / 9); p.oval(cx, cy, r, r * .82, c); p.oval(cx, cy, r * .95, r * .78, blend(c, '#081c24', .28)); } for (let i = 0; i < 12; i++) { const a = i * .5236 + .2; p.line([[cx + Math.cos(a) * 12, cy + Math.sin(a) * 10], [cx + Math.cos(a) * 140, cy + Math.sin(a) * 115]], '#1d5f66', .9, SHARP); } });
    S.glow(cx, cy, 26, '#dffcf4', .9); rays(S.q, S.c.width, S.c.height, cx * S.k, cy * S.k, '#a8ece0', 0, 44);
    S.face(cls, 'teriak', 90, H * .46, 72);
    S.layer(p => { // air yang tersibak
      const wave = (y, c, seed, a) => { const r = seeded(seed), top = []; for (let x = -10; x <= 190; x += 10) top.push([x, y + Math.abs(x - 90) * -.17 + (r() - .5) * a]); p.shape([...top, [190, H + 20], [190, H + 20], [-10, H + 20], [-10, H + 20]], c, { rim: RIM }); };
      wave(H * .9, '#2f8fa8', 3, 12); wave(H * .97, '#5fc4d0', 8, 12); wave(H * 1.05, '#c8f4f0', 13, 8); for (const [x, y, s] of [[14, .5, 3], [26, .38, 2], [36, .62, 2.6], [150, .4, 2.6], [164, .55, 3.4], [142, .6, 2], [172, .34, 2], [8, .3, 2]]) { p.shape([[x, H * y - s * 1.8], [x + s, H * y + s * .4], [x, H * y + s * 1.2], [x - s, H * y + s * .4]], '#8fe4ea', { rim: RIM }); p.oval(x - s * .3, H * y, s * .3, s * .4, '#ffffff'); } });
  },
  perahu(S, cls) {
    const H = S.H, sea = H * .56; S.sky('#0f1a3c', '#1f3a68', '#3f6f94', '#8fb8a8'); stars(S, 40, 34, 8); moon(S, 90, 26, 15, '#d8ecd8');
    S.layer(p => { cloud(p, 30, 22, .8, '#4a6f94'); cloud(p, 152, 34, 1, '#5f8aa4'); skyline(p, sea + 2, 18, '#24406a', '#ffd27a', 51, 12); for (const [x, h, f] of [[14, 40, 1], [158, 46, -1]]) { p.line([[x, sea], [x, sea - h]], '#16284a', 3, SHARP); p.line([[x - 10 * f, sea - h + 4], [x + 34 * f, sea - h + 4]], '#16284a', 2.4, SHARP); p.line([[x, sea - h - 8], [x + 30 * f, sea - h + 4]], '#16284a', .9, SHARP); p.line([[x, sea - h - 8], [x, sea - h]], '#16284a', 2, SHARP); p.line([[x + 26 * f, sea - h + 4], [x + 26 * f, sea - h + 18]], '#16284a', .9, SHARP); p.shape(box4(x + 26 * f - 5, sea - h + 18, 10, 6), '#d8604a', { rim: '#16284a', sharp: true }); }
      const ship = '#16284a'; p.shape([[108, sea - 5], [150, sea - 5], [146, sea + 2], [112, sea + 2]], ship, SHARP); for (const [x, y, c] of [[112, 10, '#c9553c'], [121, 10, '#3f8f74'], [130, 10, '#d9a33a'], [116, 15, '#4f76a8'], [125, 15, '#c9553c']]) p.shape(box4(x, sea - y, 8.4, 5), c, { rim: ship, sharp: true }); });
    const q = S.q, k = S.k, r = seeded(17); q.drawImage(ditherSky(S.c.width, S.c.height - Math.round(sea * k), ['#3f7f9a', '#1f4a70', '#10284c']), 0, Math.round(sea * k)); for (let i = 0; i < 170; i++) { const d = r(), y = sea + d * (H - sea); paint(q, (r() * 190 - 5) * k, y * k, (2 + d * 12) * k, 1, r() < .4 ? '#8fd0d8' : '#2c6488'); } for (let i = 0; i < 44; i++) { const d = i / 44, y = sea + d * (H - sea); paint(q, (90 + (r() - .5) * (6 + d * 34) - 4) * k, y * k, (5 + r() * 9) * k, 1 + (r() < .4), '#fdf6d0'); }
    S.face('ujang', 'biasa', 130, H * .46, 56); S.face(cls, 'biasa', 62, H * .42, 64);
    S.layer(p => { p.line([[150, H * .38], [176, H + 4]], '#8a5a34', 3, SHARP); p.shape([[-8, H * .72], [20, H * .8], [90, H * .84], [160, H * .8], [188, H * .7], [172, H + 14], [8, H + 14]], '#a8603a', { rim: RIM }); p.shape([[-8, H * .72], [20, H * .8], [90, H * .84], [160, H * .8], [188, H * .7], [186, H * .77], [158, H * .865], [90, H * .9], [22, H * .865], [-6, H * .79]], '#f0b060', { rim: RIM }); for (const d of [.955, 1.02]) p.line([[2, H * (d - .08)], [40, H * (d - .015)], [90, H * d], [140, H * (d - .015)], [178, H * (d - .08)]], '#74402a', 1.4); p.oval(90, H * .95, 7, 4.4, '#3f8f74', { rim: RIM }); p.oval(89, H * .945, 2.4, 2, '#fff6dc'); });
  },
  ojek(S, cls) {
    const H = S.H; S.sky('#101f3c', '#1f4f68', '#4f9a90', '#f0c070'); stars(S, 20, 24, 12); S.layer(p => { skyline(p, H * .7, 46, '#173450', '#ffd27a', 61, 18); p.shape([[-5, H * .66], [185, H * .56], [185, H * .64], [-5, H * .76]], '#5a6a84', { rim: RIM, sharp: true }); p.line([[-5, H * .67], [185, H * .57]], '#b8c8dc', 1.2, SHARP); for (const x of [20, 90, 160]) p.shape([[x, H * .74 - x * .05], [x + 11, H * .74 - x * .05], [x + 10, H], [x + 1, H]], '#3a4a64', { rim: RIM, sharp: true }); });
    streaks(S, 70, '#e8f4e4', -.06); S.glow(168, H * .62, 44, '#fff0b0', .9);
    S.face(cls, cls === 'sueb' ? 'sedih' : 'kaget', 52, H * .46, 64, true); S.face('ujang', 'teriak', 108, H * .5, 64, true);
    S.layer(p => { // setang, spion, dan lampu depan
      p.line([[78, H * .97], [112, H * .85], [146, H * .88]], RIM, 5); p.line([[78, H * .965], [112, H * .845], [146, H * .875]], '#b4bccb', 2.6); p.line([[126, H * .85], [134, H * .64]], RIM, 2); p.oval(136, H * .6, 8, 5.4, '#2e3242', { rim: RIM }); p.oval(135, H * .595, 5.6, 3.4, '#9fd3e0'); p.line([[88, H * .9], [78, H * .72]], RIM, 2); p.oval(76, H * .69, 7.4, 5, '#2e3242', { rim: RIM }); p.oval(75, H * .685, 5, 3, '#9fd3e0');
      p.shape([[104, H + 8], [112, H * .86], [134, H * .78], [160, H * .8], [170, H * .92], [164, H + 8]], '#e0404a', { rim: RIM }); p.shape([[116, H * .9], [134, H * .82], [150, H * .82], [130, H * .9]], '#ff8a80', { on: ['#e0404a'] }); p.oval(160, H * .88, 9, 9.6, '#b4bccb', { rim: RIM }); p.oval(161.6, H * .88, 7, 7.8, '#fff6cf', { rim: RIM }); p.oval(160, H * .865, 2.6, 3, '#ffffff'); });
    streaks(S, 16, '#fff6dc', -.06, 33);
  },
  gerbong(S, cls) {
    const H = S.H; S.sky('#1a1530', '#5a2a4a', '#c85a4a', '#ffb05a');
    S.layer(p => { skyline(p, H * .66, 20, '#4a2440', '#ffd27a', 71, 13); for (const [x, h, w] of [[74, 44, 9], [100, 54, 11], [130, 38, 9]]) { p.shape([[x, H * .66], [x + 1.6, H * .66 - h], [x + w - 1.6, H * .66 - h], [x + w, H * .66]], '#2a1530', SHARP); p.shape(box4(x + .6, H * .66 - h + 5, w - 1.2, 3), '#e0506a', SHARP); } });
    S.layer(p => { for (const [x, y, s] of [[86, H * .66 - 50, 1], [112, H * .66 - 60, 1.2], [140, H * .66 - 44, .9]]) for (let i = 0; i < 4; i++) p.oval(x + i * 8 * s, y - i * 4 * s, (4 + i * 2) * s, (3 + i * 1.6) * s, '#8a4a5a'); }); streaks(S, 26, '#ffd9a0', 0, 21);
    S.layer(p => { // dinding gerbong dengan satu jendela besar
      const wall = '#4f76a8'; p.shape([[-5, -5], [185, -5], [185, H + 5], [-5, H + 5]], wall, { holes: [[[58, 20], [166, 20], [166, H * .66], [58, H * .66]]], sharp: true }); p.line([[58, 20], [166, 20], [166, H * .66], [58, H * .66], [58, 20]], RIM, 4.4, SHARP); p.line([[58, 20], [166, 20], [166, H * .66], [58, H * .66], [58, 20]], '#c5d4e8', 2, SHARP); p.line([[112, 20], [112, H * .66]], RIM, 3, SHARP); p.line([[112, 21], [112, H * .65]], '#c5d4e8', 1.2, SHARP); p.shape([[70, 22], [80, 22], [64, H * .5], [60, H * .5]], '#ffe0b0', SHARP);
      p.shape(box4(-5, H * .72, 190, 5), '#f0b840', { rim: RIM, sharp: true }); p.shape(box4(-5, 8, 190, 3), '#8d97ab', { rim: RIM, sharp: true }); for (const x of [20, 46, 130, 156]) { p.line([[x, 11], [x, 20]], '#e8e2d2', 1.6, SHARP); p.oval(x, 25, 4.6, 5, '#e8e2d2', { rim: RIM }); p.oval(x, 25, 2.6, 3, x > 58 ? '#5a2a4a' : wall, { rim: RIM }); }
      p.shape([[96, H + 5], [98, H * .76], [104, H * .7], [172, H * .7], [178, H * .76], [180, H + 5]], '#3f8f74', { rim: RIM }); p.line([[106, H * .74], [170, H * .74]], '#9fe0c8', 1.4, SHARP); });
    S.face(cls, 'biasa', 50, H * .52, 90, true);
  },
  // Lapisan berikutnya: denah kota tersusun dari balok data, diawasi mata INTI dari langit.
  lapisan(S) {
    const H = S.H, r = seeded(77); S.sky('#050a1c', '#0f2a4c', '#1f6a8a'); for (let x = 0; x < 180; x += 7) paint(S.q, x * S.k, 0, 1, S.c.height, '#163a5c'); for (let y = 0; y < H; y += 7) paint(S.q, 0, y * S.k, S.c.width, 1, '#163a5c');
    S.glow(90, 30, 60, '#4fc0ff', .6); const e = eyeImage(Math.round(26 * S.k), true); S.q.drawImage(e, Math.round(90 * S.k - e.width / 2), Math.round(30 * S.k - e.height / 2));
    S.layer(p => { skyline(p, H + 6, 46, '#1d4a74', '#8fe4ff', 83, 19); for (let i = 0; i < 70; i++) { const x = r() * 180, y = H * .34 + r() * H * .5, s = 1.6 + r() * 4; p.shape(box4(x, y, s, s), ['#4fc0ff', '#2f8fd0', '#bdf0ff'][i % 3], { rim: '#0a1a34', sharp: true }); } for (const [x, y] of [[22, 60], [58, 74], [126, 66], [160, 56]]) p.shape([[x, y], [x + 9, y - 5], [x + 18, y], [x + 18, y + 11], [x + 9, y + 16], [x, y + 11]], '#2f8fd0', { rim: '#bdf0ff', sharp: true }); });
    S.say('LAPISAN BARU', 90, H * .72, '#e8fbff', 2); S.say('PETA TIDAK CUKUP', 90, H * .59, '#8fe4ff');
  },
};
PLATES.markas = PLATES.warung;

// ---------- Latar kemunculan bos ----------

const embers = (S, n, color, seed = 4) => { const r = seeded(seed); for (let i = 0; i < n; i++) { const z = r() < .3 ? 2 : 1; paint(S.q, r() * S.c.width, r() * S.c.height, z, z, color); } };
const lanes = (S, x, y, color, n = 46) => rays(S.q, S.c.width, S.c.height, x * S.k, y * S.k, color, 0, n);
Object.assign(PLATES, {
  'bos-motor'(S, mood) {
    const H = S.H; S.sky('#2a1030', '#7a2a34', '#ff8a3a'); lanes(S, 90, H * .5, '#ffc070');
    S.layer(p => { for (const s of [0, 1]) { const f = x => s ? 180 - x : x, c = s ? '#7a3a44' : '#9a4a48'; p.shape([[f(-5), -5], [f(46), 6], [f(46), H * .9], [f(-5), H + 5]], c, { rim: RIM, sharp: true }); for (let i = 1; i < 12; i++) p.line([[f(-5), -5 + (H + 10) * i / 12], [f(46), 6 + (H * .9 - 6) * i / 12]], '#5f2c3a', .9, SHARP); } p.line([[8, 30], [18, 22], [14, 40], [28, 28]], '#5fe0d0', 2.4); p.line([[150, 24], [160, 40], [170, 22]], '#ffe14a', 2.4); p.oval(160, 52, 6, 6, '#ff6aa8', { rim: RIM }); });
    for (const x of [44, 136]) S.glow(x, H * .8, 34, '#fff3c0', .9); S.face('motor', mood, 90, H * .48, 92);
    S.layer(p => { p.line([[26, H * .86], [60, H * .92], [120, H * .92], [154, H * .86]], RIM, 7); p.line([[26, H * .855], [60, H * .915], [120, H * .915], [154, H * .855]], '#c5cde0', 4); for (const x of [26, 154]) p.oval(x, H * .86, 6, 5, '#23262f', { rim: RIM }); for (const x of [44, 136]) { p.oval(x, H * .8, 8, 8, '#b4bccb', { rim: RIM }); p.oval(x, H * .8, 6, 6, '#fff6cf', { rim: RIM }); } });
  },
  'bos-juragan'(S, mood) {
    const H = S.H; S.sky('#2a1440', '#7a2f6a', '#f0a83a'); lanes(S, 90, H * .5, '#ffe08a');
    S.layer(p => { for (const [x, c] of [[-4, '#e0404a'], [132, '#2fa59a']]) { p.shape(box4(x + 3, 34, 46, 80), '#3a1f4a', { rim: RIM, sharp: true }); for (let i = 0; i < 6; i++) p.shape([[x + i * 9, 20], [x + 9 + i * 9, 20], [x + 9 + i * 9, 34], [x + 4.5 + i * 9, 39], [x + i * 9, 34]], i % 2 ? '#fff3dc' : c, { rim: RIM }); } p.line([[-4, 8], [44, 18], [90, 9], [140, 19], [184, 8]], RIM, 1); });
    for (const [x, y, c] of [[22, 15, '#ff6a4a'], [62, 15, '#ffc83a'], [118, 15, '#ff6a9a'], [158, 15, '#5fd0c0']]) { S.glow(x, y, 14, c, .7); S.layer(p => { p.oval(x, y, 4.6, 5.4, c, { rim: RIM }); p.shape(box4(x - 2, y - 7, 4, 2), '#f7c331', { rim: RIM, sharp: true }); }); }
    S.face('juragan', mood, 90, H * .52, 90); S.layer(p => { const r = seeded(6), coin = (x, y, n) => { for (let i = 0; i < n; i++) { p.oval(x, y - i * 3.4, 7.4, 2.8, '#d9961c', { rim: RIM }); p.oval(x, y - 1.2 - i * 3.4, 6.2, 1.9, '#ffd95a'); } }; [[8, 5], [22, 3], [34, 6], [146, 4], [158, 7], [173, 4]].forEach(([x, n]) => coin(x, H - 1, n)); for (let i = 0; i < 9; i++) { const x = r() * 180, y = 24 + r() * H * .5; if (Math.abs(x - 90) > 36) p.oval(x, y, 3.6, 4, '#ffd95a', { rim: RIM }); } });
  },
  'bos-ratu'(S, mood) {
    const H = S.H; S.sky('#4a1450', '#c0407a', '#ffc0d4'); lanes(S, 90, H * .46, '#fff0f6', 54);
    S.layer(p => { for (const [x, c] of [[-6, '#e0447c'], [138, '#2f9fa8']]) { p.shape(box4(x, 10, 48, H), '#2a1838', { rim: RIM, sharp: true }); p.shape(box4(x + 3, 26, 42, H), '#f6d8e0', SHARP); p.shape([[x + 26, 26], [x + 38, 26], [x + 16, H], [x + 4, H]], '#fff3f6', SHARP); p.shape(box4(x, 10, 48, 13), c, { rim: RIM, sharp: true }); p.oval(x + 24, 42, 6, 7, '#e6d6c6', { rim: RIM }); p.shape([[x + 10, H], [x + 14, 56], [x + 34, 56], [x + 40, H]], c, { rim: RIM }); } });
    S.say('SALE', 18, 16.6, '#ffffff', 1); S.say('SALE', 162, 16.6, '#ffffff', 1); S.face('ratu', mood, 90, H * .52, 92);
    S.layer(p => { for (const [x, y, c, s] of [[14, 70, '#ffe14a', 1], [46, 34, '#ffffff', .7], [134, 36, '#ffe14a', .8], [166, 74, '#ffffff', 1]]) p.shape([[x, y - 7 * s], [x + 1.6 * s, y - 1.6 * s], [x + 7 * s, y], [x + 1.6 * s, y + 1.6 * s], [x, y + 7 * s], [x - 1.6 * s, y + 1.6 * s], [x - 7 * s, y], [x - 1.6 * s, y - 1.6 * s]], c, { rim: RIM, sharp: true }); for (const [x, c] of [[26, '#f6f0e4'], [154, '#7fd0d8']]) { p.line([[x - 5, H * .8], [x - 4, H * .72], [x + 4, H * .72], [x + 5, H * .8]], '#8a5a34', 1.4); p.shape(box4(x - 13, H * .8, 26, 30), c, { rim: RIM, sharp: true }); p.line([[x - 6, H * .94], [x + 6, H * .85]], '#e0447c', 2.4, SHARP); p.oval(x - 5, H * .87, 2, 2, '#e0447c'); p.oval(x + 5, H * .94, 2, 2, '#e0447c'); } });
  },
  'bos-ekskavator'(S, mood) {
    const H = S.H; S.sky('#141a3c', '#3a4a7a', '#e08a5a'); stars(S, 30, 40); S.layer(p => { skyline(p, H * .86, 40, '#243058', '#ffd27a', 91, 15); for (const x of [18, 160]) { p.line([[x, H], [x, 14]], '#15182c', 2, SHARP); for (let y = 18; y < H; y += 10) p.line([[x - 8 - y * .04, y + 10], [x + 8, y]], '#15182c', 1, SHARP); p.line([[x - 8, H], [x, 14], [x + 8, H]], '#15182c', 1.4, SHARP); p.oval(x, 12, 2.4, 2.4, '#ff5a4a', { rim: RIM }); } }); lanes(S, 86, H * .5, '#ffd08a', 36);
    S.face('ekskavator', mood, 92, H * .54, 98); S.layer(p => { const b = '#8d97b5'; p.shape([[4, H * .52], [34, H * .46], [40, H * .74], [30, H * .9], [8, H * .88], [0, H * .7]], b, { rim: RIM, sharp: true }); p.shape([[30, H * .47], [34, H * .46], [40, H * .74], [30, H * .9], [26, H * .7]], '#5f6884', { on: [b], sharp: true }); for (let i = 0; i < 4; i++) p.shape([[7 + i * 6, H * .87], [12 + i * 6, H * .87], [9 + i * 6, H]], '#e8ecf6', { rim: RIM, sharp: true }); for (let i = 0; i < 10; i++) p.shape([[i * 20 - 6, H * .97], [i * 20 + 4, H * .97], [i * 20 - 1, H + 4], [i * 20 - 11, H + 4]], i % 2 ? '#2a2d3e' : '#ffc531', SHARP); }); embers(S, 40, '#ffd9a0');
  },
  'bos-buaya'(S, mood) {
    const H = S.H; S.sky('#06181c', '#12403e', '#2f7a68'); S.layer(p => { for (let i = 6; i > 0; i--) { const r = 14 + i * 16; p.oval(100, H * .4, r, r * .86, blend('#0a2226', '#3f7a6a', i / 7)); p.oval(100, H * .4, r * .93, r * .8, blend('#081a1e', '#2a5a52', i / 7)); } for (const [x, w] of [[-4, 12], [164, 14]]) { p.shape(box4(x, -4, w, H + 8), '#b5673f', { rim: RIM, sharp: true }); p.line([[x + 3, 0], [x + 3, H]], '#e8a070', 1.6, SHARP); for (const y of [24, 70]) p.shape(box4(x - 2, y, w + 4, 6), '#8a4a2c', { rim: RIM, sharp: true }); } }); S.glow(100, H * .4, 30, '#c8f4d0', .7);
    S.face('buaya', mood, 96, H * .46, 104); S.layer(p => { const r = seeded(19); for (const [y, c] of [[.86, '#1f6a68'], [.94, '#3f9a8c']]) { const top = []; for (let x = -10; x <= 190; x += 12) top.push([x, H * y + (r() - .5) * 6]); p.shape([...top, [190, H + 20], [190, H + 20], [-10, H + 20], [-10, H + 20]], c, { rim: RIM }); } for (const [x, y] of [[26, .9], [150, .88]]) { p.shape([[x - 9, H * y], [x + 4, H * y - 4], [x + 10, H * y], [x + 4, H * y + 3], [x - 8, H * y + 3]], '#e0a03a', { rim: RIM }); p.line([[x - 1, H * y - 2], [x + 4, H * y + 1]], '#c9463c', 1.6); } for (const [x, y, s] of [[16, 34, 2], [40, 22, 1.5], [150, 30, 2], [138, 52, 1.4]]) p.shape([[x, y - s * 2], [x + s, y], [x, y + s], [x - s, y]], '#8fe4d8', { rim: RIM }); });
  },
  'bos-kapten'(S, mood) {
    const H = S.H; S.sky('#0d1c40', '#1f4a78', '#6fb0b8'); stars(S, 36, 36, 8); moon(S, 138, 24, 14, '#d8ecd8');
    S.layer(p => { const box = (x, y, c) => { p.shape(box4(x, y, 36, 17), c, { rim: RIM, sharp: true }); p.line([[x + 1, y + 1.4], [x + 35, y + 1.4]], shade(c, .35), 1.2, SHARP); for (let i = 4; i < 35; i += 4) p.line([[x + i, y + 3], [x + i, y + 15]], shade(c, -.3), 1, SHARP); }; [[-8, 78, '#4f76a8'], [-8, 61, '#c9553c'], [-8, 44, '#d9a33a'], [24, 78, '#3f8f74'], [24, 61, '#4f76a8'], [152, 78, '#c9553c'], [152, 61, '#3f8f74'], [124, 78, '#d9a33a']].forEach(a => box(...a)); p.line([[20, 44], [20, 4]], '#14233f', 3, SHARP); p.line([[4, 8], [86, 8]], '#14233f', 2.4, SHARP); p.line([[70, 8], [70, 22]], '#14233f', 1, SHARP); }); lanes(S, 92, H * .5, '#bfe8e4', 30);
    S.face('kapten', mood, 92, H * .5, 94); S.layer(p => { const r = seeded(8), top = []; for (let x = -10; x <= 190; x += 11) top.push([x, H * .93 + (r() - .5) * 7]); p.shape([...top, [190, H + 20], [190, H + 20], [-10, H + 20], [-10, H + 20]], '#2f7f9a', { rim: RIM }); p.line(top.map(([x, y]) => [x, y + 4]), '#bfe8f0', 1.6); for (const [x, y] of [[24, .84], [40, .8], [148, .82], [164, .78]]) p.oval(x, H * y, 2, 2.4, '#bfe8f0', { rim: RIM }); p.line([[160, H * .9], [160, H * .56]], '#8d97ab', 4, SHARP); p.line([[148, H * .62], [172, H * .62]], '#8d97ab', 3, SHARP); p.oval(160, H * .52, 5, 4.6, '#8d97ab', { rim: RIM }); });
  },
  'bos-kereta'(S, mood) {
    const H = S.H, cx = 92; S.sky('#0c1024', '#2a3560', '#7a8ab8'); S.layer(p => { for (const s of [-1, 1]) { p.shape([[cx + s * 22, H * .4], [cx + s * 120, -6], [cx + s * 120, H + 6], [cx + s * 34, H * .72]], s < 0 ? '#46527a' : '#38436a', { rim: RIM, sharp: true }); for (let i = 1; i < 7; i++) { const x = cx + s * (22 + i * i * 2.2); p.line([[x, H * .4 - i * i * 1.1], [x + s * i, H * .72 + i * i * .8]], '#1c2442', 1 + i * .3, SHARP); } p.line([[cx + s * 22, H * .46], [cx + s * 120, 14]], '#ffe08a', 2, SHARP); } p.shape([[cx - 34, H * .72], [cx + 34, H * .72], [cx + 120, H + 6], [cx - 120, H + 6]], '#2a2f44', { rim: RIM, sharp: true }); for (let i = 0; i < 6; i++) { const y = H * (.74 + i * i * .012), w = 34 + i * i * 4; p.line([[cx - w, y], [cx + w, y]], '#7a5a44', 1.6 + i * .4, SHARP); } });
    for (const x of [58, 126]) S.glow(x, H * .86, 36, '#fff3c0', .8); lanes(S, cx, H * .46, '#c8d8f4', 40); S.face('kereta', mood, cx, H * .5, 88); S.layer(p => { for (const [x, y, r] of [[18, .94, 12], [34, 1, 13], [4, .86, 10], [158, .96, 13], [174, .88, 12]]) { p.oval(x, H * y, r, r * .8, '#b8c4dc', { rim: RIM }); p.oval(x - 2, H * y - 2, r * .6, r * .4, '#e4ebf6'); } p.shape(box4(6, 10, 40, 16), '#15101f', { rim: RIM, sharp: true }); }); S.say('KE MANA?', 26, 18, '#ff9a3a');
  },
  'bos-inti'(S, mood) { PLATES.inti(S); if (mood === 'sedih') { const H = S.H, e = eyeImage(Math.round(H * .33 * S.k), true); S.q.drawImage(e, Math.round(90 * S.k - e.width / 2), Math.round(H * .46 * S.k - e.height / 2)); S.layer(p => { for (const l of [[[30, 0], [44, 18], [36, 34], [52, 50]], [[150, 4], [138, 24], [148, 40]], [[96, H], [88, H * .86], [100, H * .78]]]) p.line(l, '#9fe4ff', 1.6, SHARP); }); } },
});
// Adegan dari PNG di img/, ditumpuk dari belakang ke depan. `@` diganti pemain, atau raut untuk adegan bos.
// Semua lapis satu adegan berukuran sama; [berkas, x, y] menaruh gambar kecil. Adegan yang tidak ada di sini digambar dari PLATES.
const trip = (name, ...also) => [`latar/perjalanan/${name}`, `pose/perjalanan/${name}-@`, ...also.map(a => (a === 'depan' ? 'latar' : 'pose') + `/perjalanan/${name}-${a}`)], boss = name => [`latar/bos/${name}`, `pose/bos/${name}-@`, `latar/bos/${name}-depan`];
const LAYERS = {
  kota: ['latar/prolog/1-kota'], buntu: ['latar/prolog/1-buntu'], peta: ['latar/prolog/2-peta'], pantul: ['latar/prolog/3-pantul'],
  warung: ['latar/prolog/4-warung', ['wajah/tari-biasa', 28, -13], 'latar/prolog/4-warung-depan'],
  becak: trip('1-becak', 'ujang', 'depan'), eskalator: trip('2-eskalator', 'ujang', 'depan'), lift: trip('3-lift', 'broto', 'depan'), pipa: trip('4-pipa', 'depan'),
  perahu: trip('5-perahu', 'ujang', 'depan'), ojek: trip('6-ojek'), gerbong: trip('7-gerbong'), lapisan: ['latar/perjalanan/8-lapisan'], inti: ['latar/catatan/inti'],
  'bos-motor': ['latar/bos/1-motor', 'pose/bos/1-motor-teriak', 'latar/bos/1-motor-depan'], 'bos-juragan': boss('2-juragan'), 'bos-ratu': boss('3-ratu'), 'bos-ekskavator': boss('4-ekskavator'),
  'bos-buaya': boss('5-buaya'), 'bos-kapten': boss('6-kapten'), 'bos-kereta': boss('7-kereta'), 'bos-inti': ['latar/bos/8-inti@'],
};
LAYERS.markas = LAYERS.warung;
const pics = {}, layersOf = (scene, cls) => (LAYERS[scene] || []).map(l => { const [f, x = 0, y = 0] = [l].flat(); return [f.replace('@', scene === 'bos-inti' ? cls === 'sedih' ? '-kalah' : '' : cls), x, y]; });
for (const scene in LAYERS) for (const cls of scene.startsWith('bos-') ? ['teriak', 'sedih', 'tenang'] : ['sueb', 'yono', 'tikno']) for (const [f] of layersOf(scene, cls)) if (!pics[f]) { pics[f] = new Image(); pics[f].src = `img/${f}.png`; }
return (scene, cls) => (q, w, h) => {
  const layers = layersOf(scene, cls).map(([f, x, y]) => [pics[f], x, y]);
  if (layers.length && layers.every(([i]) => i && i.complete && i.naturalWidth)) { // diperbesar bulat supaya pixelnya rata
    const k = Math.max(1, Math.round(w / layers[0][0].naturalWidth)); q.save(); q.imageSmoothingEnabled = false; for (const [i, x, y] of layers) q.drawImage(i, x * k, y * k, i.naturalWidth * k, i.naturalHeight * k); return q.restore();
  }
  q.drawImage(cached(`plate-${scene}-${cls}-${w}-${h}`, () => { const S = stage(w, h); PLATES[scene](S, cls); return S.c; }), 0, 0);
};
})();
