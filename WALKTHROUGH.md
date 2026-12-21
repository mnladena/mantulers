# Walkthrough Development: Mantulers

## Alur data
`sim.js` menyimpan dua objek polos: `run` (HP, damage, barang unik, pintu) dan `fight` (musuh, dinding, bola, fase). `tick()` memajukan pertarungan 1/60 detik dan menulis kejadian ke `fight.events`. `game.js` menguras event itu menjadi suara, partikel, dan angka, lalu menggambar state. Gambar tidak pernah mengubah aturan, sehingga bot di `test.js` bisa memainkan game yang sama tanpa browser.

Fase pertarungan: `aim` → `flight` → `enemy` → `aim`, sampai `won` atau `lost`. Setelah menang, `openDoors()` mengubah fase menjadi `door`, lalu `leave` saat pintu dipilih. Ruangan tenang (`calmRoom()`) langsung mulai dari `door`.

## Ricochet
Bola melaju lurus dengan laju tetap, tanpa gravitasi. `stepBall()` adalah satu substep bola beserta semua akibatnya: tepi arena, dinding, barang, gorong-gorong, pemain, lalu musuh.

- Dinding adalah garis tebal berujung bulat. `nearest()` mencari titik terdekatnya, lalu `collide()` memantulkan bola seperti terhadap lingkaran. Satu fungsi ini melayani dinding datar, miring, dan palang putar.
- `bounce()` menaikkan panas dan menjalankan efek jenis dinding. `spend()` memakai jatah pantulan.
- Musuh diam selama fase `aim` dan `flight`. Semua perpindahan terjadi di `enemyTurn()`, agar sudut bisa direncanakan.
- `preview()` menjalankan `stepBall()` pada salinan state. Garis bidik karena itu selalu cocok dengan tembakan asli, termasuk damage, ledakan, dan gorong-gorong. Jangan menulis ulang fisika di tempat lain.
- Panjang tarikan hanya mengubah `fight.pace`, yaitu jumlah substep per tick. Ukuran substep tetap, jadi lintasan tidak berubah.
- Skill yang membelokkan bola (Robot Magnet) juga berada di `stepBall()`. `BEND` dan `PULL` dijaga agar bola tidak bisa mengorbit.

## Ruangan tanpa akhir
`enterRoom()` memakai salah satu `run.doors`, dan `rollDoors()` mengisi pilihan berikutnya berdasarkan posisi di tempat itu (`spot()`). Sesudah bos, satu-satunya pintu tampil sebagai KELUAR (`doorLook()`). Pintu dipilih dengan klik: `showExits()` menampilkan tombolnya, dan `poke()` menangani ketukan di arena.

Kekuatan pemain bertumpuk secara perkalian, sehingga musuh tumbuh eksponensial setelah tingkat ke-14 (`deep()`). Tingkat dihitung `stage()` dari nomor ruangan dikali `PACE`. Tiga batas menjaga agar run selalu berakhir: `BAG` (8 barang unik), serta syarat `ok` pada Pompa Angin dan Aspal Panas. Sebelum ada batas ini, bot yang lolos putaran pertama tidak pernah kalah lagi.

`game.js` mengatur urutannya: `startRoom()` → dialog → bertarung → `afterFight()` (hadiah suasana, pulih, barang unik, naik level, catatan ekspedisi) → pintu.

## Bola khusus pemain
Sifat bola adalah angka di `CLASSES[...].stats`, jadi bekal bisa memperkuatnya.

- King Sueb: `push` (jarak dorong) dan `slam` (damage benturan) dipakai `shove()`. Posisi musuh berubah seketika di state; tampilan yang menghaluskannya (`e.sx`, `e.sy`).
- Pak Yono: `rally` = jumlah pantulan dinding beruntun sampai kritis pasti, dihitung di `bounce()` lewat `b.rail`.
- Tikno: `ember` (bakar tambahan per panas) dan `spread` (bagian bakar yang menjalar).

Gambar bola ada di `BALLS` (`pixel.js`): satu fungsi yang memberi warna untuk tiap titik di permukaan bola. `paintBall()` memutarnya sesuai arah gerak. Bekal atau barang unik dengan `cls` hanya muncul untuk pemain itu.

## Damage
`damage × tenaga bola × (1 + panas × heatStep)`, lalu ×2 jika kritis. Penjaga Tameng (dari bawah), Robot Baja (panas di bawah 3), Juragan Kota (selama punya anak buah), dan INTI (panas tidak sesuai warnanya) menahan 70%. Di akhir tembakan, bakar memberi damage sebesar tumpukannya lalu berkurang separuh; racun memberi damage tetap; beku melewatkan satu serangan.

Serangan musuh lewat `intent()`, yang juga menghitung Bantalan Siku dan Helm SNI, jadi angka di layar selalu sama dengan yang diterima (sebelum block).

## Melepas bola
Setiap pemain punya gerakan sendiri: King Sueb menendang, Pak Yono mengayun raket, Tikno melempar. `heroPose()` menentukan posisi dan pose, `drawLauncher()` menggambar bola dan cincin tenaga, `drawRacket()` mengayun raket. `launch()` memulai gerakan, dan `stepSwing()` memanggil `shoot()` tepat saat kaki, raket, atau tangan menyentuh bola (`CONTACT`).

## Balon suara bos
`listen()` (`game.js`) memilih suasana ucapan dari event pertarungan, `speak()` mengambil kalimat dari `BOSS_BARK` dengan jeda, dan `drawBark()` menggambarnya. Balon hilang selama pemain membidik.

## Cerita
Premis dan tokoh ada di `STORY.md`. Semua naskah ada di `src/story.js`, kecuali kejadian (`EVENTS`) dan kondisi ekspedisi (`NIGHT_RULES`) di `src/sim.js`. Cerita tidak pernah mengubah aturan atau mengunci permainan.

| Pemicu | Naskah | Dipanggil dari (`game.js`) |
|---|---|---|
| Main pertama, atau Putar prolog | `PROLOGUE`, empat adegan | `prologue()` |
| Berangkat dari warung | `INTRO` sekali, lalu `HUB` bergantian | `depart()` |
| Ruangan pertama di distrik baru | `TRAVEL[distrik tujuan]` | `startRoom()` |
| Awal distrik, putaran 2 ke atas | `RADIO`: kalimat pertama di putaran 2, kalimat kedua sesudahnya | `openRoom()` |
| Awal putaran 2 sampai 5 | `NIGHT_RULES[putaran - 1]`, dibacakan Naya | `openRoom()` |
| Bertemu warga, lalu memilih jasanya | `GREET`, lalu `REACT` | `openCalm()` |
| Sebelum bos | `BOSS_TALK`: `first` di putaran 1, `again` sesudahnya | `openRoom()` |
| Bos kalah, atau pemain tumbang oleh bos | `BOSS_END` | `afterFight()` |
| INTI kalah | `CHAPTERS`, lalu `AFTER` | `noteCut()` |
| Tumbang di ruangan biasa | `FALL_HELP` dan `FALL_HERO` | `afterFight()` |
| Layar akhir | `DEATH` dan rekor | `overScreen()` |

### Dari ruangan 56 ke 57
1. INTI kalah: adegan `BOSS_END.inti`, pilih barang unik, naik level kalau ada.
2. `noteCut()` memutar satu catatan ekspedisi.
3. Pintu KELUAR terbuka dengan keterangan "ke lapisan berikutnya".
4. Ruangan 57: `startRoom()` memutar `TRAVEL[0]` (gambar `lapisan`), lalu Naya membacakan siaran dan kondisi ekspedisi putaran 2.

`run` tidak diganti, jadi HP, kartu, barang unik, dan koin terbawa. Nomor lapisan sama dengan nomor putaran (`loopOf(run) + 1`).

### Catatan ekspedisi
Jumlah kemenangan atas INTI disimpan di `chapter` (penyimpanan lokal) dan dihitung dari semua run. Kuncinya sengaja tidak diganti namanya supaya kemajuan lama tetap terbaca. Kemenangan ke-1 sampai ke-5 membuka `CHAPTERS`; sesudahnya `AFTER` diputar bergantian. Menambah catatan cukup menambah entri di `CHAPTERS`.

Catatan ke-4 berbeda untuk tiap pemain. Layar Catatan menampilkan versi pemain yang terakhir dipilih.

### Menulis naskah
- Tulis seperti orang ngobrol: nggak, udah, aja, dong. Teks aturan tetap lugas.
- Jawaban harus menanggapi kalimat sebelumnya, bukan sekadar memamerkan watak. Tiap pemain menanggapi hal yang sama dengan cara berbeda.
- Lucunya dari situasi dan detail yang spesifik, disampaikan datar. Hindari plesetan kata, tebak-tebakan, dan huruf besar di tiap kalimat. Huruf besar cuma untuk yang benar-benar teriak, dan untuk Mecha Keruk.
- Berhenti di kalimat yang lucu. Jangan dijelaskan lagi.
- Raut wajah ditebak `moodOf()` (`manga.js`) dari kalimatnya: dua tanda seru atau huruf besar berarti berteriak, "?!" atau awalan "Lho", "Eh", "Kok" berarti kaget, dan awalan "Santai" atau "Makasih" berarti tenang.
- Kalimat dialog harus di bawah 135 huruf. `BOSS_BARK` 4 sampai 40 huruf, ASCII saja. `node test.js` memeriksa keduanya.
- Orang pingsan atau menyerah, mesin mati daya. Tidak ada yang mati.
- Kota bertambah, bukan terulang. Jangan menulis reset waktu, dan jangan jadikan INTI dalang segalanya.

Gaya bicara pemain dan warga ada di `STORY.md`. Gaya bicara bos:

| Bos | Gaya |
|---|---|
| Ketua Geng Motor | Sok jago, gue dan elu |
| Juragan Kota | Saya, semua hal dihitung uang |
| Ratu Diskon | Pramuniaga kelewat ramah, memanggil Kakak |
| Mecha Keruk | Huruf besar semua, kaku, kadang keceplosan |
| Buaya Kolong | Ngantuk, gue dan lo |
| Kapten Kontainer | Pelaut lantang, kau |
| Kereta Terakhir | Pengumuman resmi yang bocor jadi curhat |
| INTI | Sopan, aku, semua hal diukur dan dipetakan |

## Pengenalan musuh
`meetFoes()` (`game.js`) menampilkan kartu `FOE_INTRO` (`story.js`) sekali untuk tiap jenis musuh, sebelum ruangan pertamanya dimulai. Yang sudah dikenal disimpan di `bns.known`. Musuh baru wajib punya entri di `FOE_INTRO`, kecuali yang tidak punya kemampuan khusus.

## Latihan dan adegan
- Bos punya tiga adegan: datang, kalah, dan menang (`bossCut()`, `bossPanels()`). Latarnya `bos-<kunci>` di `PLATES`, potretnya di `FACES`.
- `TUTOR` berisi langkah latihan. Setiap langkah selesai saat `done()` bernilai benar, jadi pemain belajar dengan melakukannya.
- `playCut()` memutar adegan berpanel (`manga.js`) dengan kotak teks biru di bawahnya. Adegannya gambar diam. `panelsFor()` menyusun panel otomatis: ilustrasi dari `PLATES` (`scenes.js`), lalu satu close-up pembicara per kalimat. `STORYBOARD` menyutradarai prolog secara khusus: `kota` (Pemekaran), `peta` (peta yang menyerah), `pantul` (Liga Mantul Liar), dan `warung`. Adegan perjalanan diatur `TRAVEL` (`story.js`).
- Potret close-up ada di `FACES` (`manga.js`), digambar dengan `easel()` dalam ruang 0..100, jadi bisa dibesarkan tanpa pecah. `moodOf()` menebak raut wajah dari kalimatnya. Tokoh tanpa potret memakai sprite biasa.
- Wajah tokoh adalah PNG berlatar transparan di `img/wajah/<tokoh>-<raut>.png`, 101x100 (INTI 94x94), dengan pusat wajah di sekitar (47, 55). Menggantinya cukup menimpa berkasnya. Tokoh atau raut baru didaftarkan di `DRAWN` (`manga.js`); raut `biasa` wajib ada sebagai cadangan. PNG dipakai di panel, kotak dialog, dan latar adegan, selalu diperbesar 1 atau 2 kali supaya pixelnya rata. Kalau PNG belum termuat, tokohnya digambar dari `FACES`.
- Adegan disusun dari PNG berlapis yang didaftarkan di `LAYERS` (`scenes.js`): latar (`img/latar/`), tokoh berpose (`img/pose/`), lalu benda di depannya (`-depan`). `@` di nama berkas diganti pemain, atau raut bos: `teriak` saat datang, `sedih` saat kalah, `tenang` saat menang. Lapis satu adegan harus berukuran sama. Kanvas 300 pixel tampil ukuran asli, kanvas 150 pixel diperbesar 2 kali. `node test.js` memeriksa kelengkapannya. Kalau PNG belum termuat, adegan digambar dari `PLATES`.
- Tokoh di `CHEERFUL` memakai wajah `biasa` saat berseru, karena PNG `teriak` berwajah marah.
- Logo digambar `paintLogo()`; bentuk hurufnya di `LETTERS`.
- Di menu utama, `startDemo()` menjalankan permainan sungguhan tanpa suara sebagai latar.

## Musik
Lagu menu memakai rekaman `intro.js` (WAV dalam base64, supaya bisa diputar tanpa server). Kalau berkas itu tidak ada, lagu sintesis `menu` dipakai. Mengganti rekamannya: `node -e "const f=require('fs');f.writeFileSync('src/intro.js','window.INTRO_WAV = \'' + f.readFileSync('lagu.wav','base64') + '\';\nif (typeof Music !== \'undefined\') Music.tape();\n')"`. Keras lemahnya diatur `TAPE_VOL`. Lagu lain:

`music.js` menyintesis lagu dari pola 16 ketukan. Satu entri `TRACKS` berisi tempo, tangga nada, akor, pola, melodi, dan urutan lapisan. `chooseTrack()` (`game.js`) memilih lagu sesuai tempat. Nama distrik di `SCENES` harus punya lagu dengan nama yang sama.

## Seni pixel
Arena digambar ke kanvas 220×330, lalu diperbesar dengan kelipatan bulat. Satu pixel seni sama dengan 2 satuan arena; `px()` dan `py()` mengubah koordinat arena ke pixel, termasuk menggeser untuk pagar tepi.

- `sprite(w, h, draw)` memberi kuas `rect`, `block`, `oval`, `line`, dan `both` (cermin kiri kanan). Garis tepi gelap muncul otomatis. Tokoh biasa 32×34 dengan pusat hitbox di (15.5, 18), bos 72×64 dengan pusat di (35.5, 36).
- `chibi()` adalah badan dasar tokoh manusia. Pemain digambar dari belakang di arena dan dari depan di kartu.
- Kejenuhan warna diatur dua kenop: `SOFT_SPRITE` untuk tokoh dan kartu, `SOFT_FLOOR` untuk lantai.
- Sprite dan lantai digambar sekali lalu disimpan di `cached()`.
- Efek ada di `effects` (`game.js`), satu fungsi per event: `burst`, `flames`, `smoke`, `shatter`, `ring`, `star`, `scorch`, `loot`.
- Font halaman di `style.css` dibuat dari bitmap yang sama dengan `FONT_HEX`, hanya ASCII sampai huruf z.

## Menambah isi
Semua isi berupa data di `sim.js`.

- **Ruangan:** tambah peta 8×10 huruf di `ROOMS`. Legenda ada di atasnya. Setiap ruangan juga muncul dalam versi cermin, dan separuh dindingnya mendapat jenis acak. `node test.js` menolak peta yang ukurannya salah, gorong-gorongnya ganjil, musuhnya menempel dinding, atau tempat musuhnya tidak terjangkau.
- **Bekal:** tambah satu baris di `BOONS`. `vals` berisi nilai untuk Biasa, Langka, Epik, dan Legenda; 0 berarti tidak ada di kelas itu. Sertakan `tag` (warna kartu) dan `art` (kunci ilustrasi 28×28 di `ART`, `pixel.js`).
- **Barang unik:** tambah satu entri di `RELICS`; ilustrasinya di `ART` memakai id yang sama. Efek instan masuk ke `apply`; efek lain dicek dengan `has(run, 'id')` di tempat yang relevan.
- **Tempat:** tambah satu baris di `PLACES` (nama, jumlah ruangan, bos). Lalu bosnya di `ENEMIES` dan `BOSS_ROOMS`, lantai di `SCENES`, lagu di `TRACKS`, ilustrasi di `PLATES`, dan naskah di `story.js` (`TRAVEL`, `RADIO`, `BOSS_TALK`, `BOSS_BARK`, `BOSS_END`). `node test.js` memeriksa naskah, peta, dan lagunya. Setel ulang `PACE` sesudahnya.
- **Kejadian:** tambah entri di `EVENTS`; setiap pilihan mengembalikan satu kalimat hasil. `when` membuatnya berantai.
- **Jurus:** tambah entri di `SKILLS`, efek gambarnya di `effects.skill`.
- **Suasana:** tambah entri di `TWISTS`, hadiahnya di `twistReward()`, gambarnya di `drawTwist()`.
- **Warga baru:** sprite di `NPCS`, sapaan di `GREET`, lapak di `STALLS`, dan nama ruangannya di `SERVICES`, `ROOM_NPC`, `ROOM_NAME`, `ROOM_HINT`, serta `ICON_ROWS`.
- **Peningkatan markas:** tambah entri di `TALENTS`.
- **Musuh:** tambah entri di `ENEMIES` (`from` = ruangan pertama muncul), warna serpihan di `BODY`, dan sprite di `FOES` (`pixel.js`). Perilaku khusus masuk ke `enemyTurn()` atau `strike()`.
- **Barang di arena:** tambah ke `ITEMS`, sprite-nya di `THINGS`.
- **Lantai:** fungsi di `SCENES`, namanya sama dengan `scene` di `PLACES`. Jaga kontrasnya tetap rendah agar musuh menonjol.
- **Jenis dinding:** tambah ke `SPECIAL`, efeknya di `bounce()`, warnanya di `WALL_COLOR`.

Jika bentuk `run` berubah, naikkan `v` di `newRun()` dan `savedRun()` agar simpanan lama diabaikan.

## Balancing
`node test.js --balance 24` memainkan 24 run per pemain sampai kalah, paling jauh tiga putaran, dan mencetak ruangan yang dicapai pada persentil 25, 50, dan 75.

- `asal`: menembak sembarangan.
- `lihat`: mencoba 15 sudut dan hanya menilai damage yang tampak di garis bidik. Memilih kartu dengan kelas tertinggi dan pintu yang paling berguna, jadi paling mirip manusia. Pakai angka ini untuk menyetel.
- `lihat+markas penuh`: sama, dengan semua peningkatan permanen.
- `tahu 8`: tahu hasil penuh 8 tembakan sebelum memilih.

Sasaran `lihat` tanpa peningkatan markas: ruangan tengah sekitar 30. Pemain yang membidik dan memilih barang lebih teliti sampai sekitar 45, dan kira-kira seperempatnya tamat satu putaran. Yang paling mudah merusak keseimbangan adalah jumlah bola (`multi`), `damage`, dan `bounces`, karena saling mengali.

Tuas utama adalah `PACE`, lalu `spawn()` dan `deep()`. Pemulihan setelah menang ada di `recover()`. Bot bukan manusia; tetap coba sendiri.

## Roadmap
- Lebih banyak kejadian berantai.
