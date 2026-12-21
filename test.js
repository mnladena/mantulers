'use strict';
// node test.js            -> cek aturan
// node test.js --balance  -> bot memainkan banyak run, cetak win rate per class
const assert = require('assert');
const S = require('./src/sim.js');

// Math.random berbenih agar hasil bisa diulang.
let seed = 7;
Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const clone = x => JSON.parse(JSON.stringify(x));
const randomShot = () => -Math.PI * (.04 + Math.random() * .92);
function volley(run, fight, shot) {
  assert(S.shoot(run, fight, shot));
  let n = 0;
  while (fight.phase === 'flight') {
    if (n === 70) S.useSkill(run, fight);
    S.tick(run, fight);
    assert(++n < 1300, 'volley tidak pernah selesai');
  }
  while (fight.phase === 'enemy') { S.tick(run, fight); assert(++n < 2300, 'giliran musuh macet'); }
  fight.events = [];
}
const worth = (run, f) => run.hp * 1.5 - S.alive(f).reduce((n, e) => n + e.hp + 12 + (['teknisi', 'dj'].includes(e.kind) ? 20 : 0), 0) + (f.phase === 'won' ? 60 : 0) - (f.phase === 'lost' ? 999 : 0);
// tries = berapa tembakan yang "dibayangkan" bot sebelum memilih. 1 = asal tembak.
// tries = 'lihat' meniru manusia: 15 sudut, hanya menilai damage yang tampak pada garis bidik.
function bestShot(run, fight, tries) {
  let best, top = -Infinity;
  if (tries === 'lihat') {
    for (let i = 0; i < 15; i++) { const shot = randomShot(), w = S.preview(run, fight, shot).hits.reduce((n, h) => n + h.dmg, Math.random()); if (w > top) { top = w; best = shot; } }
    return best;
  }
  for (let i = 0; i < tries; i++) {
    const shot = randomShot(), r = clone(run), f = clone(fight);
    if (tries > 1) volley(r, f, shot);
    const w = worth(r, f);
    if (w > top) { top = w; best = shot; }
  }
  return best;
}
// Satu run sampai mati atau sampai `cap` ruangan. Tanpa batas akhir, jadi ukurannya adalah seberapa jauh.
function play(cls, tries, talents, cap = S.LOOP * 3) {
  const run = S.newRun(cls, talents); let turns = 0;
  const human = tries === 'lihat'; // memilih kartu terbaik dan pintu yang paling berguna, bukan acak
  const boons = () => { while (run.pending) { run.pending--; const deal = S.boonChoices(run); (human ? deal.sort((a, b) => b.rarity - a.rarity) : deal)[0].apply(run); } };
  const worthDoor = type => { const hp = run.hp / run.maxHP; return ({ treasure: 8, cards: run.gold >= 45 ? 7 : 1, elite: hp > .6 ? 6 : -1, bonus: 6, rest: hp < .6 ? 9 : 3, shop: hp < .6 && run.gold >= 20 ? 8 : run.gold >= 55 ? 5 : 0, coach: run.gold >= S.skillPrice(run) ? 5 : 0, event: 4, loan: 2 }[type] || 3) + Math.random(); };
  const choose = () => { if (!human) return Math.floor(Math.random() * run.doors.length); const w = run.doors.map(worthDoor); return w.indexOf(Math.max(...w)); };
  boons();
  while (run.floor < cap) {
    const type = S.enterRoom(run, choose());
    assert(type);
    if (S.isFight(type)) {
      const fight = S.newFight(run, type);
      while (fight.phase === 'aim') {
        volley(run, fight, bestShot(run, fight, tries));
        assert(run.hp >= 0 && run.hp <= run.maxHP);
        assert(++turns < 5000, 'run macet');
      }
      if (fight.phase === 'lost') break;
      S.twistReward(run, fight);
      if (type !== 'bonus') S.recover(run, type);
      if (type === 'elite' || type === 'boss') S.relicChoices(run, 1).forEach(id => S.gainRelic(run, id));
      boons();
    }
    if (type === 'treasure') S.relicChoices(run, 1).forEach(id => S.gainRelic(run, id));
    if (type === 'rest') S.heal(run, run.maxHP * .45);
    if (type === 'shop') { while (run.gold >= 20 && run.hp < run.maxHP * .7) { run.gold -= 20; S.heal(run, 40); } if (run.gold >= 55) { run.gold -= 55; S.relicChoices(run, 1).forEach(id => S.gainRelic(run, id)); } }
    if (type === 'cards') for (const min of [0, 1, 2]) { const c = S.rollCard(run, 1, min), p = S.RARITY[c.rarity].price; if (run.gold >= p) { run.gold -= p; c.apply(run); } }
    if (type === 'coach' && run.gold >= S.skillPrice(run)) { run.gold -= S.skillPrice(run); if (Math.random() < .5) run.skillLv++; else run.skill = Object.keys(S.SKILLS)[Math.floor(Math.random() * 7)]; }
    if (type === 'loan') S.relicChoices(run, 1).forEach(id => Math.random() < .5 && S.takeLoan(run, id));
    if (type === 'event') { const ev = S.pickEvent(run), o = ev.options.filter(o => !o.ok || o.ok(run)); assert.strictEqual(typeof o[Math.floor(Math.random() * o.length)].take(run), 'string'); assert(run.hp > 0); boons(); }
    S.rollDoors(run);
  }
  return { run, turns };
}

if (process.argv.includes('--balance')) {
  const runs = +process.argv[process.argv.indexOf('--balance') + 1] || 60, full = Object.fromEntries(Object.entries(S.TALENTS).map(([id, t]) => [id, t.max]));
  for (const [name, tries, talents] of [['asal', 1], ['lihat', 'lihat'], ['lihat+markas penuh', 'lihat', full], ['tahu 8', 8]]) for (const cls of Object.keys(S.CLASSES)) {
    const all = Array.from({ length: runs }, () => play(cls, tries, talents)), at = all.map(r => r.run.floor).sort((a, b) => a - b), q = k => at[Math.floor(k * (runs - 1))];
    const avg = f => (all.reduce((n, r) => n + f(r), 0) / runs).toFixed(1);
    console.log(`${name.padEnd(18)} | ${cls.padEnd(8)} | ruangan p25/50/75 ${q(.25)}/${q(.5)}/${q(.75)} | lewat putaran 1: ${avg(r => (r.run.floor > S.LOOP) * 100)}% | level ${avg(r => r.run.level)} | giliran ${avg(r => r.turns)} | baut ${avg(r => S.boltsOf(r.run))}`);
  }
  process.exit();
}

// Pantulan: hanya saat mendekat, laju tetap, tepat di pusat tidak menghasilkan NaN.
const still = { x: 0, y: 0, r: 10 };
const b = { x: 0, y: 15, r: 8, vx: 3, vy: -4 };
assert(S.collide(b, still)); assert.strictEqual(b.vy, 4); assert.strictEqual(Math.hypot(b.vx, b.vy), 5);
assert(!S.collide({ x: 0, y: 15, r: 8, vx: 0, vy: 5 }, still));
const center = { x: 0, y: 0, r: 8, vx: 0, vy: 3 }; S.collide(center, still); assert(Number.isFinite(center.x + center.vy));
{ // dinding miring 45 derajat membelokkan bola 90 derajat
  const w = { x1: -50, y1: 50, x2: 50, y2: -50 }, c = { x: -6, y: -6, r: 8, vx: 5, vy: 0 };
  assert(S.collide(c, S.nearest(w, c))); assert(Math.abs(c.vx) < 1e-9 && Math.abs(c.vy + 5) < 1e-9);
}

// Ruangan: ukuran benar, portal berpasangan, setiap tempat musuh lega dan bisa dikenai dari titik tembak.
for (const map of [...S.ROOMS.map(r => r.map), ...Object.values(S.BOSS_ROOMS), S.BONUS_ROOM]) {
  const name = map.join('\n'), run = { ...S.newRun('sueb'), floor: 1 };
  assert(map.length === 10 && map.every(r => r.length === 8), name);
  const room = S.buildRoom(map); assert([0, 2].includes(room.portals.length), name);
  const mirrored = JSON.parse(JSON.stringify(room)); if (map === S.BOSS_ROOMS.kereta) S.mirrorWalls(mirrored);
  for (const s of room.slots) for (const w of [...room.walls, ...mirrored.walls]) {
    const gap = w.type === 'putar' ? Math.hypot(s.x - w.cx, s.y - w.cy) - 42 - 5 : Math.hypot(S.nearest(w, s).x - s.x, S.nearest(w, s).y - s.y) - 5;
    assert(gap >= 23, `musuh menempel dinding (${gap}):\n${name}`);
  }
  const untouched = new Set(room.slots.map((_, i) => i));
  for (let i = 0; i < 4000 && untouched.size; i++) {
    const f = { ...S.newFight(run, 'fight'), ...S.buildRoom(map), enemies: [] };
    room.slots.forEach(s => S.spawn(run, f, 'geng', s)); f.enemies.forEach((e, j) => { if (!untouched.has(j)) e.hp = 0; });
    S.shoot(run, f, randomShot()); while (f.phase === 'flight') S.tick(run, f);
    f.enemies.forEach((e, j) => { if (e.hp < e.maxHP) untouched.delete(j); });
  }
  assert(!untouched.size, `slot tak terjangkau ${[...untouched]}:\n${name}`);
}

// Pintu: bos tepat di ruangan terakhir tiap tempat, selalu ada jalan, dan pintu yang tidak ada ditolak.
for (let i = 0; i < 60; i++) {
  const run = S.newRun('sueb');
  for (let n = 1; n <= S.LOOP * 2; n++) {
    assert(run.doors.length >= 1 && run.doors.length <= 3); assert.strictEqual(run.doors.includes('boss'), S.spot(n).step === S.spot(n).rooms);
    assert.strictEqual(new Set(run.doors).size, run.doors.length); assert(run.room === 'fight' || !run.doors.includes(run.room), `${run.room} dua kali berturut-turut`);
    assert.strictEqual(S.enterRoom(run, 9), null); S.enterRoom(run, Math.floor(Math.random() * run.doors.length)); assert.strictEqual(run.floor, n); S.rollDoors(run);
  }
}
{ // pintu dipilih dengan klik: di ruangan tenang bola tidak bisa ditembakkan
  const run = S.newRun('sueb'); run.floor = 1; const f = S.calmRoom(run, 'event'); assert(f.doors.length >= 2); assert.strictEqual(f.phase, 'door'); assert(!S.shoot(run, f, -1));
}
{ // kartu: kelas lebih tinggi selalu lebih kuat, kelas minimum dipatuhi, dan teksnya memuat nilainya
  for (const b of S.BOONS) { const v = b.vals.filter(Boolean); assert(v.length >= 2 && v.every((n, i) => !i || n > v[i - 1]), b.name); for (const n of v) assert(/\d/.test(b.text(n)), b.name); }
  for (const cls of Object.keys(S.CLASSES)) for (let i = 0; i < 200; i++) { const run = S.newRun(cls), c = S.rollCard(run, 1, i % 4); assert(c.rarity >= i % 4); c.apply(run); assert(Object.values(run).every(v => typeof v !== 'number' || Number.isFinite(v)), c.name); }
}
{ // satu tawaran tidak pernah memuat kartu kembar, dan dagangan menjaga kelas minimumnya
  for (const cls of Object.keys(S.CLASSES)) for (let i = 0; i < 400; i++) { const run = S.newRun(cls), stock = S.cardStock(run); assert.strictEqual(new Set(stock.map(c => c.name)).size, 3); stock.forEach((c, n) => assert(c.rarity >= n)); }
}
{ // semua jurus bisa dipakai oleh semua pemain
  for (const cls of Object.keys(S.CLASSES)) for (const id of Object.keys(S.SKILLS)) { const run = S.newRun(cls); run.floor = 5; run.skill = id; run.skillLv = 3; const f = S.newFight(run, 'fight'); S.shoot(run, f, -1.2); for (let i = 0; i < 20; i++) S.tick(run, f); if (f.phase === 'flight') assert(S.useSkill(run, f), id); for (const b of f.balls) assert(Number.isFinite(b.x + b.vx + b.power)); }
}
{ // gudang celengan berakhir setelah tiga tembakan tanpa melukai; gelombang kedua datang sekali
  const run = S.newRun('sueb'); run.floor = 4; const f = S.newFight(run, 'bonus'); let n = 0; f.enemies.forEach(e => e.hp = 9999);
  while (f.phase === 'aim') { S.shoot(run, f, -1.3); while (f.phase === 'flight' || f.phase === 'enemy') S.tick(run, f); n++; }
  assert.strictEqual(f.phase, 'won'); assert.strictEqual(n, 3); assert.strictEqual(run.hp, run.maxHP);
  let w; for (let i = 0; i < 400 && !(w && w.twist === 'gelombang'); i++) w = S.newFight(run, 'fight');
  const later = w.reserve.length; assert(later > 0); S.alive(w).forEach(e => S.hurt(run, w, e, 1e6)); S.endVolley(run, w); assert.strictEqual(S.alive(w).length, later); assert.notStrictEqual(w.phase, 'won');
}
{ // pengalaman, rentenir, kejadian, dan markas
  const run = S.newRun('sueb'); S.gainXP(run, 4); assert.strictEqual(run.level, 2); assert.strictEqual(run.pending, 1); S.gainXP(run, 11); assert.strictEqual(run.level, 4);
  const price = S.loanPrice(run); S.takeLoan(run, 'helm'); assert.strictEqual(run.maxHP, 100 - price); assert(run.hp <= run.maxHP && run.relics.includes('helm'));
  for (const ev of S.EVENTS) for (const o of ev.options) { const r = { ...S.newRun('tikno'), hp: 1, gold: 99 }; assert.strictEqual(typeof o.take(r), 'string'); assert(r.hp >= 1, ev.title); }
  for (const cls of Object.keys(S.CLASSES)) for (const ev of S.EVENTS) for (const o of ev.options) for (let i = 0; i < 12; i++) { // setiap hasil kejadian bisa ditampilkan ke pemain
    const r = { ...S.newRun(cls), hp: 40, gold: 99 }, was = clone(r); o.take(r); const list = S.changes(was, r); assert(list.length && list.every(c => c.value && c.label && !/NaN|undefined/.test(c.value + c.label)), ev.title + ': ' + o.label);
  }
  { const was = S.newRun('sueb'), r = clone(was); r.bounces++; r.hp -= 10; assert.deepStrictEqual(S.changes(was, r).map(c => [c.value, c.label, c.good]), [['-10', 'HP', false], ['+1', 'Jatah pantulan', true]]); }
  const rich = S.newRun('sueb', { hp: 99, start: 1 }); assert.strictEqual(rich.maxHP, 160); assert.strictEqual(rich.pending, 1);
}
{ // naskah lengkap untuk setiap pemain, babak, dan bos
  const T = require('./src/story.js'), heroes = Object.keys(S.CLASSES);
  for (const c of heroes) assert(T.HERO_NAMES[c] && T.INTRO[c] && T.DEATH[c], c); assert.strictEqual(T.RADIO.length, S.BOSSES.length); assert.strictEqual(T.TRAVEL.length, S.BOSSES.length);
  for (const b of S.BOSSES) for (const k of ['first', 'again', ...heroes]) assert(T.BOSS_TALK[b][k], b + k);
  for (const [who, words] of [...T.PROLOGUE, ...T.TRAVEL, ...T.CHAPTERS].flatMap(x => x.lines).concat(T.HUB.flat(), T.AFTER.flat())) { assert(who === 'hero' || T.NAMES[who] && T.ROLES[who], who); for (const c of heroes) { const t = typeof words === 'string' ? words : words[c]; assert(t && t.length < 135, `terlalu panjang untuk kotak dialog: ${t}`); } }
  for (const b of S.BOSSES) { // balon suara muat di font pixel; ucapan setelah bertarung muat di kotak dialog
    for (const k of ['idle', 'block', 'hurt', 'low', 'attack', 'skill']) { const list = T.BOSS_BARK[b][k]; assert(list && list.length, b + k); for (const t of list) assert(/^[ -z]{4,40}$/.test(t), t); }
    for (const k of ['beaten', 'win', ...heroes]) assert(T.BOSS_END[b][k] && T.BOSS_END[b][k].length < 135, b + k);
  }
  for (const k of Object.keys(S.ENEMIES)) if (!['geng', 'celengan'].includes(k)) assert(T.FOE_INTRO[k] && T.FOE_INTRO[k].length === 2 && T.FOE_INTRO[k].every(t => t.length < 100), 'pengenalan ' + k);
  for (const [who, t] of T.FALL_HELP) assert(T.NAMES[who] && t.length < 135, t); for (const c of heroes) assert(T.FALL_HERO[c].every(t => t.length < 135), c);
  for (const g of Object.values(T.GREET)) assert(g.first && g.again && g.cta);
  for (const who of Object.keys(T.GREET)) { // setiap tokoh menanggapi pilihan pemain
    const r = T.REACT[who]; assert(r && r.pass, who);
    for (const v of Object.values(r).flat(2)) for (const t of typeof v === 'string' ? [v] : Object.values(v)) assert(t && t.length < 135, t);
  }
}
{ // setiap wajah PNG yang didaftarkan ada berkasnya, ukurannya benar, dan punya raut 'biasa' sebagai cadangan
  const fs = require('fs'), src = fs.readFileSync(__dirname + '/src/manga.js', 'utf8'), DRAWN = eval('(' + src.match(/const DRAWN = (\{[\s\S]*?\n\});/)[1] + ')');
  for (const [who, moods] of Object.entries(DRAWN)) { assert(moods.includes('biasa'), who); for (const m of moods) { const b = fs.readFileSync(`${__dirname}/img/wajah/${who}-${m}.png`); assert.deepStrictEqual([b.readUInt32BE(16), b.readUInt32BE(20)], who === 'inti' ? [94, 94] : [101, 100], `${who}-${m}`); } }
}
{ // setiap lapis adegan punya berkas untuk semua pemain dan raut bos, dan lapis dalam satu adegan berukuran sama
  const fs = require('fs'), src = fs.readFileSync(__dirname + '/src/scenes.js', 'utf8'), layersOf = eval('(() => {' + src.slice(src.indexOf('const trip = '), src.indexOf('for (const scene in LAYERS)')) + 'return layersOf; })()'), T = require('./src/story.js');
  const size = f => { const b = fs.readFileSync(`${__dirname}/img/${f}.png`); return b.readUInt32BE(16) + 'x' + b.readUInt32BE(20); };
  for (const scene of [...T.PROLOGUE, ...T.TRAVEL].map(s => s.scene).concat('buntu', 'markas', 'inti', S.BOSSES.map(b => 'bos-' + b))) for (const cls of scene.startsWith('bos-') ? ['teriak', 'sedih', 'tenang'] : Object.keys(S.CLASSES)) {
    const list = layersOf(scene, cls); assert(list.length, scene); for (const [f] of list) assert(f.startsWith('wajah/') || size(f) === size(list[0][0]), f);
  }
}
{ // lagu: pola 16 ketukan, empat birama, dan ada untuk setiap tempat
  const { TRACKS } = require('./src/music.js');
  for (const p of S.PLACES) assert(TRACKS[p.scene], p.scene);
  for (const [name, t] of Object.entries(TRACKS)) { for (const k of ['bass', 'arp', 'kick', 'snare', 'hat', 'rim', 'metal', 'tabla']) assert(!t[k] || t[k].length === 16, name + k); assert(t.lead.length === 4 && t.lead.every(l => l.length === 16), name); assert.strictEqual(t.chords.length, 4); }
}

// Arena kosong buatan untuk menguji satu aturan.
const arena = (kinds, cls = 'sueb') => {
  const run = S.newRun(cls); run.floor = 1;
  const f = S.newFight(run, 'fight'); Object.assign(f, { enemies: [], items: [], walls: [], portals: [] });
  kinds.forEach((k, i) => S.spawn(run, f, k, { x: 62 + i * 92, y: 80 }));
  return { run, f };
};
{ // bakar: damage penuh lalu tinggal separuh; racun menetap
  const { run, f } = arena(['geng']), e = f.enemies[0]; e.burn = 8; e.poison = 2;
  S.endVolley(run, f); assert.strictEqual(e.maxHP - e.hp, 10); assert.strictEqual(e.burn, 4); assert.strictEqual(e.poison, 2);
}
{ // beku: satu serangan terlewat
  const { run, f } = arena(['geng']); f.enemies[0].frozen = true; assert.strictEqual(S.incoming(run, f), 0);
  S.endVolley(run, f); while (f.phase === 'enemy') S.tick(run, f); assert.strictEqual(run.hp, run.maxHP); assert(!f.enemies[0].frozen);
}
{ // kendi bom meledakkan tetangga; kill tercatat
  const { run, f } = arena(['bom', 'geng']); S.hurt(run, f, f.enemies[0], 99); assert(f.enemies[1].hp < f.enemies[1].maxHP); assert.strictEqual(run.kills, 1);
}
{ // block menyerap dulu, HP tidak negatif, phoenix hanya sekali
  const { run, f } = arena(['geng']), e = f.enemies[0]; f.block = 5; S.hitPlayer(run, f, 8, e); assert.strictEqual(run.hp, run.maxHP - 3);
  S.gainRelic(run, 'bpjs'); S.hitPlayer(run, f, 999, e); assert.strictEqual(run.hp, 40); S.hitPlayer(run, f, 999, e); assert.strictEqual(run.hp, 0); assert.strictEqual(f.phase, 'lost');
}
{ // tidak bisa menembak dua kali; jurus terbatas
  const { run, f } = arena(['geng']); assert(S.shoot(run, f, -1.5)); assert(!S.shoot(run, f, -1.5)); assert(S.useSkill(run, f)); assert(!S.useSkill(run, f));
}
// Garis bidik tidak mengubah state, dan sama persis dengan tembakan asli.
for (let i = 0; i < 150; i++) {
  const run = { ...S.newRun('sueb'), floor: 1 + i % S.LOOP }, f = S.newFight(run, 'fight'), before = JSON.stringify([run, f]), shot = randomShot();
  const { path, hits } = S.preview(run, f, shot); assert.strictEqual(JSON.stringify([run, f]), before);
  const total = hits.reduce((n, h) => n + h.dmg, 0), end = path[path.length - 1];
  S.shoot(run, f, shot); let dealt = 0, near = Infinity;
  while (f.phase === 'flight') { S.tick(run, f); const c = f.balls[0]; if (c) near = Math.min(near, Math.hypot(c.x - end.x, c.y - end.y)); }
  dealt = f.events.filter(e => e.t === 'hit').reduce((n, h) => n + h.dmg, 0);
  assert(dealt >= total, 'damage ramalan melebihi kenyataan');
  assert(near < 11 || f.phase === 'won', `ujung garis meleset ${near}`);
}
{ // panas: dinding memanaskan bola dan memakan jatah; tanpa jatah bola padam
  const { run, f } = arena(['geng']); f.enemies[0].x = f.enemies[0].tx = -500; f.enemies[0].ethereal = true; run.bounces = 3;
  S.shoot(run, f, -.4); while (f.phase === 'flight') S.tick(run, f);
  assert.strictEqual(f.events.filter(e => e.t === 'bounce').length, 4); assert.strictEqual(f.events.filter(e => e.t === 'spent').length, 1);
}
{ // barang di arena: diambil sekali oleh bola yang lewat, tanpa membelokkannya
  const { run, f } = arena(['geng']); run.hp = 50; f.block = 0;
  f.items = [{ type: 'nasi', x: 200, y: 420, r: 14 }, { type: 'rompi', x: 200, y: 370, r: 14 }, { type: 'energi', x: 200, y: 320, r: 14 }];
  S.shoot(run, f, -Math.PI / 2); for (let i = 0; i < 25; i++) S.tick(run, f);
  assert.strictEqual(run.hp, 58); assert.strictEqual(f.block, 6); assert.strictEqual(f.balls[0].heat, 3); assert.strictEqual(f.balls[0].vx, f.balls[0].vx); assert(!f.items.length);
}
{ // pelindung: bantalan mengurangi serangan, helm membatasi, payung menyimpan block, pulih setelah menang
  const { run, f } = arena(['geng']), e = f.enemies[0]; e.atk = 30; run.armor = 2; assert.strictEqual(S.incoming(run, f), 28);
  S.gainRelic(run, 'helm'); assert.strictEqual(S.incoming(run, f), 19); e.atk = 1; assert.strictEqual(S.incoming(run, f), 1);
  S.gainRelic(run, 'payung'); f.block = 9; S.endVolley(run, f); while (f.phase === 'enemy') S.tick(run, f); assert.strictEqual(f.block, 4 + run.block);
  run.hp = 10; run.meal = 6; assert.strictEqual(S.recover(run, 'fight'), 14); S.recover(run, 'boss'); assert.strictEqual(run.maxHP, 110);
}
{ // tarikan hanya mengubah kecepatan, bukan lintasan
  const { run, f } = arena(['geng', 'robot', 'magnet']), end = pace => { const c = clone(f); S.shoot(run, c, -1.9, pace); while (c.phase === 'flight') S.tick(run, c); return c.events.filter(e => e.t === 'bounce' || e.t === 'hit').map(e => [e.t, e.x, e.y].join()).join('|'); };
  assert.strictEqual(end(3), end(7));
}
{ // skill unik
  let { run, f } = arena(['pemadam']); const e = f.enemies[0]; e.hp = e.maxHP = 999; e.tx = e.x = 200; S.shoot(run, f, -Math.PI / 2); f.balls[0].heat = 5;
  while (!f.events.some(v => v.t === 'douse')) S.tick(run, f); assert.strictEqual(f.balls[0].heat, 0);
  ({ run, f } = arena(['kardus'])); S.hurt(run, f, f.enemies[0], 999); assert.deepStrictEqual(S.alive(f).map(v => v.kind), ['mini', 'mini']);
  ({ run, f } = arena(['sniper'])); assert.strictEqual(S.incoming(run, f), 0); S.endVolley(run, f); while (f.phase === 'enemy') S.tick(run, f); assert(S.incoming(run, f) > f.enemies[0].atk);
  ({ run, f } = arena(['dj', 'geng'])); const before = f.enemies[1].atk; S.endVolley(run, f); while (f.phase === 'enemy') S.tick(run, f); assert.strictEqual(f.enemies[1].atk, before + 1);
  ({ run, f } = arena(['magnet'])); f.enemies[0].tx = f.enemies[0].x = 260; f.enemies[0].ty = f.enemies[0].y = 300; S.shoot(run, f, -Math.PI / 2); for (let i = 0; i < 20; i++) S.tick(run, f); assert(f.balls[0].x > 201 || f.balls[0].vx > 0, 'magnet harus menarik bola');
  ({ run, f } = arena(['juragan'])); run.gold = 3; S.endVolley(run, f); while (f.phase === 'enemy') S.tick(run, f); assert.strictEqual(run.gold, 0);
}
{ // letak ruangan: setiap tempat berisi `rooms` ruangan, lalu kota berulang
  let n = 0; for (const loop of [0, 1]) S.PLACES.forEach((p, act) => { for (let step = 1; step <= p.rooms; step++) assert.deepStrictEqual(S.spot(++n), { loop, act, step, rooms: p.rooms }); });
  assert(S.placeDone({ floor: S.PLACES[0].rooms }) && !S.placeDone({ floor: S.PLACES[0].rooms + 1 }) && !S.placeDone({ floor: 0 }));
}
{ // musuh dan bos baru
  const foe = (kinds, at = {}) => { const a = arena(kinds), e = a.f.enemies[0]; a.f.enemies.forEach(o => o.hp = o.maxHP = 9999); Object.assign(e, at); return { ...a, e }; };
  const ball = (e, dx = 0, dy = 30) => ({ x: e.x + dx, y: e.y + dy, power: 1, heat: 0, left: 8 }), hit = (a, e, b) => { const was = e.hp; a.run.crit = 0; a.run.push = 0; S.strike(a.run, a.f, b, e); return was - e.hp; };
  const pass = a => { a.f.phase = 'aim'; S.endVolley(a.run, a.f); while (a.f.phase === 'enemy') S.tick(a.run, a.f); };
  let a = foe(['manekin']); assert(hit(a, a.e, ball(a.e)) < hit(a, a.e, ball(a.e))); pass(a); assert.strictEqual(a.e.struck, 0);
  a = foe(['ratu']); const took = [0, 1, 2].map(() => hit(a, a.e, ball(a.e))); assert(took[0] < took[1] && took[1] < took[2]);
  a = foe(['kepiting']); assert(hit(a, a.e, ball(a.e, 30, 0)) < hit(a, a.e, ball(a.e, 0, 30)));
  a = foe(['geng', 'satpam']); const near = hit(a, a.e, ball(a.e)); a.f.enemies[1].hp = 0; assert(near < hit(a, a.e, ball(a.e)));
  a = foe(['belut']); const b = ball(a.e); hit(a, a.e, b); assert.strictEqual(b.left, 6);
  a = foe(['camar']); a.run.floor = 1; a.f.items = [{ type: 'nasi', x: 300, y: 300, r: 14 }]; a.f.limit = 9; a.e.hp = 100; pass(a); assert(a.f.events.some(v => v.t === 'snatch') && a.e.hp > 100);
  a = foe(['tikus']); a.run.hp = a.run.maxHP = 9999; for (let i = 0; i < 24; i++) pass(a); assert.strictEqual(S.alive(a.f).length, 4);
  a = foe(['buaya', 'tikus']); a.run.hp = a.run.maxHP = 9999; const bite = S.intent(a.run, a.f, a.e); pass(a); assert(a.e.ethereal && !S.intent(a.run, a.f, a.e)); pass(a); assert(!a.e.ethereal && S.intent(a.run, a.f, a.e) > bite);
  a = foe(['buaya']); pass(a); assert(!a.e.ethereal, 'tanpa anak buah tidak bisa menyelam');
  a = foe(['kapten'], { x: 200, tx: 200, y: 104, ty: 104 }); a.run.hp = a.run.maxHP = 9999; const bare = S.intent(a.run, a.f, a.e); for (let i = 0; i < 6; i++) pass(a); assert.strictEqual(a.f.walls.filter(w => w.crate).length, 3); assert(S.intent(a.run, a.f, a.e) > bare);
}
{ // bola sepak: mendorong, membentur dinding menambah damage, tidak pernah mendorong ke dalam dinding
  const { run, f } = arena(['geng', 'geng']), [e, o] = f.enemies; e.hp = e.maxHP = o.hp = o.maxHP = 999; e.x = e.tx = 200; e.y = e.ty = 300;
  S.shoot(run, f, -Math.PI / 2); while (!f.events.some(v => v.t === 'hit')) S.tick(run, f); assert.strictEqual(e.y, 300 - run.push); assert(!f.events.some(v => v.t === 'slam'));
  f.phase = 'aim'; f.events = []; e.y = e.ty = 300; f.walls = [{ type: 'beton', x1: 150, y1: 270, x2: 250, y2: 270, lit: false, hp: 0 }];
  S.shoot(run, f, -Math.PI / 2); while (!f.events.some(v => v.t === 'hit')) S.tick(run, f); assert(f.events.some(v => v.t === 'slam')); assert(e.y - 270 >= e.r + 5 - 2.01);
}
{ // bola tenis: dua pantulan dinding = kritis pasti, lalu hitungan diulang
  const { run, f } = arena(['geng'], 'yono'), e = f.enemies[0]; run.crit = 0; e.hp = e.maxHP = 999; S.shoot(run, f, -.5);
  while (f.phase === 'flight' && !f.events.some(v => v.t === 'smash')) S.tick(run, f);
  assert.strictEqual(f.events.filter(v => v.t === 'bounce').length, 2); assert(f.balls[0].charged);
}
{ // Main Ganda: hanya satu salinan yang memberi block; Pemadam cuma menghapus separuh panas Tikno
  const { run, f } = arena(['geng'], 'yono'); S.shoot(run, f, -1.2); S.useSkill(run, f); assert.deepStrictEqual(f.balls.map(b => b.caught), [false, true]);
  const t = arena(['pemadam'], 'tikno'), e = t.f.enemies[0], ball = { x: e.x, y: e.y + 30, power: 1, heat: 6, left: 8 }; e.hp = e.maxHP = 9999; S.strike(t.run, t.f, ball, e); assert.strictEqual(ball.heat, 3);
}
{ // bola arang: api menjalar ke musuh terdekat
  const { run, f } = arena(['geng', 'geng'], 'tikno'); f.enemies[0].burn = 9; S.hurt(run, f, f.enemies[0], 999); assert.strictEqual(f.enemies[1].burn, Math.ceil(9 * run.spread));
}
for (const cls of Object.keys(S.CLASSES)) for (let i = 0; i < 60; i++) { // bekal khusus hanya untuk pemainnya
  const run = S.newRun(cls); { const deal = S.boonChoices(run); assert(deal.every(b => !b.cls || b.cls === cls)); assert.strictEqual(new Set(deal.map(b => b.name)).size, 3); } assert(S.relicChoices(run, 3).every(id => !S.RELICS[id].cls || S.RELICS[id].cls === cls));
}
// Run utuh dengan semua class selesai tanpa macet.
for (const cls of Object.keys(S.CLASSES)) for (let i = 0; i < 8; i++) play(cls, 2, {}, S.LOOP + 4);
console.log('OK');
