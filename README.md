# Mantulers
> Kota tanpa ujung. Pantulan tanpa batas.

Roguelike ricochet pixel art tampak atas. Kota Mantara tidak pernah berhenti tumbuh: gang baru muncul, distrik aneh terbentuk, dan penguasa lokal menghalangi jalan. Jadilah Mantuler, penjelajah bermodal bola, dan lihat seberapa jauh kamu bisa pergi.

HTML, CSS, dan JavaScript polos tanpa dependency; gambar dan suara dibuat lewat kode, kecuali lagu menu di `src/intro.js` dan gambar cutscene di `img/`.

## Menjalankan
Buka `index.html` di browser modern. Tidak perlu server atau internet.

## Cara main
- **Bidik:** tarik ke bawah di mana saja pada arena, lalu lepaskan. Makin panjang tarikan, makin cepat bolanya; lintasannya tetap sama. Tarikan sangat pendek membatalkan tembakan.
- **Keyboard:** panah kiri/kanan membidik, atas/bawah membidik halus, spasi menembak dan memakai jurus.
- **Panas:** setiap pantulan di dinding memanaskan bola, +15% damage per panas. Menembak musuh langsung itu lemah; cari pantulan dulu.
- **Jatah pantulan:** angka di atas bola. Dinding dan musuh memakan jatah, musuh yang tumbang tidak. Bola padam saat jatah habis.
- **Garis bidik:** menunjukkan lintasan pasti beserta damage dan KO, selama belum melewati batas panjang garis. Kritis acak tidak dihitung.
- **Jurus:** ketuk arena saat bola terbang, sekali per giliran. Jurus bisa dikuatkan atau ditukar di Coach Deni.
- **Bola pemain:**
  - Bola Sepak (King Sueb) mendorong musuh. Musuh yang membentur dinding, tepi, atau musuh lain kena 50% damage tambahan.
  - Bola Tenis (Pak Yono) menjadi smash yang pasti kritis setelah dua pantulan dinding beruntun.
  - Bola Basket (Tikno) membakar lebih besar saat panas, dan apinya menjalar ke musuh terdekat saat korbannya tumbang.
- **Block:** bola yang kembali kepadamu memberi 5 block. Angka Serangan di kiri bawah adalah damage yang datang di akhir giliran.

- **Barang di arena:** lewati dengan bola untuk mengambilnya. Nasi bungkus memulihkan HP, rompi memberi block, minuman energi memanaskan bola.
- **Pulih:** setiap kemenangan memulihkan sedikit HP. Bos memulihkan 40% dan menambah 10 HP maksimum.

| Dinding | Efek |
|---|---|
| Pembatas jalan merah putih | +2 panas dan gratis, sekali per giliran |
| Mesin koin | +2 koin, sekali per giliran |
| Neon | Pukulan berikutnya pasti kritis |
| Papan kayu | Pecah setelah dua pantulan |
| Palang putar | Berputar 45 derajat setiap giliran |
| Pintu sinar | Menyala dan padam bergantian setiap giliran |
| Gorong-gorong | Keluar di pasangannya dengan arah tetap |

## Alur permainan
- **Mulai:** menu utama, prolog, pilih pemain, lalu latihan singkat pada permainan pertama. Semuanya bisa dilewati dan diputar ulang.
- **Ruangan:** bersihkan ruangan, lalu klik jalan berikutnya di bawah layar atau pintunya di tembok atas.
- **Bertarung:** lawan biasa, preman (berhadiah barang unik), dan gudang celengan (tiga tembakan, tanpa serangan). Ruangan terakhir di tiap tempat adalah bos, dan pintu sesudahnya adalah jalan keluar ke tempat berikutnya.
- **Suasana:** sebagian ruangan punya aturan tambahan, yaitu dua gelombang, mati lampu, hujan, kejar waktu, dan pasar tumpah.
- **Warga:** Ses Gina menjual kartu, Coach Deni melatih jurus, Bu Tari menjual makanan, Ujang membagi paket, Bu Broto menyewakan tenda kemah, Om Bram meminjamkan barang unik. Ada juga 16 kejadian.
- **Kartu:** naik level memberi satu kartu bekal. Kelasnya Biasa, Langka, Epik, dan Legenda. Tas memuat 8 barang unik.
- **Putaran:** delapan tempat berisi 56 ruangan (6 sampai 8 per tempat). Setelah INTI kalah di ruangan 56, kamu masuk ke lapisan kota berikutnya dengan build yang sama. Musuhnya lebih kuat, dan sampai putaran ke-5 selalu ada satu kondisi ekspedisi tambahan.
- **Markas:** saat tumbang kamu dievakuasi ke warung Bu Tari dan membawa pulang baut untuk peningkatan permanen.
- **Catatan:** satu catatan ekspedisi terbuka setiap kali INTI dikalahkan, sampai lima. Isinya cerita saja, jadi tidak mengunci apa pun.

Run tersimpan otomatis setiap masuk ruangan; keluar di tengah jalan mengulang ruangan itu. Keterangan musuh, barang, dan dinding ada di tombol jeda (kiri atas).

## Berkas
- `src/sim.js`: semua aturan dan data permainan, tanpa DOM.
- `src/story.js`: semua naskah dialog.
- `src/music.js`: musik latar yang disintesis, satu lagu per tempat.
- `src/pixel.js`: seni pixel, yaitu font, sprite, dinding, dan lantai.
- `img/`: gambar cutscene dalam PNG, yaitu wajah, tokoh berpose, dan latar.
- `src/game.js`: adegan, efek, input, audio, layar menu, penyimpanan.
- `test.js`: `node test.js` mengecek aturan, `node test.js --balance 50` menjalankan bot untuk melihat seberapa jauh bot bertahan.
- `versi-pin.zip`, `versi-fantasi.zip`, `versi-urban-vektor.zip`, `versi-pixel-15blok.zip`, `versi-pixel-25blok.zip`, `versi-peta.zip`, `versi-ketapel.zip`, `versi-dodi-reza-bima.zip`: versi lama (pin dengan gravitasi; ricochet bertema fantasi; urban sebelum pixel art; pixel art 15 blok; 25 blok sebelum bola khusus pemain; 25 blok dengan peta; ruangan tanpa akhir dengan ketapel; pemain lama Dodi, Reza, dan Bima). Boleh dihapus.

Lihat `STORY.md` untuk desain cerita dan `WALKTHROUGH.md` untuk cara kerja dan cara menambah isi.
