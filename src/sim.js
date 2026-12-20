'use strict';
// Aturan permainan murni: tanpa DOM, tanpa audio. Tampilan (game.js) membaca state
// dan menguras fight.events. Semua state berupa data polos sehingga aman di-JSON-kan.

const W = 400, H = 600, ORIGIN = { x: 200, y: 512 }, HERO = { x: 200, y: 578, r: 20 };
// Urutan tempat dalam satu putaran kota. `rooms` = jumlah ruangan, dan ruangan terakhirnya dijaga bos.
const PLACES = [
  { scene: 'gang', name: 'Gang Sempit', rooms: 6, boss: 'motor' },
  { scene: 'pasar', name: 'Pasar Malam', rooms: 6, boss: 'juragan' },
  { scene: 'mal', name: 'Mal Kosong', rooms: 7, boss: 'ratu' },
  { scene: 'atap', name: 'Atap Kota', rooms: 7, boss: 'ekskavator' },
  { scene: 'kolong', name: 'Kolong Kota', rooms: 7, boss: 'buaya' },
  { scene: 'pelabuhan', name: 'Pelabuhan Lama', rooms: 7, boss: 'kapten' },
  { scene: 'stasiun', name: 'Stasiun Terakhir', rooms: 8, boss: 'kereta' },
  { scene: 'pabrik', name: 'Kawasan Pabrik', rooms: 8, boss: 'inti' },
];
const BOSSES = PLACES.map(p => p.boss), LOOP = PLACES.reduce((n, p) => n + p.rooms, 0);
// Letak sebuah ruangan: putaran ke-, tempat ke-, dan urutannya di tempat itu (mulai dari 1).
function spot(floor) {
  const n = Math.max(0, floor - 1); let act = 0, step = n % LOOP;
  while (step >= PLACES[act].rooms) step -= PLACES[act++].rooms;
  return { loop: Math.floor(n / LOOP), act, step: step + 1, rooms: PLACES[act].rooms };
}
// Tingkat kesulitan. Tumbuh lebih pelan daripada nomor ruangan karena satu putaran kota panjang.
const PACE = .94, stage = run => 1 + Math.max(0, run.floor - 1) * PACE;

const pick = list => list[Math.floor(Math.random() * list.length)];
function sample(list, n) {
  const pool = [...list], out = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}

// ---------- Data ----------

const CLASSES = {
  sueb: {
    name: 'Jagoan Bola', text: 'Ekspresif dan lebay. Mulai tiap giliran dengan 3 block.',
    ball: 'Bola Sepak', ballText: 'Besar dan berat. Mendorong musuh; kalau membentur sesuatu, kena +50% damage.',
    skill: 'tendangan',
    stats: { maxHP: 100, damage: 12, block: 3, push: 14, slam: .5 },
  },
  yono: {
    name: 'Legenda Tenis', text: 'Bijak, kadang ngelawak. 8% kritis, garis bidik lebih panjang.',
    ball: 'Bola Tenis', ballText: 'Rally: dua pantulan dinding beruntun membuat pukulan berikutnya jadi smash, pasti kritis.',
    skill: 'break',
    stats: { maxHP: 112, damage: 8, crit: .08, sight: 4, rally: 2, block: 1 },
  },
  tikno: {
    name: 'Bintang Basket', text: 'Angkuh tapi jago. Pukulannya membakar, 3 block tiap giliran.',
    ball: 'Bola Basket', ballText: 'Makin panas, makin membakar. Apinya menjalar saat musuh tumbang. Pemadam cuma menghapus separuh panasnya.',
    skill: 'dunk',
    stats: { maxHP: 115, damage: 14, block: 3, burn: 7, ember: 2, spread: .7 },
  },
};

// Jurus bisa ditukar dan dinaikkan levelnya di Coach Deni. `k` = pengali dari level jurus.
const SKILLS = {
  tendangan: { name: 'Salto Raja', art: 'sepatu', text: 'Semua bola melesat lurus ke musuh terdekat, +4 block.', use(run, fight, k) {
    fight.block += Math.round(4 * k);
    for (const b of fight.balls) {
      const [target] = nearestFoes(fight, b);
      if (!target) continue;
      const a = Math.atan2(target.y - b.y, target.x - b.x);
      b.vx = Math.cos(a) * SPEED; b.vy = Math.sin(a) * SPEED; b.left = Math.max(b.left, 3); b.power *= .85 + k * .15;
    }
  } },
  break: { name: 'Main Ganda', art: 'bolatenis', text: 'Setiap bola pecah menjadi dua.', use(run, fight, k) {
    fight.balls = fight.balls.flatMap(b => {
      const a = Math.atan2(b.vy, b.vx);
      return [-.35, .35].map((t, i) => ({ ...b, ...(i ? { n: b.n || 1, caught: true } : {}), /* salinan tidak memberi block atau memulihkan HP lagi */ power: b.power * .75 * (.8 + k * .2), vx: Math.cos(a + t) * SPEED, vy: Math.sin(a + t) * SPEED }));
    }).slice(0, 20);
  } },
  dunk: { name: 'Slam Dunk', art: 'ring', text: 'Setiap bola menghantam dan menyemburkan api ke sekitarnya.', use(run, fight, k) {
    for (const b of fight.balls) for (const e of fight.enemies)
      if (solid(e) && Math.hypot(e.x - b.x, e.y - b.y) < (has(run, 'ring') ? 150 : 90) + e.r) { hurt(run, fight, e, ballDamage(run, b) * 1.7 * k); e.burn += burnOf(run, fight, b); }
  } },
  turbo: { name: 'Turbo', art: 'knalpot', text: 'Semua bola +3 panas dan +2 jatah pantulan.', use(run, fight, k) { for (const b of fight.balls) { b.heat += Math.round(3 * k); b.left += Math.round(2 * k); } } },
  setrum: { name: 'Setrum', art: 'baterai', text: 'Semua musuh tersengat 60% damage bola utama.', use(run, fight, k) { const dmg = ballDamage(run, fight.balls[0]) * .6 * k; for (const e of fight.enemies) if (solid(e)) hurt(run, fight, e, dmg); } },
  esmambo: { name: 'Es Mambo', art: 'es', text: 'Membekukan dua musuh terdekat dari bola utama.', use(run, fight, k) { for (const e of nearestFoes(fight, fight.balls[0]).filter(e => !e.frozen && !e.immune).slice(0, Math.round(1 + k))) { e.frozen = true; fight.events.push({ t: 'freeze', x: e.x, y: e.y }); } } },
  pagar: { name: 'Pagar Badan', art: 'jaket', text: 'Langsung mendapat 12 block.', use(run, fight, k) { fight.block += Math.round(12 * k); } },
};
const nearestFoes = (fight, b) => fight.enemies.filter(solid).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y));
const skillPrice = run => 35 + 25 * (run.skillLv - 1);

// `from` = ruangan pertama musuh ini boleh muncul.
const ENEMIES = {
  geng:       { name: 'Anak Geng', hp: 24, atk: 3, r: 22, from: 1, text: 'Datang bergerombol dan kadang bergeser ke celah terdekat.' },
  drone:      { name: 'Drone Liar', hp: 17, atk: 3, r: 18, from: 1, text: 'Terbang ke tempat lain setiap giliran.' },
  bom:        { name: 'Bom Jalan', hp: 12, atk: 0, r: 19, from: 3, text: 'Pukul sampai meledak untuk melukai tetangganya. Kalau hitungannya habis, kamu yang kena.' },
  tameng:     { name: 'Penjaga Tameng', hp: 30, atk: 4, r: 23, from: 4, text: 'Tamengnya menahan 70% pukulan dari bawah. Pantulkan bola ke atas atau sampingnya.' },
  robot:      { name: 'Robot Baja', hp: 26, atk: 4, r: 23, from: 7, text: 'Hanya bola dengan panas 3 atau lebih yang benar-benar merusak bajanya.' },
  teknisi:    { name: 'Teknisi', hp: 20, atk: 1, r: 20, from: 9, text: 'Memulihkan musuh lain setiap giliran. Dahulukan dia.' },
  ninja:      { name: 'Ninja Neon', hp: 24, atk: 5, r: 21, from: 11, text: 'Menghilang dan tembus bola setiap giliran kedua, selama masih punya teman.' },
  kardus:     { name: 'Robot Kardus', hp: 26, atk: 4, r: 23, from: 20, text: 'Saat tumbang, pecah menjadi dua robot mini.' },
  pemadam:    { name: 'Pemadam', hp: 28, atk: 4, r: 22, from: 22, text: 'Setiap pukulan padanya mendinginkan bola sampai panas 0. Sisakan dia untuk terakhir.' },
  magnet:     { name: 'Robot Magnet', hp: 38, atk: 3, r: 22, from: 41, text: 'Membelokkan bola yang lewat di dekatnya. Garis bidik sudah memperhitungkannya.' },
  dj:         { name: 'DJ Jalanan', hp: 22, atk: 2, r: 21, from: 43, text: 'Setiap giliran menaikkan serangan semua temannya. Dahulukan dia.' },
  sniper:     { name: 'Penembak Jitu', hp: 22, atk: 6, r: 20, from: 49, text: 'Satu giliran membidik, giliran berikutnya menembak sangat keras.' },
  manekin:    { name: 'Manekin', hp: 26, atk: 4, r: 21, from: 13, text: 'Pukulan pertama tiap giliran hampir tidak terasa. Pukulan kedua dan seterusnya penuh.' },
  satpam:     { name: 'Satpam Mal', hp: 30, atk: 3, r: 22, from: 15, text: 'Musuh di dalam lingkarannya hanya menerima separuh damage. Dahulukan dia.' },
  tikus:      { name: 'Tikus Got', hp: 14, atk: 3, r: 17, from: 27, text: 'Setiap giliran ketiga memanggil satu tikus lagi, sampai ada empat.' },
  belut:      { name: 'Belut Listrik', hp: 27, atk: 4, r: 20, from: 29, text: 'Menyetrum bola: setiap pukulan padanya memakan 2 jatah pantulan tambahan.' },
  kepiting:   { name: 'Kepiting Dermaga', hp: 31, atk: 5, r: 23, from: 34, text: 'Capitnya menahan 70% pukulan dari samping. Pukul dari atas atau bawah.' },
  camar:      { name: 'Camar Maling', hp: 20, atk: 4, r: 19, from: 36, text: 'Mencuri satu barang di arena setiap akhir giliran, lalu pulih. Ambil barangnya duluan.' },
  celengan:   { name: 'Celengan', hp: 13, atk: 0, r: 20, from: Infinity, gold: 7, text: 'Tidak menyerang. Pecahkan sebanyak mungkin dalam tiga tembakan.' },
  mini:       { name: 'Robot Mini', hp: 9, atk: 2, r: 15, from: Infinity, text: 'Pecahan Robot Kardus, atau rakitan INTI.' },
  motor:      { name: 'Ketua Geng Motor', hp: 110, atk: 6, r: 42, boss: true, text: 'Ngebut ke tempat lain setiap giliran dan memanggil anak geng setiap dua giliran.' },
  juragan:    { name: 'Juragan Kota', hp: 150, atk: 8, r: 40, boss: true, pal: 'drone', text: 'Nyaris tidak tersentuh selama anak buahnya masih ada. Memalak 4 koin setiap giliran.' },
  ratu:       { name: 'Ratu Diskon', hp: 190, atk: 8, r: 40, boss: true, pal: 'manekin', text: 'Pukulan pertama tiap giliran didiskon 60%. Tiap pukulan berikutnya 30% lebih mempan, jadi pukul dia berkali-kali.' },
  ekskavator: { name: 'Mecha Keruk', hp: 215, atk: 8, r: 44, boss: true, text: 'Setiap giliran ketiga menghantam keras dan merobohkan satu dinding. Siapkan block.' },
  buaya:      { name: 'Buaya Kolong', hp: 220, atk: 8, r: 42, boss: true, pal: 'tikus', text: 'Setiap giliran kedua menyelam dan tidak bisa dipukul, lalu muncul dengan gigitan keras. Tanpa anak buah, ia tidak bisa menyelam.' },
  kapten:     { name: 'Kapten Kontainer', hp: 230, atk: 7, r: 42, boss: true, pal: 'kepiting', text: 'Menjatuhkan satu peti tiap giliran, paling banyak tiga. Tiap peti menambah 25% serangannya. Pecahkan dengan dua pantulan.' },
  kereta:     { name: 'Kereta Terakhir', hp: 200, atk: 9, r: 43, boss: true, pal: 'pemadam', text: 'Memindahkan jalur: semua dinding bertukar sisi setiap giliran. Ingat posisi cerminannya.' },
  inti:       { name: 'INTI', hp: 205, atk: 9, r: 42, boss: true, pal: 'mini', text: 'Saat menyala jingga hanya bola panas 4 ke atas yang mempan. Saat biru, hanya bola di bawah 4.' },
};

const heal = (run, n) => { const before = run.hp; run.hp = Math.min(run.maxHP, run.hp + Math.round(n)); return run.hp - before; };

// Barang di arena: diambil dengan melewatkan bola di atasnya.
const ITEMS = {
  nasi:   { name: 'Nasi bungkus', text: 'Pulih 8 HP', take: (run) => heal(run, 8) },
  rompi:  { name: 'Rompi', text: '+6 block', take: (run, fight) => fight.block += 6 },
  energi: { name: 'Minuman energi', text: '+3 panas untuk bola itu', take: (run, fight, b) => b.heat += 3 },
};

// Kartu bekal bertumpuk. `vals` = nilai untuk tiap kelas; 0 berarti tidak ada di kelas itu.
const RARITY = [{ id: 'biasa', name: 'Biasa', price: 25 }, { id: 'langka', name: 'Langka', price: 45 }, { id: 'epik', name: 'Epik', price: 80 }, { id: 'legenda', name: 'Legenda', price: 140 }];
const pct = n => Math.round(n * 100) + '%';
const BOONS = [
  { name: 'Sepatu Baru', tag: 'serang', art: 'sepatu', vals: [2, 3, 5, 8], text: n => `+${n} damage`, apply: (r, n) => r.damage += n },
  { name: 'Bola Bekel', tag: 'bola', art: 'bekel', vals: [0, 1, 0, 2], text: n => `+${n} bola kecil (damage 35%, separuh pantulan)`, ok: r => r.multi < 4, apply: (r, n) => r.multi = Math.min(4, r.multi + n) },
  { name: 'Nasi Padang', tag: 'pulih', art: 'nasipadang', vals: [12, 18, 28, 45], text: n => `+${n} HP maksimum, pulih ${n}`, apply: (r, n) => { r.maxHP += n; heal(r, n); } },
  { name: 'Gorengan', tag: 'pulih', art: 'gorengan', vals: [1, 2, 3, 5], text: n => `Pulih ${n} HP per musuh tumbang`, apply: (r, n) => r.heal += n },
  { name: 'Kopi Susu', tag: 'pulih', art: 'kopi', vals: [5, 8, 13, 22], text: n => `Pulih ${n} HP setiap selesai bertarung`, apply: (r, n) => r.meal += n },
  { name: 'Isotonik', tag: 'pulih', art: 'isotonik', vals: [1, 0, 2, 3], text: n => `Pukulan bola utama dengan panas 4 ke atas memulihkan ${n} HP`, apply: (r, n) => r.sip += n },
  { name: 'Bantalan Siku', tag: 'tahan', art: 'bantalan', vals: [1, 0, 2, 3], text: n => `Setiap serangan musuh berkurang ${n}`, ok: r => r.armor < 5, apply: (r, n) => r.armor += n },
  { name: 'Jaket Tebal', tag: 'tahan', art: 'jaket', vals: [2, 3, 4, 7], text: n => `+${n} block di awal tiap giliran`, apply: (r, n) => r.block += n },
  { name: 'Kacamata Hitam', tag: 'serang', art: 'kacamata', vals: [.08, .13, .2, .32], text: n => `+${pct(n)} peluang kritis`, ok: r => r.crit < 1, apply: (r, n) => r.crit = Math.min(1, r.crit + n) },
  { name: 'Korek Gas', tag: 'serang', art: 'korek', vals: [2, 3, 5, 8], text: n => `Pukulan memberi +${n} bakar`, apply: (r, n) => r.burn += n },
  { name: 'Air Got', tag: 'serang', art: 'got', vals: [1, 2, 3, 5], text: n => `Pukulan memberi +${n} racun`, apply: (r, n) => r.poison += n },
  { name: 'Es Balok', tag: 'tahan', art: 'es', vals: [.07, .11, .16, .25], text: n => `+${pct(n)} peluang membekukan`, ok: r => r.freeze < .5, apply: (r, n) => r.freeze += n },
  { name: 'Aspal Panas', tag: 'serang', art: 'aspal', vals: [.03, .05, .08, .12], text: n => `Setiap panas memberi +${pct(n)} damage lagi`, ok: r => r.heatStep < .34, apply: (r, n) => r.heatStep += n },
  { name: 'Pompa Angin', tag: 'bola', art: 'pompa', vals: [0, 1, 2, 3], text: n => `+${n} jatah pantulan`, ok: r => r.bounces < 14, apply: (r, n) => r.bounces += n },
  // Khusus satu pemain: memperkuat sifat bolanya.
  { cls: 'sueb', name: 'Bola Berat', tag: 'serang', art: 'bolafutsal', vals: [.2, .3, .5, .8], text: n => `Dorongan lebih jauh, benturan +${pct(n)} damage`, apply: (r, n) => { r.push += Math.round(n * 16); r.slam += n; } },
  { cls: 'sueb', name: 'Umpan Dinding', tag: 'tahan', art: 'gawangkecil', vals: [1, 2, 3, 5], text: n => `Setiap benturan memberi +${n} block`, apply: (r, n) => r.guard += n },
  { cls: 'yono', name: 'Senar Baru', tag: 'serang', art: 'raket', vals: [.15, .25, .4, .65], text: n => `Smash memukul ${pct(n)} lebih keras`, apply: (r, n) => r.smash += n },
  { cls: 'yono', name: 'Backspin', tag: 'bola', art: 'bolatenis', vals: [0, 1, 2, 0], text: n => `Smash mengembalikan 1 jatah pantulan, ${n} kali per bola`, ok: r => !r.refund, apply: (r, n) => r.refund += n },
  { cls: 'tikno', name: 'Tangan Panas', tag: 'serang', art: 'bolabasket', vals: [1, 0, 2, 3], text: n => `Setiap panas bola menambah +${n} bakar lagi`, apply: (r, n) => r.ember += n },
  { cls: 'tikno', name: 'Fast Break', tag: 'serang', art: 'sepatuhi', vals: [.3, .5, .8, 1.3], text: n => `Api yang menjalar +${pct(n)}`, apply: (r, n) => r.spread += n },
];

// Barang unik: satu dari tiap jenis, dari preman, paket, bos, rentenir, dan warung.
const RELICS = {
  sarung:   { tag: 'tahan', name: 'Sarung Tangan Kiper', text: 'Bola yang kembali padamu memberi 9 block dan +3 pantulan.' },
  laser:    { tag: 'bola', name: 'Laser Pointer', text: 'Garis bidik dua pantulan lebih panjang.', apply: r => r.sight += 2 },
  celengan: { tag: 'bola', name: 'Celengan Ayam', text: 'Semua koin dari musuh +50%.' },
  gym:      { tag: 'pulih', name: 'Kartu Gym', text: '+30 HP maksimum, pulih 30.', apply: r => { r.maxHP += 30; heal(r, 30); } },
  p3k:      { tag: 'pulih', name: 'Kotak P3K', text: 'Pulih 10% HP maksimum setiap selesai bertarung.' },
  payung:   { tag: 'tahan', name: 'Payung Lipat', text: 'Separuh sisa block terbawa ke giliran berikutnya.' },
  helm:     { tag: 'tahan', name: 'Helm SNI', text: 'Bagian serangan di atas 10 damage dipotong separuh.' },
  bpjs:     { tag: 'pulih', name: 'Kartu BPJS', text: 'Sekali saja: bangkit dengan 40% HP.' },
  paku:     { tag: 'tahan', name: 'Jaket Paku', text: 'Setiap penyerang terkena 10 damage.' },
  arang:    { tag: 'serang', name: 'Arang Abadi', text: 'Bakar +2, dan bakar tidak lagi mereda.', apply: r => r.burn += 2 },
  limbah:   { tag: 'serang', name: 'Limbah Pabrik', text: 'Pukulan memberi +2 racun.', apply: r => r.poison += 2 },
  kulkas:   { tag: 'tahan', name: 'Kulkas Mini', text: '+20% peluang membekukan.', apply: r => r.freeze += .2 },
  kaca:     { tag: 'serang', name: 'Kaca Pembesar', text: 'Kritis menjadi 3x damage.', apply: r => r.crit += .05 },
  knalpot:  { tag: 'serang', name: 'Knalpot Racing', text: 'Bola keluar dengan panas 3.' },
  bowling:  { tag: 'serang', name: 'Bola Bowling', text: 'Bola utama lebih besar dan +30% damage.' },
  baterai:  { tag: 'bola', name: 'Baterai Cadangan', text: 'Jurus bisa dipakai dua kali per giliran.' },
  sol:      { tag: 'bola', name: 'Sol Pegas', text: '+4 jatah pantulan.', apply: r => r.bounces += 4 },
  tiket:    { tag: 'bola', name: 'Tiket Terusan', text: 'Setiap panas kelipatan 3, pantulannya gratis.' },
  gawang:   { cls: 'sueb', tag: 'serang', name: 'Gawang Baja', text: 'Musuh yang ditabrak ikut terkena damage benturan dua kali lipat.' },
  rumput:   { cls: 'yono', tag: 'bola', name: 'Lapangan Rumput', text: 'Satu pantulan dinding sudah cukup untuk smash.' },
  ring:     { cls: 'tikno', tag: 'serang', name: 'Ring Besi', text: 'Jangkauan Slam Dunk jauh lebih luas.' },
  bor:      { tag: 'bola', name: 'Bor Listrik', text: 'Pukulan pertama setiap bola menembus musuh.' },
};

// ---------- Run dan peta ----------

// Peningkatan permanen di markas, dibayar dengan baut dari run sebelumnya.
const TALENTS = {
  hp:     { name: 'Sarapan Bu Tari', text: '+6 HP maksimum', art: 'nasipadang', max: 10, cost: 12, apply: (r, n) => r.maxHP += 6 * n },
  damage: { name: 'Latihan Sore', text: '+1 damage', art: 'latihan', max: 6, cost: 20, apply: (r, n) => r.damage += n },
  block:  { name: 'Jaket Titipan', text: '+1 block di awal tiap giliran', art: 'jaket', max: 4, cost: 24, apply: (r, n) => r.block += n },
  gold:   { name: 'Celengan Warga', text: '+12 koin di awal', art: 'celengan', max: 5, cost: 10, apply: (r, n) => r.gold += 12 * n },
  reroll: { name: 'Kocok Ulang', text: 'Kocok ulang pilihan kartu, +1 kali per run', art: 'tiket', max: 4, cost: 18, apply: (r, n) => r.rerolls += n },
  start:  { name: 'Bekal dari Rumah', text: 'Pilih satu bekal lagi di awal run', art: 'kopi', max: 2, cost: 45, apply: (r, n) => r.pending += n },
};
const talentCost = (id, level) => TALENTS[id].cost * (level + 1);

function newRun(cls, talents = {}) {
  const run = {
    v: 6, cls, skill: CLASSES[cls].skill, skillLv: 1, met: [], flags: {}, floor: 0, room: null, doors: ['fight'], gold: 15, kills: 0, relics: [], xp: 0, level: 1, pending: 0, rerolls: 0,
    damage: 10, multi: 1, heal: 0, meal: 0, sip: 0, armor: 0, crit: 0, burn: 0, poison: 0, freeze: 0, block: 0, bounces: 8, heatStep: .15, sight: 2, push: 0, slam: 0, guard: 0, rally: 0, smash: 0, refund: 0, ember: 0, spread: 0,
    ...CLASSES[cls].stats,
  };
  for (const id in TALENTS) if (talents[id]) TALENTS[id].apply(run, Math.min(TALENTS[id].max, talents[id]));
  run.hp = run.maxHP;
  return run;
}
const has = (run, relic) => run.relics.includes(relic);
const score = run => run.floor * 100 + run.kills * 10 + run.gold;
const boltsOf = run => Math.floor(run.floor * 1.5 + run.kills * .25 + bossesBeaten(run) * 5); // baut untuk markas
const actOf = run => spot(run.floor).act, loopOf = run => spot(run.floor).loop;
const bossesBeaten = run => loopOf(run) * PLACES.length + actOf(run);
const placeDone = run => run.floor > 0 && spot(run.floor).step === spot(run.floor).rooms; // ruangan bos: pintu sesudahnya menuju tempat lain

// Kondisi ekspedisi: setiap putaran menambah satu, dan semuanya menumpuk. Dibacakan Naya di awal putaran.
const NIGHT_RULES = [null, 'Jalanan Ramai. Tiap ruangan musuhnya nambah satu.', 'Preman Berkeliaran. Ruangan biasa pun bisa ada yang jaga.', 'Lampu Hemat. Garis bidikmu jadi lebih pendek satu pantulan.', 'Lembur. Semua musuh makin galak, serangannya naik 20%.'];

// Isi pintu berikutnya. Posisi di tempat itu menentukan pilihannya; bos selalu di ruangan terakhir, dan kemah selalu tersedia sebelum bos. Selalu ada satu jalan bertarung.
// Jasa, kejadian, atau preman di ruangan ini tidak ditawarkan lagi tepat sesudahnya.
const SERVICES = ['cards', 'cards', 'coach', 'shop', 'treasure', 'loan', 'bonus', 'event', 'event', 'event'];
function rollDoors(run) {
  const { step, rooms } = spot(run.floor), most = Math.random() < .4 ? 3 : 2;
  if (!run.floor || step === rooms) run.doors = ['fight'];
  else if (step === rooms - 1) run.doors = ['boss'];
  else {
    const doors = [step === 1 ? 'fight' : pick(['fight', run.room === 'elite' ? 'fight' : 'elite']), ...(step === rooms - 2 ? ['rest'] : [])];
    for (const t of sample(SERVICES, SERVICES.length)) if (t !== run.room && doors.length < most && !doors.includes(t)) doors.push(t);
    run.doors = sample(doors, doors.length);
  }
}
function enterRoom(run, i) {
  if (!run.doors[i]) return null;
  run.room = run.doors[i]; run.floor++; run.doors = [];
  return run.room;
}
const isFight = type => ['fight', 'elite', 'boss', 'bonus'].includes(type);

const xpNeed = level => 3 + level;
function gainXP(run, n) {
  run.xp += n;
  while (run.xp >= xpNeed(run.level)) { run.xp -= xpNeed(run.level); run.level++; run.pending++; }
}

// Kejadian di jalan: dua pilihan, hasilnya berupa kalimat untuk ditampilkan.
const lose = (run, n) => { const d = Math.min(run.hp - 1, Math.round(n)); run.hp -= d; return d; }; // kejadian tidak pernah mematikan
const EVENTS = [
  { art: 'kucing', title: 'Kucing di Atas Kardus', text: 'Ada kucing oranye molor di atas kardus. Di kardusnya tertulis "JANGAN DIBUKA".', options: [
    { label: 'Elus kucingnya', hint: 'Pulih 20% HP', take: r => { r.flags.cat = true; return `Dengkurannya kayak motor bebek. Adem rasanya. Pulih ${heal(r, r.maxHP * .2)} HP.`; } },
    { label: 'Geser, ambil kardusnya', hint: '+30 koin, dicakar', take: r => { r.gold += 30; return `Isinya cuma recehan. Kucingnya nggak terima, kamu dicakar. HP berkurang ${lose(r, 9)}.`; } } ] },
  { art: 'bolafutsal', title: 'Kurang Satu Orang', text: '"Eh, ikutan dong! Kita kurang satu!" Anak-anak gang udah pada nengok ke kamu.', options: [
    { label: 'Ayo, siapa takut', hint: '+3 damage, HP berkurang', take: r => { r.damage += 3; return `Kalah 7-6. Tapi sumpah, tadi itu harusnya gol. HP berkurang ${lose(r, 10)}.`; } },
    { label: 'Jadi wasit aja', hint: '+6 pengalaman', take: r => { gainXP(r, 6); return 'Kipernya ngomel mulu, kamu kasih tiga kartu kuning. Puas.'; } } ] },
  { art: 'mesincapit', title: 'Mesin Capit', text: 'Isinya boneka, gantungan kunci, sama sesuatu yang kinclong banget di pojokan.', options: [
    { label: 'Sekali aja, deh', hint: '25 koin, peluang separuh dapat barang unik', ok: r => r.gold >= 25, take: r => { r.gold -= 25; const [id] = Math.random() < .5 ? relicChoices(r, 1) : []; if (!id) return 'Dikit lagi! Dikit lagi! ...Yah, jatuh. Emang gitu mesinnya.'; gainRelic(r, id); return `DAPET! ${RELICS[id].name}! Orang-orang sampai tepuk tangan.`; } },
    { label: 'Goyang-goyang dikit', hint: '+12 koin', take: r => { r.gold += 12; return 'Receh orang lain berjatuhan. Pura-pura nggak tau aja.'; } } ] },
  { art: 'knalpot', title: 'Motor Mogok', text: 'Ada bapak-bapak dorong motor di tanjakan. Mana boncengannya galon.', options: [
    { label: 'Bantuin dorong', hint: '+40 koin, HP berkurang', take: r => { r.gold += 40; return `"Makasih, ya! Tinggal satu tanjakan lagi, kok." Bohong. Ada tiga. HP berkurang ${lose(r, 12)}.`; } },
    { label: 'Pinjem spionnya, Pak', hint: '+6% kritis', take: r => { r.crit = Math.min(1, r.crit + .06); return '"Bawa aja, jarang dipakai juga." Sekarang kamu bisa ngintip di balik tikungan.'; } } ] },
  { art: 'nasipadang', title: 'Hajatan Tengah Malam', text: 'Gangnya tambah panjang terus, jadi tamunya juga nggak habis-habis. "Masuk, masuk! Jangan malu-malu!"', options: [
    { label: 'Makan di tempat', hint: 'Pulih 35% HP', take: r => `Nambah dua kali. Yang punya hajat malah seneng. Pulih ${heal(r, r.maxHP * .35)} HP.` },
    { label: 'Bungkus, Bu', hint: '+10 HP maksimum', take: r => { r.maxHP += 10; heal(r, 10); return 'Dibungkusin buat seminggu. Bawanya aja udah olahraga.'; } } ] },
  { art: 'radio', title: 'Radio Rusak', text: '"...krsk... halo? Ada yang... krsk... denger nggak, sih?" Itu suara Naya, dari radio butut di pinggir jalan.', options: [
    { label: 'Coba betulin', hint: 'Garis bidik lebih panjang', take: r => { r.sight++; return '"Nah, gitu dong! Eh, kalau mantulin bola, coba ke kiri dulu deh."'; } },
    { label: 'Jual ke pengepul', hint: '+30 koin', take: r => { r.gold += 30; return 'Pengepulnya ternyata fans Naya. Sekarang kamu ngerasa bersalah.'; } } ] },
  { art: 'pompa', title: 'Tambal Ban 24 Jam', text: '"Buka 24 jam, Mas, Mbak. Tiap ada jalan baru, ada paku baru. Laris terus saya."', options: [
    { label: 'Pompain bolaku, dong', hint: '+1 jatah pantulan', take: r => { r.bounces++; return 'Duk, duk. Nah, ini baru bola.'; } },
    { label: 'Ban bekasnya boleh?', hint: '20 koin, +2 block tiap giliran', ok: r => r.gold >= 20, take: r => { r.gold -= 20; r.block += 2; return 'Dililitin ke lengan. Bau sih, tapi empuk.'; } } ] },
  { art: 'kucing', title: 'Kucing Itu Lagi', when: r => r.flags.cat, text: 'Eh, si oranye yang tadi! Dia nyamperin, terus naruh sesuatu di depan kakimu.', options: [
    { label: 'Wah, buat aku?', hint: 'Kartu Epik atau lebih', take: r => { r.flags.cat = false; const c = rollCard(r, 1, 2); c.apply(r); return `Untung bukan tikus! Ternyata ${c.name} (${RARITY[c.rarity].name}): ${c.text}.`; } },
    { label: 'Sini, elus lagi aja', hint: 'Pulih 50% HP', take: r => `Dia tiduran di kakimu. Nggak enak mau berdiri. Pulih ${heal(r, r.maxHP * .5)} HP.` } ] },
  { art: 'gaple', title: 'Pos Ronda', text: '"Nah, pas! Kurang satu orang, nih. Bisa gaple, kan?" Kopinya masih ngebul.', options: [
    { label: 'Pasang 15 koin', hint: 'Untung 30 koin, atau hilang', ok: r => r.gold >= 15, take: r => { if (Math.random() < .55) { r.gold += 30; return 'BALAK ENAM! Mejanya sampai digebrak. Untung 30 koin.'; } r.gold -= 15; return 'Pak RT diem-diem jago banget. Hilang 15 koin.'; } },
    { label: 'Numpang ngopi aja', hint: 'Pulih 12% HP, +3 pengalaman', take: r => { gainXP(r, 3); return `Dapet kopi, dapet gosip. Lengkap. Pulih ${heal(r, r.maxHP * .12)} HP.`; } } ] },
  { art: 'gerobak', title: 'Dua Gerobak', text: '"Saya duluan di sini!" "Enak aja, saya!" Tukang bakso dan tukang siomay sekarang nunggu kamu milih.', options: [
    { label: 'Bakso, Bang', hint: '+12 HP maksimum', take: r => { r.maxHP += 12; heal(r, 12); return 'Kuahnya juara. Tukang siomaynya ikutan pesan.'; } },
    { label: 'Siomay, Bang', hint: '+2 damage', take: r => { r.damage += 2; return 'Bumbu kacangnya nampol. Tukang baksonya cuma bisa ngangguk.'; } } ] },
  { art: 'gitar', title: 'Pengamen Perempatan', text: 'Perempatannya sekarang jadi perenaman. Lagunya tetap satu. Anehnya, makin lama makin enak.', options: [
    { label: 'Request satu lagu', hint: '15 koin, tiap panas +4% damage', ok: r => r.gold >= 15, take: r => { r.gold -= 15; r.heatStep += .04; return 'Lagunya nyangkut di kepala. Bolamu jadi ikut goyang.'; } },
    { label: 'Nyanyi bareng', hint: '+5 pengalaman', take: r => { gainXP(r, 5); return 'Fals, sih. Tapi satu gang tepuk tangan.'; } } ] },
  { art: 'jam', title: 'Tukang Loak Jam', text: '"Dagangan saya normal semua. Eh, kecuali yang satu ini. Dari distrik sebelah, jalannya mundur."', options: [
    { label: 'Beli yang mundur', hint: '30 koin, level jurus +1', ok: r => r.gold >= 30, take: r => { r.gold -= 30; r.skillLv++; return 'Lho, kok jurusmu jadi lancar? Kayak udah latihan bertahun-tahun.'; } },
    { label: 'Iseng muter jarumnya', hint: 'HP penuh, HP maksimum -8', take: r => { r.maxHP = Math.max(20, r.maxHP - 8); r.hp = r.maxHP; return 'Capeknya ilang! Tapi kok badan rasanya agak ringan, ya?'; } } ] },
  { art: 'mural', title: 'Tembok Mural', text: 'Ada yang gambar matahari gede banget di tembok. Catnya masih basah, kuasnya ditinggal.', options: [
    { label: 'Tambahin sinarnya', hint: 'Satu kartu acak, Langka atau lebih', take: r => { const c = rollCard(r, 1, 1); c.apply(r); return `Eh, ada yang nyelip di kaleng cat! ${c.name} (${RARITY[c.rarity].name}): ${c.text}.`; } },
    { label: 'Foto dulu, cekrek', hint: '+5% kritis', take: r => { r.crit = Math.min(1, r.crit + .05); return 'Fotonya bagus. Matamu jadi peka soal sudut.'; } } ] },
  { art: 'lift', title: 'Lift Macet', text: 'Liftnya nyangkut di tengah-tengah. Dari dalam ada suara: "Binatang apa yang kakinya di kepala?"', options: [
    { label: 'Congkel pintunya', hint: '+8 pengalaman, HP berkurang', take: r => { gainXP(r, 8); return `Tiga orang keluar sambil sorak-sorak. Pinggangmu bunyi. HP berkurang ${lose(r, 10)}.`; } },
    { label: '"Kutu!"', hint: '+15 koin', take: r => { r.gold += 15; return '"BENER!" Dari celah pintu, mereka ngelempar koin.'; } } ] },
  { art: 'vending', title: 'Mesin Minuman', text: 'Ada kertas ditempel: "UANG PAS AJA YA. MESINNYA LAGI BETE."', options: [
    { label: 'Tendang pelan', hint: 'Untung-untungan', take: r => Math.random() < .6 ? `Jatuh tiga kaleng! Hoki. Pulih ${heal(r, r.maxHP * .3)} HP.` : `Mesinnya nendang balik. Serius. HP berkurang ${lose(r, 8)}.` },
    { label: 'Bayar pas', hint: '15 koin, pulih 25% HP', ok: r => r.gold >= 15, take: r => { r.gold -= 15; return `Dingin, manis, mantap. Pulih ${heal(r, r.maxHP * .25)} HP.`; } } ] },
  { art: 'layangan', title: 'Layangan Nyangkut', text: '"Itu... layanganku nyangkut." Matanya udah berkaca-kaca, nunjuk kabel listrik.', options: [
    { label: 'Tenang, liatin nih', hint: '+1 jatah pantulan', take: r => { r.bounces++; return 'Tiang, tembok, tiang, kena! "WAAAH! Keren bangeeet!"'; } },
    { label: 'Beliin yang baru', hint: '20 koin, +1 bola kecil', ok: r => r.gold >= 20 && r.multi < 4, take: r => { r.gold -= 20; r.multi++; return '"Ini, buat yang udah nolongin." Bola bekel kesayangannya dikasih ke kamu. Aduh.'; } } ] },
];
// Selisih status sebelum dan sesudah sebuah pilihan, untuk ditampilkan. Dihitung dari angkanya, jadi tidak bisa lupa ditulis.
const num = n => String(Math.round(n * 10) / 10).replace('.', ','), STAT_NAMES = {
  maxHP: ['HP maksimum', num], hp: ['HP', num], gold: ['Koin', num], damage: ['Damage', num], crit: ['Peluang kritis', pct], bounces: ['Jatah pantulan', num], multi: ['Bola kecil', num], sight: ['Panjang garis bidik', num],
  heatStep: ['Damage tiap panas', pct], skillLv: ['Level jurus', num], block: ['Block tiap giliran', num], armor: ['Serangan musuh berkurang', num], heal: ['Pulih per musuh tumbang', num], meal: ['Pulih tiap selesai bertarung', num], sip: ['Pulih per pukulan panas', num],
  burn: ['Bakar', num], poison: ['Racun', num], freeze: ['Peluang membekukan', pct], push: ['Jarak dorong', num], slam: ['Damage benturan', pct], guard: ['Block tiap benturan', num], smash: ['Damage smash', pct], refund: ['Pantulan kembali saat smash', num], ember: ['Bakar tiap panas', num], spread: ['Api yang menjalar', pct],
};
const xpTotal = r => { let n = r.xp; for (let l = 1; l < r.level; l++) n += xpNeed(l); return n; };
function changes(before, after) {
  const out = after.relics.filter(id => !before.relics.includes(id)).map(id => ({ value: 'Baru', label: `${RELICS[id].name}: ${RELICS[id].text}`, good: true })), xp = xpTotal(after) - xpTotal(before);
  for (const [k, [label, show]] of Object.entries(STAT_NAMES)) { const d = after[k] - before[k]; if (Math.abs(d) > 1e-9) out.push({ value: (d > 0 ? '+' : '-') + show(Math.abs(d)), label, good: d > 0 }); }
  if (xp) out.push({ value: '+' + xp, label: after.level > before.level ? 'Pengalaman, dan kamu naik level!' : 'Pengalaman', good: true });
  return out;
}
// Kejadian yang belum pernah ditemui didahulukan; yang berantai hanya muncul kalau syaratnya terpenuhi.
function pickEvent(run) {
  const open = EVENTS.filter(e => !e.when || e.when(run)), chain = open.find(e => e.when), fresh = open.filter(e => !run.met.includes(e.title));
  const ev = chain && Math.random() < .6 ? chain : pick(fresh.length ? fresh : open);
  run.met.push(ev.title);
  return ev;
}
// Rentenir: kekuatan sekarang, HP maksimum seterusnya.
const loanPrice = run => Math.round(run.maxHP * .18);
function takeLoan(run, id) { run.maxHP -= loanPrice(run); run.hp = Math.min(run.hp, run.maxHP); gainRelic(run, id); }

// Peluang kelas kartu. Keberuntungan naik di putaran berikutnya, dan di penjual kartu.
function rollRarity(luck, min = 0) {
  const w = [60 - 12 * luck, 28 + 4 * luck, 10 + 5 * luck, 2 + 3 * luck].map((n, i) => i < min ? 0 : Math.max(0, n));
  let x = Math.random() * w.reduce((a, b) => a + b, 0);
  return w.findIndex(n => (x -= n) < 0);
}
function rollCard(run, luck = 0, min = 0, taken = []) {
  const rarity = rollRarity(luck + Math.min(2, loopOf(run)), min);
  const b = pick(BOONS.filter(b => b.vals[rarity] && !taken.includes(b.name) && (!b.cls || b.cls === run.cls) && (!b.ok || b.ok(run)))), n = b.vals[rarity];
  return { name: b.name, tag: b.tag, art: b.art, cls: b.cls, rarity, text: b.text(n), apply: r => b.apply(r, n) };
}
// `mins` = kelas minimum tiap kartu. Satu tawaran tidak pernah memuat kartu yang sama dua kali.
function rollCards(run, mins, luck = 0) {
  const out = [];
  for (const min of mins) out.push(rollCard(run, luck, min, out.map(c => c.name)));
  return out;
}
const boonChoices = (run, n = 3, luck = 0) => rollCards(run, Array(n).fill(0), luck);
const cardStock = run => rollCards(run, [0, 1, 2], 1); // dagangan Ses Gina: satu bebas, satu Langka ke atas, satu Epik ke atas
const BAG = 8; // muatan barang unik; memaksa pemain berkomitmen pada satu gaya
const relicChoices = (run, n) => run.relics.length >= BAG ? [] : sample(Object.keys(RELICS).filter(id => !has(run, id) && (!RELICS[id].cls || RELICS[id].cls === run.cls)), n);
// Pemulihan setelah menang. Bos juga menambah HP maksimum secara permanen.
function recover(run, type) {
  if (type === 'boss') run.maxHP += 10;
  return heal(run, run.maxHP * ((type === 'boss' ? .4 : .08) + (has(run, 'p3k') ? .1 : 0)) + run.meal);
}
function gainRelic(run, id) {
  if (has(run, id)) return;
  run.relics.push(id);
  if (RELICS[id].apply) RELICS[id].apply(run);
}

// ---------- Susunan ruangan ----------

// Satu huruf = satu petak 50x50.
//   - | / \  dinding     +  palang putar (berputar 45 derajat tiap giliran)
//   = :      pintu sinar: menyala dan padam bergantian tiap giliran
//   o        gorong-gorong (harus sepasang)     e  tempat musuh
// Kolom paling pinggir jangan diisi `|`: celahnya pas-pasan dan bola terjebak.
const CELL = 50, TOP = 12, WALL = 5, SPIN = 42;
const ROOMS = [
  { from: 1, map: ['........', '.e.e..e.', '........', 'e..--..e', '........', '.e....e.', '..|..|..', '..|..|..', 'e......e', '........'] },
  { from: 1, map: ['/......\\', '..e..e..', 'e......e', '..\\../..', 'e..e...e', '........', '.\\..../.', '...e....', '.e....e.', '........'] },
  { from: 1, map: ['........', 'e.|.e|.e', '..|..|..', '........', '.e.--.e.', '........', '..e..e..', '--....--', '.e....e.', '........'] },
  { from: 2, map: ['........', '.e...e..', '---....e', '........', 'e....---', '...e....', '---...e.', '........', '.e..e..e', '........'] },
  { from: 2, map: ['........', '...e..e.', '.e./\\...', '../..\\.e', '.e\\../..', '...\\/.e.', 'e.......', '....e..e', '.e......', '........'] },
  { from: 3, map: ['........', 'e..e...e', '.....e..', '........', 'e..+...e', '........', '.....e..', '.e./\\.e.', '........', '........'] },
  { from: 5, map: ['........', '.e....e.', '...|....', 'e..|..e.', '.------.', '...|....', 'e..|..e.', '........', '.e...e..', '........'] },
  { from: 8, map: ['........', '.o.e..e.', '........', 'e..--..e', '........', '.e.--.e.', '........', 'e..e....', '......o.', '........'] },
  { from: 12, map: ['........', 'e..e...e', '........', '.+.e..+.', '........', '...e....', 'e......e', '..\\../..', '.e....e.', '........'] },
  { from: 14, map: ['........', '.e.|.e..', 'e..|...e', '...|.o..', '----..e.', '........', '.e...e..', '......--', '.o.e....', '........'] },
  { from: 18, map: ['........', '.e..e..e', '........', '==....==', '........', 'e..--..e', '........', '.e.==.e.', '....e...', '........'] },
  { from: 20, map: ['........', 'e..:...e', '...:.e..', 'e..:....', '........', '.-....-.', '..e..e..', '........', 'e..==..e', '........'] },
  { from: 30, map: ['........', '.o.e..e.', '........', 'e..+..:.', '........', 'e...e.:.', '........', '.e..e..e', '......o.', '........'] },
  { from: 36, map: ['........', 'e..e..e.', '........', '.\\.==./.', 'e......e', '..:..:..', '..:..:..', 'e..e...e', '.--..--.', '........'] },
  { from: 1, map: ['........', '.e..e..e', '........', '.\\..../.', 'e...e..e', '........', './....\\.', '...e....', 'e.....e.', '........'] },
  { from: 2, map: ['........', 'e..e..e.', '........', '..----..', 'e......e', '.|....|.', '.|.e..|.', '........', 'e..e...e', '........'] },
  { from: 3, map: ['........', '.e...e..', '..\\.....', 'e..\\...e', '....\\...', '.e...\\..', '.......e', '........', 'e..e..e.', '........'] },
  { from: 5, map: ['........', 'e.|e.|.e', '..|..|..', '........', 'e......e', '../--\\..', '........', '.e....e.', '...e....', '........'] },
  { from: 7, map: ['........', '..e..e..', '/......\\', 'e..\\/..e', '........', '........', 'e../\\..e', '\\....../', '..e..e..', '........'] },
  { from: 10, map: ['........', '...e...e', '........', '.+....+.', '........', 'e..--..e', '........', '.e....e.', '...e....', '........'] },
  { from: 16, map: ['........', 'o..e...e', '........', '.e.|..e.', '...|....', 'e..|...e', '........', '.e..--..', '.......o', '........'] },
  { from: 23, map: ['........', '.e..e..e', '........', 'e.====..', '........', '..====.e', '........', 'e..e....', '.--..--.', '........'] },
  { from: 27, map: ['........', 'e..e...e', '........', '........', 'e..+...e', '........', '........', '==....==', '..e..e..', '........'] },
  { from: 33, map: ['........', '.e.:..e.', '...:....', 'e..:...e', '.--..--.', '....:...', 'e...:..e', '....:...', '.e....e.', '........'] },
  { from: 1, map: ['........', 'e..e..e.', '........', '.--..--.', '........', 'e..e...e', '........', '..-..-..', '.e....e.', '........'] },
  { from: 4, map: ['........', '.e....e.', '........', '../..\\..', 'e......e', '........', '..\\../..', '.e....e.', '...e....', '........'] },
  { from: 6, map: ['........', 'e..e...e', '........', '.---....', '......e.', 'e...---.', '........', '.---...e', '.....e..', '........'] },
  { from: 9, map: ['........', '..e..e..', 'e......e', '..|..|..', '........', '.e.--.e.', '........', '..|..|..', 'e......e', '........'] },
  { from: 13, map: ['........', '.e..e..e', '........', '.==..==.', '........', 'e..--..e', '........', '.-.e..-.', '........', '........'] },
  { from: 15, map: ['........', 'e..e..e.', '........', '..+.....', '......e.', 'e....+..', '........', '.e.....e', '...--...', '........'] },
  { from: 21, map: ['........', '.e.|..e.', '...|....', 'e......e', '---..---', '........', '.e....e.', '....|...', '.e..|..e', '........'] },
  { from: 25, map: ['........', 'o..e..e.', '........', 'e.\\../.e', '........', '...--...', '........', 'e./..\\.e', '.......o', '........'] },
  { from: 28, map: ['........', '.e....e.', '...::...', '...::...', 'e......e', '........', '.--..--.', '........', 'e..ee..e', '........'] },
  { from: 34, map: ['........', 'e..e...e', '........', '.-.+..-.', '........', 'e......e', '........', '.-..+.-.', '.......e', '.e......'] },
  { from: 38, map: ['........', '.e.o..e.', '........', '.==..==.', 'e......e', '........', '.==..==.', '........', '.e.o..e.', '........'] },
  { from: 42, map: ['........', 'e..e..e.', '........', '/..--..\\', '........', '.e.+..e.', '........', '\\..--../', '........', 'e..e...e'] },
];
// Tiga baris teratas milik boss. Tempat musuh di `kereta` harus simetris karena dindingnya bercermin.
const BOSS_ROOMS = {
  motor: ['........', '........', '........', 'e......e', '.e....e.', '..\\../..', 'e......e', '...e....', '.--..--.', '........'],
  juragan: ['........', '........', '........', 'e..--..e', '........', '.|.e..|.', '.|....|.', '...e....', 'e......e', '........'],
  ratu: ['........', '........', '........', 'e......e', '..-..-..', '........', 'e..--..e', '........', '.e....e.', '........'],
  buaya: ['........', '........', '........', 'e..e...e', '........', '.-....-.', '...ee...', '........', '.\\.e../.', '........'],
  kapten: ['........', '........', '........', 'e......e', '........', 'e..e...e', '..-..-..', '........', 'e..ee..e', '........'],
  ekskavator: ['........', '........', '........', '........', 'e..+...e', '........', '.e....e.', '........', '..\\../..', '........'],
  kereta: ['........', '........', '........', 'e......e', '..-.....', '..../...', 'e......e', '.---....', 'e....\\.e', '........'],
  inti: ['........', '........', '........', 'e..==..e', '........', '.:.+..:.', '.:....:.', 'e......e', '..e..e..', '........'],
};
// Tempat jatuh peti Kapten Kontainer: baris yang sengaja dikosongkan di petanya, simetris untuk versi cermin.
const CRATES = [[100, 237], [200, 237], [300, 237], [75, 387], [200, 387], [325, 387]];
const SPECIAL = ['barier', 'neon', 'papan', 'koin', 'barier', 'papan', 'papan'];
const SHAPES = { '-': [-25, 0, 25, 0], '|': [0, -25, 0, 25], '=': [-25, 0, 25, 0], ':': [0, -25, 0, 25], '/': [-25, 25, 25, -25], '\\': [-25, -25, 25, 25] };
const flip = row => [...row].reverse().map(c => c === '/' ? '\\' : c === '\\' ? '/' : c).join('');

function turnSpinner(w, angle) {
  w.angle = angle;
  const dx = Math.cos(angle) * SPIN, dy = Math.sin(angle) * SPIN;
  w.x1 = w.cx - dx; w.y1 = w.cy - dy; w.x2 = w.cx + dx; w.y2 = w.cy + dy;
}
function buildRoom(map) {
  const room = { walls: [], portals: [], slots: [] };
  map.forEach((row, r) => [...row].forEach((c, i) => {
    const x = i * CELL + CELL / 2, y = r * CELL + CELL / 2 + TOP, s = SHAPES[c];
    if (s) room.walls.push({ type: c === '=' || c === ':' ? 'sinar' : 'beton', on: r % 2 === 0, x1: x + s[0], y1: y + s[1], x2: x + s[2], y2: y + s[3], lit: false, hp: 0 });
    if (c === '+') { const w = { type: 'putar', cx: x, cy: y, lit: false, hp: 0 }; turnSpinner(w, pick([0, 1, 2, 3]) * Math.PI / 4); room.walls.push(w); }
    if (c === 'o') room.portals.push({ x, y, r: 17 });
    if (c === 'e') room.slots.push({ x: Math.max(30, Math.min(W - 30, x)), y });
  }));
  const plain = room.walls.filter(w => w.type === 'beton'); // kira-kira separuh dinding jadi istimewa
  sample(plain, Math.min(SPECIAL.length, Math.ceil(plain.length * .5))).forEach((w, i) => { w.type = SPECIAL[i]; if (w.type === 'papan') w.hp = 2; });
  return room;
}

function freeSlots(fight, r) {
  return fight.slots.filter(s => !fight.items.some(it => Math.hypot(it.x - s.x, it.y - s.y) < 40) && alive(fight).every(e => Math.hypot(e.tx - s.x, e.ty - s.y) > e.r + r + 2));
}
const alive = fight => fight.enemies.filter(e => e.hp > 0);
// Kekuatan pemain bertumpuk secara perkalian, jadi sesudah tingkat ke-14 musuh ikut tumbuh eksponensial.
const deep = run => Math.max(0, stage(run) - 14);
function spawn(run, fight, kind, at, elite) {
  const d = ENEMIES[kind], hp = Math.round(d.hp * (1 + .15 * (stage(run) - 1)) * 1.06 ** deep(run) * (elite ? 2.4 : 1));
  fight.enemies.push({
    kind, x: at.x, y: at.y, tx: at.x, ty: at.y, r: d.r + (elite ? 4 : 0), boss: !!d.boss, elite: !!elite,
    hp, maxHP: hp, atk: d.atk && Math.round((d.atk - .5 + stage(run) * .36) * (loopOf(run) > 3 ? 1.2 : 1) * 1.028 ** deep(run) * (elite ? 1.8 : 1)),
    burn: 0, poison: 0, frozen: false, immune: false, ethereal: false, fuse: kind === 'bom' ? 3 : 0, locked: false, struck: 0, hurtAt: -99, bornAt: fight.tick,
  });
}
function summon(run, fight, kind) {
  const slots = freeSlots(fight, ENEMIES[kind].r);
  if (!slots.length) return;
  const at = pick(slots);
  spawn(run, fight, kind, at);
  fight.events.push({ t: 'summon', x: at.x, y: at.y });
}

// Gudang celengan: tidak ada yang menyerang, tetapi hanya ada tiga tembakan.
const BONUS_ROOM = ['........', '.e.e..e.', '........', 'e..--..e', '........', '.e.e..e.', '........', '..\\../..', '........', '........'];
// Suasana: kadang mengubah satu aturan di ruangan biasa, dengan imbalan.
const TWISTS = {
  gelombang: { name: 'DUA GELOMBANG', text: 'Musuh datang dua kali. Hadiah 15 koin.' },
  gelap:     { name: 'MATI LAMPU', text: 'Garis bidik pendek dan arena gelap. Hadiah 12 koin.' },
  hujan:     { name: 'HUJAN', text: 'Bola dapat +4 pantulan, tetapi api tidak menempel.' },
  waktu:     { name: 'KEJAR WAKTU', text: 'Selesai dalam 4 giliran: 20 koin dan 3 pengalaman.' },
  tumpah:    { name: 'PASAR TUMPAH', text: 'Selalu ada tiga barang tersebar di arena.' },
};
function twistReward(run, fight) {
  const pay = n => { run.gold += n; fight.earned += n; };
  if (fight.twist === 'gelombang') pay(15);
  if (fight.twist === 'gelap') pay(12);
  if (fight.twist === 'waktu' && fight.turn <= 4) { pay(20); gainXP(run, 3); }
}
const LONERS = ['bom', 'teknisi', 'dj', 'magnet', 'pemadam', 'sniper', 'satpam', 'belut', 'camar']; // paling banyak satu per ruangan
function newFight(run, type) {
  const boss = BOSSES[actOf(run)];
  const map = type === 'boss' ? BOSS_ROOMS[boss] : type === 'bonus' ? BONUS_ROOM : pick(ROOMS.filter(r => r.from <= run.floor)).map;
  const fight = {
    type, phase: 'aim', tick: 0, turn: 1, timer: 0, ...buildRoom(Math.random() < .5 ? map : map.map(flip)),
    enemies: [], items: [], balls: [], queue: [], events: [], block: 0, skills: 0, elapsed: 0, earned: 0, reserve: [], limit: type === 'bonus' ? 3 : 0,
    twist: type === 'fight' && run.floor > 2 && Math.random() < .4 ? pick(Object.keys(TWISTS)) : null,
  };
  if (type === 'bonus') for (const slot of fight.slots) spawn(run, fight, 'celengan', slot);
  else if (type === 'boss') {
    spawn(run, fight, boss, { x: 200, y: 104 });
    for (let i = 0; i < 2; i++) summon(run, fight, ENEMIES[boss].pal || 'geng');
  } else {
    const pool = Object.keys(ENEMIES).filter(k => ENEMIES[k].from <= run.floor);
    const loop = loopOf(run), count = Math.min(7, 3 + Math.ceil(stage(run) * .3)) - (type === 'elite' ? 1 : 0) + (loop > 0 ? 1 : 0), guarded = type === 'elite' || loop > 1 && Math.random() < .3;
    for (const [i, slot] of sample(fight.slots, count).entries()) {
      const elite = guarded && i === 0;
      const recent = pool.filter(k => ENEMIES[k].from > run.floor - 12), from = recent.length && Math.random() < .65 ? recent : pool; // musuh tempat ini lebih sering muncul
      let kind = pick(elite ? pool.filter(k => !LONERS.includes(k)) : from);
      if (LONERS.includes(kind) && fight.enemies.some(e => e.kind === kind)) kind = 'geng';
      spawn(run, fight, kind, slot, elite);
    }
    if (fight.twist === 'gelombang') fight.reserve = fight.enemies.splice(Math.ceil(fight.enemies.length * .6));
  }
  startTurn(run, fight);
  return fight;
}

// Ruangan tenang: tanpa musuh, pintunya langsung terbuka.
function calmRoom(run, type) {
  const fight = { type, phase: 'door', tick: 0, turn: 1, timer: 0, walls: [], portals: [], slots: [], enemies: [], items: [], balls: [], queue: [], events: [], block: 0, skills: 0, elapsed: 0, earned: 0, reserve: [] };
  openDoors(run, fight);
  return fight;
}
// Setelah ruangan bersih: rintangan turun, pintu keluar muncul di tembok atas.
function openDoors(run, fight) {
  rollDoors(run);
  fight.walls = []; fight.portals = []; fight.items = []; fight.balls = []; fight.chosen = undefined; fight.phase = 'door';
  fight.doors = run.doors.map((type, i) => ({ type, x: run.doors.length > 1 ? (run.doors.length > 2 ? [80, 200, 320] : [112, 288])[i] : 200 }));
  fight.events.push({ t: 'doors' });
}

// ---------- Fisika ----------

const SPEED = 10, STEPS = 4, PULL = 100, BEND = .018; // BEND dijaga kecil agar bola tidak bisa mengorbit magnet

// Pisahkan overlap dua lingkaran, lalu cerminkan kecepatan yang sedang mendekat. Laju tetap.
function collide(b, o) {
  const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy);
  if (d >= b.r + o.r) return false;
  const nx = d ? dx / d : 0, ny = d ? dy / d : -1;
  b.x = o.x + nx * (b.r + o.r + .01); b.y = o.y + ny * (b.r + o.r + .01);
  const dot = b.vx * nx + b.vy * ny;
  if (dot >= 0) return false;
  b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny;
  return true;
}
// Titik dinding yang terdekat dengan bola; dinding = garis setebal WALL dengan ujung bulat.
function nearest(w, b) {
  const dx = w.x2 - w.x1, dy = w.y2 - w.y1;
  const t = Math.max(0, Math.min(1, ((b.x - w.x1) * dx + (b.y - w.y1) * dy) / (dx * dx + dy * dy)));
  return { x: w.x1 + dx * t, y: w.y1 + dy * t, r: WALL };
}
function hitEdge(b) {
  const m = b.r + 4, vx = b.vx, vy = b.vy;
  if (b.x < m) { b.x = m; b.vx = Math.abs(vx); } else if (b.x > W - m) { b.x = W - m; b.vx = -Math.abs(vx); }
  if (b.y < m) { b.y = m; b.vy = Math.abs(vy); } else if (b.y > H - m) { b.y = H - m; b.vy = -Math.abs(vy); }
  return b.vx !== vx || b.vy !== vy;
}
const solid = e => e.hp > 0 && !e.ethereal;
const overlaps = (b, o) => Math.hypot(b.x - o.x, b.y - o.y) < b.r + o.r;

function makeBalls(run, angle, fight) {
  const heavy = has(run, 'bowling'), size = (run.cls === 'sueb' ? 10 : 8) + (heavy ? 3 : 0);
  return Array.from({ length: run.multi }, (_, i) => {
    const a = angle + Math.ceil(i / 2) * (i % 2 ? .09 : -.09);
    return {
      ...ORIGIN, r: i ? 6 : size, power: i ? .35 : heavy ? 1.3 : 1, vx: Math.cos(a) * SPEED, vy: Math.sin(a) * SPEED,
      heat: has(run, 'knalpot') ? 3 : 0, left: (i ? Math.ceil(run.bounces / 2) : run.bounces) + (fight && fight.twist === 'hujan' ? 4 : 0), refund: run.refund, charged: false, out: false, caught: false, drilled: !has(run, 'bor'),
      inside: -1, gate: -1, knocks: 0, rail: 0, primed: false, n: i, dead: false,
    };
  });
}

// Memakai satu jatah pantulan; bola padam saat memantul tanpa sisa jatah.
function spend(b) { if (b.left > 0) b.left--; else b.dead = true; }

function bounce(run, fight, b, w) {
  b.knocks++;
  const fresh = !!w && !w.lit, type = w ? w.type : 'tepi', rubber = fresh && type === 'barier';
  if (w) w.lit = true;
  b.heat += rubber ? 2 : 1;
  if (!rubber && !(has(run, 'tiket') && b.heat % 3 === 0)) spend(b);
  if (fresh && type === 'koin') { run.gold += 2; fight.earned += 2; }
  if (fresh && type === 'neon') b.charged = true;
  if (run.rally && ++b.rail >= (has(run, 'rumput') ? 1 : run.rally) && !b.primed) { b.primed = b.charged = true; fight.events.push({ t: 'smash', main: !b.n, x: b.x, y: b.y }); }
  fight.events.push({ t: 'bounce', type, fresh, x: b.x, y: b.y, heat: b.heat });
  if (type === 'papan' && --w.hp <= 0) fight.events.push({ t: 'break', x: (w.x1 + w.x2) / 2, y: (w.y1 + w.y2) / 2 });
}
const standing = w => w.type === 'papan' ? w.hp > 0 : w.type !== 'sinar' || w.on;

// Satu substep bola, termasuk semua akibatnya. Dipakai tembakan asli dan garis bidik.
function stepBall(run, fight, b) {
  for (const e of fight.enemies) if (e.kind === 'magnet' && e.hp > 0 && !e.frozen && b.inside < 0) {
    const dx = e.x - b.x, dy = e.y - b.y;
    if (dx * dx + dy * dy > PULL * PULL) continue;
    const side = Math.sign(b.vx * dy - b.vy * dx) * BEND, c = Math.cos(side), n = Math.sin(side), { vx, vy } = b;
    b.vx = vx * c - vy * n; b.vy = vx * n + vy * c;
  }
  b.x += b.vx / STEPS; b.y += b.vy / STEPS;
  if (hitEdge(b)) bounce(run, fight, b, null);
  for (const w of fight.walls) if (!b.dead && standing(w) && collide(b, nearest(w, b))) bounce(run, fight, b, w);

  fight.items = fight.items.filter(it => {
    if (!overlaps(b, it)) return true;
    ITEMS[it.type].take(run, fight, b);
    fight.events.push({ t: 'item', type: it.type, x: it.x, y: it.y });
    return false;
  });

  if (b.gate >= 0 && !overlaps(b, fight.portals[b.gate])) b.gate = -1;
  const from = b.gate < 0 ? fight.portals.findIndex(p => Math.hypot(p.x - b.x, p.y - b.y) < p.r) : -1;
  if (from >= 0) {
    const p = fight.portals[from], q = fight.portals[b.gate = 1 - from];
    fight.events.push({ t: 'portal', x: p.x, y: p.y, x2: q.x, y2: q.y });
    b.x += q.x - p.x; b.y += q.y - p.y;
  }

  if (!b.out) b.out = Math.hypot(b.x - ORIGIN.x, b.y - ORIGIN.y) > 60;
  else if (!b.dead && collide(b, HERO)) {
    b.knocks++;
    if (b.caught) spend(b);
    else {
      const glove = has(run, 'sarung'), n = glove ? 9 : 5;
      b.caught = true; fight.block += n; if (glove) b.left += 3;
      fight.events.push({ t: 'catch', x: b.x, y: b.y, n });
    }
  }

  for (let i = 0; i < fight.enemies.length && !b.dead; i++) {
    const e = fight.enemies[i];
    if (!solid(e) || !overlaps(b, e)) { if (b.inside === i) b.inside = -1; continue; }
    if (b.inside === i) continue;
    if (!b.drilled) { b.drilled = true; b.inside = i; strike(run, fight, b, e); continue; }
    const { x, y, vx, vy } = b;
    if (!collide(b, e)) continue;
    strike(run, fight, b, e);
    if (e.hp > 0) { b.knocks++; spend(b); } else Object.assign(b, { x, y, vx, vy }); // musuh tumbang tidak membelokkan bola
  }
}

// Garis bidik: menjalankan aturan asli pada salinan, tanpa kritis acak, sampai run.sight pantulan.
function preview(run, fight, angle) {
  const r = { ...run, crit: 0, freeze: 0, sight: fight.twist === 'gelap' ? 1 : Math.max(1, run.sight - (loopOf(run) > 2 ? 1 : 0)) }, f = JSON.parse(JSON.stringify({ ...fight, events: [] }));
  const b = makeBalls(r, angle, fight)[0], path = [{ x: b.x, y: b.y, n: 0 }], hits = [];
  for (let i = 1; i < 2400 && !b.dead; i++) {
    const { x, y, vx, knocks } = b;
    stepBall(r, f, b);
    for (const e of f.events.splice(0)) if (e.t === 'hit') hits.push(e);
    if (Math.hypot(b.x - x, b.y - y) > 30) path.push({ x, y, n: knocks }, { x: b.x, y: b.y, n: knocks, jump: true });
    if (b.knocks !== knocks) { path.push({ x: b.x, y: b.y, n: knocks }); if (b.knocks > r.sight) break; }
    else if (b.vx !== vx && i % 6 === 0) path.push({ x: b.x, y: b.y, n: knocks }); // lengkungan magnet
  }
  return { path, hits };
}

// ---------- Pertarungan ----------

function startTurn(run, fight) {
  fight.phase = 'aim';
  fight.block = run.block + (has(run, 'payung') ? fight.block >> 1 : 0);
  fight.skills = has(run, 'baterai') ? 2 : 1;
  for (const w of fight.walls) { w.lit = false; if (fight.turn > 1 && w.type === 'putar') turnSpinner(w, w.angle + Math.PI / 4); if (fight.turn > 1 && w.type === 'sinar') w.on = !w.on; }
  for (const e of fight.enemies) { e.x = e.tx; e.y = e.ty; }
  for (let most = fight.twist === 'tumpah' ? 3 : fight.limit ? 0 : 1, free; fight.items.length < most && (free = freeSlots(fight, 14)).length;) fight.items.push({ type: pick(Object.keys(ITEMS)), ...pick(free), r: 14 });
  const anchored = alive(fight).some(e => e.kind !== 'ninja');
  for (const e of fight.enemies) if (e.kind === 'ninja') e.ethereal = anchored && fight.turn % 2 === 0;
  for (const e of fight.enemies) {
    e.struck = 0;
    if (e.kind === 'buaya') { const under = e.ethereal; e.ethereal = fight.turn % 2 === 0 && minions(fight) > 0; e.locked = under && !e.ethereal; if (e.ethereal) fight.events.push({ t: 'dive', x: e.x, y: e.y }); }
  }
}

// `pace` = substep per tick. Hanya mengubah cepat lambatnya bola, lintasannya tetap sama.
function shoot(run, fight, angle, pace = STEPS) {
  if (fight.phase !== 'aim') return false;
  fight.balls = makeBalls(run, angle, fight);
  fight.pace = pace; fight.elapsed = 0; fight.phase = 'flight';
  fight.events.push({ t: 'shoot' });
  return true;
}

const ballDamage = (run, b) => run.damage * b.power * (1 + b.heat * run.heatStep);

const burnOf = (run, fight, b) => fight.twist === 'hujan' ? 0 : run.burn + b.heat * run.ember;
function useSkill(run, fight) {
  if (fight.phase !== 'flight' || !fight.skills || !fight.balls.length) return false;
  fight.skills--;
  fight.events.push({ t: 'skill', id: run.skill, balls: fight.balls.map(b => ({ x: b.x, y: b.y })) });
  SKILLS[run.skill].use(run, fight, 1 + .35 * (run.skillLv - 1));
  checkWin(fight);
  return true;
}

function hurt(run, fight, e, amount, how = 'hit') {
  if (e.hp <= 0) return;
  const dmg = Math.max(1, Math.round(amount));
  e.hp = Math.max(0, e.hp - dmg); e.hurtAt = fight.tick;
  fight.events.push({ t: 'hit', how, dmg, x: e.x, y: e.y, r: e.r, id: fight.enemies.indexOf(e) });
  if (e.hp) return;
  run.kills++;
  gainXP(run, e.boss ? 8 : e.elite ? 4 : e.kind === 'mini' || e.kind === 'celengan' ? 0 : 1);
  earn(run, fight, ENEMIES[e.kind].gold || (e.boss ? 40 : e.elite ? 18 : 3));
  if (run.heal && heal(run, run.heal)) fight.events.push({ t: 'heal', x: ORIGIN.x, y: ORIGIN.y - 24, n: run.heal });
  fight.events.push({ t: 'kill', kind: e.kind, x: e.x, y: e.y, r: e.r });
  if (run.spread && e.burn) { // api menjalar ke musuh terdekat
    const [next] = alive(fight).sort((p, q) => Math.hypot(p.x - e.x, p.y - e.y) - Math.hypot(q.x - e.x, q.y - e.y)), n = Math.ceil(e.burn * run.spread);
    if (next) { next.burn += n; fight.events.push({ t: 'spread', x: e.x, y: e.y, x2: next.x, y2: next.y, n }); }
  }
  if (e.kind === 'kardus') {
    const near = freeSlots(fight, 15).map(s => ({ ...s, d: Math.hypot(s.x - e.x, s.y - e.y) })).filter(s => s.d > 30).sort((a, b) => a.d - b.d);
    for (const s of near.slice(0, 2)) { spawn(run, fight, 'mini', s); fight.events.push({ t: 'summon', x: s.x, y: s.y }); }
  }
  if (e.kind === 'bom') {
    fight.events.push({ t: 'boom', x: e.x, y: e.y });
    for (const o of fight.enemies) if (o.hp > 0 && Math.hypot(o.x - e.x, o.y - e.y) < 105 + o.r) hurt(run, fight, o, 14 + stage(run) * 3, 'boom');
  }
}
function earn(run, fight, n) {
  const gold = Math.round(n * (has(run, 'celengan') ? 1.5 : 1));
  run.gold += gold; fight.earned += gold;
}

const minions = fight => alive(fight).filter(e => !e.boss).length;
const warded = (fight, e) => e.kind === 'juragan' && minions(fight) > 0;

// Bola sepak: musuh terdorong menjauhi bola sampai jaraknya habis atau membentur sesuatu. Bos tidak bergeser.
function obstacle(fight, e, x, y) {
  if (x < e.r + 5 || x > W - e.r - 5 || y < e.r + 5 || y > 462) return true;
  if (fight.walls.some(w => w.type === 'putar' ? Math.hypot(x - w.cx, y - w.cy) < e.r + SPIN + WALL : (standing(w) || w.type === 'sinar') && Math.hypot(nearest(w, { x, y }).x - x, nearest(w, { x, y }).y - y) < e.r + WALL)) return true;
  return fight.enemies.find(o => o !== e && o.hp > 0 && Math.hypot(o.x - x, o.y - y) < o.r + e.r);
}
function shove(run, fight, b, e, dmg) {
  const d = Math.hypot(e.x - b.x, e.y - b.y) || 1, nx = (e.x - b.x) / d, ny = (e.y - b.y) / d;
  let hit = e.boss ? null : undefined;
  for (let left = run.push * b.power; !e.boss && left > 0; left -= 2) {
    hit = obstacle(fight, e, e.x + nx * 2, e.y + ny * 2);
    if (hit) break;
    e.x += nx * 2; e.y += ny * 2; e.tx = e.x; e.ty = e.y;
  }
  if (!hit) return;
  fight.events.push({ t: 'slam', x: e.x + nx * e.r, y: e.y + ny * e.r });
  fight.block += run.guard;
  hurt(run, fight, e, dmg * run.slam, 'slam');
  if (hit !== true && has(run, 'gawang')) hurt(run, fight, hit, dmg * run.slam * 2, 'slam');
}

const HOT = 3, TRICK = 5, CORE = 4;
const coreHot = fight => fight.turn % 2 === 1;
const GUARD = 105; // jangkauan perlindungan Satpam Mal
const guardedBy = (fight, e) => e.boss ? undefined : fight.enemies.find(o => o.kind === 'satpam' && o !== e && o.hp > 0 && !o.frozen && Math.hypot(o.x - e.x, o.y - e.y) < GUARD);
const bargain = e => Math.min(1.6, .4 + .3 * e.struck); // seberapa mempan pukulan berikutnya pada Ratu Diskon
const crates = fight => fight.walls.filter(w => w.crate && standing(w)).length;
function dropCrate(fight) {
  const open = CRATES.filter(([x, y]) => !fight.walls.some(w => w.crate && standing(w) && w.cx === x && w.cy === y) && alive(fight).every(e => Math.hypot(nearest({ x1: x - 25, y1: y, x2: x + 25, y2: y }, { x: e.tx, y: e.ty }).x - e.tx, y - e.ty) > e.r + WALL + 1));
  if (!open.length) return;
  const [x, y] = pick(open); fight.walls.push({ type: 'papan', crate: true, on: true, cx: x, cy: y, x1: x - 25, y1: y, x2: x + 25, y2: y, lit: false, hp: 2 });
  fight.events.push({ t: 'crate', x, y });
}
function strike(run, fight, b, e) {
  const crit = b.charged || Math.random() < run.crit;
  b.charged = false;
  if (run.sip && !b.n && b.heat >= 4 && heal(run, run.sip)) fight.events.push({ t: 'heal', x: ORIGIN.x, y: ORIGIN.y - 24, n: run.sip });
  let dmg = ballDamage(run, b) * (crit ? (has(run, 'kaca') ? 3 : 2) + (b.primed ? run.smash : 0) : 1), how = crit ? 'crit' : 'hit';
  if (e.kind === 'tameng' && b.y > e.y + e.r * .35 || e.kind === 'robot' && b.heat < HOT || e.kind === 'kepiting' && Math.abs(b.x - e.x) > Math.abs(b.y - e.y) || e.kind === 'manekin' && !e.struck || warded(fight, e) || e.kind === 'inti' && coreHot(fight) !== b.heat >= CORE) { dmg *= .3; how = 'block'; }
  if (e.kind === 'ratu') { dmg *= bargain(e); if (!e.struck) how = 'block'; }
  if (guardedBy(fight, e)) { dmg *= .5; how = 'block'; }
  e.struck++;
  if (b.primed && b.refund > 0) { b.refund--; b.left++; }
  b.rail = 0; b.primed = false;
  hurt(run, fight, e, dmg, how);
  if (run.push && e.hp > 0) shove(run, fight, b, e, dmg);
  if (e.hp <= 0) {
    if (b.heat >= TRICK) { earn(run, fight, 3); fight.events.push({ t: 'trick', x: e.x, y: e.y, heat: b.heat }); }
    return;
  }
  e.burn += burnOf(run, fight, b); e.poison += run.poison;
  if (e.kind === 'belut') { b.left = Math.max(0, b.left - 2); fight.events.push({ t: 'zap', x: b.x, y: b.y }); }
  if (e.kind === 'pemadam' && b.heat) { b.heat = run.ember ? b.heat >> 1 : 0; fight.events.push({ t: 'douse', x: b.x, y: b.y }); }
  if (!e.immune && !e.frozen && Math.random() < run.freeze * (e.boss ? .4 : 1)) { e.frozen = true; fight.events.push({ t: 'freeze', x: e.x, y: e.y }); }
}

function checkWin(fight) {
  if (fight.phase === 'lost' || alive(fight).length) return false;
  if (fight.reserve.length) { // gelombang kedua
    for (const e of fight.reserve) { e.bornAt = fight.tick; fight.events.push({ t: 'summon', x: e.x, y: e.y }); }
    fight.enemies.push(...fight.reserve); fight.reserve = []; fight.events.push({ t: 'wave' });
    return false;
  }
  fight.phase = 'won'; fight.balls = []; fight.events.push({ t: 'won' });
  return true;
}

function flight(run, fight) {
  fight.elapsed++;
  for (const b of fight.balls) for (let s = 0; s < fight.pace && !b.dead; s++) stepBall(run, fight, b);
  for (const b of fight.balls) if (b.dead) fight.events.push({ t: 'spent', x: b.x, y: b.y });
  fight.balls = fight.balls.filter(b => !b.dead);
  if (checkWin(fight)) return;
  if (!fight.balls.length || fight.elapsed > 1200) endVolley(run, fight);
}

// Status diproses sekali per giliran, sebelum musuh menyerang.
function endVolley(run, fight) {
  fight.balls = [];
  for (const e of alive(fight)) {
    if (e.burn) { hurt(run, fight, e, e.burn, 'burn'); if (!has(run, 'arang')) e.burn >>= 1; }
    if (e.poison) hurt(run, fight, e, e.poison, 'poison');
  }
  if (checkWin(fight)) return;
  fight.phase = 'enemy'; fight.timer = 24;
  fight.queue = fight.enemies.flatMap((e, i) => e.hp > 0 ? [i] : []);
}

const slams = (fight, e) => e.kind === 'ekskavator' && fight.turn % 3 === 0;
// Damage yang akan diberikan musuh ini di akhir giliran berjalan.
function intent(run, fight, e) {
  if (e.hp <= 0 || e.frozen || e.kind === 'buaya' && e.ethereal) return 0;
  const raw = e.kind === 'bom' ? e.fuse === 1 ? Math.round(9 + stage(run)) : 0 : e.kind === 'buaya' && e.locked ? Math.round(e.atk * 1.7) : e.kind === 'kapten' ? Math.round(e.atk * (1 + .25 * crates(fight))) : e.kind === 'sniper' ? e.locked ? Math.round(e.atk * 2.2) : 0 : slams(fight, e) ? Math.round(e.atk * 2.5) : e.atk;
  const left = Math.max(1, raw - run.armor);
  return raw && (has(run, 'helm') && left > 10 ? 10 + Math.ceil((left - 10) / 2) : left);
}
const incoming = (run, fight) => fight.enemies.reduce((n, e) => n + intent(run, fight, e), 0);

// Musuh yang tertindih dinding setelah jalur berpindah lari ke tempat kosong terdekat.
function unstick(fight) {
  for (const e of alive(fight)) if (!e.boss && fight.walls.some(w => Math.hypot(nearest(w, e).x - e.x, nearest(w, e).y - e.y) < e.r)) {
    const [to] = freeSlots(fight, e.r).sort((p, q) => Math.hypot(p.x - e.x, p.y - e.y) - Math.hypot(q.x - e.x, q.y - e.y));
    if (to) { e.tx = to.x; e.ty = to.y; }
  }
}
function mirrorWalls(fight) {
  for (const w of fight.walls) {
    if (w.type === 'putar') { w.cx = W - w.cx; turnSpinner(w, Math.PI - w.angle); }
    else [w.x1, w.x2] = [W - w.x2, W - w.x1], [w.y1, w.y2] = [w.y2, w.y1];
  }
}
function enemyTurn(run, fight) {
  if (--fight.timer > 0) return;
  fight.timer = 16;
  if (!fight.queue.length) {
    if (checkWin(fight)) return;
    if (fight.limit && fight.turn >= fight.limit) { fight.phase = 'won'; fight.events.push({ t: 'won' }); return; }
    fight.turn++; startTurn(run, fight);
    return;
  }
  const e = fight.enemies[fight.queue.shift()];
  if (e.hp <= 0) { fight.timer = 1; return; }
  if (e.frozen) { e.frozen = false; e.immune = true; fight.timer = 6; return; }
  e.immune = false;
  const dmg = intent(run, fight, e);
  if (e.kind === 'bom') { if (--e.fuse) { fight.timer = 6; return; } e.hp = 0; fight.events.push({ t: 'boom', x: e.x, y: e.y }); }
  if (e.kind === 'teknisi') for (const o of alive(fight)) if (o !== e && o.hp < o.maxHP) {
    const n = Math.min(o.maxHP - o.hp, Math.round(5 + stage(run))); o.hp += n; fight.events.push({ t: 'heal', x: o.x, y: o.y, n });
  }
  if (e.kind === 'motor' && fight.turn % 2 === 0 && minions(fight) < 4) summon(run, fight, 'geng');
  if (e.kind === 'juragan' && fight.turn % 3 === 0 && minions(fight) < 2) { summon(run, fight, 'drone'); summon(run, fight, 'geng'); }
  if (e.kind === 'ekskavator' || e.kind === 'motor') e.tx = pick([110, 200, 290].filter(x => x !== e.tx));
  if (slams(fight, e)) {
    const up = fight.walls.filter(w => w.type !== 'putar'); // dinding yang roboh hilang sampai pertarungan selesai
    if (up.length) { const w = pick(up); fight.walls.splice(fight.walls.indexOf(w), 1); fight.events.push({ t: 'break', x: (w.x1 + w.x2) / 2, y: (w.y1 + w.y2) / 2 }); }
  }
  if (e.kind === 'juragan' && run.gold) { const n = Math.min(4, run.gold); run.gold -= n; fight.events.push({ t: 'steal', x: e.x, y: e.y, n }); }
  if (e.kind === 'kereta') { mirrorWalls(fight); unstick(fight); fight.events.push({ t: 'shift' }); if (fight.turn % 3 === 0 && minions(fight) < 3) summon(run, fight, pick(['pemadam', 'kardus'])); }
  if (e.kind === 'inti' && fight.turn % 2 === 0 && minions(fight) < 3) summon(run, fight, 'mini');
  if (e.kind === 'ratu' && fight.turn % 3 === 0 && minions(fight) < 2) summon(run, fight, 'manekin');
  if (e.kind === 'buaya') { if (e.ethereal) e.tx = pick([110, 200, 290].filter(x => x !== e.tx)); if (fight.turn % 3 === 0 && minions(fight) < 2) { summon(run, fight, 'tikus'); summon(run, fight, 'tikus'); } }
  if (e.kind === 'kapten') { if (crates(fight) < 3) dropCrate(fight); if (fight.turn % 3 === 0 && minions(fight) < 2) summon(run, fight, pick(['kepiting', 'camar'])); }
  if (e.kind === 'tikus' && fight.turn % 3 === 0 && alive(fight).filter(o => o.kind === 'tikus').length < 4) summon(run, fight, 'tikus');
  if (e.kind === 'camar' && fight.items.length) { const it = fight.items.shift(), n = Math.min(e.maxHP - e.hp, Math.round(6 + stage(run))); e.hp += n; fight.events.push({ t: 'snatch', x: it.x, y: it.y, x2: e.x, y2: e.y, n }); }
  if (e.kind === 'dj') for (const o of alive(fight)) if (o !== e && o.atk) { o.atk++; fight.events.push({ t: 'buff', x: o.x, y: o.y }); }
  if (e.kind === 'sniper') e.locked = !e.locked;
  if (e.kind === 'drone') { const s = freeSlots(fight, e.r); if (s.length) { const to = pick(s); e.tx = to.x; e.ty = to.y; } }
  if (e.kind === 'geng' && Math.random() < .4) { const s = freeSlots(fight, e.r).filter(s => Math.hypot(s.x - e.x, s.y - e.y) < 130); if (s.length) { const to = pick(s); e.tx = to.x; e.ty = to.y; } }
  if (dmg) hitPlayer(run, fight, dmg, e);
}

function hitPlayer(run, fight, dmg, e) {
  const soaked = Math.min(fight.block, dmg);
  fight.block -= soaked; run.hp = Math.max(0, run.hp - (dmg - soaked));
  fight.events.push({ t: 'attack', x: e.x, y: e.y, kind: e.kind, dmg: dmg - soaked, soaked, big: slams(fight, e) });
  if (has(run, 'paku') && e.hp > 0) hurt(run, fight, e, 10);
  if (run.hp) return;
  if (has(run, 'bpjs') && !run.revived) {
    run.revived = true; run.hp = Math.round(run.maxHP * .4); fight.events.push({ t: 'revive' });
  } else { fight.phase = 'lost'; fight.queue = []; fight.events.push({ t: 'lost' }); }
}

function tick(run, fight) {
  fight.tick++;
  for (const e of fight.enemies) { e.x += (e.tx - e.x) * .25; e.y += (e.ty - e.y) * .25; }
  if (fight.phase === 'flight') flight(run, fight);
  else if (fight.phase === 'enemy') enemyTurn(run, fight);
}

if (typeof module !== 'undefined') module.exports = {
  W, H, LOOP, PLACES, spot, placeDone, intent, strike, CLASSES, ENEMIES, BOSSES, ITEMS, BOONS, RELICS, TALENTS, EVENTS, NIGHT_RULES, SKILLS, RARITY, TWISTS, BONUS_ROOM, rollCard, cardStock, pickEvent, changes, twistReward, skillPrice, ROOMS, BOSS_ROOMS, BAG, talentCost, buildRoom, newRun, rollDoors, enterRoom, openDoors,
  calmRoom, isFight, gainXP, loopOf, loanPrice, takeLoan, recover, boonChoices, relicChoices, gainRelic, newFight, spawn, shoot, useSkill, tick, collide, nearest, preview, incoming, alive,
  heal, score, boltsOf, hurt, endVolley, mirrorWalls, standing, hitPlayer,
};
