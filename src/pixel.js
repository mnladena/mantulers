'use strict';
// Semua seni pixel: font, sprite, dinding, dan lantai. Digambar lewat kode ke kanvas kecil, tanpa file gambar.
// 1 pixel seni = PX satuan arena. Kanvas seni VW x VH lebih besar dari arena supaya pagar tepi ikut terlihat.

const PX = 2, VW = 220, VH = 330, OX = 10, OY = 18;
const INK = '#23252f';

const px = x => Math.round(x / PX) + OX, py = y => Math.round(y / PX) + OY;
function newCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// Terang (k > 0) atau gelap (k < 0). Bayangan condong ke biru malam supaya warnanya tidak kusam.
const tones = new Map();
function shade(hex, k) {
  const key = hex + k;
  if (!tones.has(key)) {
    const n = parseInt(hex.slice(1), 16), to = k > 0 ? [255, 250, 225] : [24, 18, 62], a = Math.abs(k);
    tones.set(key, '#' + [n >> 16, n >> 8 & 255, n & 255].map((v, i) => Math.round(v + (to[i] - v) * a).toString(16).padStart(2, '0')).join(''));
  }
  return tones.get(key);
}

// Melembutkan warna: `k` = seberapa jauh ditarik ke abu-abu hangat. Satu-satunya kenop kejenuhan seluruh seni.
const softs = new Map();
function soft(hex, k) {
  const key = hex + k;
  if (!softs.has(key)) {
    const n = parseInt(hex.slice(1, 7), 16), c = [n >> 16, n >> 8 & 255, n & 255], l = c[0] * .3 + c[1] * .59 + c[2] * .11;
    softs.set(key, '#' + c.map((v, i) => Math.round(Math.min(255, (v + (l * [1.02, 1, .97][i] - v) * k) * .97)).toString(16).padStart(2, '0')).join('') + hex.slice(7));
  }
  return softs.get(key);
}
const SOFT_SPRITE = .24, SOFT_FLOOR = .46;

// ---------- Kuas sprite ----------

// `draw` mengisi petak-petak; garis tepi gelap ditambahkan otomatis di sekeliling siluet.
function sprite(w, h, draw, rim = INK) {
  const cells = new Array(w * h).fill(null);
  const p = {
    set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) cells[y * w + x] = c; },
    rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) p.set(x + i, y + j, c); },
    block(x, y, rw, rh, c) { p.rect(x, y, rw, rh, c); p.rect(x, y, rw, 1, shade(c, .35)); p.rect(x, y + rh - 1, rw, 1, shade(c, -.3)); p.rect(x + rw - 1, y + 1, 1, rh - 1, shade(c, -.18)); },
    oval(cx, cy, rx, ry, c, k = .24, only) {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const nx = (x - cx) / rx, ny = (y - cy) / ry, light = nx * .6 + ny;
        if (nx * nx + ny * ny <= 1 && (!only || only(x, y))) p.set(x, y, !k ? c : light < -.66 ? shade(c, k) : light > .55 ? shade(c, -k) : c);
      }
    },
    line(x1, y1, x2, y2, c, t = 1) {
      const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
      for (let i = 0; i <= n; i++) p.rect(Math.round(x1 + (x2 - x1) * i / n - (t - 1) / 2), Math.round(y1 + (y2 - y1) * i / n - (t - 1) / 2), t, t, c);
    },
    both(f) { f(x => x, 1); f(x => w - 1 - x, -1); }, // kiri lalu cerminan kanan
  };
  draw(p);
  cells.forEach((v, i) => { if (v && v !== INK) cells[i] = soft(v, SOFT_SPRITE); });
  const filled = (x, y) => x >= 0 && y >= 0 && x < w && y < h && cells[y * w + x];
  const edge = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
    if (!filled(x, y) && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))) edge.push(y * w + x);
  if (rim) for (const i of edge) cells[i] = rim;
  const paint = color => {
    const c = newCanvas(w, h), q = c.getContext('2d');
    cells.forEach((v, i) => { if (v) { q.fillStyle = color || v; q.fillRect(i % w, i / w | 0, 1, 1); } });
    return c;
  };
  const tints = {};
  return { w, h, cells, image: paint(), tint: color => tints[color] = tints[color] || paint(color) };
}
const cache = new Map();
function cached(key, make) { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); }

// ---------- Font 5x7 ----------

// Lima kolom per huruf, bit terendah di atas, mulai dari spasi (ASCII 32).
const FONT_HEX = '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 '
  + '3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E '
  + '7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43 '
  + '007F414141 0204081020 004141417F 0402010204 4040404040 0003070800 2054547840 7F28444438 3844444428 384444287F 3854545418 00087E0902 18A4A49C78 7F08040478 00447D4000 2040403D00 7F10284400 00417F4000 7C04780478 7C08040478 3844444438 FC18242418 18242418FC 7C08040408 4854545424 04043F4424 3C4040207C 1C2040201C 3C4030403C 4428102844 4C9090907C 4464544C44';
const GLYPHS = FONT_HEX.split(' ').map((hex, i) => {
  const cols = hex.match(/../g).map(v => parseInt(v, 16));
  if (!i) return [0, 0, 0];
  while (!cols[0]) cols.shift(); while (!cols[cols.length - 1]) cols.pop();
  return cols;
});
const glyph = ch => GLYPHS[ch.charCodeAt(0) - 32] || GLYPHS[31];
const textWidth = s => [...s].reduce((n, ch) => n + glyph(ch).length + 1, -1);
function textImage(s, color, scale, rim) {
  const w = textWidth(s) * scale + 2, h = 8 * scale + 2, c = newCanvas(w, h), q = c.getContext('2d');
  const stamp = (dx, dy) => { let x = 0; for (const ch of s) { glyph(ch).forEach((col, i) => { for (let y = 0; y < 8; y++) if (col >> y & 1) q.fillRect((x + i) * scale + 1 + dx, y * scale + 1 + dy, scale, scale); }); x += glyph(ch).length + 1; } };
  if (rim) { q.fillStyle = rim; for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) stamp(dx, dy); }
  q.fillStyle = color; stamp(0, 0);
  return c;
}

// ---------- Tokoh ----------

// Badan chibi 32x34 dilihat agak dari atas. Titik tengah hitbox ada di (15.5, 18).
function chibi(p, f, o) {
  const b = f, skin = o.skin, sleeve = o.sleeve || o.top;
  p.rect(11, 24 - f, 4, 4, o.legs); p.rect(17, 24, 4, 4, o.legs); p.rect(10, 28 - f, 5, 2, o.shoes || '#f1efe6'); p.rect(17, 28, 5, 2, o.shoes || '#f1efe6');
  p.oval(15.5, 21 + b, 6.6, 5, o.top);
  p.both(m => { p.oval(m(8.3), 20.5 + b, 2.2, 3.2, sleeve); p.oval(m(8), 24 + b, 1.7, 1.7, skin, 0); });
  p.oval(15.5, 12 + b, 8.4, 7.8, skin, .16);
  if (o.back) { p.oval(15.5, 11.6 + b, 8.9, 8, o.hair, .24, (x, y) => y < 18 + b); p.both(m => p.rect(m(7), 13 + b, 1, 3, skin)); return; }
  p.oval(15.5, 11.4 + b, 8.9, 8, o.hair, .24, (x, y) => y < 9 + b || Math.abs(x - 15.5) > 6.8 && y < 14 + b);
  if (o.noface) return;
  p.rect(11, 13 + b, 2, 3, INK); p.rect(19, 13 + b, 2, 3, INK); p.set(11, 13 + b, '#ffffff'); p.set(19, 13 + b, '#ffffff');
  if (o.angry) { p.line(10, 10 + b, 13, 12 + b, INK); p.line(21, 10 + b, 18, 12 + b, INK); }
}
// `pose`: '' biasa, 'ayun' ancang-ancang, 'tendang', 'angkat' bola di atas kepala, 'raket' tanpa raket (raketnya digambar terpisah).
const HEROES = {
  sueb(p, f, back, pose) { // mahkota, jubah, dan mulut yang selalu terbuka
    if (!back) p.both(m => p.rect(Math.min(m(6), m(9)), 18 + f, 4, 10, '#7a3fa8'));
    chibi(p, f, { skin: '#b87a50', hair: '#2a1a1c', top: '#e0382f', legs: '#f4f4f8', shoes: '#f0c040', back });
    for (const [x, y] of [[8, 7], [11, 4], [15, 3], [19, 4], [23, 7]]) p.oval(x, y + f, 2.6, 2.4, '#2a1a1c', .3);
    for (const x of [10, 15, 20]) p.rect(x, f, 2, 3, '#ffd23a'); p.rect(10, 2 + f, 12, 3, '#ffd23a'); p.rect(15, 3 + f, 2, 1, '#e0382f'); p.rect(11, 4 + f, 10, 1, '#c9952a');
    if (back) { p.block(9, 17 + f, 14, 11, '#7a3fa8'); p.rect(9, 27 + f, 14, 1, '#ffd23a'); p.rect(12, 16 + f, 8, 2, '#ffd23a'); p.rect(12, 21 + f, 2, 5, '#ffd23a'); p.rect(16, 21 + f, 4, 5, '#ffd23a'); p.rect(17, 22 + f, 2, 3, '#7a3fa8'); }
    else { p.line(10, 11 + f, 13, 9 + f, INK); p.line(21, 11 + f, 18, 9 + f, INK); p.rect(13, 16 + f, 6, 3, '#7a1f24'); p.rect(13, 16 + f, 6, 1, '#ffffff'); p.rect(12, 21 + f, 1, 4, '#ffd23a'); p.rect(19, 21 + f, 1, 4, '#ffd23a'); p.rect(7, 20 + f, 3, 2, '#ffd23a'); }
    if (pose === 'ayun') { p.line(19, 27, 24, 31, '#b87a50', 4); p.rect(23, 30, 6, 3, '#f0c040'); }
    if (pose === 'tendang') { p.line(19, 25, 25, 18, '#b87a50', 4); p.rect(23, 12, 4, 6, '#f0c040'); p.line(28, 12, 30, 8, '#f1efe6'); p.line(21, 10, 22, 6, '#f1efe6'); }
  },
  yono(p, f, back, pose) { // rambut perak, kumis, kaus polo
    if (pose !== 'raket') { p.line(26, 26, 27, 15, '#8a5a34', 2); p.oval(27, 9, 4.4, 5.6, '#c9463c', 0); p.oval(27, 9, 2.8, 4, '#e8e4d0', 0); for (const y of [6, 9, 12]) p.rect(25, y, 5, 1, '#b9b39a'); p.rect(27, 5, 1, 8, '#b9b39a'); }
    chibi(p, f, { skin: '#d9a273', hair: '#d3d6de', top: '#f4f4f0', sleeve: '#f4f4f0', legs: '#f4f4f0', shoes: '#4f9a6c', back });
    p.oval(15.5, 11.5 + f, 8.9, 8, '#3f8a5f', .2, (x, y) => y === 8 + f || y === 9 + f);
    p.rect(11, 25, 4, 3, '#d9a273'); p.rect(17, 25, 4, 3, '#d9a273'); p.rect(11, 27, 4, 1, '#f4f4f0'); p.rect(17, 27, 4, 1, '#f4f4f0');
    p.rect(13, 17 + f, 6, 1, '#3f8a5f'); if (back) { p.rect(12, 20 + f, 7, 1, '#3f8a5f'); p.rect(12, 22 + f, 5, 1, '#3f8a5f'); }
    else { p.rect(11, 16 + f, 10, 2, '#c3c6cf'); p.rect(12, 18 + f, 2, 1, '#c3c6cf'); p.rect(18, 18 + f, 2, 1, '#c3c6cf'); p.rect(10, 12 + f, 4, 1, INK); p.rect(18, 12 + f, 4, 1, INK); p.rect(14, 13 + f, 4, 1, INK); p.rect(9, 10 + f, 5, 1, '#e8eaf0'); p.rect(18, 10 + f, 5, 1, '#e8eaf0'); p.rect(18, 21 + f, 2, 1, '#3f8a5f'); }
    p.rect(22, 23 + f, 3, 2, '#3f8a5f');
  },
  tikno(p, f, back, pose) { // kacamata hitam di malam hari, rantai emas, dagu terangkat
    const skin = '#9c6638';
    chibi(p, f, { skin, hair: '#1f1a20', top: '#2b2d3c', sleeve: skin, legs: '#2b2d3c', shoes: '#e8c04a', back });
    p.rect(8, 2 + f, 16, 5, '#2c252e'); p.rect(9, 1 + f, 14, 1, '#463c49'); for (const [x, y] of [[10, 3], [14, 4], [18, 3], [21, 5], [12, 5]]) p.rect(x, y + f, 2, 1, '#463c49'); p.oval(15.5, 11.5 + f, 8.9, 8, '#e8c04a', .12, (x, y) => y === 9 + f || y === 10 + f);
    p.rect(11, 26, 4, 2, '#f4f4f8'); p.rect(17, 26, 4, 2, '#f4f4f8');
    if (back) { p.rect(13, 18 + f, 6, 1, '#e8c04a'); p.rect(13, 20 + f, 1, 5, '#e8c04a'); p.rect(15, 20 + f, 4, 1, '#e8c04a'); p.rect(18, 20 + f, 1, 5, '#e8c04a'); p.rect(15, 22 + f, 4, 1, '#e8c04a'); p.rect(15, 24 + f, 4, 1, '#e8c04a'); }
    else { p.rect(9, 12 + f, 6, 4, INK); p.rect(17, 12 + f, 6, 4, INK); p.rect(14, 12 + f, 4, 1, INK); p.line(10, 14 + f, 12, 12 + f, '#8fb4d0'); p.line(18, 14 + f, 20, 12 + f, '#8fb4d0'); p.rect(15, 18 + f, 4, 1, '#5a2a1c'); p.set(19, 17 + f, '#5a2a1c'); p.line(12, 20 + f, 15, 23 + f, '#e8c04a'); p.line(19, 20 + f, 16, 23 + f, '#e8c04a'); p.rect(14, 23 + f, 3, 2, '#ffe68a'); }
    if (pose === 'angkat') p.both(m => { p.line(m(8), 20, m(8), 5, skin, 3); p.oval(m(9), 3, 2, 2, '#ad7546', 0); });
  },
};
const heroSprite = (cls, f, back, pose = '') => cached(`hero-${cls}-${f}-${back}-${pose}`, () => sprite(32, 34, p => HEROES[cls](p, f, back, pose)));

// Tokoh di ruangan tenang dan dialog.
const NPCS = {
  gina(p) { chibi(p, 0, { skin: '#f0c8a0', hair: '#8a4a30', top: '#c8518a', legs: '#f0c8a0', shoes: '#c8518a' }); p.oval(7, 14, 2.6, 5, '#8a4a30'); p.oval(24, 14, 2.6, 5, '#8a4a30'); p.rect(9, 6, 5, 3, '#2a2430'); p.rect(17, 6, 5, 3, '#2a2430'); p.rect(14, 6, 3, 1, '#2a2430'); p.rect(14, 17, 4, 2, '#d0304a'); for (const x of [12, 14, 16, 18]) p.rect(x, 19 + (x > 12 && x < 18 ? 1 : 0), 1, 1, '#ffffff'); for (const [x, y, c] of [[22, 18, '#8d97b5'], [25, 17, '#9a78c2'], [28, 18, '#f0c050']]) p.block(x, y, 4, 7, c); },
  deni(p) { chibi(p, 0, { skin: '#b87a50', hair: '#3f7f6a', top: '#3f8f74', legs: '#2c3a48', shoes: '#f1efe6' }); p.oval(15.5, 10, 10.5, 2, '#2f6656', .2); p.rect(15, 20, 2, 3, '#f0c050'); p.line(12, 17, 15, 20, '#f1efe6'); p.line(19, 17, 16, 20, '#f1efe6'); p.rect(13, 17, 6, 1, '#4a2a1c'); p.block(2, 18, 7, 9, '#b98a55'); p.rect(3, 20, 5, 6, '#f1ead8'); },
  anak(p) { p.rect(12, 25, 3, 4, '#d49a6a'); p.rect(17, 25, 3, 4, '#d49a6a'); p.oval(15.5, 22, 5, 4.4, '#6fa866'); p.oval(15.5, 15, 6.6, 6, '#d49a6a', .16); p.oval(15.5, 13, 7, 4.6, '#2a1c1a'); p.rect(12, 16, 2, 2, INK); p.rect(17, 16, 2, 2, INK); p.rect(14, 19, 3, 1, '#8a3a2a'); },
  tari(p) { chibi(p, 0, { skin: '#d49a6a', hair: '#3a2430', top: '#c25a7a', legs: '#5a4470', shoes: '#8a5a34' }); p.oval(15.5, 3, 4, 3, '#3a2430'); p.rect(11, 18, 10, 8, '#f1efe6'); p.rect(13, 21, 6, 3, '#cf5a45'); p.rect(14, 17, 4, 1, '#8a3a2a'); },
  ujang(p) { p.block(4, 14, 8, 12, '#c99a5f'); p.rect(4, 19, 8, 1, '#8a5a34'); chibi(p, 0, { skin: '#c98a5e', hair: '#ef7f35', top: '#ef7f35', legs: '#33364f', shoes: '#23233b' }); p.rect(8, 9, 16, 2, '#2e3242'); p.rect(14, 17, 4, 1, '#8a3a2a'); p.rect(13, 20, 6, 2, '#f1efe6'); },
  broto(p) { chibi(p, 0, { skin: '#e6b48a', hair: '#8a6f9e', top: '#6fa6b5', legs: '#6fa6b5', shoes: '#cf5a45' }); for (const [x, y] of [[9, 5], [13, 3], [18, 3], [22, 5]]) p.oval(x, y, 2, 1.6, '#f0a0b5'); for (const [x, y] of [[12, 20], [17, 22], [14, 25], [20, 19]]) p.rect(x, y, 1, 1, '#f1efe6'); p.line(25, 24, 28, 18, '#f0c050', 2); p.rect(14, 17, 4, 1, '#8a3a2a'); },
  bram(p) { p.block(23, 21, 8, 7, '#7a5238'); p.rect(26, 19, 2, 2, '#7a5238'); chibi(p, 0, { skin: '#d9a87a', hair: '#23232f', top: '#4a3f63', legs: '#33304a', shoes: '#16181d' }); p.rect(10, 13, 5, 3, '#16181d'); p.rect(17, 13, 5, 3, '#16181d'); p.rect(14, 13, 4, 1, '#16181d'); p.rect(15, 18, 2, 6, '#c9463c'); p.rect(13, 17, 6, 1, '#f1efe6'); p.set(17, 17, '#f0c050'); },
};
const npcSprite = who => cached('npc-' + who, () => sprite(32, 34, NPCS[who]));

const FOES = {
  geng(p, f) {
    p.line(24, 24 + f, 29, 8 + f, '#e0ac66', 3); p.rect(28, 6 + f, 3, 4, '#c98f4a');
    chibi(p, f, { skin: '#d49a6a', hair: '#7b4fd0', top: '#7b4fd0', legs: '#2e3358', angry: true });
    p.oval(15.5, 12 + f, 8.4, 7.8, '#e8412f', .2, (x, y) => y >= 17 + f); p.set(13, 18 + f, '#ffffff'); p.set(18, 18 + f, '#ffffff'); p.rect(14, 21 + f, 1, 4, '#f1efe6'); p.rect(17, 21 + f, 1, 3, '#f1efe6');
  },
  drone(p, f) {
    p.both(m => { p.line(m(12), 13, m(6), 9, '#8d97b5', 2); p.line(m(12), 20, m(6), 24, '#8d97b5', 2); });
    for (const [x, y] of [[5.5, 8], [25.5, 8], [5.5, 25], [25.5, 25]]) { p.oval(x, y, 5, 5, f ? '#7f8db8' : '#9db0dc', .2); f ? p.line(x - 4, y, x + 4, y, '#f4f6ff') : p.line(x, y - 4, x, y + 4, '#f4f6ff'); p.rect(x, y, 1, 1, INK); }
    p.oval(15.5, 16.5, 7.5, 7, '#4d5a8c', .3); p.oval(15.5, 18, 3.6, 3.4, INK, 0); p.oval(15.5, 18, 2.4, 2.2, f ? '#ff5a4a' : '#ff9a82', 0); p.set(14, 17, '#ffffff'); p.rect(12, 11, 8, 1, '#ffd23a');
  },
  bom(p, f, hot) {
    const c = hot && f ? '#f0482f' : '#4a4f78';
    p.rect(10, 27 - f, 5, 3, '#f0a03a'); p.rect(17, 27, 5, 3, '#f0a03a');
    p.oval(15.5, 17, 10.4, 10.2, c, .34); p.block(12, 5, 8, 3, '#a9b2c9'); p.line(16, 4, 21, 1, '#e0ac66', 2);
    p.rect(10, 12, 4, 4, '#ffffff'); p.rect(18, 12, 4, 4, '#ffffff'); p.rect(12, 13, 2, 3, INK); p.rect(18, 13, 2, 3, INK); p.line(9, 10, 13, 12, INK); p.line(22, 10, 18, 12, INK);
    p.rect(11, 18, 10, 9, INK);
  },
  tameng(p, f) {
    chibi(p, f, { skin: '#d49a6a', hair: '#34508f', top: '#41629f', legs: '#26325c', shoes: '#23233b', noface: true });
    p.rect(8, 10 + f, 16, 6, '#8fe6f7'); p.rect(8, 10 + f, 16, 1, '#e6fcff'); p.line(11, 15 + f, 14, 11 + f, '#e6fcff', 2); p.rect(11, 13 + f, 2, 2, INK); p.rect(19, 13 + f, 2, 2, INK); p.rect(13, 5 + f, 6, 2, '#ffd23a');
    p.block(3, 20 + f, 26, 10, '#9fdff2'); p.rect(5, 22 + f, 22, 6, '#c9f2fb'); p.rect(5, 24 + f, 22, 2, '#34508f'); p.line(7, 28 + f, 12, 21 + f, '#ffffff', 2);
  },
  robot(p, f) {
    p.both(m => { p.block(Math.min(m(7), m(13)), 25, 7, 5, '#4a4f68'); for (let i = 0; i < 3; i++) p.set(m(8 + i * 2), 27 + f, '#a9b2c9'); });
    p.block(8, 14, 16, 12, '#f0813a'); p.rect(10, 22, 12, 2, INK); for (let i = 0; i < 4; i++) p.rect(10 + i * 3, 22, 2, 2, '#ffd23a'); p.rect(13, 16, 6, 4, INK); p.rect(14, 17, 4, 2, f ? '#ffe68a' : '#ff9a3d');
    p.both(m => { p.oval(m(5), 16, 4, 4, '#c5cde0'); p.oval(m(4.5), 23 + f, 3.6, 3.4, '#8d97b5'); p.set(m(5), 15, '#ffffff'); });
    p.block(9, 4, 14, 10, '#c5cde0'); p.rect(10, 7, 12, 4, INK); p.rect(12, 8, 3, 2, '#5ff0ff'); p.rect(17, 8, 3, 2, '#5ff0ff'); p.rect(15, 1, 2, 3, '#8d97b5'); p.rect(15, 0, 2, 1, f ? '#ff5a4a' : '#ffd23a');
  },
  teknisi(p, f) {
    p.line(25, 25 + f, 28, 13 + f, '#c5cde0', 2); p.rect(26, 10 + f, 2, 3, '#c5cde0'); p.rect(30, 10 + f, 1, 3, '#c5cde0'); p.rect(27, 13 + f, 4, 1, '#c5cde0');
    chibi(p, f, { skin: '#d49a6a', hair: '#ffc531', top: '#35b36b', sleeve: '#f1efe6', legs: '#287a4c', shoes: '#7a5234', noface: true });
    p.rect(7, 9 + f, 18, 2, '#e09a1a'); p.both(m => { p.rect(Math.min(m(10), m(14)), 12 + f, 5, 5, INK); p.rect(Math.min(m(11), m(13)), 13 + f, 3, 3, '#8ff0ff'); }); p.rect(14, 17 + f, 4, 1, '#8a4a2a');
    p.rect(15, 20 + f, 2, 5, '#ffffff'); p.rect(13, 21 + f, 6, 2, '#ffffff'); p.line(5, 14, 5, 22, '#8d97b5'); p.rect(4, 11, 3, 3, f ? '#9be564' : '#4f8a3a');
  },
  ninja(p, f) {
    p.line(4, 5, 13, 17, '#dfe6f5', 2); p.line(3, 3, 5, 6, '#e8412f', 2);
    p.line(22, 19 + f, 30, f ? 16 : 20, '#2fe3f2', 3);
    chibi(p, f, { skin: '#e8b88a', hair: '#34305e', top: '#3d3870', legs: '#2a2650', shoes: '#2a2650', noface: true });
    p.oval(15.5, 12 + f, 8.4, 7.8, '#34305e', .2, (x, y) => y >= 16 + f || y < 11 + f); p.rect(11, 12 + f, 3, 3, '#2fe3f2'); p.rect(18, 12 + f, 3, 3, '#2fe3f2'); p.set(12, 13 + f, '#ffffff'); p.set(19, 13 + f, '#ffffff');
    p.rect(9, 8 + f, 14, 2, '#2fe3f2'); p.rect(14, 8 + f, 4, 2, '#dfe6f5'); p.rect(10, 18 + f, 12, 2, '#2fe3f2');
  },
  celengan(p, f) {
    p.rect(11, 27, 3, 3, '#e8a23a'); p.rect(18, 27, 3, 3, '#e8a23a'); p.oval(15.5, 18 + f, 10.4, 9.4, '#d95a48', .32); p.oval(15.5, 7 + f, 4, 3, '#e8a23a'); p.oval(5, 17 + f, 2.4, 4.4, '#b8443a'); p.oval(26, 17 + f, 2.4, 4.4, '#b8443a');
    p.rect(12, 9 + f, 7, 1, INK); p.rect(11, 14 + f, 2, 3, INK); p.rect(19, 14 + f, 2, 3, INK); p.set(11, 14 + f, '#ffffff'); p.set(19, 14 + f, '#ffffff'); p.rect(14, 17 + f, 4, 3, '#f0b040'); p.oval(15.5, 23 + f, 3, 2.4, '#f0c050', .2);
  },
  kardus(p, f) {
    p.rect(10, 27 - f, 5, 3, '#6e4a2c'); p.rect(17, 27, 5, 3, '#6e4a2c'); p.both(m => { p.line(m(6), 16 + f, m(3), 23 + f, '#a9b2c9', 3); p.oval(m(3), 24 + f, 2, 2, '#f0813a'); });
    p.block(6, 7 + f, 20, 20, '#c99a5f'); p.rect(14, 7 + f, 4, 20, '#e3c48f'); p.line(6, 7 + f, 2, 4 + f, '#b5854c', 2); p.line(25, 7 + f, 29, 4 + f, '#b5854c', 2);
    p.rect(9, 12 + f, 5, 5, INK); p.rect(18, 12 + f, 5, 5, INK); p.rect(11, 14 + f, 2, 2, '#ffd23a'); p.rect(19, 14 + f, 2, 2, '#ffd23a'); p.rect(11, 21 + f, 10, 2, INK); for (const x of [12, 15, 18]) p.rect(x, 21 + f, 1, 2, '#c99a5f');
  },
  mini(p, f) {
    p.rect(11, 24 - f, 3, 3, '#6e4a2c'); p.rect(18, 24, 3, 3, '#6e4a2c'); p.block(9, 12 + f, 14, 12, '#d3a66b'); p.rect(14, 12 + f, 4, 12, '#e8cc9a'); p.rect(11, 16 + f, 3, 3, INK); p.rect(18, 16 + f, 3, 3, INK); p.set(12, 17 + f, '#ff5a4a'); p.set(19, 17 + f, '#ff5a4a'); p.line(16, 11 + f, 18, 8 + f, '#a9b2c9'); p.set(18, 7 + f, '#ff5a4a');
  },
  pemadam(p, f) {
    p.block(24, 15 + f, 6, 13, '#e8412f'); p.rect(25, 12 + f, 4, 3, INK); p.line(24, 14 + f, 20, 18 + f, INK, 2);
    chibi(p, f, { skin: '#d49a6a', hair: '#d93a2f', top: '#33364f', sleeve: '#33364f', legs: '#23233b', shoes: '#ffd23a', angry: true });
    p.oval(15.5, 9 + f, 11, 2.4, '#b02c2a', .2); p.rect(14, 2 + f, 4, 7, '#ffd23a'); p.rect(10, 20 + f, 12, 2, '#e8ff6a'); p.rect(8, 23 + f, 3, 1, '#e8ff6a'); p.rect(20, 23 + f, 3, 1, '#e8ff6a');
  },
  magnet(p, f) {
    p.both(m => p.block(Math.min(m(8), m(13)), 25, 6, 5, '#4a4f68')); p.block(8, 15, 16, 11, '#8d97b5'); p.rect(11, 18, 10, 5, INK); p.rect(13, 19, 2, 3, f ? '#5ff0ff' : '#2fa5c0'); p.rect(17, 19, 2, 3, f ? '#5ff0ff' : '#2fa5c0');
    p.both(m => { p.block(Math.min(m(4), m(9)), 3, 6, 10, '#e8412f'); p.rect(Math.min(m(4), m(9)), 1, 6, 4, '#f4f6ff'); p.oval(m(5), 19, 3, 3, '#c5cde0'); p.oval(m(4), 24 + f, 2.6, 2.6, '#8d97b5'); }); p.block(4, 11, 24, 5, '#e8412f');
    if (f) { p.set(12, 3, '#ffe14a'); p.set(13, 5, '#ffe14a'); p.set(18, 4, '#ffe14a'); p.set(19, 2, '#ffe14a'); }
  },
  dj(p, f) {
    chibi(p, f, { skin: '#b87a50', hair: '#ff6fae', top: '#33364f', sleeve: '#5f4fb0', legs: '#23233b', noface: true });
    p.rect(10, 12 + f, 12, 4, INK); p.rect(11, 13 + f, 3, 1, '#5ff0ff'); p.rect(17, 13 + f, 4, 1, '#ff6fae'); p.rect(14, 17 + f, 4, 1, '#ffffff');
    p.both(m => { p.oval(m(6.5), 12 + f, 2.6, 3.8, '#ffd23a'); }); p.line(7, 7 + f, 11, 3 + f, '#ffd23a', 2); p.line(24, 7 + f, 20, 3 + f, '#ffd23a', 2); p.rect(11, 2 + f, 10, 2, '#ffd23a');
    p.block(2, 22, 28, 8, '#4a4f78'); p.both(m => { p.oval(m(8), 25.5, 4, 2.6, INK, 0); p.rect(m(8) - (f ? 1 : 0), 25, 2, 1, '#c5cde0'); }); p.rect(14, 24, 1, 4, '#5ff0ff'); p.rect(17, f ? 25 : 24, 1, 3, '#ff6fae');
  },
  sniper(p, f) {
    p.oval(15.5, 23 + f, 9, 6, '#4f6b4a', .3);
    chibi(p, f, { skin: '#d49a6a', hair: '#5f7f57', top: '#4f6b4a', legs: '#33402f', shoes: '#33402f', noface: true });
    p.oval(15.5, 12 + f, 8.4, 7.8, '#3c5238', .2, (x, y) => y >= 16 + f); p.rect(9, 12 + f, 14, 4, INK); p.oval(19, 13.5 + f, 2.6, 2.6, '#ff5a4a', .3); p.rect(11, 13 + f, 3, 2, '#8fb08a');
    p.line(6, 30, 6, 8, '#565b78', 3); p.rect(5, 4, 2, 5, '#8d97b5'); p.rect(8, 16, 2, 5, INK); p.rect(4, 23, 5, 6, '#8a5a34');
  },
  manekin(p, f) { // boneka toko tanpa wajah, masih berlabel harga
    p.rect(14, 24, 4, 5, '#8d97ab'); p.oval(15.5, 29, 6, 1.8, '#8d97ab', .2);
    p.oval(15.5, 21, 6, 5.4, '#c8518a', .2); p.rect(10, 24, 12, 3, '#a83f74'); p.line(8, 18, 5, 24 - f * 2, '#ecdfd0', 3); p.line(23, 18, 27, 13 + f * 2, '#ecdfd0', 3);
    p.rect(14, 15, 4, 3, '#cfc0b0'); p.oval(15.5, 9, 6.4, 7, '#ecdfd0', .2); p.line(15, 4, 15, 14, '#cfc0b0'); p.line(10, 9, 21, 9, '#cfc0b0');
    p.block(20, 18 + f, 7, 5, '#ffd23a'); p.rect(22, 20 + f, 3, 1, '#c9463c');
  },
  satpam(p, f) {
    chibi(p, f, { skin: '#b87a50', hair: '#26304f', top: '#e8e6de', sleeve: '#e8e6de', legs: '#26304f', shoes: '#16181d', angry: true });
    p.oval(15.5, 6 + f, 9.6, 4, '#26304f', .25); p.rect(8, 8 + f, 16, 2, '#16181d'); p.rect(14, 4 + f, 4, 3, '#ffd23a'); p.rect(12, 17 + f, 7, 1, '#2a1c1a');
    p.rect(15, 20 + f, 2, 6, '#26304f'); p.rect(10, 21 + f, 3, 2, '#ffd23a'); p.rect(9, 25 + f, 13, 1, '#16181d');
    p.block(24, 12 + f, 5, 9, '#3a3f50'); p.line(28, 12 + f, 28, 7 + f, '#8d97ab'); p.rect(25, 14 + f, 3, 2, f ? '#9be564' : '#ff5a4a'); p.line(4, 26, 6, 16, '#4a3428', 2);
  },
  tikus(p, f) {
    p.line(24, 23, 30, 19 - f * 2, '#d99a9a', 2); p.oval(16, 20, 8.6, 6.6, '#7d7688', .28); p.oval(11, 16 + f, 6, 5, '#8a8296', .24);
    for (const x of [8, 15]) { p.oval(x, 11 + f, 3, 3, '#8a8296'); p.oval(x, 11 + f, 1.4, 1.4, '#e8a8a8', 0); }
    p.rect(8, 15 + f, 2, 2, '#ff5a4a'); p.rect(13, 15 + f, 2, 2, '#ff5a4a'); p.rect(10, 18 + f, 3, 2, '#e8a8a8'); p.rect(11, 20 + f, 2, 2, '#ffffff'); p.rect(11 - f, 26, 3, 2, '#d99a9a'); p.rect(19 + f, 26, 3, 2, '#d99a9a');
  },
  belut(p, f) { // badan melingkar, kepala di atas
    p.oval(15.5, 22, 11, 6.6, '#3f7f8f', .28); p.oval(15.5, 21, 5, 2.6, '#244b58', 0); p.line(7, 19, 12, 10 + f, '#3f7f8f', 6); p.oval(15.5, 10 + f, 7, 6, '#4a93a4', .24);
    p.rect(11, 8 + f, 3, 3, '#f5edd0'); p.rect(18, 8 + f, 3, 3, '#f5edd0'); p.set(12, 9 + f, INK); p.set(19, 9 + f, INK); p.rect(11, 13 + f, 9, 1, INK); p.set(12, 14 + f, '#ffffff'); p.set(18, 14 + f, '#ffffff');
    for (const [x, y] of f ? [[6, 22], [14, 26], [23, 23]] : [[8, 25], [17, 27], [25, 20]]) { p.rect(x, y, 2, 2, '#ffe14a'); p.set(x + 2, y - 1, '#ffe14a'); } p.line(26, 12, 28, 7 + f, '#ffe14a'); p.line(4, 10 + f, 3, 5, '#ffe14a');
  },
  kepiting(p, f) {
    for (const y of [20, 23, 26]) p.both(m => p.line(m(9), y, m(4), y + 3 - (y === 23 ? f : 0), '#a83a2c', 2));
    p.both(m => { p.line(m(8), 17, m(4), 12 - f, '#c94a36', 3); p.oval(m(4), 8 - f, 3.8, 4.4, '#e0583f', .28); p.rect(m(4), 3 - f, 1, 4, INK); });
    p.oval(15.5, 20, 9.6, 7.4, '#d9503a', .3); p.both(m => { p.rect(m(12), 9 + f, 1, 5, '#a83a2c'); p.oval(m(12), 8 + f, 2, 2, '#ffffff', 0); p.set(m(12), 8 + f, INK); }); p.rect(12, 21, 8, 2, INK); for (const x of [13, 15, 17]) p.set(x, 21, '#ffffff'); p.rect(11, 16, 3, 1, '#f5a08a');
  },
  camar(p, f) {
    p.both(m => { p.line(m(9), 17, m(2), f ? 10 : 20, '#b9c2d0', 4); p.line(m(4), f ? 11 : 20, m(1), f ? 8 : 23, '#4a5068', 2); });
    p.rect(13, 26, 1, 4, '#e8a23a'); p.rect(18, 26, 1, 4, '#e8a23a'); p.oval(15.5, 19, 7, 7.6, '#f4f4f0', .18); p.oval(15.5, 10, 6, 5.6, '#f4f4f0', .14);
    p.rect(11, 9, 2, 3, INK); p.rect(19, 9, 2, 3, INK); p.line(10, 7, 13, 8, INK); p.line(21, 7, 18, 8, INK); p.block(13, 12, 6, 4, '#f0a03a'); p.rect(13, 14, 6, 1, INK); p.rect(9, 20, 13, 2, '#34508f'); p.rect(9, 23, 13, 1, '#34508f');
  },
  // Bos 72x64, titik tengah (35.5, 36).
  ratu(p, f) { // manekin bermahkota emas, gaun obral, dua kantong belanja
    for (let i = 0; i < 22; i++) p.rect(26 - i * .62, 38 + i, 19 + i * 1.24, 1, i % 6 < 3 ? '#e0447c' : '#f07aa4'); p.rect(13, 59, 46, 2, '#ffd23a');
    p.both(m => { p.line(m(26), 34, m(14), 41 + f, '#ecdfd0', 4); p.line(m(14), 41 + f, m(11), 46 + f, '#ecdfd0', 3); });
    for (const [x, c] of [[4, '#f1ead8'], [54, '#7fd0d8']]) { p.rect(x + 3, 43 + f, 1, 4, '#8a5a34'); p.rect(x + 10, 43 + f, 1, 4, '#8a5a34'); p.block(x, 46 + f, 14, 13, c); p.line(x + 4, 55 + f, x + 10, 49 + f, '#c9463c', 2); }
    p.rect(33, 28, 6, 4, '#cfc0b0'); p.oval(35.5, 37, 11, 8, '#e0447c', .24); p.oval(35.5, 33, 8, 2.4, '#ffd23a', .2);
    p.oval(35.5, 18 + f, 16, 12, '#ffd9a0', .24); p.oval(35.5, 20 + f, 10.4, 10, '#ecdfd0', .16, (x, y) => y > 13 + f);
    p.both(m => { p.oval(m(30.5), 20 + f, 4, 3.4, INK, 0); p.line(m(28), 21 + f, m(31), 18 + f, '#ff9cc4'); }); p.rect(34, 19 + f, 4, 1, INK); p.rect(32, 26 + f, 8, 2, '#d0304a'); p.rect(33, 26 + f, 6, 1, '#ffffff');
    p.rect(24, 8 + f, 24, 4, '#ffd23a'); for (const [x, h] of [[24, 4], [30, 6], [35, 7], [40, 6], [45, 4]]) { p.rect(x, 8 + f - h, 3, h, '#ffd23a'); p.set(x + 1, 8 + f - h, '#e0447c'); } p.block(50, 5 + f, 12, 8, '#e8412f'); p.line(53, 11 + f, 59, 6 + f, '#ffffff'); p.set(53, 7 + f, '#ffffff'); p.set(59, 10 + f, '#ffffff');
  },
  buaya(p, f) { // moncong menghadap pemain
    p.line(52, 20, 66, 10 + f * 2, '#4f8a56', 7); p.line(64, 12 + f * 2, 69, 5 + f * 2, '#4f8a56', 4); p.oval(35.5, 24, 24, 15, '#5a9a60', .28); for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) p.block(20 + i * 7 + k * 3, 11 + k * 7, 4, 4, '#3f7548');
    p.both(m => { p.line(m(15), 28, m(6), 36, '#4f8a56', 6); p.oval(m(5), 38, 4, 3, '#5a9a60'); for (const d of [-3, 0, 3]) p.set(m(5 + d), 41, '#f5edd0'); });
    p.oval(35.5, 35, 19, 12, '#66a96a', .26); p.both(m => { p.oval(m(24), 24, 6, 6, '#66a96a', .24); p.oval(m(24), 24, 3.8, 3.8, '#ffe14a', 0); p.rect(m(24), 21, 1, 7, INK); p.line(m(19), 19, m(28), 21, '#3f7548', 2); });
    p.oval(35.5, 47, 14, 11, '#66a96a', .26); p.both(m => p.oval(m(31), 41, 2, 1.6, INK, 0)); p.oval(35.5, 53 + f, 13, 6, '#8a2f3a', 0, (x, y) => y > 50); p.oval(35.5, 57 + f, 11, 4, '#8fc08a', .2, (x, y) => y > 56 + f);
    for (let i = 0; i < 7; i++) { p.rect(24 + i * 3.6, 50, 2, 3, '#ffffff'); if (i % 2) p.rect(24 + i * 3.6, 55 + f, 2, 2, '#ffffff'); } p.block(26, 3, 20, 6, '#f0a03a'); p.rect(23, 8, 26, 2, '#d98525'); p.rect(34, 4, 4, 3, '#fff3b0');
  },
  kapten(p, f) { // pelaut berbadan peti kemas, satu tangan kait derek
    p.block(22, 54, 9, 8, '#3a3f50'); p.block(41, 54, 9, 8, '#3a3f50'); p.block(13, 32, 46, 24, '#c9553c'); for (let x = 16; x < 58; x += 4) p.rect(x, 34, 1, 20, '#97392a'); p.rect(13, 43, 46, 1, '#97392a'); p.block(28, 37, 16, 10, '#f1ead8'); p.rect(30, 40, 12, 1, '#34508f'); p.rect(30, 43, 8, 1, '#34508f');
    p.line(13, 36, 5, 44 + f, '#26304f', 6); p.line(5, 46 + f, 5, 51 + f, '#8d97ab', 2); p.line(5, 52 + f, 10, 55 + f, '#c5cde0', 2); p.line(10, 55 + f, 11, 50 + f, '#c5cde0', 2); p.line(58, 36, 65, 26 - f, '#26304f', 6); p.oval(66, 23 - f, 3.6, 3.6, '#d49a6a'); p.line(66, 20 - f, 66, 9 - f, '#8a5a34', 2); p.block(61, 4 - f, 10, 8, '#3f8f74');
    p.oval(35.5, 22 + f, 13, 11, '#d49a6a', .18); p.oval(35.5, 27 + f, 14, 9, '#f4f4f0', .2, (x, y) => y > 24 + f); p.rect(31, 27 + f, 9, 2, '#8a3a2a'); p.rect(28, 18 + f, 3, 4, INK); p.set(28, 18 + f, '#ffffff'); p.oval(42, 20 + f, 4, 3.4, INK, 0); p.line(32, 14 + f, 46, 19 + f, INK);
    p.oval(35.5, 8 + f, 16, 6.4, '#f4f4f0', .2); p.rect(21, 11 + f, 30, 3, '#26304f'); p.rect(19, 14 + f, 33, 1, INK); p.rect(34, 5 + f, 3, 6, '#ffd23a'); p.rect(32, 9 + f, 7, 1, '#ffd23a');
  },
  motor(p, f) {
    p.both(m => { p.block(Math.min(m(17), m(22)), 44, 6, 14, '#a9b2c9'); p.rect(Math.min(m(18), m(21)), 56, 4, 3, f ? '#ff9a3d' : '#ffd23a'); });
    p.oval(35.5, 52, 6, 10, '#33364f'); p.rect(34, 43, 4, 19, '#565b78'); for (let y = 44; y < 62; y += 3) p.rect(34, y + f, 4, 1, INK);
    p.oval(35.5, 32, 17, 10, '#33364f', .3); p.both(m => { p.oval(m(20), 29, 5, 5, '#33364f', .3); for (const x of [15, 18, 22]) p.rect(m(x), 23, 1, 3, '#dfe6f5'); p.line(m(18), 30, m(12), 39, '#33364f', 6); });
    p.line(9, 41, 62, 41, '#c5cde0', 3); p.both(m => { p.oval(m(11), 41, 4, 4, '#d49a6a'); p.line(m(12), 38, m(8), 32, '#c5cde0'); p.oval(m(7), 30, 3, 2.4, '#8fe6f7'); });
    p.oval(35.5, 45, 15, 9, '#e8343f', .3); p.oval(35.5, 45, 6, 5.4, '#fff3b0', .2); p.line(24, 41, 28, 49, '#ffd23a', 2); p.line(47, 41, 43, 49, '#ffd23a', 2);
    p.oval(35.5, 18, 12, 10.5, '#d49a6a', .18); p.oval(35.5, 22, 12, 8, '#5a3320', .2, (x, y) => y > 22 || Math.abs(x - 35.5) > 9); p.rect(31, 24, 10, 2, '#ffffff'); p.rect(35, 24, 1, 2, INK);
    for (let i = 0; i < 5; i++) p.rect(32 + (i % 2), 1 + i * 2, 7 - i % 2 * 2, 3, i % 2 ? '#ff87c2' : '#ff4fa3'); p.rect(33, 9, 6, 3, '#ff4fa3');
    p.both(m => { p.rect(Math.min(m(26), m(33)), 15, 8, 5, INK); p.rect(m(28), 16, 1, 2, '#8fe6f7'); }); p.rect(24, 15, 24, 1, INK);
  },
  juragan(p, f) {
    p.line(62, 30, 62, 60, '#8a5a34', 2); p.oval(62, 28, 3, 3, '#ffd23a');
    p.rect(24, 55, 9, 5, '#f4efe2'); p.rect(39, 55, 9, 5, '#f4efe2'); p.rect(22, 59, 11, 3, '#7a3b22'); p.rect(39, 59, 11, 3, '#7a3b22');
    p.oval(35.5, 45, 20, 13, '#f4efe2', .2); p.both(m => { p.oval(m(15), 43 + f, 6, 8, '#f4efe2', .2); p.oval(m(12), 51 + f, 4, 3.6, '#d49a6a'); p.rect(m(11), 50 + f, 2, 1, '#ffd23a'); });
    for (let i = 0; i < 12; i++) p.rect(30 + i / 2, 34 + i, 12 - i, 1, '#7a2f8f'); p.rect(34, 36, 4, 10, '#ffd23a'); p.oval(35.5, 37, 9, 5, '#ffd23a', .3, (x, y) => Math.abs(Math.hypot((x - 35.5) / 9, (y - 37) / 5) - .85) < .16 && y > 37);
    p.oval(35.5, 22 + f, 14, 12, '#d49a6a', .18); p.both(m => { p.oval(m(28.5), 22 + f, 5.4, 4, INK, 0); p.line(m(26), 24 + f, m(29), 20 + f, '#7f86ad'); }); p.rect(34, 21 + f, 4, 1, INK);
    p.oval(35.5, 29 + f, 7, 2.4, '#2a1c1a', .1); p.rect(33, 32 + f, 6, 1, '#8a3a2a'); p.rect(37, 32 + f, 1, 1, '#ffd23a');
    p.oval(35.5, 8 + f, 12, 8, '#f4efe2', .2); p.oval(35.5, 14 + f, 21, 4, '#f4efe2', .2); p.rect(24, 11 + f, 24, 3, '#e8343f');
  },
  ekskavator(p, f, hot) {
    const up = hot ? -8 - f * 2 : 0;
    p.both(m => { p.block(Math.min(m(8), m(27)), 49, 20, 12, '#3d4260'); for (let i = 0; i < 5; i++) p.oval(m(11 + i * 3.6 + f * .6), 56, 1.8, 1.8, '#8d97b5', 0); });
    p.both(m => { p.line(m(16), 32, m(8), 24 + up, '#d98e12', 6); p.line(m(8), 24 + up, m(6), 38 + up, '#d98e12', 5); p.oval(m(8), 24 + up, 3, 3, '#4a4f68'); });
    p.block(0, 38 + up, 13, 9, hot ? '#f0482f' : '#8d97b5'); for (let i = 0; i < 4; i++) p.rect(i * 3 + 1, 47 + up, 2, 3, '#dfe6f5');
    p.rect(59, 38 + up, 3, 10, '#8d97b5'); p.rect(67, 38 + up, 3, 10, '#8d97b5'); p.rect(60, 37 + up, 9, 3, hot ? '#f0482f' : '#8d97b5');
    p.block(15, 20, 42, 30, '#ffc531'); p.rect(15, 42, 42, 5, INK); for (let i = 0; i < 8; i++) for (let k = 0; k < 5; k++) p.set(17 + i * 5 + k * .6, 46 - k, '#ffd23a'), p.set(18 + i * 5 + k * .6, 46 - k, '#ffd23a');
    p.both(m => { p.block(Math.min(m(20), m(24)), 8, 5, 13, '#6a7090'); p.rect(Math.min(m(20), m(24)), 7, 5, 2, INK); p.rect(Math.min(m(16), m(19)), 22, 4, 3, '#fff3b0'); });
    p.block(22, 16, 28, 23, '#f0a81e'); p.rect(25, 20, 22, 14, INK); p.rect(26, 21, 20, 12, '#2b2f52'); p.rect(29, 24, 5, 4, hot ? '#ffe68a' : '#ff5a4a'); p.rect(38, 24, 5, 4, hot ? '#ffe68a' : '#ff5a4a'); p.line(28, 22, 34, 24, INK, 2); p.line(43, 22, 37, 24, INK, 2); p.rect(30, 30, 12, 1, '#ff5a4a'); for (let i = 0; i < 4; i++) p.rect(31 + i * 3, 29, 1, 3, '#ff5a4a');
  },
  kereta(p, f) { // muka lokomotif
    p.both(m => { p.block(Math.min(m(12), m(21)), 54, 10, 8, '#3d4260'); p.oval(m(17), 58, 3, 3, '#8d97b5'); });
    p.oval(35.5, 12, 22, 8, '#4f76a8', .24); p.block(12, 11, 47, 45, '#4f76a8'); p.rect(12, 36, 47, 5, '#ffd23a'); p.rect(12, 41, 47, 2, '#f4f6ff');
    p.rect(17, 15, 38, 17, INK); p.rect(18, 16, 36, 15, '#2b3558'); p.oval(35.5, 25, 8, 7, '#d49a6a', .16, (x, y) => y < 31); p.rect(27, 17, 17, 4, '#26366b'); p.rect(25, 21, 21, 2, INK); p.rect(34, 17, 3, 3, '#ffd23a'); p.rect(31, 24, 2, 3, INK); p.rect(38, 24, 2, 3, INK); p.rect(31, 28, 9, 2, '#f4f6ff'); p.line(19, 29, 25, 17, '#6f86b8', 2);
    p.both(m => { p.oval(m(19), 47, 4.4, 4.4, f ? '#fff6c4' : '#ffe68a', .1); p.rect(m(19) - 1, 45, 2, 2, '#ffffff'); p.line(m(26), 8, m(31), 2, '#8d97b5', 2); }); p.rect(29, 1, 14, 2, '#c5cde0');
    p.rect(28, 45, 15, 6, INK); for (let i = 0; i < 4; i++) p.rect(30 + i * 3, 46, 1, 4, '#8d97b5'); for (let i = 0; i < 10; i++) p.rect(11 + i * 5, 54, 5, 5, i % 2 ? '#f4f6ff' : '#e8412f');
  },
  inti(p, f, hot) {
    const a = hot ? '#ff8a3a' : '#4fb0ff', b = hot ? '#ffe68a' : '#c9f0ff';
    p.block(16, 50, 40, 11, '#4a4f68'); for (let i = 0; i < 8; i++) p.rect(17 + i * 5, 57, 3, 3, i % 2 ? '#ffd23a' : INK);
    p.both(m => { p.line(m(15), 54, m(6), 44, '#6a7090', 5); p.line(m(6), 44, m(8), 26, '#6a7090', 5); p.line(m(8), 26, m(17), 17, '#6a7090', 5); p.oval(m(6), 44, 4, 4, '#c5cde0'); p.oval(m(8), 25, 4, 4, '#c5cde0'); p.rect(m(6), 43, 1, 2, a); p.rect(m(8), 24, 1, 2, a); });
    p.oval(35.5, 31, 22, 22, '#565b78', .3); p.oval(35.5, 31, 17, 17, INK, 0); p.oval(35.5, 31, 15 - f, 15 - f, a, .2); p.oval(35.5, 31, 9, 9, b, 0); p.oval(35.5, 31 + f, 4, 6, INK, 0); p.rect(34, 27 + f, 2, 3, '#ffffff');
    for (const [x, y] of [[35, 10], [35, 51], [15, 31], [55, 31], [21, 17], [49, 17]]) p.rect(x, y, 2, 2, b); p.rect(31, 3, 9, 6, '#8d97b5'); p.rect(34, 0, 3, 3, a);
  },
};
const BIG = Object.fromEntries(BOSSES.map(kind => [kind, true]));
const foeSprite = (kind, f, hot = false) => cached(`foe-${kind}-${f}-${hot}`, () => sprite(BIG[kind] ? 72 : 32, BIG[kind] ? 64 : 34, p => FOES[kind](p, f, hot)));

// ---------- Bola ----------

// Pola bola dihitung pada permukaan bola sungguhan, jadi ikut menggelinding searah geraknya.
const PHI = (1 + Math.sqrt(5)) / 2, norm = v => { const d = Math.hypot(...v); return v.map(n => n / d); };
const PENTA = [-1, 1].flatMap(a => [-PHI, PHI].flatMap(b => [[0, a, b], [a, b, 0], [b, 0, a]])).map(norm), AXES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], HOLES = [[.2, .1, 1], [-.22, .1, 1], [0, -.3, 1]].map(norm);
const closest = (list, q) => list.map(v => v[0] * q[0] + v[1] * q[1] + v[2] * q[2]).sort((a, b) => b - a);
const BALLS = {
  futsal: q => closest(PENTA, q)[0] > .945 ? '#2e3242' : '#fbfaf4',
  tenis: q => Math.abs(q[2] - 1.15 * (q[0] * q[0] - q[1] * q[1])) < .15 ? '#f6f6ea' : '#c6d84a',
  basket: q => { const [x, y, z] = q; return Math.abs(x) < .1 || Math.abs(y) < .1 || Math.abs(Math.abs(z * .8 + y * .25) - .58) < .07 ? '#4a2a20' : '#dd7a35'; },
  bowling: q => closest(HOLES, q)[0] > .965 ? '#1d2030' : Math.sin(q[0] * 7 + q[1] * 5) > .7 ? '#6a7fc0' : '#44569a',
};
function paintBall(p, cx, cy, r, kind, turn, dir = 0, n = 0) {
  const ax = -Math.sin(dir), ay = Math.cos(dir), c = Math.cos(turn), s = -Math.sin(turn);
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d = (x * x + y * y) / ((r + .35) * (r + .35)); if (d > 1) continue;
    const u = x / (r + .35), v = y / (r + .35), z = Math.sqrt(1 - d), dot = (ax * u + ay * v) * (1 - c); // rotasi Rodrigues
    const q = [u * c + ay * z * s + ax * dot, v * c - ax * z * s + ay * dot, z * c + (ax * v - ay * u) * s], light = -u * .5 - v * .62 + z * .6, color = BALLS[kind](q, n);
    p.set(cx + x, cy + y, light > .93 ? shade(color, .55) : light < .12 ? shade(color, -.32) : color);
  }
}
const BALL_OF = { sueb: 'futsal', yono: 'tenis', tikno: 'basket' };
// Arah dibulatkan ke 16, putaran ke 12 tahap, supaya jumlah sprite tetap kecil.
function ballSprite(kind, r, turn, dir, n) {
  const t = Math.floor(turn / Math.PI * 6) % 12, a = (Math.round(dir / Math.PI * 8) + 16) % 16;
  return cached(`ball-${kind}-${r}-${t}-${a}-${n}`, () => sprite(r * 2 + 5, r * 2 + 5, p => paintBall(p, r + 2, r + 2, r, kind, t / 6 * Math.PI, a / 8 * Math.PI, n)));
}

// ---------- Ilustrasi kartu ----------

// Gambar 28x28 untuk bekal dan barang langka. Kuncinya sama dengan `art` di BOONS atau id di RELICS.
const GLOVE = '#4f9f78', SKIN = '#d49a6a', STEEL = '#b4bccb', WOOD = '#b98a55', CREAM = '#f1ead8', RUST = '#cf5a45', SUN = '#f0c050', SKY = '#6fa6cf', LEAF = '#6fa866', COAL = '#3c4058';
const flame = (p, x, y, k = 1) => { p.oval(x, y, 4 * k, 5 * k, '#e0703f', 0); p.oval(x, y - 4 * k, 2 * k, 3 * k, '#e0703f', 0); p.oval(x, y + 1.5 * k, 2.4 * k, 3 * k, SUN, 0); p.oval(x, y + 2.5 * k, 1.2 * k, 1.5 * k, '#fff3cf', 0); };
const bolt = (p, x, y) => { for (const [dx, dy, w] of [[3, 0, 3], [2, 1, 3], [1, 2, 3], [0, 3, 6], [3, 4, 3], [2, 5, 3], [1, 6, 3], [1, 7, 2]]) p.rect(x + dx, y + dy, w, 1, SUN); };
const vest = (p, c) => { p.both(m => { p.line(m(7), 9, m(4), 19, c, 5); }); p.block(7, 6, 14, 18, c); p.rect(13, 7, 2, 17, COAL); p.rect(11, 5, 6, 3, CREAM); p.rect(9, 17, 3, 1, shade(c, -.4)); p.rect(16, 17, 3, 1, shade(c, -.4)); };
const plate = p => { p.oval(14, 18, 12, 7, CREAM, .16); p.oval(14, 17, 9.5, 5, '#ddd2ba', 0); };
const ART = {
  bolabasket(p) { paintBall(p, 14, 15, 10, 'basket', .5, .5); flame(p, 5, 7, .8); flame(p, 23, 6, .8); },
  ring(p) { p.block(3, 1, 22, 13, CREAM); p.rect(9, 5, 10, 7, RUST); p.rect(11, 7, 6, 5, CREAM); p.rect(7, 14, 14, 3, '#e0703f'); for (let i = 0; i < 4; i++) { p.line(8 + i * 4, 17, 10 + i * 3, 25, STEEL); p.line(11 + i * 3, 17, 8 + i * 4, 25, STEEL); } },
  sepatuhi(p) { p.block(6, 4, 10, 15, '#6f4fc0'); p.block(6, 14, 18, 7, '#6f4fc0'); p.rect(4, 21, 21, 3, CREAM); for (const y of [6, 9, 12]) p.rect(12, y, 5, 1, CREAM); p.rect(7, 16, 4, 2, SUN); p.line(1, 10, 4, 10, SUN); p.line(0, 14, 3, 14, SUN); },
  gaple(p) { for (const [x, y, a, b] of [[3, 4, 6, 1], [15, 9, 3, 5]]) { p.block(x, y, 10, 17, CREAM); p.rect(x + 1, y + 8, 8, 1, COAL); for (const [n, oy] of [[a, 1], [b, 9]]) for (let i = 0; i < n; i++) p.rect(x + 2 + i % 2 * 4, y + oy + 1 + (i >> 1) * 2, 2, 1, RUST); } },
  gerobak(p) { p.block(4, 12, 20, 10, '#5f8fb5'); p.rect(4, 15, 20, 2, CREAM); p.rect(3, 3, 22, 4, RUST); for (let i = 0; i < 4; i++) p.rect(5 + i * 6, 3, 3, 4, CREAM); p.rect(5, 7, 1, 5, WOOD); p.rect(22, 7, 1, 5, WOOD); p.oval(9, 23, 3.4, 3.4, COAL); p.oval(19, 23, 3.4, 3.4, COAL); p.oval(14, 10, 4, 2, STEEL); },
  gitar(p) { p.oval(10, 18, 7, 7, '#c98545', .28); p.oval(15, 13, 5, 5, '#c98545', .28); p.oval(11, 17, 2.4, 2.4, COAL, 0); p.line(14, 14, 24, 4, '#6b4328', 3); p.rect(23, 1, 4, 5, '#4a2f1e'); p.line(11, 18, 24, 5, CREAM); p.line(3, 5, 3, 9, SUN); p.rect(1, 9, 3, 2, SUN); },
  jam(p) { p.oval(14, 14, 11, 11, WOOD, .28); p.oval(14, 14, 8.6, 8.6, CREAM, .08); p.line(14, 14, 14, 7, COAL, 2); p.line(14, 14, 13, 8, RUST); for (const [x, y] of [[14, 6], [21, 14], [14, 21], [7, 14]]) p.set(x, y, COAL); p.rect(12, 1, 4, 3, SUN); },
  mural(p) { p.block(2, 3, 24, 21, '#b0665a'); for (let y = 7; y < 24; y += 4) p.rect(2, y, 24, 1, '#8f4c44'); p.oval(14, 13, 5.5, 5.5, SUN, .2); for (let i = 0; i < 8; i++) { const a = i * .785; p.line(14 + Math.cos(a) * 7, 13 + Math.sin(a) * 7, 14 + Math.cos(a) * 10, 13 + Math.sin(a) * 10, '#f0a040', 2); } p.block(22, 20, 5, 6, SKY); },
  lift(p) { p.block(3, 2, 22, 24, STEEL); p.rect(6, 6, 16, 20, '#39405a'); p.rect(13, 6, 2, 20, '#f0dba0'); p.rect(6, 6, 5, 20, '#8d97ab'); p.rect(17, 6, 5, 20, '#8d97ab'); p.rect(10, 3, 8, 2, COAL); p.rect(12, 3, 1, 2, RUST); p.rect(15, 3, 1, 2, RUST); },
  vending(p) { p.block(5, 1, 18, 25, RUST); p.rect(7, 4, 10, 14, '#bfe0ea'); for (let y = 5; y < 17; y += 4) for (let x = 8; x < 16; x += 3) p.rect(x, y, 2, 3, [LEAF, SUN, SKY][(x + y) % 3]); p.rect(18, 5, 3, 4, COAL); p.rect(18, 11, 3, 1, SUN); p.rect(8, 20, 9, 3, COAL); },
  layangan(p) { for (let i = 0; i < 9; i++) { p.rect(16 - i, 3 + i, i + 1, 1, RUST); p.rect(17, 3 + i, i + 1, 1, SUN); p.rect(8 + i, 12 + i, 9 - i, 1, SKY); p.rect(17, 12 + i, 9 - i, 1, LEAF); } p.line(17, 21, 11, 26, CREAM); p.rect(12, 23, 2, 2, RUST); p.line(0, 8, 27, 8, COAL); },
  radio(p) { p.line(19, 8, 25, 0, STEEL); p.block(2, 8, 24, 17, '#b5533f'); p.oval(9, 17, 5, 5, COAL); p.oval(9, 17, 3, 3, '#6a7090'); p.rect(16, 11, 8, 4, '#f3dfa0'); p.rect(19, 11, 1, 4, '#c9463c'); p.rect(16, 18, 3, 3, CREAM); p.rect(21, 18, 3, 3, CREAM); },
  kucing(p) { p.block(4, 17, 20, 9, '#c99a5f'); p.rect(12, 17, 4, 9, '#e3c48f'); p.oval(14, 14, 9, 5, '#e08a45'); p.oval(8, 11, 5, 4.4, '#e08a45'); p.rect(4, 5, 2, 4, '#e08a45'); p.rect(10, 5, 2, 4, '#e08a45'); p.rect(5, 11, 2, 1, COAL); p.rect(9, 11, 2, 1, COAL); p.set(7, 13, '#f0a0a0'); p.line(22, 15, 25, 9, '#e08a45', 2); for (const x of [13, 16, 19]) p.rect(x, 9, 1, 4, '#b8642c'); },
  mesincapit(p) { p.block(5, 1, 18, 25, '#b5487a'); p.rect(7, 4, 14, 13, '#9fd3e0'); p.rect(13, 4, 2, 4, STEEL); p.line(14, 8, 11, 11, STEEL); p.line(14, 8, 17, 11, STEEL); p.oval(10, 15, 2, 2, SUN); p.oval(15, 15, 2, 2, RUST); p.oval(18, 14, 1.6, 2, LEAF); p.rect(8, 19, 4, 4, COAL); p.oval(17, 20, 1.6, 1.6, RUST); p.rect(14, 22, 6, 1, CREAM); },
  bolafutsal(p) { paintBall(p, 14, 13, 10, 'futsal', .5, .6); p.line(1, 22, 5, 19, STEEL, 2); p.line(4, 26, 9, 23, STEEL, 2); },
  bolatenis(p) { paintBall(p, 11, 15, 8, 'tenis', .6, .4); paintBall(p, 21, 7, 5, 'tenis', 1.3, 1); p.line(2, 4, 8, 4, CREAM); p.line(2, 8, 5, 8, CREAM); p.line(17, 25, 24, 25, CREAM); },
  gawangkecil(p) { p.rect(3, 5, 22, 3, CREAM); p.rect(3, 5, 3, 18, CREAM); p.rect(22, 5, 3, 18, CREAM); for (let i = 0; i < 4; i++) { p.rect(6, 10 + i * 4, 16, 1, '#9fb0bf'); p.rect(8 + i * 4, 8, 1, 15, '#9fb0bf'); } paintBall(p, 14, 17, 5, 'futsal', .4, .6); },
  gawang(p) { p.rect(2, 4, 24, 4, STEEL); p.rect(2, 4, 4, 20, STEEL); p.rect(22, 4, 4, 20, STEEL); p.rect(2, 4, 24, 1, '#e3e8ee'); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) p.rect(7 + i * 4, 10 + k * 4, 2, 2, '#7d889c'); p.line(8, 22, 19, 11, SUN, 2); p.line(14, 11, 19, 11, SUN, 2); p.line(19, 11, 19, 16, SUN, 2); },
  raket(p) { p.line(16, 17, 24, 26, WOOD, 4); p.oval(10, 10, 9, 9, RUST, .2); p.oval(10, 10, 6.6, 6.6, '#3a4152', 0); for (let i = 5; i < 17; i += 3) { p.rect(i, 4, 1, 13, CREAM); p.rect(4, i, 13, 1, CREAM); } p.oval(10, 10, 9, 9, RUST, .2, (x, y) => Math.hypot(x - 10, y - 10) > 6.8); paintBall(p, 23, 6, 3, 'tenis', .5, .4); },
  rumput(p) { p.block(2, 3, 24, 22, '#5f9e5c'); for (let x = 2; x < 26; x += 6) p.rect(x, 4, 3, 20, '#6dab69'); p.rect(5, 6, 18, 1, CREAM); p.rect(5, 21, 18, 1, CREAM); p.rect(5, 6, 1, 16, CREAM); p.rect(22, 6, 1, 16, CREAM); p.rect(5, 10, 18, 1, CREAM); p.rect(5, 17, 18, 1, CREAM); p.rect(14, 10, 1, 8, CREAM); p.rect(1, 13, 26, 2, '#2e3242'); for (let x = 2; x < 26; x += 2) p.rect(x, 13, 1, 1, CREAM); },
  sepatu(p) { p.oval(9, 13, 5, 6, RUST); p.block(5, 12, 12, 8, RUST); p.oval(19, 17, 6, 4.4, RUST); p.rect(4, 20, 21, 3, CREAM); p.rect(4, 22, 21, 1, STEEL); for (const i of [0, 1, 2]) p.line(12 + i * 2, 11 + i * 1.6, 15 + i * 2, 10 + i * 1.6, CREAM); p.line(7, 18, 15, 15, CREAM, 2); p.line(1, 12, 3, 12, SUN); p.line(0, 16, 2, 16, SUN); },
  bekel(p) { p.oval(10, 10, 7, 7, RUST, .34); p.rect(6, 6, 2, 2, '#ffffff'); p.oval(21, 17, 4.4, 4.4, SKY, .34); for (const [x, y] of [[7, 22], [15, 23]]) { p.line(x - 3, y, x + 3, y, STEEL); p.line(x, y - 3, x, y + 3, STEEL); p.rect(x - 1, y - 1, 2, 2, SUN); } },
  nasipadang(p) { plate(p); p.oval(14, 13, 7, 6, '#ffffff', .12); p.oval(7, 18, 3.4, 2.6, '#8a4a2c'); p.oval(21, 18, 3.4, 2.6, '#8a4a2c'); p.oval(14, 20, 4, 2, LEAF); p.rect(13, 9, 3, 1, RUST); p.line(10, 4, 10, 1, '#dfe4ea'); p.line(17, 5, 17, 2, '#dfe4ea'); },
  gorengan(p) { plate(p); p.oval(9, 14, 5, 4, '#d99a45', .3); p.oval(19, 14, 5, 4, '#d99a45', .3); p.oval(14, 10, 5.4, 4.4, '#e5ad55', .3); for (const [x, y] of [[7, 13], [11, 15], [13, 9], [16, 11], [18, 14], [21, 15]]) p.set(x, y, '#9c6428'); p.line(19, 20, 25, 17, LEAF, 2); },
  kopi(p) { p.block(8, 9, 12, 15, CREAM); p.rect(7, 7, 14, 3, '#7a5238'); p.rect(8, 14, 12, 6, '#a8764c'); p.oval(14, 17, 2, 2, CREAM, 0); p.line(16, 7, 19, 1, RUST, 2); },
  isotonik(p) { p.rect(11, 2, 6, 4, CREAM); p.block(9, 6, 10, 18, SKY); p.rect(9, 11, 10, 7, '#ffffff'); p.oval(14, 15, 2, 2.4, SKY, 0); p.rect(14, 12, 1, 2, SKY); p.rect(10, 7, 1, 15, '#cbe4f2'); },
  bantalan(p) { p.rect(5, 8, 18, 3, COAL); p.rect(5, 18, 18, 3, COAL); p.oval(14, 14, 8, 10, '#5f7fb8', .3); p.oval(14, 13, 5, 6.5, STEEL, .3); p.line(14, 8, 14, 18, '#8d97ab'); },
  jaket(p) { vest(p, '#8a6a4c'); p.rect(8, 7, 2, 4, CREAM); p.rect(18, 7, 2, 4, CREAM); },
  kacamata(p) { p.rect(3, 10, 22, 2, COAL); p.both(m => { p.oval(m(8), 14, 5, 4.4, COAL, 0); p.line(m(5), 15, m(8), 12, '#8fb4d0', 2); }); p.line(22, 4, 24, 8, SUN); p.line(26, 6, 22, 7, SUN); },
  korek(p) { flame(p, 14, 7, 1); p.rect(11, 11, 6, 3, STEEL); p.block(10, 14, 8, 12, RUST); p.rect(12, 17, 1, 7, '#efb0a0'); },
  got(p) { p.oval(14, 16, 8, 8, '#86ad52', .3); for (let i = 0; i < 8; i++) p.rect(14 - i * .55, 3 + i, 1 + i * 1.1, 1, '#86ad52'); p.rect(10, 14, 3, 3, COAL); p.rect(16, 14, 3, 3, COAL); p.rect(12, 20, 5, 1, COAL); p.oval(24, 8, 2, 2, '#a9c977', 0); p.oval(4, 22, 2, 2, '#a9c977', 0); },
  es(p) { p.block(6, 8, 16, 16, '#a9d3e3'); p.rect(6, 8, 16, 4, '#d8eef5'); p.line(9, 20, 18, 13, '#ffffff', 2); p.rect(9, 14, 3, 2, '#ffffff'); p.line(14, 1, 14, 5, '#ffffff'); p.line(12, 3, 16, 3, '#ffffff'); p.line(3, 5, 5, 5, '#ffffff'); },
  aspal(p) { p.block(3, 16, 22, 8, COAL); p.rect(6, 19, 5, 1, SUN); p.rect(16, 19, 5, 1, SUN); for (const x of [8, 14, 20]) { p.line(x, 13, x + 1, 10, '#e0703f', 2); p.line(x + 1, 9, x - 1, 6, '#e8925a', 2); p.line(x - 1, 5, x, 2, SUN); } },
  pompa(p) { p.rect(8, 3, 12, 3, COAL); p.rect(13, 6, 2, 5, STEEL); p.block(11, 10, 6, 13, RUST); p.rect(8, 23, 12, 3, COAL); p.line(17, 20, 23, 16, '#555b74', 2); p.line(23, 16, 24, 9, '#555b74', 2); p.rect(22, 6, 4, 3, STEEL); },
  sarung(p) { p.block(9, 12, 12, 11, GLOVE); for (const [i, y] of [[0, 5], [1, 3], [2, 4], [3, 7]]) p.block(8 + i * 3.4, y, 3, 11, GLOVE); p.line(21, 17, 25, 12, GLOVE, 4); p.rect(10, 23, 10, 3, CREAM); p.rect(12, 15, 6, 5, CREAM); },
  laser(p) { p.line(4, 24, 14, 14, COAL, 5); p.line(5, 22, 13, 14, '#6a7090'); p.line(15, 13, 24, 4, RUST, 2); p.oval(24, 4, 2.6, 2.6, '#ffb0a0', 0); },
  celengan(p) { p.oval(13, 16, 9, 7.6, RUST, .28); p.oval(21, 10, 4, 5, RUST, .28); p.rect(19, 3, 4, 3, '#e08a55'); p.line(25, 10, 27, 11, SUN, 2); p.rect(22, 8, 2, 2, '#ffffff'); p.oval(3, 11, 2.4, 4, '#e08a55'); p.rect(9, 9, 7, 1, COAL); p.oval(12, 5, 3, 3, SUN); p.rect(9, 23, 2, 3, SUN); p.rect(15, 23, 2, 3, SUN); },
  gym(p) { p.block(3, 6, 22, 16, '#6a7fb5'); p.rect(3, 9, 22, 2, COAL); p.rect(9, 16, 10, 2, CREAM); p.both(m => p.block(Math.min(m(7), m(9)), 13, 3, 8, CREAM)); },
  p3k(p) { p.rect(10, 4, 8, 3, STEEL); p.block(4, 7, 20, 16, CREAM); p.rect(12, 10, 4, 10, RUST); p.rect(9, 13, 10, 4, RUST); },
  payung(p) { for (let i = 0; i < 5; i++) p.oval(14, 13, 12 - i * .01, 10, i % 2 ? CREAM : SKY, .2, (x, y) => y < 13 && Math.floor((x - 2) / 5) === i); p.rect(13, 12, 2, 11, WOOD); p.rect(10, 22, 4, 2, WOOD); p.rect(9, 20, 2, 3, WOOD); p.rect(13, 1, 2, 2, COAL); },
  helm(p) { p.oval(13, 14, 10, 10, RUST, .3, (x, y) => y < 19); p.rect(4, 19, 19, 3, COAL); p.oval(18, 15, 6, 4, '#8fb9cc', .3); p.rect(5, 12, 8, 2, CREAM); },
  bpjs(p) { p.block(3, 6, 22, 16, GLOVE); p.rect(5, 18, 11, 1, CREAM); p.rect(5, 16, 8, 1, CREAM); p.oval(16, 11, 2.6, 2.6, '#f0b0a5', 0); p.oval(20, 11, 2.6, 2.6, '#f0b0a5', 0); for (let i = 0; i < 5; i++) p.rect(14 + i, 12 + i, 9 - i * 2, 1, '#f0b0a5'); },
  paku(p) { vest(p, '#555b74'); for (const [x, y] of [[4, 6], [8, 3], [19, 3], [23, 6], [1, 12], [26, 12]]) p.rect(x, y, 1, 4, STEEL); for (const [x, y] of [[9, 12], [10, 20], [18, 12], [17, 20]]) p.rect(x, y, 2, 2, STEEL); },
  arang(p) { flame(p, 14, 9, 1.2); for (const [x, y] of [[7, 20], [14, 22], [21, 20], [11, 17], [18, 17]]) { p.oval(x, y, 4.4, 3.6, COAL, .3); p.rect(x - 1, y, 3, 1, '#e0703f'); } },
  limbah(p) { p.block(7, 5, 14, 19, SUN); p.rect(7, 9, 14, 1, '#a87a30'); p.rect(7, 19, 14, 1, '#a87a30'); p.rect(11, 12, 6, 5, COAL); p.rect(13, 13, 2, 2, '#b9d977'); p.oval(20, 24, 6, 2.4, '#8fb94f', .2); p.rect(19, 10, 2, 13, '#8fb94f'); },
  kulkas(p) { p.block(7, 2, 14, 23, '#cfd8e0'); p.rect(7, 10, 14, 1, '#8d97ab'); p.rect(9, 5, 1, 4, COAL); p.rect(9, 13, 1, 6, COAL); p.line(16, 14, 16, 20, SKY); p.line(13, 17, 19, 17, SKY); p.line(14, 15, 18, 19, SKY); p.line(18, 15, 14, 19, SKY); },
  kaca(p) { p.line(17, 17, 24, 24, WOOD, 4); p.oval(11, 11, 9, 9, STEEL, .2); p.oval(11, 11, 6.5, 6.5, '#bfdde8', .2); p.line(8, 12, 12, 7, '#ffffff', 2); },
  knalpot(p) { p.line(3, 8, 12, 12, '#8d97ab', 4); p.line(12, 13, 20, 17, STEEL, 8); p.line(12, 10, 20, 14, '#e3e8ee', 2); flame(p, 24, 20, .7); p.oval(21, 18, 2, 4, COAL, 0); },
  bowling(p) { p.block(19, 3, 5, 5, CREAM); p.rect(20, 8, 3, 2, RUST); p.oval(21, 16, 4, 7, CREAM, .2); p.oval(11, 16, 9, 9, '#4d5f95', .34); p.rect(9, 11, 2, 2, COAL); p.rect(13, 11, 2, 2, COAL); p.rect(11, 15, 2, 2, COAL); },
  baterai(p) { p.rect(11, 2, 6, 3, STEEL); p.block(7, 5, 14, 20, COAL); p.rect(8, 6, 12, 5, GLOVE); bolt(p, 10, 13); },
  sol(p) { p.oval(8, 5, 6, 3, RUST); p.block(5, 4, 18, 5, RUST); p.rect(5, 8, 18, 2, CREAM); for (let i = 0; i < 4; i++) p.line(i % 2 ? 19 : 9, 11 + i * 3, i % 2 ? 9 : 19, 14 + i * 3, STEEL, 2); p.rect(7, 23, 14, 2, COAL); },
  tiket(p) { p.block(3, 8, 22, 12, SUN); p.both(m => p.oval(m(3), 14, 2, 2, '#8a6a3a', 0)); for (let y = 9; y < 19; y += 2) p.rect(18, y, 1, 1, '#8a6a3a'); p.rect(7, 11, 8, 1, '#8a6a3a'); p.rect(7, 14, 8, 1, '#8a6a3a'); p.rect(7, 17, 5, 1, '#8a6a3a'); p.rect(21, 12, 2, 4, RUST); },
  bor(p) { p.block(8, 6, 13, 8, SUN); p.rect(11, 8, 7, 3, COAL); p.line(16, 14, 19, 23, '#555b74', 5); p.rect(4, 8, 4, 4, STEEL); p.line(0, 10, 4, 10, '#8d97ab', 2); p.rect(14, 23, 9, 3, COAL); },
  warteg(p) { plate(p); p.oval(10, 14, 6, 5, '#ffffff', .12); p.oval(19, 15, 4.4, 3.6, SUN, .2); p.oval(19, 15, 1.8, 1.6, '#e0703f', 0); p.oval(13, 20, 4, 2, LEAF); },
  tidur(p) { p.rect(2, 9, 3, 15, WOOD); p.rect(23, 14, 3, 10, WOOD); p.block(4, 16, 20, 5, SKY); p.oval(8, 15, 4, 2.4, '#ffffff', .12); for (const [x, y, n] of [[14, 8, 4], [20, 3, 5]]) { p.rect(x, y, n, 1, CREAM); p.line(x + n - 1, y, x, y + n, CREAM); p.rect(x, y + n, n, 1, CREAM); } },
  latihan(p) { p.rect(6, 13, 16, 3, STEEL); p.both(m => { p.block(Math.min(m(4), m(7)), 7, 4, 15, COAL); p.block(Math.min(m(1), m(3)), 10, 3, 9, '#6a7090'); }); p.line(14, 3, 14, 6, SUN); p.line(9, 4, 10, 7, SUN); p.line(19, 4, 18, 7, SUN); },
};
const artSprite = key => cached('art-' + key, () => sprite(28, 28, ART[key]));

// ---------- Barang dan ikon ----------

const THINGS = {
  nasi(p) { for (let i = 0; i < 9; i++) p.rect(6.5 - i * .55, 2 + i, 2 + i * 1.1, 1, i > 5 ? '#3fa85a' : i % 3 ? '#d9a45f' : '#eec58a'); p.rect(6, 1, 3, 2, '#e8412f'); },
  rompi(p) { p.block(2, 2, 11, 10, '#f5792a'); p.rect(6, 2, 3, 4, '#fff3d0'); p.rect(2, 7, 11, 2, '#f6ff7a'); p.rect(7, 6, 1, 6, INK); },
  energi(p) { p.block(4, 2, 7, 11, '#2f7de8'); p.rect(4, 2, 7, 1, '#dfe6f5'); p.rect(8, 4, 1, 2, '#ffe14a'); p.rect(7, 6, 2, 1, '#ffe14a'); p.rect(6, 7, 3, 1, '#ffe14a'); p.rect(6, 8, 1, 2, '#ffe14a'); },
};
const thingSprite = type => cached('thing-' + type, () => sprite(15, 15, THINGS[type]));

const ICON_ROWS = {
  fight: ['#.......#', '##.....##', '.##...##.', '..##.##..', '...###...', '.#.###.#.', '..##.##..', '.##...##.', '##.#.#.##'],
  exit: ['#####....', '#...#....', '#.....#..', '#.....##.', '#..######', '#.....##.', '#.....#..', '#...#....', '#####....'],
  elite: ['..#####..', '.#######.', '#########', '#..###..#', '#..###..#', '####.####', '.#######.', '..#.#.#..', '..#.#.#..'],
  shop: ['...###...', '..#...#..', '..#...#..', '#########', '#########', '##.###.##', '###...###', '#########', '.#######.'],
  treasure: ['.#######.', '####.####', '####.####', '.........', '####.####', '###...###', '####.####', '#########', '.#######.'],
  rest: ['....#....', '...###...', '..#####..', '.#######.', '#########', '.#######.', '.###.###.', '.##...##.', '.##...##.'],
  boss: ['#...#...#', '#...#...#', '##.###.##', '#########', '#########', '##.#.#.##', '#########', '.........', '#########'],
  loan: ['...###...', '..#####..', '...###...', '..#####..', '.##.#.##.', '###..####', '####..###', '###.#.###', '.#######.'],
  event: ['..#####..', '.##...##.', '.##...##.', '.....##..', '....##...', '...##....', '.........', '...##....', '...##....'],
  cards: ['.####....', '.#..####.', '.#.######', '.#.##..##', '.#.#.##.#', '.#.##..##', '.#.######', '.#.######', '...#####.'],
  coach: ['......##.', '.....####', '.########', '##....###', '#..##..##', '#..##..##', '##....##.', '.######..', '..####...'],
  bonus: ['...##....', '..#..#...', '.######..', '####.###.', '#########', '#########', '.#######.', '.##...##.', '.##...##.'],
  gear: ['...###...', '.#.###.#.', '.#######.', '###...###', '###...###', '###...###', '.#######.', '.#.###.#.', '...###...'],
  sword: ['......###', '.....####', '....####.', '...####..', '#.####...', '####.....', '.###.....', '#####....', '##..#....'],
  shield: ['####.####', '####.####', '####.####', '.........', '####.####', '.###.###.', '.###.###.', '..##.##..', '....#....'],
  coin: ['..#####..', '.#######.', '###...###', '##.###.##', '##.###.##', '##.###.##', '###...###', '.#######.', '..#####..'],
};
const iconSprite = (name, color, rim = INK) => cached(`icon-${name}-${color}-${rim}`, () => sprite(11, 11, p => ICON_ROWS[name].forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') p.set(x + 1, y + 1, color); })), rim));

// ---------- Dinding ----------

const WALL_COLOR = { beton: '#d5d3e0', barier: '#f0402f', koin: '#ffc531', neon: '#58cfdc', papan: '#b98650', putar: '#a9b4cb', sinar: '#e0607a' };
// Dinding punya tinggi: permukaan atas digeser naik, sisi depannya gelap. Dua lapis agar sambungan menyatu.
function wallSprite(w) {
  const dx = (w.x2 - w.x1) / PX, dy = (w.y2 - w.y1) / PX, spinner = w.type === 'putar', off = w.type === 'sinar' && !w.on;
  return cached(`wall-${w.type}-${dx.toFixed(1)}-${dy.toFixed(1)}-${w.lit}-${w.hp}-${off}`, () => {
    const pad = 8, cw = Math.ceil(Math.abs(dx)) + pad * 2, ch = Math.ceil(Math.abs(dy)) + pad * 2, len = Math.hypot(dx, dy);
    const ax = dx < 0 ? pad - dx : pad, ay = dy < 0 ? pad - dy : pad, rim = newCanvas(cw, ch), top = newCanvas(cw, ch), r = rim.getContext('2d'), t = top.getContext('2d');
    const at = (x, y) => { const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (len * len))); return { d: Math.hypot(x - ax - dx * k, y - ay - dy * k), s: k * len, up: y - ay - dy * k }; };
    const color = (s, up) => {
      let c = soft(WALL_COLOR[w.type], .18);
      if (w.type === 'sinar') c = s < 4 || s > len - 4 ? '#5d6278' : Math.abs(up) < 1 ? '#ffe9ec' : c;
      if (w.type === 'barier' && Math.floor(s / 5) % 2) c = '#f1ece2';
      if (w.type === 'papan' && (Math.floor(s) % 8 === 0 || w.hp < 2 && (Math.floor(s * 1.7) + Math.round(up) * 3) % 5 === 0)) c = '#6e4320';
      if (w.type === 'koin' && Math.abs(s - len / 2) < 2.2) c = w.lit ? '#b98a1a' : '#fff6c4';
      if (w.type === 'neon' && Math.abs(up) < 1.2) c = '#ffffff';
      if (spinner && Math.abs(s - len / 2) < 3.4) c = '#cf5a45';
      if (w.type === 'beton' && Math.floor(s) % 12 === 11) c = '#b3b0c6';
      if (w.lit) c = shade(c, w.type === 'neon' ? -.45 : .45);
      return up < -1.4 ? shade(c, .4) : c;
    };
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const face = at(x, y + 1), side = at(x, y - 1.5);
      if (off && face.s > 4 && face.s < len - 4) continue;
      if (face.d <= 3.6 || side.d <= 3.6) { r.fillStyle = INK; r.fillRect(x, y, 1, 1); }
      if (face.d <= 2.6) { t.fillStyle = color(face.s, face.up); t.fillRect(x, y, 1, 1); }
      else if (side.d <= 2.6) { t.fillStyle = shade(color(side.s, 0), -.45); t.fillRect(x, y, 1, 1); }
    }
    return { rim, top, ox: -ax, oy: -ay };
  });
}

// ---------- Lantai tampak atas ----------

function seeded(n) { return () => { n = n * 16807 % 2147483647; return n / 2147483647; }; }
function paintFloor(c, rnd, base, seam, w, h) { // ubin berselang-seling dengan variasi warna halus
  for (let row = 0, y = 12; y < VH; y += h, row++) for (let x = -(row % 2) * w / 2; x < VW; x += w) {
    c.fillStyle = shade(base, (rnd() - .5) * .16); c.fillRect(x, y, w, h);
    c.fillStyle = seam; c.fillRect(x, y, w, 1); c.fillRect(x, y, 1, h);
    c.fillStyle = shade(base, .16); c.fillRect(x + 1, y + 1, w - 2, 1);
    for (let i = 0; i < 4; i++) { c.fillStyle = shade(base, rnd() < .5 ? -.12 : .12); c.fillRect(x + 2 + rnd() * (w - 4) | 0, y + 3 + rnd() * (h - 5) | 0, 1 + rnd() * 2 | 0, 1); }
    if (rnd() < .12) { c.fillStyle = seam; let cx = x + 4 + rnd() * (w - 8), cy = y + 3; for (let i = 0; i < 8; i++) { c.fillRect(cx | 0, cy | 0, 1, 1); cx += rnd() * 3 - 1.3; cy += 1; } }
  }
}
function paintTuft(c, x, y) { c.fillStyle = INK; c.fillRect(x - 4, y - 1, 9, 4); for (const [dx, h, col] of [[-3, 3, '#3fa85a'], [-1, 5, '#6fd06a'], [1, 4, '#4fbd62'], [3, 3, '#3fa85a']]) { c.fillStyle = col; c.fillRect(x + dx, y + 2 - h, 2, h); } }
function paintStamp(c, art, x, y) { c.fillStyle = '#00000038'; c.fillRect(x + 1, y + art.h - 3, art.w - 1, 4); c.drawImage(art.image, x, y); }
function paintShade(c) { c.fillStyle = '#100a3040'; c.fillRect(12, 20, 196, 4); c.fillRect(12, 20, 3, 298); c.fillStyle = '#100a3022'; c.fillRect(12, 24, 196, 2); }
// Pagar keliling: sisi atas memperlihatkan muka depan tembok, kiri kanan hanya bagian atasnya.
function paintFence(c, top, face, pattern) {
  c.fillStyle = INK; c.fillRect(0, 0, VW, 20); c.fillRect(0, 0, 12, VH); c.fillRect(208, 0, 12, VH); c.fillRect(0, 318, VW, 12);
  c.fillStyle = face; c.fillRect(0, 8, VW, 11); c.fillStyle = top; c.fillRect(0, 0, VW, 8); c.fillRect(0, 0, 11, VH); c.fillRect(209, 0, 11, VH); c.fillRect(0, 319, VW, 11);
  pattern();
  c.fillStyle = shade(top, .35); c.fillRect(10, 8, 1, 311); c.fillRect(11, 7, 198, 1); c.fillRect(209, 8, 1, 311); c.fillRect(11, 319, 198, 1);
}
const PROPS = {
  pot: p => { p.oval(8, 5, 6, 5, '#4fbd62', .3); p.oval(5, 4, 2, 2, '#8fe06a', 0); p.oval(11, 6, 2, 2, '#ff87c2', 0); p.block(4, 10, 9, 5, '#d9683a'); },
  tong: p => { p.oval(7, 8, 6, 6, '#3f9f8f', .3); p.oval(7, 7, 4, 4, '#2f7f74', .2); p.rect(5, 6, 5, 2, '#7fd8c8'); },
  peti: p => { p.block(1, 1, 13, 12, '#c4884a'); p.line(2, 2, 12, 11, '#8a5a2c', 2); p.line(12, 2, 2, 11, '#8a5a2c', 2); },
  ac: p => { p.block(1, 1, 16, 12, '#dfe3ee'); p.oval(7, 7, 4.4, 4.4, '#7f88a8', .2); p.line(4, 7, 10, 7, '#dfe3ee'); p.line(7, 4, 7, 10, '#dfe3ee'); p.rect(13, 4, 3, 1, '#7f88a8'); p.rect(13, 6, 3, 1, '#7f88a8'); },
  toren: p => { p.oval(12, 12, 11, 11, '#ff8a3a', .28); p.oval(12, 11, 7, 7, '#ffa45c', .25); p.oval(12, 11, 2.6, 2.6, '#d9602a', 0); },
  drum: p => { p.oval(8, 8, 7, 7, '#d08a3a', .3); p.oval(8, 7, 5, 5, '#b5702c', .2); p.rect(9, 5, 2, 2, INK); },
  manekin: p => { p.rect(7, 12, 3, 3, '#8d97ab'); p.oval(8, 9, 4, 4, '#b98aa5', .2); p.oval(8, 4, 3, 3.4, '#ecdfd0', .2); },
  jangkar: p => { p.oval(8, 3, 2.6, 2.4, '#8d97ab', .2); p.rect(7, 4, 3, 10, '#8d97ab'); p.rect(4, 6, 9, 2, '#8d97ab'); p.line(2, 10, 7, 14, '#8d97ab', 2); p.line(14, 10, 9, 14, '#8d97ab', 2); },
  lampion: p => { p.rect(5, 0, 2, 2, '#ffd23a'); p.oval(6, 6, 5, 4.6, '#ff5a4a', .34); p.rect(4, 3, 1, 7, '#ffb08a'); p.rect(5, 11, 2, 3, '#ffd23a'); },
};
// Pintu keluar 46x27: rolling door yang terangkat, dengan papan nama di atasnya.
const doorSprite = type => cached('door-' + type, () => sprite(48, 28, p => {
  const c = { fight: '#b5584a', exit: '#4a8f62', elite: '#8f4f7a', boss: '#a83a35', shop: '#5f9a68', treasure: '#c08a45', rest: '#5f86ad', loan: '#6a5a8f', event: '#c9a24c', cards: '#7a5fa8', coach: '#3f8f7a', bonus: '#c97f4a' }[type];
  p.block(1, 1, 46, 26, '#5d6475'); p.rect(5, 12, 38, 15, '#14151d'); p.rect(5, 12, 38, 3, '#8b92a3'); p.rect(5, 13, 38, 1, '#6a7183'); p.block(3, 1, 42, 10, c); p.rect(9, 22, 30, 5, '#f0d48a'); p.rect(13, 18, 22, 4, '#a8925f');
}));
const prop = name => cached('prop-' + name, () => sprite(...({ toren: [25, 25], ac: [18, 14], lampion: [13, 15] }[name] || [17, 17]), PROPS[name]));

const SCENES = {
  gang(c, rnd) {
    paintFloor(c, rnd, '#6f8fb5', '#56739a', 28, 22);
    for (const [x, y, rx, ry] of [[52, 232, 17, 7], [168, 128, 13, 6]]) for (let j = -ry; j <= ry; j++) { const half = Math.sqrt(1 - j * j / ry / ry) * rx | 0; c.fillStyle = '#4f7fb8'; c.fillRect(x - half, y + j, half * 2, 1); if (j === -2) { c.fillStyle = '#a9d8f5'; c.fillRect(x - half + 4, y + j, half, 1); } } // genangan
    c.fillStyle = '#cfe0ef88'; // engklek kapur
    const cell = (x, y) => { c.fillRect(x, y, 17, 1); c.fillRect(x, y + 16, 17, 1); c.fillRect(x, y, 1, 17); c.fillRect(x + 16, y, 1, 17); };
    for (const [x, y] of [[102, 250], [102, 234], [94, 218], [110, 218], [102, 202], [94, 186], [110, 186]]) cell(x, y);
    c.fillStyle = '#4a6288'; c.fillRect(150, 258, 20, 10); c.fillStyle = INK; for (let i = 0; i < 6; i++) c.fillRect(152 + i * 3, 260, 1, 6); // saluran air
    paintShade(c);
    paintFence(c, '#c2573f', '#a84534', () => {
      for (let y = 0; y < VH; y += 5) for (const x0 of [0, 210]) { c.fillStyle = '#8f3a30'; c.fillRect(x0, y, 10, 1); c.fillRect(x0 + (y % 10 ? 3 : 7), y, 1, 5); }
      for (let x = 0; x < VW; x += 10) { c.fillStyle = '#8f3a30'; c.fillRect(x, 0, 1, 4); c.fillRect(x + 5, 4, 1, 4); c.fillRect(x, 320, 1, 5); c.fillRect(x + 5, 325, 1, 5); c.fillStyle = '#7f3030'; c.fillRect(x, 9, 1, 5); c.fillRect(x + 5, 14, 1, 5); }
      c.fillStyle = '#8f3a30'; c.fillRect(0, 4, VW, 1); c.fillRect(0, 325, VW, 1); c.fillStyle = '#7f3030'; c.fillRect(0, 13, VW, 1);
    });
    for (const [x, y] of [[16, 24], [198, 92], [15, 176], [203, 240], [17, 312], [196, 314], [70, 316]]) paintTuft(c, x, y);
    paintStamp(c, prop('pot'), -4, 56); paintStamp(c, prop('pot'), 206, 160); paintStamp(c, prop('tong'), 206, 284); paintStamp(c, prop('peti'), -5, 268); paintStamp(c, prop('ac'), 28, 1); paintStamp(c, prop('ac'), 172, 1);
  },
  pasar(c, rnd) {
    paintFloor(c, rnd, '#75609f', '#5a4883', 24, 24);
    for (const [x, y, a, b] of [[30, 96, '#d9487a', '#f5a35c'], [132, 226, '#2f9f9f', '#8fe0c0']]) { // tikar lapak
      c.fillStyle = '#2a1c4c66'; c.fillRect(x + 2, y + 3, 54, 34); c.fillStyle = a; c.fillRect(x, y, 54, 34); c.fillStyle = b; c.fillRect(x + 3, y + 3, 48, 28); c.fillStyle = a; c.fillRect(x + 6, y + 6, 42, 22);
      c.fillStyle = b; for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) c.fillRect(x + 10 + i * 8 + Math.abs(k - 1.5) - 1, y + 13 + k * 2, 6 - Math.abs(k * 2 - 3), 2);
    }
    c.globalAlpha = .55; c.fillStyle = '#6a5592'; c.fillRect(27, 93, 60, 40); c.fillRect(129, 223, 60, 40); c.globalAlpha = 1; // diredam agar tidak bersaing dengan musuh
    paintShade(c);
    paintFence(c, '#4a3a7c', '#3a2c66', () => {
      for (const [y, a] of [[22, '#f0402f'], [98, '#ffc531'], [174, '#2fb5a5'], [250, '#ff6fae']]) for (const x0 of [0, 209]) { // tenda
        for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#fff3dc' : a; c.fillRect(x0, y + i * 7, 11, 7); c.fillStyle = shade(i % 2 ? '#fff3dc' : a, -.25); c.fillRect(x0 ? x0 : 8, y + i * 7, 3, 7); }
        c.fillStyle = INK; c.fillRect(x0, y - 1, 11, 1); c.fillRect(x0, y + 63, 11, 1);
      }
      for (let i = 0; i < 22; i++) { c.fillStyle = i % 2 ? '#fff3dc' : '#f0402f'; c.fillRect(i * 10, 0, 10, 9); c.fillStyle = i % 2 ? '#d9c9c0' : '#b02c3a'; c.fillRect(i * 10, 9, 10, 4); c.fillRect(i * 10 + 2, 13, 6, 2); }
    });
    for (const x of [24, 66, 142, 184]) paintStamp(c, prop('lampion'), x, 11);
    paintStamp(c, prop('peti'), -4, 302); paintStamp(c, prop('peti'), 206, 302);
  },
  mal(c, rnd) {
    paintFloor(c, rnd, '#a998ae', '#8f7f98', 26, 26);
    c.fillStyle = '#8f5f82'; c.fillRect(88, 20, 44, 298); c.fillStyle = '#b98aa5'; for (const x of [90, 128]) c.fillRect(x, 20, 2, 298); c.globalAlpha = .45; c.fillStyle = '#a998ae'; c.fillRect(88, 20, 44, 298); c.globalAlpha = 1; // karpet
    paintShade(c);
    paintFence(c, '#d9c9b8', '#b9a48f', () => {
      for (const [x, a] of [[14, '#e0447c'], [64, '#3f9fa8'], [114, '#e0a33a'], [164, '#7a5fc0']]) { c.fillStyle = INK; c.fillRect(x, 1, 42, 17); c.fillStyle = a; c.fillRect(x + 1, 2, 40, 5); c.fillStyle = '#fff3dc'; c.fillRect(x + 8, 4, 18, 1); c.fillStyle = '#9fd3e0'; c.fillRect(x + 1, 8, 40, 9); c.fillStyle = '#d3eef5'; for (let i = 0; i < 4; i++) c.fillRect(x + 5 + i, 15 - i * 2, 2, 2); c.fillStyle = INK; c.fillRect(x + 20, 8, 1, 9); } // etalase
      for (let y = 22; y < VH; y += 30) for (const x0 of [0, 209]) { c.fillStyle = '#a08c78'; c.fillRect(x0, y, 11, 2); c.fillStyle = '#e0447c'; c.fillRect(x0 + 2, y + 8, 7, 12); c.fillStyle = '#fff3dc'; c.fillRect(x0 + 4, y + 11, 3, 1); c.fillRect(x0 + 4, y + 14, 3, 1); } // spanduk diskon
    });
    paintStamp(c, prop('pot'), -4, 130); paintStamp(c, prop('pot'), 206, 130); paintStamp(c, prop('manekin'), -3, 250); paintStamp(c, prop('manekin'), 206, 70); paintStamp(c, prop('manekin'), 206, 290);
  },
  kolong(c, rnd) {
    paintFloor(c, rnd, '#5f7f78', '#4a665f', 22, 16);
    c.fillStyle = '#3f6f78'; c.fillRect(84, 20, 52, 298); c.fillStyle = '#4f8590'; for (let y = 24; y < 316; y += 11) c.fillRect(88 + y * 7 % 30, y, 14, 1); c.fillStyle = '#39544e'; c.fillRect(82, 20, 3, 298); c.fillRect(135, 20, 3, 298); // saluran air
    c.globalAlpha = .4; c.fillStyle = '#5f7f78'; c.fillRect(84, 20, 52, 298); c.globalAlpha = 1;
    for (const [x, y] of [[30, 110], [166, 210], [40, 270]]) { c.fillStyle = '#4a665f'; c.fillRect(x, y, 24, 14); c.fillStyle = INK; for (let i = 0; i < 6; i++) c.fillRect(x + 3 + i * 3, y + 2, 1, 10); }
    paintShade(c);
    paintFence(c, '#54635f', '#3f4b48', () => {
      for (let y = 0; y < VH; y += 6) for (const x0 of [0, 210]) { c.fillStyle = '#414e4a'; c.fillRect(x0, y, 10, 1); c.fillRect(x0 + (y % 12 ? 3 : 7), y, 1, 6); }
      for (const x of [44, 110, 176]) { for (let d = 9; d > 0; d--) { const half = Math.round(Math.sqrt(81 - d * d)); c.fillStyle = d > 7 ? '#8a9a94' : INK; c.fillRect(x - half, 18 - d, half * 2, 1); } c.fillStyle = '#4f8590'; c.fillRect(x - 5, 16, 10, 3); } // mulut pipa
      c.fillStyle = '#b5673f'; c.fillRect(0, 2, VW, 4); c.fillStyle = '#d98a5c'; c.fillRect(0, 2, VW, 1); c.fillStyle = '#7f4630'; for (let x = 20; x < VW; x += 44) c.fillRect(x, 1, 5, 6);
    });
    for (const [x, y] of [[16, 60], [202, 150], [16, 240], [200, 300]]) paintTuft(c, x, y); paintStamp(c, prop('tong'), -4, 176); paintStamp(c, prop('tong'), 206, 40); paintStamp(c, prop('drum'), 206, 250);
  },
  pelabuhan(c, rnd) {
    for (let y = 12, i = 0; y < VH; y += 13, i++) { c.fillStyle = shade('#8f7458', (rnd() - .5) * .22); c.fillRect(12, y, 196, 13); c.fillStyle = '#6e573f'; c.fillRect(12, y, 196, 1); c.fillRect(40 + i * 71 % 150, y, 1, 13); c.fillStyle = '#5a4632'; for (const x of [17, 203]) c.fillRect(x, y + 6, 1, 1); } // papan dermaga
    c.globalAlpha = .5; c.fillStyle = '#d9b34a'; for (let i = 0; i < 12; i++) c.fillRect(30 + i * 14, 198, 8, 3); c.fillStyle = '#c9b48f'; for (let a = 0; a < 6.3; a += .05) for (const r of [12, 8, 4]) c.fillRect(58 + Math.cos(a) * r | 0, 262 + Math.sin(a) * r | 0, 2, 1); c.globalAlpha = 1; // garis muat dan gulungan tambang
    paintShade(c);
    paintFence(c, '#3f7f9f', '#2f6580', () => {
      c.fillStyle = '#6fb0c8'; for (let y = 24; y < VH; y += 13) for (const x0 of [1, 211]) { c.fillRect(x0 + y % 4, y, 5, 1); c.fillRect(x0 + 2 - y % 3, y + 6, 3, 1); } for (let x = 4; x < VW; x += 17) c.fillRect(x, 324 + x % 3, 7, 1);
      for (const [x, a] of [[12, '#c9553c'], [60, '#3f8f74'], [108, '#d9a33a'], [156, '#4f76a8']]) { c.fillStyle = INK; c.fillRect(x, 0, 47, 18); c.fillStyle = a; c.fillRect(x + 1, 1, 45, 16); c.fillStyle = shade(a, -.3); for (let i = 4; i < 45; i += 4) c.fillRect(x + i, 2, 1, 14); c.fillStyle = shade(a, .3); c.fillRect(x + 1, 1, 45, 1); } // peti kemas
    });
    for (const y of [70, 170, 270]) for (const x of [0, 209]) { c.fillStyle = INK; c.fillRect(x, y, 11, 9); c.fillStyle = '#8d97ab'; c.fillRect(x + 1, y + 1, 9, 4); c.fillStyle = '#5f677a'; c.fillRect(x + 3, y + 5, 5, 3); } // tambatan
    paintStamp(c, prop('jangkar'), 204, 300); paintStamp(c, prop('peti'), -4, 220); paintStamp(c, prop('peti'), 206, 120);
  },
  atap(c, rnd) {
    paintFloor(c, rnd, '#4fae6e', '#469f64', 40, 20); // lapangan futsal di atap
    c.fillStyle = '#d9f5dd'; c.fillRect(20, 30, 180, 2); c.fillRect(20, 308, 180, 2); c.fillRect(20, 30, 2, 280); c.fillRect(198, 30, 2, 280); c.fillRect(20, 168, 180, 2);
    for (let a = 0; a < 6.3; a += .012) { c.fillRect(110 + Math.cos(a) * 34 | 0, 169 + Math.sin(a) * 34 | 0, 2, 2); if (Math.sin(a) > 0) c.fillRect(110 + Math.cos(a) * 44 | 0, 31 + Math.sin(a) * 34 | 0, 2, 2); else c.fillRect(110 + Math.cos(a) * 44 | 0, 308 + Math.sin(a) * 34 | 0, 2, 2); }
    c.globalAlpha = .4; c.fillStyle = '#4fae6e'; c.fillRect(12, 20, 196, 298); c.globalAlpha = 1;
    paintShade(c);
    paintFence(c, '#d9d3e2', '#a79fbc', () => {
      c.fillStyle = '#bdb5cf'; for (let y = 20; y < VH; y += 24) { c.fillRect(0, y, 10, 1); c.fillRect(210, y, 10, 1); } for (let x = 0; x < VW; x += 24) { c.fillRect(x, 0, 1, 7); c.fillRect(x, 320, 1, 10); c.fillStyle = '#8f87a8'; c.fillRect(x, 9, 1, 9); c.fillStyle = '#bdb5cf'; }
    });
    paintStamp(c, prop('toren'), -9, 4); paintStamp(c, prop('toren'), 203, 280); paintStamp(c, prop('ac'), 196, 2); paintStamp(c, prop('pot'), -4, 150); paintStamp(c, prop('pot'), 206, 96); paintStamp(c, prop('ac'), 96, 1);
  },
  stasiun(c, rnd) {
    paintFloor(c, rnd, '#8f9bb0', '#7a869c', 18, 18);
    for (const y of [70, 262]) { c.fillStyle = '#d9b34a'; c.fillRect(12, y, 196, 9); c.fillStyle = '#b8923a'; for (let x = 15; x < 206; x += 5) { c.fillRect(x, y + 2, 2, 2); c.fillRect(x, y + 5, 2, 2); } } // ubin pemandu
    c.fillStyle = '#e3e8f2'; for (const x of [52, 162]) for (let i = 0; i < 6; i++) c.fillRect(x - i, 160 + i * 2, 2 + i * 2, 2); for (const x of [52, 162]) c.fillRect(x - 1, 172, 4, 14); // panah
    c.globalAlpha = .35; c.fillStyle = '#8f9bb0'; c.fillRect(12, 20, 196, 298); c.globalAlpha = 1;
    paintShade(c);
    paintFence(c, '#4a5068', '#e6e2d6', () => {
      for (let y = 2; y < VH; y += 9) for (const x0 of [0, 210]) { c.fillStyle = '#7a5a44'; c.fillRect(x0, y, 10, 4); } // rel di kedua sisi
      c.fillStyle = '#b4bccb'; for (const x of [2, 7, 212, 217]) c.fillRect(x, 8, 1, 312);
      c.fillStyle = '#c9c3b2'; for (let x = 0; x < VW; x += 8) c.fillRect(x, 8, 1, 11); c.fillRect(0, 13, VW, 1); c.fillStyle = '#3f8f7c'; c.fillRect(0, 9, VW, 2);
      for (const x of [34, 152]) { c.fillStyle = INK; c.fillRect(x, 1, 34, 12); c.fillStyle = '#2f6fb0'; c.fillRect(x + 1, 2, 32, 10); c.fillStyle = '#ffffff'; c.fillRect(x + 4, 5, 14, 1); c.fillRect(x + 4, 8, 9, 1); c.fillStyle = '#ffd23a'; c.fillRect(x + 23, 4, 6, 6); }
    });
  },
  pabrik(c, rnd) {
    paintFloor(c, rnd, '#75808c', '#5f6a78', 32, 26);
    for (let y = 12; y < VH; y += 26) for (let x = 0; x < VW; x += 16) { c.fillStyle = '#98a3ae'; c.fillRect(x + 3, y + 3, 1, 1); c.fillStyle = '#4f5a68'; c.fillRect(x + 3, y + 4, 1, 1); }
    for (const y of [150]) { c.fillStyle = '#4d5766'; c.fillRect(12, y, 196, 24); for (let x = 12; x < 208; x += 7) { c.fillStyle = '#5c6777'; c.fillRect(x, y + 2, 5, 20); } c.fillStyle = '#8d97a4'; c.fillRect(12, y, 196, 1); c.fillRect(12, y + 23, 196, 1); } // ban berjalan
    for (let i = 0; i < 49; i++) for (const [x, y] of [[12 + i * 4, 21], [12 + i * 4, 311]]) { c.fillStyle = i % 2 ? '#c9a23a' : '#3c4350'; c.fillRect(x, y, 4, 5); }
    c.fillStyle = '#4f5a68'; c.fillRect(140, 60, 26, 18); c.fillStyle = INK; for (let i = 0; i < 6; i++) c.fillRect(143 + i * 4, 62, 2, 14);
    paintShade(c);
    paintFence(c, '#5d5266', '#4a4154', () => {
      for (const [x, a] of [[1, '#b5673f'], [6, '#6f8f8a'], [211, '#6f8f8a'], [216, '#b5673f']]) { c.fillStyle = a; c.fillRect(x, 8, 4, 322); c.fillStyle = shade(a, .3); c.fillRect(x, 8, 1, 322); c.fillStyle = shade(a, -.35); for (let y = 30; y < VH; y += 44) c.fillRect(x - 1, y, 6, 4); }
      for (const x of [40, 70, 145, 175]) { c.fillStyle = INK; c.fillRect(x, 1, 13, 13); c.fillStyle = '#e8e2d2'; c.fillRect(x + 1, 2, 11, 11); c.fillStyle = '#cf4a3a'; c.fillRect(x + 6, 4, 1, 5); c.fillStyle = INK; c.fillRect(x + 5, 8, 3, 2); }
    });
    paintStamp(c, prop('drum'), -3, 200); paintStamp(c, prop('drum'), 206, 120); paintStamp(c, prop('drum'), 206, 136); paintStamp(c, prop('peti'), -5, 60);
  },
};
const floorImage = scene => cached('floor-' + scene, () => { const c = newCanvas(VW, VH); const q = c.getContext('2d'); SCENES[scene](q, seeded(91));
  const img = q.getImageData(0, 0, VW, VH), d = img.data; // lantai dibuat lebih kalem daripada tokoh
  for (let i = 0; i < d.length; i += 4) { const l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; for (let k = 0; k < 3; k++) d[i + k] = (d[i + k] + (l - d[i + k]) * SOFT_FLOOR) * .9 + 6; }
  q.putImageData(img, 0, 0); return c; });

// ---------- Adegan ----------

// Gambar bergerak untuk prolog, warung, dan perjalanan. `q` = kanvas seni, `t` = tick, `cls` = pemain.
const paint = (q, x, y, w, h, c) => { q.fillStyle = c; q.fillRect(Math.round(x), Math.round(y), w, h); };
const stamp = (q, image, x, y, k = 1) => q.drawImage(image, Math.round(x), Math.round(y), image.width * k, image.height * k);
function paintSky(q, colors) { const n = colors.length, h = Math.ceil(VH / n); colors.forEach((c, i) => { paint(q, 0, i * h, VW, h, c); for (let x = 0; x < VW; x += 4) if (i) paint(q, x + i % 2 * 2, i * h - 2, 2, 2, c); }); }
function paintStars(q, t) { for (let i = 0; i < 34; i++) if ((t + i * 23) % 130 > 12) paint(q, i * 67 % 220, i * 41 % 110, 1, 1, i % 4 ? '#8f97b5' : '#e8e4cf'); }
function paintCity(q, base, color, win, off, seed) { // deretan gedung yang bisa digulir mulus
  const span = 11 * 34;
  for (let k = -1; k < 2; k++) for (let i = 0; i < 11; i++) {
    const x = i * 34 + k * span - off % span, h = 44 + (i * seed * 37 % 70), w = 26 + i * seed % 9;
    if (x > VW || x + w < 0) continue;
    paint(q, x, base - h, w, h + 4, color); paint(q, x, base - h, w, 1, shade(color, .2)); if (i % 3 === 0) paint(q, x + w / 2, base - h - 9, 1, 9, color);
    for (let y = base - h + 6; y < base - 6; y += 8) for (let c = 4; c < w - 5; c += 7) if ((i * 5 + c * 3 + y) % 7 < 3) paint(q, x + c, y, 3, 4, win);
  }
}
function paintWheel(q, x, y, r, t) { for (let a = 0; a < 6.28; a += .16) paint(q, x + Math.cos(a) * r, y + Math.sin(a) * r, 2, 2, '#22242e'); for (let i = 0; i < 3; i++) { const a = t * .16 + i * 1.05; for (let d = -r + 1; d < r; d++) paint(q, x + Math.cos(a) * d, y + Math.sin(a) * d, 1, 1, '#9aa3b8'); } paint(q, x - 1, y - 1, 3, 3, '#d8aa57'); }
function paintRoad(q, y, t, speed) { paint(q, 0, y, VW, VH - y, '#3a3f50'); paint(q, 0, y, VW, 2, '#5a6076'); for (let i = -1; i < 7; i++) paint(q, i * 40 - t * speed % 40, y + 20, 20, 3, '#c9b27a'); for (let i = -1; i < 4; i++) { const x = i * 84 - t * speed % 84 + 60; paint(q, x, y - 62, 2, 62, '#2a2e3c'); paint(q, x - 8, y - 62, 10, 2, '#2a2e3c'); paint(q, x - 10, y - 60, 6, 3, '#f3dc9a'); q.globalAlpha = .12; for (let k = 0; k < 8; k++) paint(q, x - 11 - k * 2, y - 56 + k * 7, 8 + k * 4, 7, '#f3dc9a'); q.globalAlpha = 1; } }
const NIGHT = ['#232842', '#2a3050', '#343a5e', '#414568', '#54506f', '#6a5c74'], small = (q, s, x, y, color = '#f5f3ea', k = 1) => { const i = textImage(s, color, k, INK); q.drawImage(i, Math.round(x - i.width / 2), Math.round(y - i.height / 2)); };
function paintStall(q, t) { // warung Bu Tari, juga markas
  paint(q, 0, 0, VW, VH, '#3a3346'); for (let y = 0; y < 200; y += 12) for (let x = y / 12 % 2 * -10; x < VW; x += 20) paint(q, x, y, 19, 11, '#443b50');
  for (let i = 0; i < 11; i++) { paint(q, i * 20, 22, 20, 16, i % 2 ? '#e0d6c0' : '#b0564c'); paint(q, i * 20 + 2, 38, 16, 4, i % 2 ? '#c9bea8' : '#91443f'); } paint(q, 0, 18, VW, 4, '#2a2430');
  for (const x of [44, 110, 176]) { paint(q, x, 42, 1, 14, INK); paint(q, x - 4, 56, 9, 7, '#f3dc9a'); q.globalAlpha = .12 + Math.sin(t * .06 + x) * .02; for (let k = 0; k < 9; k++) paint(q, x - 8 - k * 5, 62 + k * 10, 17 + k * 10, 10, '#f3dc9a'); q.globalAlpha = 1; }
  paint(q, 24, 78, 172, 3, '#6b4a34'); for (const [i, k] of ['kopi', 'isotonik', 'gorengan', 'nasipadang', 'es'].entries()) stamp(q, artSprite(k).image, 30 + i * 34, 52);
  stamp(q, npcSprite('tari').image, 94, 100 + (t >> 5 & 1));
  paint(q, 0, 134, VW, 40, '#8a6142'); paint(q, 0, 134, VW, 4, '#b58860'); for (let x = 0; x < VW; x += 22) paint(q, x, 138, 1, 36, '#6b4a34');
  for (const [x, k] of [[26, 'nasipadang'], [166, 'kopi']]) { stamp(q, artSprite(k).image, x, 112); for (let s = 0; s < 3; s++) paint(q, x + 11 + Math.sin(t * .07 + s) * 3, 108 - (t * .3 + s * 8) % 22, 1, 3, '#c9c3cf'); }
  paint(q, 0, 174, VW, VH, '#4a4256'); for (let y = 174; y < VH; y += 16) paint(q, 0, y, VW, 1, '#3f384a');
}
const CUTS = {
  kota(q, t) {
    paintSky(q, NIGHT); paintStars(q, t); for (let r = 13; r > 0; r--) paint(q, 176 - Math.sqrt(169 - r * r), 34 - r, 2 * Math.sqrt(169 - r * r), 1, '#e8dfc0'), paint(q, 176 - Math.sqrt(169 - r * r), 33 + r, 2 * Math.sqrt(169 - r * r), 1, '#e8dfc0');
    paintCity(q, 250, '#333a58', '#565c80', t * .08, 3); paint(q, 88, 78, 44, 180, '#464d70'); paint(q, 84, 72, 52, 8, '#5a6188'); for (let i = 0; i < 12; i++) paint(q, 110 - i * 2, 48 + i * 2, i * 4 + 1, 2, '#5a6188');
    for (let d = -18; d <= 18; d++) { const h = Math.floor(Math.sqrt(324 - d * d)); paint(q, 110 - h, 104 + d, h * 2 + 1, 1, '#f1ead2'); } for (let i = 0; i < 12; i++) paint(q, 109.5 + Math.sin(i * .5236) * 15, 103.5 - Math.cos(i * .5236) * 15, 2, 2, INK);
    for (let d = 0; d < 13; d++) paint(q, 110 - d * .1, 104 - d, 2, 1, INK); for (let d = 0; d < 9; d++) paint(q, 110 - d * .12, 104 - d, 2, 1, INK);
    const s = -0.1 + (t % 50 < 6 ? .1 : 0); for (let d = 0; d < 15; d++) paint(q, 110 + Math.sin(s) * d, 104 - Math.cos(s) * d, 1, 1, '#c25548'); // jarum detik tersangkut
    small(q, '23.59', 110, 136, '#f0cf7a', 2); paintCity(q, 290, '#262b42', '#8a7a58', t * .2, 5); paint(q, 0, 290, VW, 40, '#1f2334'); if (t % 60 < 30) paint(q, 27, 100, 3, 3, '#e07466');
  },
  inti(q, t) {
    paint(q, 0, 0, VW, VH, '#1f2430'); for (let i = 0; i < 12; i++) { paint(q, 0, 24 + i * 20, VW, 1, '#31405a'); paint(q, 10 + i * 20, 0, 1, VH, '#31405a'); }
    for (let i = 0; i < 12; i++) { const p = (t * 1.4 + i * 61) % 260 - 20; paint(q, p, 23 + i * 20, 9, 3, '#82a9cc'); paint(q, 9 + i * 20, (t * 1.1 + i * 47) % 300 - 20, 3, 9, '#5f7fa8'); }
    const image = foeSprite('inti', t >> 4 & 1, t % 200 > 150).image; q.globalAlpha = .5; paint(q, 46, 60, 128, 120, '#1a1e2a'); q.globalAlpha = 1; stamp(q, image, 38, 56, 2); small(q, 'MENGHITUNG' + '.'.repeat(t >> 4 & 3), 110, 202, '#9cc3e0');
  },
  pantul(q, t) {
    paintSky(q, NIGHT); paintStars(q, t); paint(q, 0, 40, 46, 220, '#8a5348'); paint(q, 174, 40, 46, 220, '#8a5348'); for (let y = 40; y < 250; y += 8) for (const x of [0, 174]) { paint(q, x, y, 46, 1, '#6e3f38'); for (let k = y / 8 % 2 * 7; k < 46; k += 14) paint(q, x + k, y, 1, 8, '#6e3f38'); }
    paint(q, 46, 232, 128, 100, '#4a5066'); paint(q, 46, 232, 128, 2, '#646b84'); const on = t < 150 || t % 24 < 4 && t < 220; paint(q, 152, 96, 3, 138, '#2a2e3c'); paint(q, 138, 94, 17, 3, '#2a2e3c'); paint(q, 134, 97, 12, 5, on ? '#f6e3a0' : '#565b6e');
    if (on) { q.globalAlpha = .13; for (let k = 0; k < 13; k++) paint(q, 132 - k * 3, 102 + k * 10, 16 + k * 6, 10, '#f3dc9a'); q.globalAlpha = 1; }
    const path = [[70, 214], [165, 168], [52, 118], [140, 92]], s = Math.min(2.999, t / 50), i = Math.floor(s), k = s - i, at = t < 150 ? [path[i][0] + (path[i + 1][0] - path[i][0]) * k, path[i][1] + (path[i + 1][1] - path[i][1]) * k] : [140 + (t - 150) * .4, Math.min(226, 92 + (t - 150) ** 2 * .05)];
    for (let j = 0; j < Math.min(i + (t < 150 ? 0 : 1), 3); j++) for (let d = 0; d < 1; d += .05) paint(q, path[j][0] + (path[j + 1][0] - path[j][0]) * d, path[j][1] + (path[j + 1][1] - path[j][1]) * d, 2, 2, '#efcd6c');
    stamp(q, npcSprite('anak').image, 54, 202); stamp(q, ballSprite('futsal', 5, t * .12, -.6, 0, 0).image, at[0] - 7, at[1] - 7); if (t > 150 && t < 190) for (let j = 0; j < 8; j++) paint(q, 140 + Math.cos(j) * (t - 150) * .7, 98 + Math.sin(j) * (t - 150) * .7, 2, 2, '#f5edd0');
  },
  warung(q, t) { paintStall(q, t); ['sueb', 'yono', 'tikno'].forEach((c, i) => { paint(q, 40 + i * 56, 198, 26, 4, '#b58860'); paint(q, 51 + i * 56, 202, 4, 14, '#6b4a34'); stamp(q, heroSprite(c, (t >> 5) + i & 1, false).image, 37 + i * 56, 170); }); },
  markas(q, t, cls) { paintStall(q, t); paint(q, 96, 200, 28, 4, '#b58860'); paint(q, 108, 204, 4, 14, '#6b4a34'); stamp(q, heroSprite(cls, t >> 5 & 1, false).image, 94, 172); },
  becak(q, t, cls) {
    paintSky(q, ['#2a2750', '#35305e', '#453a6c', '#5a4575', '#75527a', '#8f6078']); paintStars(q, t); paintCity(q, 210, '#3a3560', '#8a6f86', t * .4, 3); paintCity(q, 222, '#2d2a4a', '#c99a6a', t * .9, 5); paintRoad(q, 218, t, 2.2);
    const y = 178 + (t >> 3 & 1); paint(q, 70, y + 18, 62, 4, '#b0564c'); paint(q, 64, y + 4, 30, 22, '#b0564c'); paint(q, 64, y + 4, 30, 3, '#d98a6a'); paint(q, 60, y - 16, 36, 5, '#e0b35a'); paint(q, 62, y - 11, 2, 16, '#6b4a34'); paint(q, 93, y - 11, 2, 16, '#6b4a34');
    stamp(q, heroSprite(cls, 0, false).image, 63, y - 12); paint(q, 64, y + 14, 30, 12, '#964840'); stamp(q, npcSprite('ujang').image, 116, y - 14); paint(q, 112, y + 12, 22, 3, '#22242e'); paintWheel(q, 74, y + 32, 11, -t); paintWheel(q, 92, y + 32, 11, -t); paintWheel(q, 136, y + 32, 11, -t);
  },
  eskalator(q, t, cls) {
    paint(q, 0, 0, VW, VH, '#3f384f'); for (let i = 0; i < 4; i++) { const x = i * 58 - 4; paint(q, x, 46, 50, 58, INK); paint(q, x + 2, 48, 46, 54, '#5a6f86'); paint(q, x + 2, 48, 46, 13, ['#a8456c', '#3f8088', '#b08540', '#6a58a0'][i]); small(q, ['50%', '70%', '90%', '120%'][i], x + 25, 55); stamp(q, foeSprite('manekin', (t >> 5) + i & 1).image, x + 9, 68); } paint(q, 0, 104, VW, 5, '#75647f');
    if (t % 80 < 60) small(q, 'OBRAL SAMPAI 23.59', 110, 124, '#f0cf7a'); paint(q, 0, 270, VW, 60, '#584c66'); for (let x = 0; x < VW; x += 22) paint(q, x, 270, 11, 60, '#62566f');
    const at = x => 278 - x * .62; for (let x = -14 + t * .5 % 14; x < 234; x += 14) { const y = at(x + 7); paint(q, x, y, 15, 90, '#2f3442'); paint(q, x, y, 15, 3, '#aab3c4'); paint(q, x + 13, y + 3, 1, 6, '#6a7387'); } // anak tangga naik
    stamp(q, heroSprite(cls, 0, false).image, 112, at(128) - 29); stamp(q, npcSprite('ujang').image, 64, at(80) - 29);
    for (let x = 0; x < VW; x += 2) { paint(q, x, at(x) + 12, 2, 4, '#23252f'); paint(q, x, at(x) + 16, 2, 2, '#b0564c'); paint(q, x, at(x) + 18, 2, 60, '#4a5268'); } // pegangan depan
  },
  pipa(q, t, cls) { // meluncur turun di dalam pipa
    paint(q, 0, 0, VW, VH, '#1c2a2c'); for (let i = 9; i >= 0; i--) { const z = (i + t * .05 % 1) / 10, r = Math.max(4, 200 * z ** 1.6), x = 110 + Math.sin(t * .02 + z * 3) * 22 * (1 - z), y = 150 + Math.cos(t * .017 + z * 2) * 16 * (1 - z); q.fillStyle = shade('#4f7a72', -.75 + Math.round(z * 14) / 20); for (let d = -Math.round(r); d <= r; d += 2) { const half = Math.sqrt(Math.max(0, r * r - d * d)); q.fillRect(Math.round(x - half), Math.round(y + d), Math.round(half * 2), 2); } }
    for (let i = 0; i < 26; i++) { const a = i * 2.4, z = (t * .02 + i * .137) % 1, r = 12 + z * z * 170; paint(q, 110 + Math.cos(a) * r, 150 + Math.sin(a) * r, 1 + z * 3, 1 + z * 3, '#9fd0d0'); }
    const x = 78 + Math.sin(t * .07) * 12, y = 148 - Math.abs(Math.sin(t * .1)) * 7; stamp(q, heroSprite(cls, t >> 3 & 1, false, 'angkat').image, x, y, 2); for (let i = 0; i < 9; i++) paint(q, x + 2 + i * 7, y + 60 + (i + (t >> 2)) % 3 * 3, 5, 3, '#cfeaea'); if (t % 50 < 34) small(q, 'WUUUSSS', 110, 70, '#f5f3ea', 2);
  },
  perahu(q, t, cls) {
    paintSky(q, ['#1f2a44', '#263552', '#304463', '#3d5672', '#50697d', '#6a7d86']); paintStars(q, t); for (let d = -15; d <= 15; d++) { const half = Math.floor(Math.sqrt(225 - d * d)); paint(q, 168 - half, 66 + d, half * 2 + 1, 1, '#efe6c8'); }
    paintCity(q, 176, '#2b3a54', '#7d8a92', t * .15, 3); for (const [x, h] of [[18, 74], [120, 92]]) { paint(q, x, 176 - h, 4, h, '#39465f'); paint(q, x - 12, 176 - h, 46, 4, '#39465f'); paint(q, x + 28, 180 - h, 1, 24, '#6a7690'); paint(q, x + 22, 204 - h, 13, 8, '#a8543f'); } // derek
    paint(q, 0, 176, VW, VH, '#2c5068'); for (let i = 0; i < 60; i++) { const y = 180 + i * 37 % 148; paint(q, (i * 53 + t * (.2 + y * .002)) % 240 - 12, y, 5 + y % 9, 1, i % 3 ? '#4f7f98' : '#7fb0c2'); } for (let y = 178; y < 300; y += 5) paint(q, 162 + Math.sin(y + t * .05) * 5, y, 14, 2, '#8fa9a8'); // pantulan bulan
    const y = 200 + Math.round(Math.sin(t * .05) * 3); stamp(q, heroSprite(cls, 0, false).image, 68, y - 18); stamp(q, npcSprite('ujang').image, 122, y - 18); for (let i = 0; i < 15; i++) { paint(q, 48 + i, y + 8 + i, 124 - i * 2, 1, INK); paint(q, 50 + i, y + 8 + i, 120 - i * 2, 1, i < 3 ? '#d9a35a' : i % 5 ? '#95603f' : '#75462c'); } const s = Math.sin(t * .08); for (let d = 0; d < 34; d++) paint(q, 146 + d * .55 * (1 + s * .4), y + d, 2, 2, '#c9a06a');
  },
  lift(q, t, cls) {
    paint(q, 0, 0, VW, VH, '#39404f'); for (let i = -1; i < 6; i++) { const y = (t * 1.5 + i * 70) % 420 - 70; paint(q, 0, y, VW, 8, '#545d70'); paint(q, 0, y + 8, VW, 2, '#2a2f3b'); for (const x of [10, 182]) { paint(q, x, y + 22, 28, 34, '#4a5263'); paint(q, x + 4, y + 26, 20, 26, (i + (t * 1.5 / 420 | 0)) % 2 ? '#e0c580' : '#333a49'); } }
    paint(q, 50, 0, 4, VH, '#262b36'); paint(q, 166, 0, 4, VH, '#262b36'); paint(q, 106, 0, 2, 90, '#8d97ab'); paint(q, 112, 0, 2, 90, '#8d97ab'); const y = 88 + (t % 46 < 3 ? 1 : 0);
    paint(q, 58, y, 104, 118, INK); paint(q, 60, y + 2, 100, 114, '#8a7a62'); paint(q, 60, y + 2, 100, 10, '#c9a35a'); paint(q, 64, y + 16, 92, 88, '#5d5346'); paint(q, 64, y + 104, 92, 12, '#75664f'); for (let x = 70; x < 156; x += 12) paint(q, x, y + 16, 1, 88, '#6b604f');
    stamp(q, heroSprite(cls, t >> 5 & 1, false).image, 70, y + 70); stamp(q, npcSprite('broto').image, 116, y + 70); paint(q, 92, y - 2, 36, 15, INK); small(q, 'LT ' + (1 + Math.floor(t / 47) % 12), 110, y + 6, '#f0cf7a');
  },
  ojek(q, t, cls) {
    paintSky(q, ['#22304a', '#2a3b56', '#355063', '#46636c', '#5f7571', '#7f8a78']); paintStars(q, t); paintCity(q, 230, '#2f4356', '#6f8a88', t * .6, 5); paint(q, 0, 222, VW, 6, '#6a7283'); for (let i = -1; i < 4; i++) paint(q, i * 80 - t * 1.6 % 80 + 30, 228, 14, 110, '#4d5565'); paintRoad(q, 204, t, 3.4); paint(q, 0, 238, VW, 8, '#59617a'); paint(q, 0, 246, VW, VH, '#39445a');
    const y = 172 + Math.round(Math.abs(Math.sin(t * .16)) * 3) * -1; paintWheel(q, 78, 208, 11, -t * 1.6); paintWheel(q, 136, 208, 11, -t * 1.6); paint(q, 74, y + 24, 62, 7, '#b0564c'); paint(q, 66, y + 18, 34, 6, '#2e3242'); paint(q, 118, y + 10, 16, 18, '#c96a58'); paint(q, 130, y + 6, 3, 12, '#9aa3b8'); paint(q, 138, y + 16, 6, 5, '#f3dc9a'); q.globalAlpha = .16; for (let k = 0; k < 8; k++) paint(q, 144 + k * 10, y + 14 - k, 10, 8 + k * 3, '#f3dc9a'); q.globalAlpha = 1;
    stamp(q, heroSprite(cls, 0, false).image, 62, y - 12); stamp(q, npcSprite('ujang').image, 92, y - 12); for (let i = 0; i < 4; i++) paint(q, 50 - (t * 2 + i * 13) % 44, y + 26 - i * 2, 4 - i % 2, 2, '#8f97ab');
  },
  gerbong(q, t, cls) {
    paintSky(q, ['#262a3a', '#2c3242', '#363a4a', '#453f4c', '#57464c', '#6b4f4a']); paintCity(q, 212, '#31323f', '#8a6a50', t * 1.2, 3); for (const [x0, h] of [[30, 92], [120, 112]]) { const x = (x0 - t * .5 % 260 + 260) % 260 - 20; paint(q, x, 212 - h, 12, h, '#3d3a44'); for (let i = 0; i < 4; i++) paint(q, x + i * 4 - (t * .2 % 8), 204 - h - i * 7, 9 + i * 3, 5, '#57525e'); }
    paint(q, 0, 222, VW, VH, '#3a3d4a'); paint(q, 0, 220, VW, 2, '#9aa3b8'); for (let i = -1; i < 15; i++) paint(q, i * 16 - t * 4 % 16, 224, 8, 4, '#6b4a34'); const y = 138 + (t % 20 < 2 ? 1 : 0);
    paint(q, -10, y, 240, 72, INK); paint(q, -10, y + 2, 240, 68, '#6f8bb0'); paint(q, -10, y + 2, 240, 5, '#93abc9'); paint(q, -10, y + 50, 240, 6, '#e0b35a'); for (let i = 0; i < 4; i++) { const x = 8 + i * 54; paint(q, x, y + 12, 42, 32, INK); paint(q, x + 2, y + 14, 38, 28, '#f0dba0'); } q.save(); q.beginPath(); q.rect(64, y + 14, 38, 28); q.clip(); stamp(q, heroSprite(cls, t >> 5 & 1, false).image, 67, y + 14); q.restore(); for (const x of [24, 60, 150, 190]) paintWheel(q, x, y + 76, 7, -t * 2);
    for (let i = -1; i < 3; i++) { const x = i * 120 - t * 5 % 120 + 100; paint(q, x, 60, 4, 170, '#23252f'); paint(q, x - 12, 66, 28, 3, '#23252f'); }
  },
  cadangan(q, t) {
    paint(q, 0, 0, VW, VH, '#1d2230'); for (let y = 0; y < VH; y += 4) paint(q, 0, y, VW, 1, '#232a3b'); const n = Math.min(150, t * 1.1); // kota disusun ulang dari balok
    for (let i = 0; i < n; i++) { const c = i % 15, row = 9 - Math.floor(i / 15), drop = Math.max(0, 14 - (n - i)) * 7; if ((c * 7 + row * 3) % 10 < row) continue; paint(q, 5 + c * 14, 108 + row * 11 - drop, 13, 10, ['#4d6a8a', '#5b7899', '#42597a'][(c + row) % 3]); paint(q, 9 + c * 14, 111 + row * 11 - drop, 3, 4, (c * row + i) % 3 ? '#2a3548' : '#e0c580'); }
    small(q, t % 40 < 30 ? '23.59' : '23.58', 110, 70, '#9cc3e0', 4); small(q, `MEMULIHKAN ${Math.min(100, Math.round(n / 1.5))}%`, 110, 100, '#82a9cc'); if (t % 37 < 4) stamp(q, q.canvas, (t % 5) - 2, 0);
  },
};
