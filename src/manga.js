'use strict';
// Logo, potret close-up, dan adegan berpanel bergaya manga 16-bit. Semuanya digambar lewat kode.

// ---------- Kuas vektor tanpa anti-alias ----------

// Titik dalam satuan bebas, diubah ke pixel oleh skala `k` dan geseran, jadi satu gambar bisa dipakai kecil maupun close-up.
function easel(w, h, k = 1, ox = 0, oy = 0) {
  const cells = new Array(w * h).fill(null), at = ([x, y]) => [x * k + ox, y * k + oy];
  const put = (x, y, c, on) => { if (x >= 0 && y >= 0 && x < w && y < h && (!on || on.includes(cells[y * w + x]))) cells[y * w + x] = c; };
  const curve = (pts, closed) => { // Catmull-Rom; titik yang ditulis dua kali menjadi sudut tajam
    const out = [], n = pts.length, get = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, d] = [-1, 0, 1, 2].map(j => get(i + j)); for (let s = 0; s < 6; s++) { const t = s / 6; out.push([0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t))); } }
    if (!closed) out.push(pts[n - 1]); return out;
  };
  const p = {
    cells, w, h, put,
    // `on` = hanya menimpa warna ini (untuk bayangan), `rim` = warna garis tepi, `holes` = lubang.
    shape(pts, c, { on, rim, sharp, holes = [] } = {}) {
      const loops = [pts, ...holes].map(l => (sharp ? l : curve(l, true)).map(at)), ys = loops[0].map(q => q[1]);
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(h - 1, Math.ceil(Math.max(...ys))); y++) {
        const xs = [], m = y + .5;
        for (const l of loops) l.forEach((a, i) => { const b = l[(i + 1) % l.length]; if (a[1] <= m !== b[1] <= m) xs.push(a[0] + (m - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); });
        xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) put(x, y, c, on);
      }
      if (rim) p.line([...pts, pts[0]], rim, .9, { sharp, closed: !sharp && pts });
    },
    line(pts, c, t = 1, { on, sharp, closed } = {}) {
      const l = (closed ? [...curve(closed, true), closed[0]] : sharp ? pts : curve(pts)).map(at), size = Math.max(1, Math.round(t * k)), o = (size - 1) / 2;
      for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1)); for (let s = 0; s <= n; s++) for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) put(Math.floor(a[0] + (b[0] - a[0]) * s / n - o) + dx, Math.floor(a[1] + (b[1] - a[1]) * s / n - o) + dy, c, on); }
    },
    oval(cx, cy, rx, ry, c, opt) { p.shape(Array.from({ length: 28 }, (_, i) => [cx + Math.cos(i * .2244) * rx, cy + Math.sin(i * .2244) * ry]), c, { sharp: true, ...opt }); },
    image(tint) { const c = newCanvas(w, h), q = c.getContext('2d'); cells.forEach((v, i) => { if (v) { q.fillStyle = tint || v; q.fillRect(i % w, i / w | 0, 1, 1); } }); return c; },
  };
  return p;
}

// ---------- Potret close-up ----------

// Ruang gambar 0..100, wajah menoleh tiga perempat ke kiri. Urutan: rambut belakang, badan, kepala, mata, mulut, rambut depan, hiasan.
const RIM = '#1c1724', WHITE = '#fbf6ea';
// Campuran dua warna. Bayangan kulit condong ke merah tua supaya tetap hangat.
const blend = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const skinShade = skin => blend(skin, '#6a1c34', .36);
const JAW = {
  halus: [[31, 26], [28, 38], [28, 47], [27, 53], [30, 61], [35, 70], [42, 77], [46, 77], [56, 72], [65, 62], [69, 50], [70, 36], [64, 22], [48, 17], [37, 19]],
  tegas: [[31, 26], [28, 38], [28, 47], [26, 54], [29, 63], [32, 73], [38, 81], [48, 82], [60, 76], [67, 65], [70, 50], [71, 36], [64, 21], [48, 16], [37, 18]],
  bulat: [[30, 26], [26, 38], [26, 47], [24, 56], [27, 66], [33, 75], [42, 80], [52, 80], [63, 74], [70, 63], [72, 50], [72, 36], [65, 21], [48, 16], [36, 18]],
};
function eye(p, cx, cy, w, h, o, mood) {
  if (mood === 'tutup') { p.line([[cx - w * .5, cy + 1], [cx - w * .1, cy - h * .2], [cx + w * .5, cy + 1.5]], RIM, 1.7); return; }
  if (mood === 'kaget') h *= 1.22;
  const lid = mood === 'tajam' ? .18 : 0, top = [[cx - w * .52, cy + h * .02], [cx - w * .3, cy - h * (.42 - lid)], [cx + w * .12, cy - h * (.5 - lid)], [cx + w * .55, cy - h * .08]];
  p.shape([...top, [cx + w * .4, cy + h * .36], [cx - w * .05, cy + h * .5], [cx - w * .36, cy + h * .36]], WHITE);
  const ix = cx - w * .04, small = mood === 'kaget' ? .72 : 1;
  p.oval(ix, cy + h * .02, w * .3 * small, h * .47 * small, shade(o.iris, -.45), { on: [WHITE] }); p.oval(ix, cy + h * .16, w * .22 * small, h * .28 * small, o.iris, { on: [shade(o.iris, -.45)] });
  p.oval(ix, cy, w * .12, h * .22, RIM, { on: [o.iris, shade(o.iris, -.45)] }); p.oval(ix - w * .13, cy - h * .18, w * .1, h * .13, '#ffffff'); p.oval(ix + w * .12, cy + h * .24, w * .05, h * .06, '#ffffff');
  p.line(top, RIM, o.lash || 1.8); p.line([[cx - w * .3, cy + h * .44], [cx + w * .02, cy + h * .52], [cx + w * .34, cy + h * .42]], shade(o.skin, -.5), .8);
}
function mouth(p, kind, o) {
  const x = o.mx || 0, y = o.my || 0, at = l => l.map(([a, b]) => [a + x, b + y]), lip = o.lip || RIM;
  if (kind === 'senyum') p.line(at([[36.5, 66], [40, 69], [43, 69.4], [48, 66]]), lip, 1.2);
  else if (kind === 'nyengir') p.line(at([[37, 69], [42, 69.5], [49, 65]]), lip, 1.4);
  else if (kind === 'datar') p.line(at([[37.5, 68.4], [42, 68.8], [46, 68]]), lip, 1.2);
  else {
    const big = kind === 'teriak', l = at(big ? [[34, 62], [41, 60.5], [50, 61], [50, 69], [45, 76], [39, 75.5], [35, 70]] : [[36.5, 64.5], [42, 64], [48, 64], [46.5, 70], [42, 72.6], [38, 70.5]]);
    p.shape(l, '#6f1d2c', { rim: o.lip || RIM }); const inside = ['#6f1d2c'];
    p.shape(at(big ? [[34, 60], [51, 59], [49.5, 64], [35.5, 64.8]] : [[36, 63], [49, 63], [47.5, 66], [37.5, 66]]), WHITE, { on: inside, sharp: true }); p.oval((big ? 43 : 42) + x, (big ? 75 : 72) + y, big ? 5.5 : 3.6, big ? 4 : 2.2, '#d9606a', { on: inside });
  }
}
const mouthOf = (o, mood) => (o.mouths || {})[mood] || { teriak: 'teriak', kaget: 'buka', sedih: 'buka', tenang: 'senyum' }[mood] || 'senyum';
// Kepala, leher, mata, dan mulut. `mood`: biasa, teriak, kaget, sedih, tenang.
function head(p, o, mood) {
  const skin = o.skin, dark = skinShade(skin), lite = shade(skin, .3);
  p.shape([[48, 66], [47, 84], [50, 94], [66, 94], [74, 86], [71, 56]], dark, { rim: RIM });
  p.oval(70.5, 51, 4.6, 7.4, skin, { rim: RIM }); p.line([[70, 47], [72.5, 50], [70, 55]], dark, 1);
  p.shape(JAW[o.jaw || 'halus'], skin, { rim: RIM });
  p.shape([[70, 30], [62, 36], [64, 48], [61, 60], [54, 70], [46, 76], [42, 84], [60, 82], [74, 64], [74, 40]], dark, { on: [skin] }); // sisi yang jauh dari lampu
  p.shape([[26, 22], [26, 35], [36, 34], [48, 37], [60, 34], [72, 38], [72, 14], [40, 12]], dark, { on: [skin] }); // bayangan rambut
  p.shape([[30, 55], [34, 54], [36, 58], [33, 61]], lite, { on: [skin] });
  if (o.blush) { p.oval(33, 60, 3.4, 1.8, '#e58a7c', { on: [skin, lite] }); p.oval(56, 61, 4.6, 2, '#e58a7c', { on: [skin, dark] }); }
  p.shape([[40, 52], [37.5, 60.5], [42, 61.5]], dark, { on: [skin], sharp: true }); p.line([[37.6, 60.5], [39.6, 62], [42, 61.4]], shade(skin, -.55), .9);
  const look = o.eyes || {}, kind = look[mood] || { teriak: 'tajam', kaget: 'kaget', sedih: 'tutup', tenang: 'tutup' }[mood] || look.biasa || 'buka', h = o.eyeH || 10, ey = 49;
  if (!o.shades) { eye(p, 34, ey, 8.6, h, o, kind); eye(p, 54, ey, 12.5, h, o, kind); }
  const lift = { kaget: -3, teriak: 1.5 }[mood] || 0, slant = { teriak: 3, sedih: -2.5 }[mood] || 0, by = ey - h * .5 - 3.4 + lift;
  if (!o.shades || o.browsUp) { p.line([[29.5, by + 1 - slant * .4], [33.5, by - 1], [38.5, by + slant]], o.brow || o.hair, o.browT || 1.5); p.line([[47, by + slant], [53, by - 1.4], [61, by + 1.4 - slant * .4]], o.brow || o.hair, o.browT || 1.5); }
  mouth(p, mouthOf(o, mood), o);
  if (mood === 'sedih') for (const [x, n] of [[32, 13], [52, 16]]) { p.line([[x, ey + 3], [x - 1, ey + 8], [x, ey + n]], '#a9dcf0', 2.2); p.line([[x, ey + 4], [x - .8, ey + 9]], '#ffffff', 1); }
  if (mood === 'kaget') p.shape([[65, 25], [68, 32], [65, 35], [62, 32]], '#a9dcf0', { rim: RIM });
}
const torso = (p, c, pts = [[2, 108], [8, 96], [24, 88], [45, 83], [57, 92], [73, 83], [92, 90], [104, 100], [106, 108]]) => { p.shape(pts, c, { rim: RIM }); p.shape([[70, 86], [80, 98], [78, 110], [110, 110], [104, 94]], shade(c, -.28), { on: [c] }); };
const sheen = (p, c, lines) => { for (const l of lines) p.line(l, shade(c, .42), 1.6, { on: [c] }); };

const FACES = {
  sueb: { bg: ['#c4203f', '#ff5a6a'], skin: '#bd7d50', hair: '#2b1b22', iris: '#8a5230', jaw: 'tegas', eyeH: 10, browT: 2.6, mouths: { biasa: 'buka' },
    back(p) { p.shape([[6, 108], [14, 70], [26, 58], [74, 58], [90, 72], [100, 108]], '#6f36a0', { rim: RIM }); p.shape([[76, 64], [80, 108], [104, 108], [92, 74]], '#4c2377', { on: ['#6f36a0'] }); },
    body(p) { torso(p, '#d8343a'); p.shape([[4, 106], [10, 88], [26, 79], [44, 82], [58, 93], [74, 80], [94, 86], [104, 104], [92, 98], [74, 92], [58, 105], [42, 94], [22, 92]], '#f4efe4', { rim: RIM }); for (const [x, y] of [[14, 94], [25, 85], [37, 87], [50, 95], [66, 94], [79, 86], [92, 93]]) p.line([[x, y], [x + 1, y + 4]], RIM, 1.6); p.oval(57, 100, 5, 5, '#ffd23a', { rim: RIM }); p.oval(56, 99, 2, 2, '#e0382f'); },
    front(p, o) { for (const [x, y, r] of [[31, 24, 6], [39, 19, 7], [49, 17, 7], [59, 18, 7], [67, 23, 7], [72, 32, 6.4], [74, 41, 5], [28, 31, 4], [35, 28, 5], [45, 26, 5], [56, 27, 5.5], [66, 32, 5]]) p.oval(x, y, r, r, o.hair, { rim: RIM }); for (const [x, y, r] of [[31, 24, 5], [39, 19, 6], [49, 17, 6], [59, 18, 6], [67, 23, 6], [72, 32, 5.4], [35, 28, 4], [45, 26, 4], [56, 27, 4.5], [66, 32, 4]]) { p.oval(x, y, r, r, o.hair); p.line([[x - r * .5, y - r * .1], [x - r * .2, y - r * .6], [x + r * .3, y - r * .6]], '#6a4450', 1.1); }
      const gold = '#f7c331'; p.shape([[30, 18], [25, -3], [37, 7], [43, -10], [52, 5], [62, -9], [66, 7], [78, -2], [73, 20], [52, 14]], gold, { rim: RIM, sharp: true }); p.shape([[60, 14], [62, -7], [66, 8], [77, -1], [72, 20]], '#c98a1c', { on: [gold], sharp: true }); p.line([[31, 14], [52, 9.5], [73, 15.5]], '#fff0a0', 1.6, { on: [gold] }); for (const [x, y] of [[25, -4], [43, -11], [62, -10], [78, -3]]) p.oval(x, y, 2.4, 2.4, '#fff0a0', { rim: RIM }); p.oval(51, 12, 3.2, 3.2, '#e0382f', { rim: RIM }); p.oval(50, 11, 1.1, 1.1, '#ffc0b8'); p.oval(71, 60, 1.8, 2.2, gold, { rim: RIM }); } },
  yono: { bg: ['#1f6f7a', '#5fb8a8'], skin: '#dca577', hair: '#cdd3e0', iris: '#5a6a4a', jaw: 'tegas', eyeH: 8, brow: '#eef0f6', browT: 3.4, my: 3, eyes: { biasa: 'tutup', teriak: 'buka' }, mouths: { teriak: 'buka', biasa: 'senyum' },
    back(p, o) { p.shape([[56, 20], [78, 26], [82, 44], [79, 62], [70, 66], [66, 40]], o.hair, { rim: RIM }); },
    body(p) { torso(p, '#f3f1e8'); p.shape([[44, 82], [34, 92], [46, 100], [57, 93]], '#f3f1e8', { rim: RIM }); p.shape([[74, 82], [82, 92], [70, 102], [57, 93]], '#cfd0d2', { rim: RIM }); p.line([[33, 90], [45, 98], [57, 91]], '#3f8a5f', 1.8); p.line([[57, 91], [70, 100], [82, 90]], '#3f8a5f', 1.8); p.line([[58, 96], [58, 108]], RIM, 1); },
    front(p, o) { p.shape([[29, 30], [32, 16], [44, 8], [60, 8], [74, 16], [80, 30], [78, 44], [72, 46], [69, 34], [56, 27], [40, 27]], o.hair, { rim: RIM }); p.shape([[66, 12], [78, 24], [80, 42], [72, 44], [70, 30]], '#98a2b8', { on: [o.hair] }); sheen(p, o.hair, [[[36, 21], [43, 14], [52, 12]], [[40, 23], [49, 17], [60, 16]]]); p.shape([[67, 44], [74, 44], [73, 60], [68, 62]], o.hair, { rim: RIM });
      p.shape([[27, 30], [40, 25], [56, 25], [70, 31], [80, 38], [80, 45], [69, 39], [55, 33], [40, 33], [27, 38]], '#2f9a63', { rim: RIM }); p.line([[30, 33], [42, 28.6], [56, 28.8]], '#8fe0b0', 1.2, { on: ['#2f9a63'] }); p.shape([[79, 39], [92, 34], [89, 43], [96, 50], [84, 49]], '#2f9a63', { rim: RIM });
      p.shape([[42, 63], [35, 64.5], [28, 70.5], [35, 71], [42, 67.6], [50, 71], [58, 70], [50, 64]], '#e6e9f1', { rim: RIM }); p.line([[61, 52], [65, 54]], shade(o.skin, -.5), .9); p.line([[61, 55], [64.5, 58]], shade(o.skin, -.5), .9); } },
  tikno: { bg: ['#1c2350', '#e0a62e'], skin: '#9a6238', hair: '#201a24', iris: '#4a3020', jaw: 'tegas', shades: true, browsUp: true, browT: 2, mouths: { biasa: 'nyengir', teriak: 'buka', tenang: 'nyengir', kaget: 'datar' },
    back() {},
    body(p, o) { torso(p, o.skin); p.shape([[20, 108], [26, 92], [34, 86], [42, 104], [72, 104], [78, 85], [86, 90], [90, 108]], '#2b3050', { rim: RIM }); p.line([[33, 87], [42, 103], [71, 103], [78, 86]], '#f0c040', 1.8); p.line([[42, 84], [47, 96], [57, 103], [68, 97], [75, 84]], '#f7c331', 2.8); p.line([[43, 85], [48, 95], [57, 101]], '#fff0a0', 1); p.oval(57, 105, 4.4, 4.4, '#f7c331', { rim: RIM }); },
    front(p, o) { p.shape([[29, 32], [26, 8], [30, 1], [50, -3], [72, 0], [77, 10], [74, 46], [69, 46], [67, 33], [50, 28]], o.hair, { rim: RIM }); for (let i = 0; i < 9; i++) p.oval(32 + i * 5, 7 + (i % 3) * 5, 1.5, 1.2, '#54455c', { on: [o.hair] }); p.line([[29, 6], [36, 2.5], [49, 0]], '#6d5c78', 1.8, { on: [o.hair] });
      p.shape([[27, 27], [48, 23], [69, 28], [76, 33], [76, 40], [68, 35.5], [48, 30.5], [27, 35]], '#f0b92c', { rim: RIM }); p.line([[30, 30], [48, 26], [62, 28]], '#fff0a0', 1.3, { on: ['#f0b92c'] });
      const lens = '#151a36'; p.shape([[26, 44], [42, 43], [42, 51], [37, 57], [30, 56], [26, 50]], lens, { rim: RIM }); p.shape([[46, 43], [65, 44], [64, 52], [58, 58], [50, 57], [46, 51]], lens, { rim: RIM }); p.line([[41, 45], [47, 45]], RIM, 2.4); p.line([[64, 46], [71, 48]], RIM, 2.4);
      p.shape([[28, 45], [34, 44.5], [30, 53], [28, 50]], '#e8578a', { on: [lens], sharp: true }); p.shape([[49, 44], [57, 44.5], [51, 56], [48, 52]], '#e8578a', { on: [lens], sharp: true }); p.line([[36, 45], [32, 55]], '#ffd9a0', 1.2, { on: [lens], sharp: true }); p.line([[60, 46], [54, 57]], '#ffd9a0', 1.2, { on: [lens], sharp: true }); p.shape([[40, 77], [46, 77], [44, 81]], o.hair); p.oval(71, 59, 2, 2, '#f7c331', { rim: RIM }); } },
  radio: { bg: ['#14405c', '#37a3a8'], skin: '#f2c49c', hair: '#33336e', iris: '#e0782c', eyeH: 14, blush: true, mouths: { biasa: 'buka', teriak: 'teriak', tenang: 'senyum' },
    back(p, o) { p.shape([[28, 24], [44, 8], [68, 10], [84, 28], [88, 52], [84, 74], [72, 78], [60, 66], [40, 70], [28, 78], [20, 66], [21, 42]], o.hair, { rim: RIM }); p.shape([[70, 40], [74, 78], [86, 72], [88, 48]], '#20204c', { on: [o.hair] }); },
    body(p) { torso(p, '#f2b632'); p.shape([[46, 83], [36, 90], [48, 104], [57, 94]], '#f6e9cf', { rim: RIM }); p.shape([[73, 83], [82, 92], [68, 105], [57, 94]], '#d8c6a4', { rim: RIM }); },
    front(p, o) { p.shape([[26, 54], [24, 36], [30, 20], [44, 10], [62, 11], [76, 24], [78, 44], [76, 62], [70, 54], [69, 38], [62, 28], [61, 40], [54, 29], [48, 41], [43, 29], [35, 43], [34, 32], [29, 44]], o.hair, { rim: RIM }); sheen(p, o.hair, [[[31, 25], [38, 18], [47, 16]], [[34, 28], [42, 21], [54, 18], [64, 22]], [[72, 34], [74, 44]]]);
      p.line([[33, 12], [48, 3], [66, 5], [78, 20], [79, 40]], '#ef6a38', 4.2); p.line([[35, 11], [48, 4], [62, 5]], '#ffc09a', 1.2); p.oval(76, 49, 7.4, 10.4, '#ef6a38', { rim: RIM }); p.oval(75, 49, 4.4, 7, '#a83a24'); p.oval(74, 46, 1.6, 2.6, '#ffc09a'); p.line([[74, 58], [62, 76], [50, 79]], '#2c3044', 2); p.oval(47, 79, 4.4, 3.2, '#2c3044', { rim: RIM }); p.oval(46, 78, 1.5, 1, '#8d97b5'); } },
  tari: { bg: ['#9a4a2a', '#f0b060'], skin: '#dba274', hair: '#3a2432', iris: '#7a4a2a', jaw: 'bulat', eyeH: 10, blush: true, lip: '#a83a3a', mouths: { biasa: 'buka', teriak: 'teriak' },
    back(p, o) { p.oval(64, 4, 13, 11, o.hair, { rim: RIM }); p.line([[56, 2], [63, -3], [71, -1]], '#7a5468', 1.6); p.line([[54, 12], [74, 8]], '#e0447c', 3); p.shape([[58, 16], [78, 24], [80, 46], [75, 62], [68, 50]], o.hair, { rim: RIM }); },
    body(p) { torso(p, '#c2527c'); p.shape([[44, 83], [40, 94], [57, 108], [74, 94], [74, 83], [57, 96]], '#f6ddb0', { rim: RIM }); p.shape([[30, 108], [34, 98], [57, 103], [80, 98], [86, 108]], '#f1efe6', { rim: RIM }); for (const [x, y] of [[16, 98], [25, 94], [90, 98]]) { p.oval(x, y, 2, 2, '#f6ddb0'); p.oval(x, y, .8, .8, '#c2527c'); } },
    front(p, o) { p.shape([[25, 48], [25, 32], [33, 17], [48, 10], [64, 13], [77, 27], [77, 46], [73, 50], [70, 36], [58, 25], [46, 23], [36, 29], [29, 40]], o.hair, { rim: RIM }); sheen(p, o.hair, [[[30, 28], [38, 19], [48, 16]], [[36, 25], [46, 19], [58, 19]]]); p.line([[58, 14], [66, 22], [71, 34]], '#a8a0ac', 1.3, { on: [o.hair] }); p.oval(72, 61, 2, 2.6, '#f7c331', { rim: RIM }); } },
  ujang: { bg: ['#2360a0', '#7fc4ea'], skin: '#cf9062', hair: '#33232a', iris: '#4a3020', eyeH: 11, mouths: { biasa: 'buka', teriak: 'teriak' },
    back(p, o) { p.shape([[60, 24], [78, 30], [80, 48], [76, 60], [68, 54]], o.hair, { rim: RIM }); p.shape([[78, 108], [78, 70], [104, 66], [108, 108]], '#c99a5f', { rim: RIM }); p.line([[92, 67], [92, 108]], '#8a5a34', 3); },
    body(p) { torso(p, '#ee7a2c'); p.shape([[45, 82], [36, 92], [57, 102], [80, 92], [73, 82], [58, 94]], '#33364f', { rim: RIM }); p.line([[58, 100], [58, 108]], '#f6ddb0', 2); p.line([[12, 100], [32, 94]], '#f6f0d0', 2.6); },
    front(p, o) { p.shape([[27, 46], [27, 33], [36, 28], [50, 31], [66, 30], [76, 42], [74, 56], [69, 48], [66, 38], [56, 34], [48, 41], [44, 34], [36, 42], [34, 35]], o.hair, { rim: RIM }); const c = '#ee7a2c'; p.shape([[26, 30], [30, 14], [44, 5], [62, 6], [76, 17], [80, 33], [64, 27], [44, 26]], c, { rim: RIM }); p.shape([[62, 6], [76, 17], [80, 33], [68, 28]], '#b5521a', { on: [c] }); p.line([[33, 17], [42, 10], [52, 9]], '#ffc08a', 1.8, { on: [c] }); p.shape([[25, 30], [44, 25], [60, 27], [52, 32], [36, 34], [14, 40], [10, 37]], '#2e3242', { rim: RIM }); p.shape([[40, 13], [52, 13], [51, 22], [41, 22]], '#f6f0d0', { rim: RIM, sharp: true }); p.line([[43, 17.5], [49, 17.5]], '#c9463c', 2); p.shape([[31, 57], [36, 56], [35, 60]], '#f6f0d0', { on: [o.skin, shade(o.skin, .3)] }); } },
  broto: { bg: ['#6a4a86', '#d8a6cc'], skin: '#ebb88e', hair: '#87699c', iris: '#4f7a6a', jaw: 'bulat', eyeH: 8, lip: '#c03a5a', eyes: { biasa: 'tajam' }, mouths: { biasa: 'buka' },
    back(p, o) { p.oval(66, 34, 17, 22, o.hair, { rim: RIM }); },
    body(p) { torso(p, '#5fa0b0'); for (const [x, y] of [[14, 100], [26, 93], [38, 98], [88, 96], [98, 104], [76, 100]]) { p.oval(x, y, 2.6, 2.6, '#f6ddb0'); p.oval(x, y, 1, 1, '#e0447c'); } p.shape([[45, 83], [52, 99], [57, 103], [64, 98], [73, 83], [58, 94]], '#f1efe6', { rim: RIM }); },
    front(p, o) { p.shape([[25, 44], [26, 30], [34, 18], [48, 12], [64, 14], [78, 28], [77, 46], [70, 40], [60, 28], [46, 25], [34, 31]], o.hair, { rim: RIM }); for (const [x, y, a] of [[29, 24, -.6], [39, 13, -.3], [52, 8, 0], [65, 11, .3], [76, 22, .7]]) { const c = Math.cos(a), s = Math.sin(a), q = (u, v) => [x + u * c - v * s, y + u * s + v * c]; p.shape([q(-7, -4.4), q(7, -4.4), q(7, 4.4), q(-7, 4.4)], '#f08fae', { rim: RIM, sharp: true }); for (const u of [-4, 0, 4]) p.line([q(u, -4), q(u, 4)], '#b8486e', 1); p.line([q(-6, -2.4), q(6, -2.4)], '#ffd6e0', 1); }
      for (const [x, r] of [[34, 6.6], [54, 8.4]]) { p.line(Array.from({ length: 17 }, (_, i) => [x + Math.cos(i * .3927) * r, 49.5 + Math.sin(i * .3927) * 7]), '#c9463c', 1.5); } p.line([[40, 49], [46, 49]], '#c9463c', 1.5); p.line([[62, 48], [71, 47]], '#c9463c', 1.5); p.oval(72, 61, 2, 2, WHITE, { rim: RIM }); } },
  gina: { bg: ['#a02a6a', '#ff9ac0'], skin: '#f2c8a0', hair: '#8f4a2c', iris: '#3f8a6a', eyeH: 13, lash: 2.4, lip: '#d0304a', blush: true, mouths: { biasa: 'senyum', teriak: 'buka' },
    back(p, o) { p.shape([[30, 20], [50, 8], [72, 12], [88, 32], [92, 60], [98, 88], [84, 104], [72, 82], [34, 84], [22, 100], [10, 84], [20, 60], [22, 38]], o.hair, { rim: RIM }); p.shape([[74, 46], [80, 70], [78, 98], [98, 90], [92, 56]], '#5f2d1c', { on: [o.hair] }); sheen(p, o.hair, [[[88, 50], [91, 70], [92, 84]], [[17, 72], [16, 84]]]); },
    body(p) { torso(p, '#d0407e'); p.shape([[46, 83], [38, 90], [57, 100], [79, 90], [73, 83], [58, 93]], '#f6e2ea', { rim: RIM }); for (let i = 0; i < 9; i++) p.oval(44 + i * 3.6, 88 + Math.sin(i / 8 * Math.PI) * 8, 1.9, 1.9, WHITE, { rim: RIM }); },
    front(p, o) { p.shape([[26, 62], [21, 48], [24, 30], [34, 16], [50, 10], [66, 13], [79, 28], [80, 50], [84, 66], [75, 62], [71, 44], [64, 32], [50, 24], [42, 34], [32, 42], [29, 52]], o.hair, { rim: RIM }); sheen(p, o.hair, [[[28, 30], [36, 20], [46, 15]], [[32, 32], [40, 23], [50, 18]], [[58, 18], [68, 24], [74, 36]]]);
      p.shape([[28, 20], [44, 14], [46, 21], [40, 27], [31, 28]], '#3a2a4a', { rim: RIM }); p.shape([[50, 13], [67, 16], [68, 24], [60, 28], [51, 22]], '#3a2a4a', { rim: RIM }); p.line([[45, 17], [51, 16]], '#f7c331', 1.6); p.line([[32, 22], [38, 18]], '#e6a0c8', 1.6); p.line([[54, 17], [60, 18]], '#e6a0c8', 1.6); p.oval(72, 62, 2.6, 2.6, '#f7c331', { rim: RIM }); } },
  deni: { bg: ['#1f6a4a', '#b8e05a'], skin: '#c08552', hair: '#2a2024', iris: '#3a5a3a', jaw: 'tegas', eyeH: 9, browT: 2.6, mouths: { biasa: 'teriak' },
    back(p, o) { p.shape([[60, 24], [77, 30], [78, 48], [72, 54], [68, 44]], o.hair, { rim: RIM }); },
    body(p) { torso(p, '#2f8f74'); p.shape([[45, 82], [38, 92], [57, 100], [79, 92], [73, 82], [58, 92]], '#f1efe6', { rim: RIM }); p.line([[4, 102], [26, 92]], '#f1efe6', 2); p.line([[88, 93], [102, 101]], '#f1efe6', 2); p.line([[42, 84], [52, 104]], '#f7c331', 1.8); p.line([[74, 84], [58, 104]], '#f7c331', 1.8); p.oval(55, 105, 5, 4, '#f7c331', { rim: RIM }); },
    front(p, o) { const c = '#2f8f74'; p.shape([[67, 34], [75, 36], [75, 50], [70, 48]], o.hair, { rim: RIM }); p.shape([[27, 32], [30, 16], [44, 7], [62, 8], [76, 19], [79, 36], [64, 29], [44, 28]], c, { rim: RIM }); p.shape([[62, 8], [76, 19], [79, 36], [68, 30]], '#1c5f4c', { on: [c] }); p.line([[33, 19], [42, 12], [52, 11]], '#9fe0c8', 1.8, { on: [c] }); p.shape([[26, 32], [44, 27], [60, 29], [52, 34], [34, 36], [12, 41], [9, 37]], '#f7c331', { rim: RIM }); p.shape([[36, 73], [42, 75], [50, 73], [46, 80], [40, 80]], shade(o.skin, -.45), { on: [o.skin, skinShade(o.skin)] }); } },
  bram: { bg: ['#2c1c46', '#8f4fb0'], skin: '#dcae82', hair: '#221d2c', iris: '#222', jaw: 'tegas', shades: true, browsUp: true, browT: 1.6, mouths: { biasa: 'nyengir', teriak: 'nyengir', kaget: 'datar' },
    back(p, o) { p.shape([[58, 18], [78, 26], [82, 48], [74, 58], [68, 44]], o.hair, { rim: RIM }); },
    body(p) { torso(p, '#4e3a78'); p.shape([[46, 83], [40, 92], [57, 108], [78, 92], [73, 83], [58, 94]], WHITE, { rim: RIM }); p.shape([[44, 83], [28, 90], [34, 100], [52, 108], [44, 94]], '#6a52a0', { rim: RIM }); p.shape([[75, 83], [88, 91], [82, 100], [66, 108], [73, 94]], '#392a5a', { rim: RIM }); p.shape([[54, 95], [62, 95], [63, 108], [54, 108]], '#c9343c', { rim: RIM, sharp: true }); },
    front(p, o) { p.shape([[27, 36], [29, 20], [40, 9], [58, 7], [74, 15], [81, 32], [76, 50], [71, 46], [68, 32], [54, 22], [38, 23], [31, 30]], o.hair, { rim: RIM }); sheen(p, o.hair, [[[35, 18], [46, 12], [60, 12], [71, 20]], [[34, 22], [46, 16], [60, 17], [70, 26]]]);
      const lens = '#191625'; p.oval(34, 50, 7.4, 6.6, lens, { rim: RIM }); p.oval(55, 50, 9, 7.2, lens, { rim: RIM }); p.line([[40, 48], [47, 48]], '#f7c331', 1.6); p.line([[63, 48], [71, 48]], '#f7c331', 1.6); p.line([[30, 47], [34, 45]], '#b08ad0', 1.6); p.line([[50, 47], [55, 45]], '#b08ad0', 1.6); p.line([[35, 65], [40, 63.6], [43, 64.4], [50, 63.4]], o.hair, 1.4); p.shape([[46, 66], [48.6, 65], [48, 68]], '#f7c331'); } },
};
// Bocah di prolog: mata berbinar, gigi ompong.
FACES.anak = { bg: ['#4a6a9a', '#f3dc9a'], skin: '#dba274', hair: '#2a1c1a', iris: '#5a3a24', jaw: 'bulat', eyeH: 13, blush: true, mouths: { biasa: 'teriak' }, back() {}, body(p) { torso(p, '#5fa866'); p.line([[45, 84], [57, 95], [73, 84]], '#f6ddb0', 2.6); }, front(p, o) { p.shape([[25, 44], [26, 28], [34, 14], [50, 8], [66, 11], [77, 25], [77, 46], [71, 48], [68, 34], [60, 27], [56, 35], [50, 26], [44, 35], [40, 27], [33, 37], [31, 30]], o.hair, { rim: RIM }); sheen(p, o.hair, [[[31, 24], [40, 15], [50, 13]]]); p.shape([[38, 60], [42, 60], [42, 65], [38, 65]], '#6f1d2c', { on: [WHITE], sharp: true }); } };

// ---------- Potret bos ----------

const GOLDY = '#f7c331', SHARPLY = { sharp: true };
const rect4 = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
// Kuas yang sama, dikecilkan dan digeser. Dipakai untuk masinis di balik jendela kereta.
const inset = (p, k, dx, dy) => { const T = ([x, y]) => [x * k + dx, y * k + dy]; return { shape: (pts, c, o) => p.shape(pts.map(T), c, o), line: (pts, c, t = 1, o) => p.line(pts.map(T), c, t * k, o), oval: (x, y, rx, ry, c, o) => p.oval(...T([x, y]), rx * k, ry * k, c, o) }; };
const tear = (p, x, y, k = 1) => { p.line([[x, y], [x - k, y + 6 * k], [x, y + 12 * k]], '#a9dcf0', 2.6 * k); p.line([[x, y + 2 * k], [x - .6 * k, y + 7 * k]], '#ffffff', k); };
Object.assign(FACES, {
  motor: { bg: ['#5a1a2a', '#ff7a3a'], skin: '#cf9062', hair: '#5a3320', iris: '#333', jaw: 'tegas', shades: true, browsUp: true, browT: 2.8, mouths: { biasa: 'nyengir', tenang: 'teriak', kaget: 'buka' },
    back() {},
    body(p) { torso(p, '#2e3146'); p.shape([[44, 82], [26, 88], [34, 102], [50, 108], [57, 100]], '#454a68', { rim: RIM, sharp: true }); p.shape([[74, 82], [90, 90], [80, 103], [62, 108], [57, 100]], '#1f2234', { rim: RIM, sharp: true }); p.shape([[46, 86], [57, 100], [70, 88], [66, 108], [48, 108]], '#e8343f', SHARPLY); for (const x of [8, 14, 20, 88, 94, 100]) p.shape([[x - 2.6, 97 - Math.abs(x - 54) * -.04], [x, 86], [x + 2.6, 97]], '#dfe6f5', { rim: RIM, sharp: true }); },
    front(p, o, mood) { p.shape([[30, 30], [33, 19], [46, 15], [62, 17], [71, 30], [70, 44], [66, 34], [50, 28], [36, 29]], '#a8694a', { on: [o.skin, skinShade(o.skin)] });
      const pink = '#ff4fa3'; p.shape([[37, 24], [31, 8], [40, 11], [38, -9], [49, 3], [54, -15], [61, 0], [73, -12], [72, 5], [84, 0], [77, 18], [70, 26], [54, 17]], pink, { rim: RIM, sharp: true }); p.shape([[60, 18], [72, -10], [72, 6], [83, 1], [76, 18], [69, 25]], '#b8286e', { on: [pink], sharp: true }); for (const l of [[[41, 18], [40, 0]], [[50, 14], [54, -6]], [[59, 15], [64, 2]]]) p.line(l, '#ffb0d8', 1.5, { on: [pink], sharp: true });
      const beard = '#5a3320'; p.shape([[27, 58], [32, 63], [41, 61], [52, 63], [63, 56], [69, 48], [71, 60], [66, 76], [56, 88], [46, 97], [36, 88], [29, 74]], beard, { rim: RIM }); for (const l of [[[34, 74], [38, 86]], [[44, 80], [46, 92]], [[56, 76], [52, 88]], [[64, 64], [60, 76]]]) p.line(l, '#8a5638', 1.3, { on: [beard] }); mouth(p, mouthOf(o, mood), { ...o, lip: RIM });
      const lens = '#17202e'; p.shape([[26, 44], [41, 43], [41, 51], [36, 56], [29, 55]], lens, { rim: RIM }); p.shape([[46, 43], [66, 44], [64, 53], [57, 57], [49, 55]], lens, { rim: RIM }); p.line([[40, 45], [47, 45]], RIM, 2.2); p.line([[66, 46], [71, 48]], RIM, 2.2); p.line([[30, 46], [35, 45]], '#8fe6f7', 1.8, { on: [lens] }); p.line([[51, 46], [59, 45.4]], '#8fe6f7', 1.8, { on: [lens] }); p.line([[58, 34], [64, 42]], '#8a3a34', 1.4); p.oval(71, 59, 2.2, 2.6, '#dfe6f5', { rim: RIM }); if (mood === 'sedih') { tear(p, 33, 56); tear(p, 55, 57); } } },
  juragan: { bg: ['#4a2a6a', '#f0c050'], skin: '#d49a6a', hair: '#2a1c1a', iris: '#333', jaw: 'bulat', shades: true, browsUp: true, browT: 2, my: 4, mouths: { biasa: 'nyengir', tenang: 'teriak' },
    back() {},
    body(p) { torso(p, '#f4efe2'); p.shape([[45, 84], [56, 108], [60, 108], [74, 84], [58, 95]], '#7a2f8f', { rim: RIM }); p.shape([[45, 83], [28, 90], [36, 102], [54, 108]], '#fffaf0', { rim: RIM, sharp: true }); p.shape([[75, 83], [90, 91], [80, 103], [62, 108]], '#cfc6b4', { rim: RIM, sharp: true }); p.line([[42, 88], [50, 101], [60, 104], [72, 99], [78, 88]], GOLDY, 3.2); p.line([[44, 91], [52, 101]], '#fff0a0', 1.2); p.oval(60, 106, 5, 4.4, GOLDY, { rim: RIM }); },
    front(p, o, mood) { p.shape([[68, 34], [76, 36], [76, 54], [71, 52]], o.hair, { rim: RIM }); p.shape([[42, 64], [35, 65], [27, 61], [24, 64], [30, 69], [38, 69.4], [42, 67.6], [50, 69.6], [60, 68], [65, 62], [61, 61], [52, 65]], o.hair, { rim: RIM });
      const hat = '#fbf6ea'; p.shape([[28, 24], [31, 4], [40, -3], [52, 1], [64, -4], [74, 4], [78, 25]], hat, { rim: RIM }); p.shape([[62, -2], [74, 4], [78, 25], [66, 24]], '#cfc6b4', { on: [hat] }); p.line([[52, 2], [50, 12]], '#cfc6b4', 1.6); p.shape([[28, 15], [52, 12], [77, 16], [78, 26], [52, 21], [27, 25]], '#e8343f', { rim: RIM }); p.shape([[10, 33], [26, 22], [52, 18], [80, 23], [98, 35], [78, 32], [52, 27], [28, 30]], hat, { rim: RIM }); p.line([[20, 30], [36, 24], [54, 22]], '#ffffff', 1.4);
      const lens = '#141018'; p.oval(33, 49, 8, 7.4, lens, { rim: RIM }); p.oval(55, 49, 10, 8, lens, { rim: RIM }); p.line([[40, 47], [46, 47]], GOLDY, 2); p.line([[65, 47], [73, 47]], GOLDY, 2); for (const [x, r] of [[33, 8], [55, 10]]) p.line(Array.from({ length: 19 }, (_, i) => [x + Math.cos(i * .349) * r, 49 + Math.sin(i * .349) * (r * .86)]), GOLDY, 1.4); p.line([[28, 47], [33, 43.6]], '#b09ad8', 1.8, { on: [lens] }); p.line([[49, 47], [56, 43]], '#b09ad8', 1.8, { on: [lens] }); if (mouthOf(o, mood) !== 'nyengir') p.shape(rect4(44, 65.4, 3, 3), GOLDY, SHARPLY); if (mood === 'sedih') { tear(p, 32, 57); tear(p, 55, 58); } } },
  ratu: { bg: ['#8a1f5a', '#ffb0d0'], skin: '#efe3d4', hair: '#ffd98a', iris: '#e0447c', eyeH: 14, lash: 2.6, lip: '#d0203a', brow: '#b88a40', mouths: { biasa: 'senyum', tenang: 'teriak' },
    back(p, o) { p.shape([[28, 22], [48, 10], [70, 12], [86, 30], [88, 54], [80, 72], [70, 66], [38, 70], [24, 74], [17, 56], [20, 36]], o.hair, { rim: RIM }); p.shape([[74, 40], [76, 70], [86, 60], [86, 34]], '#d99a3a', { on: [o.hair] }); },
    body(p) { torso(p, '#e0447c'); p.shape([[40, 84], [30, 96], [57, 108], [86, 96], [78, 84], [58, 96]], '#ff9cc4', { rim: RIM }); for (let i = 0; i < 8; i++) p.oval(42 + i * 4.4, 89 + Math.sin(i / 7 * Math.PI) * 8, 2.4, 2.4, GOLDY, { rim: RIM }); p.line([[50, 82], [71, 80]], '#b8a894', 1.2); },
    front(p, o, mood) { p.shape([[26, 56], [23, 40], [28, 24], [44, 14], [64, 16], [78, 30], [80, 50], [74, 60], [71, 42], [62, 30], [48, 25], [38, 32], [30, 42]], o.hair, { rim: RIM }); sheen(p, o.hair, [[[30, 30], [38, 22], [48, 19]], [[60, 22], [70, 30], [74, 42]]]);
      p.line([[43, 26], [42, 47]], '#c9b8a4', 1); p.line([[30, 63], [42, 64.4], [60, 62], [67, 58]], '#c9b8a4', 1, { on: [o.skin, skinShade(o.skin)] }); p.oval(62, 66, 1.2, 1.2, '#8a7a68');
      p.shape([[29, 20], [24, -4], [36, 7], [43, -12], [52, 4], [63, -12], [67, 7], [80, -3], [75, 22], [52, 15]], GOLDY, { rim: RIM, sharp: true }); p.shape([[60, 15], [63, -9], [67, 8], [79, -2], [74, 21]], '#c98a1c', { on: [GOLDY], sharp: true }); p.line([[31, 16], [52, 11], [74, 17]], '#fff0a0', 1.8, { on: [GOLDY] }); for (const [x, y, c] of [[43, 9, '#e0447c'], [53, 8, '#5fd0e0'], [64, 10, '#e0447c']]) p.oval(x, y, 2.8, 3, c, { rim: RIM });
      p.line([[78, 4], [86, 12]], RIM, 1); p.shape([[84, 10], [100, 14], [98, 28], [82, 24], [80, 16]], '#e8343f', { rim: RIM, sharp: true }); p.line([[86, 22], [95, 16]], '#ffffff', 1.6, SHARPLY); p.oval(87.6, 16.6, 1.4, 1.4, '#ffffff'); p.oval(94, 21.4, 1.4, 1.4, '#ffffff'); p.oval(71, 62, 2.6, 3.4, '#5fd0e0', { rim: RIM }); } },
  kapten: { bg: ['#143a5c', '#7fd0c8'], skin: '#d49a6a', hair: '#f4f4f0', iris: '#3f7fa8', jaw: 'tegas', eyeH: 10, brow: '#f4f4f0', browT: 3.4, mouths: { biasa: 'buka', tenang: 'teriak' },
    back(p, o) { p.shape([[60, 28], [80, 32], [84, 56], [78, 74], [66, 66]], o.hair, { rim: RIM }); },
    body(p) { torso(p, '#26355c'); p.shape([[45, 84], [34, 92], [50, 108], [58, 98]], '#3a4c7c', { rim: RIM, sharp: true }); p.shape([[74, 84], [86, 93], [68, 108], [58, 98]], '#1a2644', { rim: RIM, sharp: true }); for (const [x, y] of [[12, 94], [97, 98]]) { p.oval(x, y, 10, 5, GOLDY, { rim: RIM }); for (let i = -3; i < 4; i++) p.line([[x + i * 2.6, y + 3], [x + i * 2.8, y + 10]], '#d99a1c', 1.4, SHARPLY); } },
    front(p, o, mood) { p.shape([[25, 56], [31, 63], [41, 61], [53, 63], [64, 54], [71, 44], [77, 56], [74, 76], [64, 92], [50, 103], [36, 96], [27, 82], [22, 68]], o.hair, { rim: RIM }); p.shape([[70, 48], [76, 58], [72, 76], [60, 94], [50, 102], [58, 84], [66, 66]], '#c3c6d2', { on: [o.hair] }); for (const l of [[[32, 76], [36, 90]], [[43, 82], [46, 96]], [[55, 80], [54, 92]], [[64, 68], [62, 80]]]) p.line(l, '#b4b8c8', 1.2, { on: [o.hair] }); mouth(p, mouthOf(o, mood), o); p.shape([[42, 60], [35, 60.5], [26, 66], [33, 67.4], [42, 64.6], [52, 67], [62, 64], [52, 60.4]], '#ffffff', { rim: RIM });
      p.line([[28, 37], [50, 41], [72, 52]], RIM, 2); p.shape([[46, 42], [63, 43], [62, 55], [54, 59], [47, 54]], '#1b1a28', { rim: RIM }); p.line([[49, 46], [56, 45.4]], '#565b78', 1.4);
      const cap = '#fbfaf4'; p.shape([[26, 20], [18, 6], [30, -6], [52, -10], [76, -6], [90, 8], [80, 22], [52, 14]], cap, { rim: RIM }); p.shape([[70, -8], [90, 8], [80, 22], [66, 16]], '#c9ccd8', { on: [cap] }); p.line([[28, 2], [40, -4], [54, -5]], '#ffffff', 1.6); p.shape([[26, 20], [52, 13], [80, 21], [80, 33], [52, 25], [26, 32]], '#26355c', { rim: RIM }); p.line([[28, 29], [52, 22.6], [78, 30]], GOLDY, 1.8); p.shape([[24, 33], [52, 25], [80, 34], [66, 35], [50, 31], [22, 41], [16, 40]], '#15182a', { rim: RIM }); p.line([[24, 37], [40, 31.6]], '#6a7298', 1.4);
      p.oval(50, 8, 6.4, 6.4, GOLDY, { rim: RIM }); p.line([[50, 4], [50, 12]], '#26355c', 1.6, SHARPLY); p.line([[46, 9], [50, 12], [54, 9]], '#26355c', 1.4); p.line([[47.6, 6], [52.4, 6]], '#26355c', 1.2); } },
  // Buaya: moncong panjang ke kiri, mata mengantuk, helm proyek kekecilan.
  buaya: { bg: ['#123a34', '#8fd08a'], draw(p, mood) {
    const g = '#58a45e', dk = '#357a4a', lt = '#a8d890', open = mood === 'teriak' || mood === 'tenang' ? 13 : mood === 'kaget' || mood === 'sedih' ? 8 : 4;
    p.shape([[40, 108], [52, 82], [66, 66], [90, 50], [108, 62], [112, 108]], g, { rim: RIM }); p.shape([[48, 108], [58, 86], [72, 78], [78, 92], [76, 108]], lt, { rim: RIM }); for (const y of [84, 92, 100]) p.line([[58, y + 2], [74, y - 1]], '#78b070', 1.2); p.shape([[92, 54], [108, 62], [112, 108], [90, 108], [98, 80]], dk, { on: [g] });
    p.shape([[8, 56], [30, 58], [60, 60], [84, 58], [82, 66 + open * .5], [58, 68 + open], [30, 66 + open], [8, 60 + open]], '#8a2438', { rim: RIM }); p.oval(36, 64 + open * .8, 20, 3 + open * .2, '#d9606a', { on: ['#8a2438'] });
    p.shape([[6, 60 + open], [28, 65 + open], [58, 69 + open], [82, 62 + open * .5], [90, 66], [84, 78 + open * .6], [60, 82 + open], [30, 77 + open], [8, 70 + open], [2, 65 + open]], lt, { rim: RIM }); p.shape([[30, 73 + open], [60, 78 + open], [84, 72 + open * .6], [84, 78 + open * .6], [60, 82 + open], [30, 77 + open]], '#78b070', { on: [lt] });
    p.shape([[92, 60], [94, 40], [84, 24], [70, 18], [58, 22], [50, 34], [34, 40], [18, 40], [6, 43], [0, 50], [4, 57], [22, 59], [48, 61], [72, 64]], g, { rim: RIM }); p.shape([[92, 60], [94, 40], [86, 28], [84, 44], [70, 54], [46, 56], [20, 55], [22, 59], [48, 61], [72, 64]], dk, { on: [g] }); p.line([[10, 45], [24, 43], [40, 43]], '#9fe0a0', 1.8, { on: [g] });
    for (let i = 0; i < 9; i++) { const x = 8 + i * 7.6; p.shape([[x, 57 + i * .4], [x + 4.6, 57.4 + i * .4], [x + 2.4, 63.6 + i * .4]], '#fffdf2', { rim: RIM, sharp: true }); } for (let i = 0; i < 7; i++) { const x = 12 + i * 8.4; p.shape([[x, 64 + open + i * .7], [x + 4, 64.6 + open + i * .7], [x + 2, 59 + open + i * .7]], '#fffdf2', { rim: RIM, sharp: true }); }
    p.oval(9, 43, 5, 3.6, g, { rim: RIM }); p.oval(8, 43, 1.8, 1.3, RIM); for (const [x, y] of [[26, 47], [36, 49], [48, 48], [58, 54], [76, 52], [84, 46]]) p.oval(x, y, 1.8, 1.2, dk, { on: [g] }); for (let i = 0; i < 4; i++) p.shape([[92 + i * 4, 40 + i * 9], [99 + i * 4, 38 + i * 9], [96 + i * 4, 48 + i * 9]], dk, { rim: RIM, sharp: true });
    p.oval(66, 27, 12, 11, g, { rim: RIM }); const wide = mood === 'kaget' || mood === 'teriak'; p.oval(64, 28, 8.4, 7.8, '#ffe14a', { rim: RIM }); p.oval(64, 30, 6, 4.6, '#fff3a0', { on: ['#ffe14a'] }); p.shape([[62, 21], [65, 21], [66, 28], [65, 35], [62, 35], [61, 28]], RIM); p.oval(60.6, 25, 1.6, 1.6, '#ffffff'); if (!wide) { p.shape([[54, 27], [56, 18], [66, 15], [76, 20], [75, 27.5], [64, mood === 'sedih' ? 29 : 27]], g, { rim: RIM }); p.line([[55, 27.4], [64, 28], [74, 27.4]], RIM, 1.8); } else p.line([[54, 20], [64, 17], [75, 22]], RIM, 2.4); if (mood === 'sedih') { tear(p, 60, 35, 1.1); tear(p, 68, 35, 1.1); }
    const hat = '#f7a22c'; p.shape([[62, 15], [66, 2], [78, -4], [92, 2], [98, 18]], hat, { rim: RIM }); p.shape([[84, -2], [92, 2], [98, 18], [88, 17]], '#c9701a', { on: [hat] }); p.shape([[56, 17], [78, 12], [102, 19], [102, 23], [78, 17], [56, 21]], hat, { rim: RIM }); p.line([[70, 5], [77, 0]], '#ffe0a0', 2, { on: [hat] }); p.shape(rect4(76, 2, 6, 7), '#fff3b0', { rim: RIM, sharp: true });
  } },
  // Mecha Keruk: kabin kuning dengan wajah LED.
  ekskavator: { bg: ['#3a3f5a', '#ffb02e'], draw(p, mood) {
    const y1 = '#ffc531', dk = '#c9861a', led = { sedih: '#5fd0ff', kaget: '#ffe68a' }[mood] || '#ff4a3a';
    p.shape([[20, 108], [26, 84], [84, 80], [98, 108]], '#4a4f68', { rim: RIM, sharp: true }); for (let i = 0; i < 6; i++) p.shape([[28 + i * 11, 86], [34 + i * 11, 85.6], [29 + i * 11, 96], [23 + i * 11, 96.4]], i % 2 ? '#2a2d3e' : y1, SHARPLY); for (const [x, y] of [[62, 4], [74, 7]]) { p.shape(rect4(x, y - 14, 7, 26), '#7d859c', { rim: RIM, sharp: true }); p.shape(rect4(x - 1, y - 16, 9, 4), '#4a4f68', { rim: RIM, sharp: true }); }
    p.shape([[12, 20], [62, 12], [66, 80], [16, 84]], y1, { rim: RIM, sharp: true }); p.shape([[62, 12], [90, 24], [92, 74], [66, 80]], dk, { rim: RIM, sharp: true }); p.line([[14, 23], [60, 15.4]], '#fff0a0', 2, SHARPLY); p.line([[14.6, 24], [17.6, 78]], '#fff0a0', 1.4, SHARPLY); for (const [x, y] of [[17, 27], [58, 21], [20, 78], [61, 75]]) p.oval(x, y, 1.6, 1.6, '#8a5a12', { rim: RIM });
    p.shape([[19, 30], [57, 24], [60, 62], [22, 66]], '#151a2e', { rim: RIM, sharp: true }); p.shape([[21, 32], [30, 30.6], [24, 62], [23, 62]], '#26304e', SHARPLY); p.shape([[70, 24], [86, 31], [87, 50], [71, 48]], '#151a2e', { rim: RIM, sharp: true }); p.line([[73, 30], [78, 44]], '#4a5a80', 1.6, SHARPLY);
    const eyes = (x, y) => { if (mood === 'sedih') { p.line([[x - 5, y - 4], [x + 5, y - 5]], led, 2.6, SHARPLY); p.line([[x, y - 4], [x + .5, y + 6]], led, 2.6, SHARPLY); } else if (mood === 'kaget') { p.oval(x, y, 5.4, 5.8, led); p.oval(x, y, 2.6, 3, '#151a2e'); } else p.shape(rect4(x - 5, y - 4, 10, mood === 'teriak' || mood === 'tenang' ? 9 : 6), led, SHARPLY); }; eyes(31, 44); eyes(50, 41.4);
    if (mood !== 'sedih' && mood !== 'kaget') { p.shape([[24, 35], [39, 42], [39, 36], [26, 32]], '#151a2e', SHARPLY); p.shape([[58, 30], [43, 40], [42, 34], [56, 27]], '#151a2e', SHARPLY); p.line([[25, 36], [37, 42]], led, 1.6, SHARPLY); p.line([[57, 31], [44, 39.6]], led, 1.6, SHARPLY); }
    const m = mood === 'teriak' || mood === 'tenang' ? [[30, 53], [53, 50], [52, 60], [32, 62]] : null; if (m) { p.shape(m, led, SHARPLY); for (const t of [.25, .5, .75]) p.line([[30 + 23 * t, 53 - 3 * t], [32 + 20 * t, 62 - 2 * t]], '#151a2e', 1.4, SHARPLY); } else p.line(mood === 'sedih' ? [[32, 60], [36, 56], [42, 55], [48, 54.6], [52, 57]] : [[31, 56], [36, 58], [41, 54.6], [46, 56.6], [52, 53]], led, 2.2, SHARPLY);
    p.shape([[4, 108], [-6, 70], [0, 50], [10, 46], [14, 56], [8, 74], [18, 108]], dk, { rim: RIM, sharp: true }); p.oval(6, 52, 6, 6, '#8d97b5', { rim: RIM }); p.oval(6, 52, 2.4, 2.4, '#4a4f68', { rim: RIM }); for (const [x, y] of [[12, 12], [88, 16]]) { p.oval(x, y, 6, 5.4, '#4a4f68', { rim: RIM }); p.oval(x - 1, y, 4, 3.8, '#fff3b0', { rim: RIM }); } p.shape([[34, 12], [38, 4], [46, 3], [50, 9.6]], '#e8343f', { rim: RIM }); p.line([[39, 7], [43, 5.4]], '#ffb0a0', 1.6);
  } },
  // Kereta Terakhir: muka lokomotif, masinis lelah di balik jendelanya.
  kereta: { bg: ['#1c2442', '#8fb0d8'], draw(p, mood) {
    p.shape(rect4(20, 12, 68, 44), '#2b3558', SHARPLY); p.shape([[20, 12], [40, 12], [24, 56], [20, 56]], '#3f4d78', SHARPLY); const q = inset(p, .5, 28, 12), o = { skin: '#e0b48c', hair: '#6a6f86', iris: '#6a7fa0', jaw: 'tegas', eyeH: 8, browT: 2, eyes: { biasa: 'tajam', teriak: 'buka' }, mouths: { biasa: 'datar', tenang: 'datar', teriak: 'buka' } };
    q.shape([[10, 108], [18, 92], [44, 84], [74, 84], [100, 96], [104, 108]], '#26366b', { rim: RIM }); head(q, o, mood === 'tenang' ? 'biasa' : mood); for (const [x, w] of [[33, 5], [54, 7]]) q.line([[x - w, 56], [x, 58.4], [x + w, 56]], '#a87a70', 1.8); q.shape([[66, 34], [74, 36], [74, 52], [70, 50]], o.hair, { rim: RIM }); q.shape([[26, 30], [24, 12], [40, 2], [64, 3], [80, 14], [78, 32], [52, 24]], '#26366b', { rim: RIM }); q.shape([[22, 34], [52, 25], [78, 33], [62, 35], [50, 32], [20, 42]], '#131a33', { rim: RIM }); q.line([[27, 27], [52, 20], [78, 28]], GOLDY, 2.6); q.oval(50, 11, 5, 5, GOLDY, { rim: RIM });
    const b = '#4f7fb8'; p.shape([[6, 108], [8, 26], [18, 4], [36, -8], [72, -8], [92, 4], [100, 26], [102, 108]], b, { rim: RIM, holes: [[[22, 16], [28, 10], [80, 10], [86, 16], [86, 52], [80, 56], [28, 56], [22, 52]]] }); p.shape([[84, -2], [92, 4], [100, 26], [102, 108], [88, 108], [90, 30]], '#33588a', { on: [b] }); p.line([[14, 24], [24, 4], [40, -4]], '#a8ccf0', 2.4, { on: [b] }); p.line([[22, 16], [28, 10], [80, 10], [86, 16], [86, 52], [80, 56], [28, 56], [22, 52], [22, 16]], RIM, 3.4, SHARPLY); p.line([[23, 16], [28, 11.4], [80, 11.4]], '#dfe8f5', 1.4, SHARPLY); p.line([[74, 12], [58, 54]], '#8fa8d8', 1.2, SHARPLY);
    p.shape(rect4(7, 62, 94, 9), GOLDY, { rim: RIM, sharp: true }); p.shape(rect4(7, 71, 94, 3.4), '#fbfaf4', SHARPLY); for (const x of [22, 86]) { p.oval(x, 84, 9, 8.4, '#dfe6f5', { rim: RIM }); p.oval(x, 84, 6.6, 6, '#fff0a0', { rim: RIM }); p.oval(x - 2, 82, 2, 2, '#ffffff'); } p.shape(rect4(38, 77, 32, 14), '#1b2138', { rim: RIM, sharp: true }); for (let i = 0; i < 5; i++) p.line([[43 + i * 5.6, 79], [43 + i * 5.6, 89]], '#8d97b5', 1.6, SHARPLY); for (let i = 0; i < 9; i++) p.shape(rect4(4 + i * 11.4, 97, 11.4, 11), i % 2 ? '#fbfaf4' : '#e8343f', { rim: RIM, sharp: true }); p.shape(rect4(34, -15, 40, 10), '#15101f', { rim: RIM, sharp: true });
    for (let i = 0; i < 6; i++) p.shape(rect4(38 + i * 5.6, -12.4, 3.6, 4.8), '#ff9a3a', SHARPLY);
  } },
});

// `size` = lebar 100 satuan dalam pixel. Gambar diberi ruang lebih untuk mahkota dan bahu.
const FACE_BOX = { x: 12, y: 16, w: 126, h: 124 };
const faceImage = (who, mood, size, flip) => cached(`face-${who}-${mood}-${size}-${!!flip}`, () => {
  const k = size / 100, o = FACES[who], p = easel(Math.ceil(FACE_BOX.w * k), Math.ceil(FACE_BOX.h * k), k, FACE_BOX.x * k, FACE_BOX.y * k);
  if (o.draw) o.draw(p, mood, o); else { o.back(p, o); o.body(p, o); head(p, o, mood); o.front(p, o, mood); } const img = p.image(); if (!flip) return img;
  const c = newCanvas(img.width, img.height), q = c.getContext('2d'); q.translate(img.width, 0); q.scale(-1, 1); q.drawImage(img, 0, 0); return c;
});
// Raut wajah ditebak dari kalimatnya.
const moodOf = text => /hiks|huaa|nangis|menangis|terharu|aduh/i.test(text) ? 'sedih' : /[A-Z]{4,}.*!|!.*!/.test(text) ? 'teriak' : /\?/.test(text) ? 'kaget' : 'biasa';

// ---------- Panel ----------

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// Langit bergradasi dengan dithering 4x4.
const ditherSky = (w, h, ends) => cached(`dither-${w}-${h}-${ends.join()}`, () => { const colors = ends.flatMap((a, i) => i + 1 < ends.length ? [0, .25, .5, .75].map(k => blend(a, ends[i + 1], k)) : [a]), c = newCanvas(w, h), q = c.getContext('2d'); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = y / h * (colors.length - 1), i = Math.floor(v); q.fillStyle = colors[Math.min(colors.length - 1, i + (v - i > (BAYER[y % 4 * 4 + x % 4] + .5) / 16 ? 1 : 0))]; q.fillRect(x, y, 1, 1); } return c; });
// Garis kecepatan memancar dari satu titik.
function rays(q, w, h, cx, cy, color, t, n = 26) {
  q.fillStyle = color;
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + (i * 7 % 5) * .03, from = 30 + (i * 37 + (t >> 2) * 5) % 34, c = Math.cos(a), s = Math.sin(a); for (let d = from; d < 190; d += 1) { const x = cx + c * d, y = cy + s * d; if (x < -2 || y < -2 || x > w + 2 || y > h + 2) break; q.fillRect(x | 0, y | 0, d > from + 34 ? 2 : 1, d > from + 34 ? 2 : 1); } }
}
// Close-up seseorang: latar sesuai tokohnya, garis kecepatan kalau sedang heboh.
function facePanel(who, mood, { zoom = 1, flip = false, dx = 0, dy = 0 } = {}) {
  return (q, w, h) => {
    if (who === 'inti') return eyePanel(mood)(q, w, h);
    const [a, b] = FACES[who].bg, size = Math.round(Math.max(w * .8, h * 1.02) * zoom), img = faceImage(who, mood, size, flip), x = Math.round(w / 2 - img.width * (flip ? .52 : .48) + dx), y = Math.round(h * .5 - size * .66 + (who === 'sueb' ? size * .06 : 0) + dy);
    q.drawImage(ditherSky(w, h, [shade(a, -.35), a, b]), 0, 0);
    if (mood === 'teriak' || mood === 'kaget' || mood === 'sedih') rays(q, w, h, w / 2, h * .45, shade(b, .45), 0);
    q.drawImage(img, x, y);
  };
}
// Mata Inti berjari-jari `r` pixel: jingga saat menghitung, biru retak saat kaget.
const eyeImage = (r, shock) => cached(`eye-${r}-${shock}`, () => {
  const n = Math.ceil(r * 2 + 8), p = easel(n, n, 1, n / 2, n / 2), hot = shock ? '#4fb0ff' : '#ff7a2a', shell = '#6a7090';
  p.oval(0, 0, r, r, shell, { rim: RIM }); p.shape([[r * .1, -r], [r, -r * .5], [r, r], [-r * .2, r], [r * .6, r * .4]], '#43486a', { on: [shell] }); p.line(Array.from({ length: 9 }, (_, i) => [Math.cos(3.4 + i * .16) * r * .94, Math.sin(3.4 + i * .16) * r * .94]), '#b8c0dc', Math.max(1, r * .03), { on: [shell] });
  for (let i = 0; i < 12; i++) p.oval(Math.cos(i * .5236) * r * .87, Math.sin(i * .5236) * r * .87, r * .035 + 1, r * .035 + 1, '#c5cde0', { rim: RIM });
  p.oval(0, 0, r * .76, r * .76, '#14121e'); p.oval(0, 0, r * .67, r * .67, shade(hot, -.55)); p.oval(0, 0, r * .6, r * .6, shade(hot, -.2)); p.oval(0, r * .04, r * .52, r * .5, hot); p.oval(0, r * .1, r * .4, r * .36, shock ? '#a8e4ff' : '#ffc24a'); p.oval(0, r * .14, r * .26, r * .22, shock ? '#e0f8ff' : '#fff0a8');
  for (let i = 0; i < 20; i++) p.line([[Math.cos(i * .314) * r * .4, Math.sin(i * .314) * r * .4], [Math.cos(i * .314) * r * .56, Math.sin(i * .314) * r * .56]], shade(hot, -.35), Math.max(1, r * .015), { sharp: true });
  p.oval(0, 0, shock ? r * .1 : r * .12, shock ? r * .1 : r * .32, '#14121e'); p.oval(-r * .22, -r * .26, r * .12, r * .09, '#ffffff'); p.oval(r * .2, r * .24, r * .05, r * .04, '#ffffff');
  if (shock) p.line([[-r * .7, -r * .66], [-r * .34, -r * .3], [-r * .46, 0], [-r * .1, r * .34], [-r * .2, r * .6]], '#14121e', Math.max(2, r * .04), { sharp: true }); return p.image();
});
function eyePanel(mood = 'biasa') {
  return (q, w, h) => {
    const shock = mood === 'kaget' || mood === 'sedih', img = eyeImage(Math.round(h * .62), shock);
    q.drawImage(ditherSky(w, h, shock ? ['#241a44', '#5a3a8a', '#241a44'] : ['#2a0714', '#c01a48', '#2a0714']), 0, 0); rays(q, w, h, w / 2, h / 2, shock ? '#8a7ac8' : '#ff8a5a', 0, 44);
    q.drawImage(img, Math.round((w - img.width) / 2), Math.round((h - img.height) / 2));
  };
}
// Jam kota dari dekat: ketiga jarumnya berhenti.
const clockPanel = () => (q, w, h) => {
  q.drawImage(ditherSky(w, h, ['#1a1440', '#6a2f7e', '#e07a7a']), 0, 0); const r = h * .84, n = Math.ceil(r * 2 + 6), p = easel(n, n, 1, n / 2, n / 2), face = '#fff6d8';
  p.oval(0, 0, r, r, '#c98a3a', { rim: RIM }); p.oval(0, 0, r * .965, r * .965, '#f7c65a'); p.oval(0, 0, r * .9, r * .9, face, { rim: RIM }); p.shape([[r * .2, -r], [r, -r], [r, r], [0, r], [r * .5, 0]], '#e6d6ae', { on: [face] });
  for (let i = 0; i < 60; i++) { const a = i * .10472, d = i % 5 ? .83 : .74; p.line([[Math.sin(a) * r * d, -Math.cos(a) * r * d], [Math.sin(a) * r * .87, -Math.cos(a) * r * .87]], RIM, i % 5 ? 1 : 4, { sharp: true }); }
  const hand = (a, l, t) => p.shape([[Math.cos(a) * -t, Math.sin(a) * -t], [Math.sin(a) * l, -Math.cos(a) * l], [Math.cos(a) * t, Math.sin(a) * t]], '#2a2440', { rim: RIM, sharp: true }); hand(-.009, r * .46, r * .05); hand(-.105, r * .72, r * .035); p.line([[0, r * .1], [-r * .145, -r * .78]], '#d8343a', 2, { sharp: true }); p.oval(0, 0, r * .07, r * .07, '#f7c65a', { rim: RIM });
  q.drawImage(p.image(), Math.round((w - n) / 2), Math.round(h * .94 - n / 2));
};

// Tata letak bawaan: satu ilustrasi lebar, lalu satu close-up menyusul di setiap kalimat dan menindih yang lama.
const SLOTS = [[12, 200, 146, 124], [148, 184, 170, 142], [28, 192, 196, 134], [122, 196, 196, 130]];
function panelsFor(scene, lines, cls) {
  const who = l => l[0] === 'hero' ? cls : l[0], said = l => typeof l[1] === 'string' ? l[1] : l[1][cls], warung = scene === 'markas';
  return [{ x: 12, y: 42, w: 306, h: 176, line: 0, draw: scenePlate(scene, cls) }, ...lines.map((l, i) => { const [x, y, w, h] = SLOTS[i % SLOTS.length]; return warung && who(l) === 'tari' ? null : { x, y, w, h, line: i, wait: i ? 0 : 30, draw: facePanel(who(l), moodOf(said(l)), { flip: i % 2 === 0 }) }; }).filter(Boolean)];
}
// Prolog disutradarai khusus. `wait` = jeda sebelum panel muncul.
const STORYBOARD = {
  kota: () => [
    { x: 12, y: 12, w: 306, h: 182, line: 0, draw: scenePlate('kota') }, { x: 168, y: 158, w: 150, h: 166, line: 0, wait: 50, draw: facePanel('radio', 'biasa') },
    { x: 20, y: 172, w: 196, h: 144, line: 1, draw: clockPanel() }],
  inti: () => [
    { x: 12, y: 12, w: 306, h: 186, line: 0, draw: scenePlate('inti') }, { x: 26, y: 170, w: 168, h: 154, line: 0, wait: 50, draw: facePanel('radio', 'kaget', { flip: true }) },
    { x: 50, y: 134, w: 268, h: 190, line: 1, draw: eyePanel() }],
  pantul: () => [
    { x: 12, y: 12, w: 206, h: 300, line: 0, draw: scenePlate('pantul') }, { x: 176, y: 26, w: 142, h: 132, line: 0, wait: 50, draw: facePanel('anak', 'teriak') },
    { x: 140, y: 146, w: 178, h: 110, line: 1, draw: eyePanel('kaget') }, { x: 84, y: 204, w: 164, h: 122, line: 1, wait: 34, draw: facePanel('radio', 'teriak', { flip: true }) }],
  warung: () => [
    { x: 12, y: 12, w: 306, h: 176, line: 0, draw: scenePlate('warung') },
    ...['sueb', 'yono', 'tikno'].map((c, i) => ({ x: 12 + i * 104, y: 160 - i * 7, w: 98, h: 162, line: 0, wait: 60 + i * 34, name: HERO_NAMES[c], draw: facePanel(c, { sueb: 'teriak', yono: 'biasa', tikno: 'biasa' }[c], { zoom: .86, dy: 18 }) })),
    { x: 182, y: 24, w: 136, h: 116, line: 1, draw: facePanel('radio', 'teriak') }],
};

// Bos: `part` = datang, kalah, atau menang. Bos memenuhi panel atas, pemain menyusul dari bawah dengan tulisan VS.
const versus = () => (q, w, h) => { const p = easel(w, h), c = [w / 2, h / 2], burst = (r, n) => Array.from({ length: n * 2 }, (_, i) => [c[0] + Math.cos(i / n * Math.PI) * r * (i % 2 ? .62 : 1), c[1] + Math.sin(i / n * Math.PI) * r * (i % 2 ? .62 : 1)]); p.shape(burst(h * .5, 11), '#e0337a', { rim: RIM, sharp: true }); p.shape(burst(h * .4, 11), '#ffd22e', SHARPLY); q.drawImage(p.image(), 0, 0); small(q, 'VS', c[0] + 1, c[1], '#ffffff', 3); };
function bossPanels(kind, part, cls) {
  const mood = { datang: 'teriak', kalah: 'sedih', menang: 'tenang' }[part], hero = { datang: { sueb: 'teriak', yono: 'biasa', tikno: 'biasa' }[cls], kalah: { sueb: 'sedih', yono: 'tenang', tikno: 'tenang' }[cls], menang: 'sedih' }[part];
  return [{ x: 12, y: 42, w: 306, h: 190, line: 0, draw: scenePlate('bos-' + kind, mood) }, { x: 96, y: 196, w: 222, h: 130, line: 1, draw: facePanel(cls, hero, { zoom: .92, dy: 10 }) },
    part === 'datang' && { x: 20, y: 190, w: 92, h: 92, line: 1, bare: true, draw: versus() }].filter(Boolean);
}

// Halaman adegan adalah gambar diam: digambar ulang hanya saat ada panel baru. `lineAt` = tick saat tiap kalimat mulai.
const page = newCanvas(CW, CH);
function cutPage(cut) {
  const open = cut.panels.filter(p => cut.lineAt[p.line] !== undefined && cut.t - cut.lineAt[p.line] >= (p.wait || 0));
  if (cut.drawn === open.length) return page;
  cut.drawn = open.length; const q = page.getContext('2d'); paint(q, 0, 0, CW, CH, '#08080e');
  if (cut.title) { const s = cut.title.toUpperCase(), big = textWidth(s) * 2 < CW - 12 ? 2 : 1; small(q, s, CW / 2, cut.note ? 12 : 20, '#ffd23a', big); if (cut.note) small(q, cut.note, CW / 2, 30, '#d5d9e2'); }
  for (const { x, y, w, h, draw, name, bare } of open) {
    if (bare) { q.save(); q.translate(x, y); draw(q, w, h); q.restore(); continue; } // tanpa bingkai
    paint(q, x - 2, y - 2, w + 4, h + 4, '#08080e'); paint(q, x, y, w, h, '#f4f4f0'); paint(q, x + 2, y + 2, w - 4, h - 4, '#08080e');
    q.save(); q.beginPath(); q.rect(x + 3, y + 3, w - 6, h - 6); q.clip(); q.translate(x + 3, y + 3); draw(q, w - 6, h - 6); q.restore();
    if (name) { paint(q, x + 3, y + h - 18, w - 6, 15, '#08080e'); small(q, name.toUpperCase(), x + w / 2, y + h - 10, '#ffd23a'); }
  }
  return page;
}

// ---------- Logo ----------

// Huruf di kisi 10x12. Elemen kedua = lubang.
const LETTERS = {
  M: [[[0, 12], [0, 0], [3, 0], [5, 4.4], [7, 0], [10, 0], [10, 12], [7, 12], [7, 5.6], [5, 9.4], [3, 5.6], [3, 12]]],
  A: [[[0, 12], [2.8, 0], [7.2, 0], [10, 12], [6.8, 12], [6.3, 9.8], [3.7, 9.8], [3.2, 12]], [[4.2, 7.2], [5.8, 7.2], [5, 3.4]]],
  N: [[[0, 12], [0, 0], [3, 0], [7, 6.4], [7, 0], [10, 0], [10, 12], [7, 12], [3, 5.6], [3, 12]]],
  T: [[[0, 0], [10, 0], [10, 3.1], [6.6, 3.1], [6.6, 12], [3.4, 12], [3.4, 3.1], [0, 3.1]]],
  U: [[[0, 0], [3.1, 0], [3.1, 8], [4, 9.1], [6, 9.1], [6.9, 8], [6.9, 0], [10, 0], [10, 9], [7.6, 12], [2.4, 12], [0, 9]]],
  L: [[[0, 0], [3.2, 0], [3.2, 8.9], [9.4, 8.9], [9.4, 12], [0, 12]]],
  E: [[[0, 0], [9.4, 0], [9.4, 2.9], [3.1, 2.9], [3.1, 4.7], [8.4, 4.7], [8.4, 7.3], [3.1, 7.3], [3.1, 9.1], [9.4, 9.1], [9.4, 12], [0, 12]]],
  R: [[[0, 0], [7.6, 0], [10, 2.2], [10, 5.2], [8.2, 7], [10, 12], [6.7, 12], [5.2, 7.6], [3.1, 7.6], [3.1, 12], [0, 12]], [[3.1, 2.7], [6.2, 2.7], [6.9, 3.3], [6.9, 4.4], [6.2, 5], [3.1, 5]]],
  S: [[[2, 0], [9.6, 0], [9.6, 2.9], [3.7, 2.9], [3.1, 3.4], [3.1, 4.1], [3.7, 4.6], [8, 4.6], [10, 6.4], [10, 10], [8, 12], [.4, 12], [.4, 9.1], [6.3, 9.1], [6.9, 8.6], [6.9, 7.9], [6.3, 7.4], [2, 7.4], [0, 5.6], [0, 1.8]]],
};
const LOGO_W = 196, LOGO_H = 112, LOGO_WORD = 'MANTULERS';
// Tiap huruf tiga lapis: garis luar putih, badan tebal merah tua, muka emas. Huruf tepi lebih tinggi, jadi bentuknya seperti pita juara.
const logoLetters = () => cached('logo-letters', () => [...LOGO_WORD].map((ch, i) => {
  const far = Math.abs(i - 4) / 4, hgt = 36 + far * far * 14, w = 19, pad = 9, W = w + pad * 2 + 6, H = Math.ceil(hgt) + pad * 2 + 8, lean = 2.4;
  const [outer, ...holes] = LETTERS[ch].map(l => l.map(([x, y]) => [pad + lean * (1 - y / 12) + x / 10 * w, pad + y / 12 * hgt]));
  const face = easel(W, H), ink = '#2a0f2e', inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H && face.cells[y * W + x] !== null; face.shape(outer, 'x', { holes, sharp: true });
  const solid = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inside(x, y)) solid.push([x, y]);
  const body = easel(W, H), rim = easel(W, H), deep = 6, ring = (p, r, c) => { for (const [x, y] of solid) for (let d = 0; d <= deep; d += d === deep ? 1 : 2) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + 1) p.put(x + dx, y + Math.min(d, deep) + dy, c); };
  ring(rim, 4, '#fff7e0'); ring(body, 2, ink); for (let d = deep; d > 0; d--) for (const [x, y] of solid) body.put(x, y + d, d > 4 ? '#7a1436' : d > 2 ? '#a81e3c' : '#d2303c');
  for (const [x, y] of solid) { // emas berlapis: langit terang, garis cakrawala, lalu jingga
    const v = (y - pad) / hgt, j = BAYER[y % 4 * 4 + x % 4] / 16 * .1, lit = !inside(x - 1, y) || !inside(x, y - 1), low = !inside(x + 1, y) || !inside(x, y + 1);
    const c = v + j < .16 ? '#fffbd0' : v + j < .34 ? '#ffec7a' : v + j < .5 ? '#ffd22e' : v < .55 ? '#fff6c0' : v + j < .72 ? '#ff9a1e' : v + j < .9 ? '#ffb52e' : '#ffd75a';
    face.cells[y * W + x] = lit ? '#ffffff' : low ? '#d8641a' : c;
  }
  return { x: 10 + i * 19.6 - pad, y: 88 - hgt - pad, rim: rim.image(), body: body.image(), face: face.image(), shine: face.image('#ffffff'), top: 88 - hgt };
}));
const logoBack = () => cached('logo-back', () => { // ledakan bintang di belakang huruf
  const p = easel(LOGO_W, LOGO_H), star = (a, b, n, turn) => Array.from({ length: n * 2 }, (_, i) => { const t = i / n * Math.PI + turn, r = i % 2 ? .74 + (i * 7 % 5) * .02 : 1 + (i * 5 % 4) * .035; return [98 + Math.cos(t) * a * r, 62 + Math.sin(t) * b * r]; });
  p.shape(star(90, 46, 17, .1), '#1b1440', { sharp: true }); p.shape(star(86, 42.5, 17, .1), '#4a2fae', { sharp: true }); p.shape(star(74, 35, 17, .1), '#e0337a', { sharp: true }); p.shape(star(58, 27, 17, .1), '#ff7a4a', { sharp: true });
  for (let y = 0; y < LOGO_H; y += 3) for (let x = y / 3 % 2 * 2; x < LOGO_W; x += 4) if (p.cells[y * LOGO_W + x] === '#4a2fae') p.put(x, y, '#6a4fd0'); return p.image();
});
// Bola memantul dari huruf ke huruf; huruf yang kena mendadak gepeng lalu kembali.
function paintLogo(q, t, still) {
  q.clearRect(0, 0, LOGO_W, LOGO_H); q.drawImage(logoBack(), 0, 0);
  const L = logoLetters(), HOP = 26, trip = L.length * 2 - 2, n = still ? 3 : Math.floor(t / HOP), k = still ? .5 : t % HOP / HOP, at = i => { const j = i % trip; return j < L.length ? j : trip - j; };
  const a = at(n), b = at(n + 1), lx = i => L[i].x + 20, ly = i => L[i].top - 6, bx = lx(a) + (lx(b) - lx(a)) * k, by = ly(a) + (ly(b) - ly(a)) * k - Math.sin(k * Math.PI) * 17, kind = ['futsal', 'tenis', 'basket'][Math.floor(n / trip) % 3];
  const dip = i => { if (still || i !== a) return 0; const s = t % HOP; return s < 12 ? Math.round(Math.sin(s / 12 * Math.PI) * 4) : 0; };
  for (const layer of ['rim', 'body', 'face']) L.forEach((l, i) => q.drawImage(l[layer], Math.round(l.x), Math.round(l.y) + dip(i)));
  if (!still) { const s = t % 210 * 1.6 - 30; if (s < LOGO_W + 30) L.forEach((l, i) => { for (let y = 0; y < l.shine.height; y++) { const x0 = Math.round(s - y * .5 - l.x); if (x0 > -7 && x0 < l.shine.width) { const sx = Math.max(0, x0), sw = Math.min(l.shine.width, x0 + 7) - sx; if (sw > 0) { q.globalAlpha = .75; q.drawImage(l.shine, sx, y, sw, 1, Math.round(l.x) + sx, Math.round(l.y) + dip(i) + y, sw, 1); } } } }); q.globalAlpha = 1; } // kilau menyapu
  paint(q, 63, 97, 70, 14, '#1b1440'); paint(q, 64, 98, 68, 12, '#f4f4f0'); paint(q, 65, 99, 66, 10, '#1b1440'); small(q, still || t % 60 < 40 ? 'JAM 23.59' : 'JAM 23 59', 98, 104, '#ff6a5a');
  if (!still) for (let i = 1; i < 6; i++) { const kk = k - i * .05; if (kk < 0) break; const r = 5 - i * .7; q.globalAlpha = .55 - i * .08; paint(q, lx(a) + (lx(b) - lx(a)) * kk - r, ly(a) + (ly(b) - ly(a)) * kk - Math.sin(kk * Math.PI) * 17 - r, r * 2, r * 2, '#ffec7a'); } q.globalAlpha = 1;
  const ball = cached(`logo-ball-${kind}-${still ? 0 : (t >> 1) % 12}`, () => sprite(17, 17, p => paintBall(p, 8, 8, 6, kind, (t >> 1) % 12 / 6 * Math.PI, .5), '#1b1440')).image; q.drawImage(ball, Math.round(bx) - 8, Math.round(by) - 8);
  if (!still && t % HOP < 6) { const r = 5 + t % HOP * 2; for (let i = 0; i < 8; i++) { const c = Math.cos(i * .785), s = Math.sin(i * .785); paint(q, lx(a) + c * r, ly(a) + 6 + s * r * .6, 2, 2, '#ffffff'); } }
  for (const [x, y, o] of [[14, 22, 0], [184, 30, 40], [176, 92, 75], [22, 96, 20]]) { const s = still ? 2 : [0, 1, 3, 4, 3, 1][Math.floor((t + o) % 110 / 6)] || 0; if (s) { paint(q, x - s, y, s * 2 + 1, 1, '#ffffff'); paint(q, x, y - s, 1, s * 2 + 1, '#ffffff'); if (s > 2) paint(q, x - 1, y - 1, 3, 3, '#ffffff'); } }
}
