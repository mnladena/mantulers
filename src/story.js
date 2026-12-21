'use strict';
// Semua naskah cerita. Hanya teks, tanpa aturan permainan. Gaya bicara tiap tokoh ada di STORY.md dan WALKTHROUGH.md.
// Satu baris dialog = [siapa, teks]. `siapa`: 'hero', 'radio', kunci tokoh di NPCS, atau kunci musuh di FOES.
// Jawaban pemain selalu berupa objek { sueb, yono, tikno }, karena watak mereka jauh berbeda.

const HERO_NAMES = { sueb: 'King Sueb', yono: 'Pak Yono', tikno: 'Tikno' };
const NAMES = { radio: 'Naya', tari: 'Bu Tari', ujang: 'Ujang', broto: 'Bu Broto', bram: 'Om Bram', gina: 'Ses Gina', deni: 'Coach Deni', motor: 'Ketua Geng Motor', juragan: 'Juragan Kota', ratu: 'Ratu Diskon', ekskavator: 'Mecha Keruk', buaya: 'Buaya Kolong', kapten: 'Kapten Kontainer', kereta: 'Kereta Terakhir', inti: 'INTI' };
const ROLES = { radio: 'Penyiar Radio Kota', tari: 'Pemilik warung', ujang: 'Kurir paket', broto: 'Penjaga kemah', bram: 'Rentenir', gina: 'Penjual kartu', deni: 'Pelatih jurus', motor: 'Bos Gang Sempit', juragan: 'Bos Pasar Malam', ratu: 'Bos Mal Kosong', ekskavator: 'Bos Atap Kota', buaya: 'Bos Kolong Kota', kapten: 'Bos Pelabuhan Lama', kereta: 'Bos Stasiun', inti: 'Bos Kawasan Pabrik' };

// Prolog, diputar sekali sebelum permainan pertama. `scene` = ilustrasi di PLATES (scenes.js).
const PROLOGUE = [
  { scene: 'kota', lines: [['radio', 'Dua puluh tahun lalu, Kota Mantara mendadak mekar.'], ['radio', 'Gang baru muncul, gedung bertambah lantai, dan jalan buntu malah tembus ke mana-mana.']] },
  { scene: 'peta', lines: [['radio', 'Pemerintah berhenti bikin peta. Warga malah mulai bikin usaha.'], ['radio', 'Dari situlah lahir para Mantuler, penjelajah kota bermodal bola dan nekat.']] },
  { scene: 'pantul', lines: [['deni', 'Pantulkan bola, kumpulkan bekal, taklukkan arena!'], ['radio', 'Siapa yang paling jauh menjelajah, dialah legenda.']] },
  { scene: 'warung', lines: [['tari', 'Makan dulu. Jangan sampai tumbang gara-gara belum sarapan.'], ['radio', 'Nah, Mantuler baru. Seberapa jauh kamu bisa pergi?']] },
];

// Kalimat pertama pemain, saat pertama kali berangkat.
const INTRO = {
  sueb: 'KOTA BOLEH MEKAR! Tapi wilayah kekuasaan Raja juga harus MEKAR!',
  yono: 'Jalan buntu itu cuma sudut yang belum dicoba. Mari, Bu, Bapak pamit nyoba dulu.',
  tikno: 'Rekor lama? Sebentar lagi jadi sejarah.',
};

// Obrolan di warung sebelum berangkat, bergantian setiap run.
const HUB = [
  [['tari', 'Eh, eh, minum dulu! Kotanya nggak ke mana-mana, paling nambah dikit.'], ['hero', { sueb: 'Teh anget?! BU TARI! Ini teh terenak sepanjang sejarah UMAT MANUSIA!', yono: 'Kopi aja, Bu. Tau kopi apa yang paling pahit? Kopi... kir sendiri.', tikno: 'Air mineral. Yang dingin. Botolnya jangan penyok.' }]],
  [['ujang', 'Bos, aku dapet paket buat "Gang Mawar, Lantai Minus Dua". Kemarin gangnya belum ada, lho!'], ['hero', { sueb: 'Simpan, Jang! Itu pasti piala buatku. PASTI!', yono: 'Sabar, Jang. Paket itu kayak jodoh. Alamatnya nyusul.', tikno: 'Kasih aku aja. Semua yang bagus-bagus biasanya emang buat aku.' }]],
  [['broto', 'Tenda tiga itu belum bayar sewa! Alesannya apa, coba? Gangnya udah pindah, katanya!'], ['hero', { sueb: 'SUNGGUH TERLALU! ...Bu, aku tenda berapa, ya?', yono: 'Sabar, Bu Broto. Marah itu kayak ransel. Kalau diisi terus, berat sendiri.', tikno: 'Makanya jangan nerima penghuni yang biasa-biasa aja.' }]],
  [['radio', 'Papan rekor Liga Mantul Liar udah kulap, nih. Yang namanya di atas, siap-siap digeser, ya!'], ['hero', { sueb: 'Tulis namaku pakai huruf EMAS! ...Nggak ada emas? Ya udah, kunyit!', yono: 'Rekor itu kayak sandal jepit di masjid. Dijagain pun, nanti ada aja yang bawa.', tikno: 'Tulis namaku dulu. Angkanya nyusul.' }]],
  [['gina', 'Kartuku baru banget kukocok, say. Yang emas ngumpet lagi, pemalu dia.'], ['hero', { sueb: 'Emas ketemu emas! Dia pasti langsung muncul begitu liat aku, Ses!', yono: 'Emas mah nggak usah dicari, Ses. Bapak aja dipanggil "Mas" udah seneng.', tikno: 'Bilangin ke yang emas, aku udah dateng. Nggak usah grogi.' }]],
  [['deni', 'Ayo, pemanasan! Kota boleh nambah jalan terus, tapi lututmu tetap cuma dua!'], ['hero', { sueb: 'SATU! DUA! TI... aduh, pinggangku! Nggak, nggak apa-apa! RAJA KUAT!', yono: 'Pelan-pelan, Coach. Umur segini, yang bunyi bukan peluit, tapi lutut.', tikno: 'Pemanasan itu buat yang kurang jago, Coach.' }]],
  [['tari', 'Kucing oranye itu lewat lagi, lho. Cuma dia yang hafal semua gang baru.'], ['hero', { sueb: 'Kucing itu punya jiwa bintang! Kami saling memahami!', yono: 'Kucing nggak pernah nanya jalan. Nyasar pun gayanya tetap yakin.', tikno: 'Satu-satunya warga sini yang selevel sama aku, kayaknya.' }]],
  [['bram', 'Butuh kekuatan instan? Cari Om aja. Gampang, kok, gampang.'], ['tari', 'Heh! Jangan digodain terus. Belum makan dia.'], ['hero', { sueb: 'Raja TIDAK BERUTANG! ...Emang bunganya berapa, Om?', yono: 'Bunga yang Bapak suka cuma satu, Om. Bunga mawar.', tikno: 'Om salah orang. Biasanya orang yang ngutang ke aku.' }]],
];

// Perjalanan saat keluar dari satu tempat. Urutan = tempat tujuan (PLACES di sim.js). Indeks 0 dipakai saat masuk lapisan kota berikutnya, sesudah INTI kalah.
const TRAVEL = [
  { scene: 'lapisan', lines: [['inti', 'Pemetaan lapisan ini selesai. Lapisan berikutnya terdeteksi.'], ['radio', 'Satu lapisan beres! Eh, ada jalan lagi di belakang pabrik.'], ['hero', { sueb: 'RAJA belum selesai jalan-jalan!', yono: 'Bapak kira sudah garis akhir. Ternyata baru garis servis.', tikno: 'Masih ada lagi? Bagus. Rekorku butuh ruang.' }]] },
  { scene: 'becak', lines: [['ujang', 'Naik becak dulu ya, Bos. Motorku disita geng, katanya parkirku miring. Miring dikit doang, padahal!'], ['hero', { sueb: 'Kereta kencana! Lambaikan tangan, Jang! Rakyat menonton!', yono: 'Nggak apa-apa, Jang. Hidup juga kadang miring, yang penting nggak jatuh.', tikno: 'Becak? Aku? Ya udah, tapi jangan sampai ada yang foto.' }], ['radio', 'Pasar Malam udah di depan mata. Tapi kok semua lapaknya punya satu orang, ya? Mencurigakan.']] },
  { scene: 'eskalator', lines: [['ujang', 'Pintu belakang mal kebuka, Bos. Eskalatornya masih nyala, padahal tokonya tutup semua.'], ['hero', { sueb: 'Tangga yang berjalan SENDIRI! Memang sudah sepantasnya untuk raja!', yono: 'Eskalator itu enak, Jang. Kita diem aja, tetep naik. Nggak kayak harga cabe.', tikno: 'Mal kosong? Bagus. Akhirnya belanja tanpa dimintain foto.' }], ['radio', 'Banyak yang masuk mal, tapi nggak ada yang keluar. Katanya harus belanja dulu. Siapin dompet, ya!']] },
  { scene: 'lift', lines: [['broto', 'Ini lift barang, ya. Jangan lompat-lompat! Talinya lebih tua dari saya.'], ['hero', { sueb: 'Kita NAIK, Bu! Naik ke PUNCAK KLASEMEN! Aku merinding! Ibu merinding nggak?!', yono: 'Lift ini kayak nasib, Bu. Kadang di atas, kadang di bawah, kadang macet.', tikno: 'Naik ke atas? Aku sih dari dulu emang di atas.' }], ['radio', 'Lapangan di atap lagi dibangun. Ditanya jadinya apa dan kapan, jawabnya cuma "sedang proses".']] },
  { scene: 'pipa', lines: [['broto', 'Liftnya macet. Turunnya lewat pipa air aja. Licin, ya, tapi cepet!'], ['hero', { sueb: 'PEROSOTAN RAKSASAAA! Kausku berkibar! KALIAN LIHAT NOMOR PUNGGUNGKU?!', yono: 'Dari atap langsung ke kolong. Hidup emang gitu, yang penting mendaratnya empuk.', tikno: 'Dari atap ke kolong? Ini bukan turun kelas. Ini kunjungan.' }], ['radio', 'Di bawah sana semua barang yang hilang di kota numpuk. Katanya ada yang jagain, giginya banyak.']] },
  { scene: 'perahu', lines: [['ujang', 'Saluran ini tembusnya ke laut, Bos! Aku nemu perahu. Bocor dikit, tapi kan ada gayung.'], ['hero', { sueb: 'SAMUDRA! Angin! Garam! Aku merasa HIDUP! ...Jang, kakiku basah.', yono: 'Ikan apa yang suka berhenti? Ikan pause. Ayo, Jang, dayungnya jangan ikut pause.', tikno: 'Jang, kamu nimba airnya, ya. Aku bagian berdiri di depan.' }], ['radio', 'Semua kapal ke wilayah baru ditahan satu kapten. Formulir izinnya ada, tapi pulpennya dia umpetin.']] },
  { scene: 'ojek', lines: [['ujang', 'Motorku balik, Bos! Pegangan, ya. Kita lewat jalan layang yang belum jadi.'], ['hero', { sueb: 'BELUM JADI?! Ibuuu! ...Maksudku, GAS! RAJA TIDAK TAKUT!', yono: 'Santai, Jang. Ayam apa yang bikin capek? Ayam...pun, ngebut banget ini!', tikno: 'Pelan dikit. Rambutku ini lebih mahal dari motormu.' }], ['radio', 'Rute di stasiun ganti terus. Keretanya udah mau berangkat, eh, tujuannya belum ketemu.']] },
  { scene: 'gerbong', lines: [['radio', 'Keretanya akhirnya jalan! Tujuannya Kawasan Pabrik, tempat INTI sibuk ngukur luas kota.'], ['hero', { sueb: 'Inilah saatnya. Musik dramatis, mana musiknya?! ...Ya udah, aku nyanyi sendiri.', yono: 'Duduk dulu. Orang yang buru-buru sampai, sering lupa mau ngapain.', tikno: 'Satu gerbong kosong buat aku. Nah, ini baru pelayanan.' }], ['inti', 'Penjelajah terdeteksi. Mohon jangan menyentuh apa pun. Semuanya baru selesai kuukur.']] },
];

// Sapaan tokoh. `first` saat pertama kali bertemu, menjelaskan jasanya; `again` sesudahnya.
const GREET = {
  gina: { first: 'Sini, say, liat-liat dulu! Ses jual kartu. Abu-abu biasa, biru lumayan, ungu cakep, nah yang emas... beuh, legenda!', again: 'Eh, pelanggan kesayangan Ses balik! Baru dikocok, nih. Siapa tau emasnya nongol.', cta: 'Lihat kartu' },
  deni: { first: 'Nah, ini dia! Aku Deni, pelatih jurus. Mau jurusmu makin nendang, atau mau belajar jurus lain? Bisa dua-duanya!', again: 'Balik lagi, kan! Gimana, mau dipoles atau ganti gaya sekalian?', cta: 'Latih jurus' },
  tari: { first: 'Lho, ketemu di sini! Ini gerobak cabang, warungnya tetap di rumah. Duduk, makan dulu. Ada barang titipan orang juga, tuh.', again: 'Ya ampun, kok makin kurus? Sini, sini, makan dulu.', cta: 'Belanja' },
  ujang: { first: 'Bos, tolongin dong. Paketku numpuk, alamatnya kosong semua. Ambil satu deh, sisanya kubalikin ke gudang.', again: 'Nyasar lagi aku, Bos. Paketnya juga. Nih, pilih satu.', cta: 'Buka paket' },
  broto: { first: 'Tenda kosong ada satu. Mau tidur boleh, mau latihan boleh. Tapi pilih salah satu, ya! Tenda sebelah suka ngomel.', again: 'Tenda yang biasa, kan? Gangnya udah pindah, tapi tendanya tetap saya jagain.', cta: 'Masuk kemah' },
  bram: { first: 'Halo, calon orang kuat. Om kasih barang bagus sekarang, bayarnya pakai HP maksimum. Seumur hidup. Murah, kan?', again: 'Nah, ketagihan, kan? Bunganya masih sama, kok. Om orangnya setia.', cta: 'Dengar tawarannya' },
};

// Reaksi setelah pemain memilih. Teks tunggal muncul di layar dagangan; daftar baris diputar sebagai dialog.
// `pass` = dilewati begitu saja, `bye` = pergi setelah membeli.
const REACT = {
  gina: {
    hi: 'Pilih-pilih dulu, say. Santai, nggak ada yang ngejar.',
    buy: ['Pilihan aman, tuh. Ses juga suka yang ini.', 'Wih, biru! Seleranya boleh juga, say.', 'Ungu! Ih, pinter banget milihnya.', 'ASTAGA, YANG EMAS! Jagain baik-baik, ya! Ses sampai deg-degan.'],
    shuffle: 'Kocok, kocok, kocok... nah! Siapa tau jodoh.',
    bye: [['gina', 'Makasih, say! Kalau kartunya bandel, jitak aja dikit.'], ['hero', { sueb: 'Kartu-kartu ini... akan menjadi SAKSI SEJARAH, Ses!', yono: 'Makasih, Ses. Kartu apa yang bikin kenyang? Kartu... pat nasi uduk.', tikno: 'Kartunya yang beruntung, Ses. Bukan aku.' }]],
    pass: 'Yah, nggak jadi? Ya udah, kartunya nungguin, kok.',
  },
  deni: {
    hi: 'Ayo, mau yang mana dulu? Aku udah panas, nih!',
    up: 'NAH! Itu baru jurus! Kerasa kan bedanya?',
    swap: 'Gaya baru, semangat baru! Awal-awal kagok, wajar.',
    bye: [['deni', 'Inget, pakainya pas bola lagi terbang! Jangan kebalik!'], ['hero', { sueb: 'Coach... kaulah guru terbaik di ALAM SEMESTA! Sini, peluk!', yono: 'Siap, Coach. Ilmu itu nggak berat dibawa. Yang berat itu raketnya.', tikno: 'Lumayan. Besok-besok, gantian aku yang ngajarin Coach.' }]],
    pass: 'Nggak latihan dulu? Ya udah, peregangan dikit sana!',
  },
  tari: {
    hi: 'Mau makan apa? Yang gratis cuma senyum, ya.',
    food: 'Nah, gitu dong. Dihabisin, ya, jangan disisain!',
    item: 'Itu titipan orang, tapi nggak diambil-ambil. Buat kamu aja, deh.',
    bye: [['tari', 'Udah kenyang? Sana, ati-ati. Jangan pulang malem-malem!'], ['hero', { sueb: 'Bu Tari! Nasimu membuatku MENANGIS! Lihat! Ini air mata asli!', yono: 'Siap, Bu. Nasi apa yang suka nasihatin? Nasi...hat orang tua.', tikno: 'Enak. Hampir selevel sama masakan koki pribadiku.' }]],
    pass: 'Eh, beneran nggak makan? Nanti masuk angin, lho.',
  },
  ujang: {
    done: [['ujang', 'Makasih, Bos! Berkurang satu. Tinggal... empat puluh tujuh.'], ['hero', { sueb: 'EMPAT PULUH TUJUH?! Kau pahlawan sejati, Jang! Hormat!', yono: 'Satu-satu aja, Jang. Gunung juga habis kalau dicicil.', tikno: 'Bilang aja paket dari aku. Pasti semua mau nerima.' }]],
    pass: 'Yah... ya udah deh, kuangkut lagi semuanya.',
  },
  broto: {
    tidur: [['broto', 'Enak tidurnya? Ngorokmu sampai bikin tenda sebelah goyang, lho.'], ['hero', { sueb: 'Itu bukan ngorok, Bu! Itu AUMAN! Auman sang raja!', yono: 'Maaf, Bu Broto. Itu bukan ngorok, itu mode getar.', tikno: 'Aku nggak ngorok. Itu suara tendanya yang kagum.' }]],
    latihan: [['broto', 'Dung, dung, dung! Pasak tenda saya copot semua, tuh!'], ['hero', { sueb: 'Maaf, Bu! Kakiku terlalu BERSEMANGAT! Ia punya nyawa sendiri!', yono: 'Maaf, Bu. Pohonnya bagus, pengembaliannya lebih rapi dari lawan saya.', tikno: 'Harusnya Ibu pasang plakat: Tikno pernah latihan di sini.' }]],
    pass: 'Nggak jadi nginep? Ya udah, tendanya saya lipat lagi.',
  },
  bram: {
    take: [['bram', 'Senang berbisnis denganmu. Bunganya udah Om potong, ya. Kerasa, kan?'], ['hero', { sueb: 'ADUH! Jiwaku! Separuh jiwaku PERGI, Om!', yono: 'Kerasa, Om. Bunga apa yang nggak wangi? Ya bunga Om ini.', tikno: 'Segitu doang? HP-ku masih kebanyakan, kok.' }]],
    refuse: [['bram', 'Nggak apa-apa. Om orangnya sabar. Sabar banget.'], ['hero', { sueb: 'TATAPANNYA! Kalian liat tatapannya?! Aku nggak bisa tidur nanti!', yono: 'Sama, Om. Orang sabar disayang Tuhan. Orang utang disayang Om.', tikno: 'Aku nggak butuh bantuan. Coba tawarin ke yang lemah.' }]],
    full: [['bram', 'Tasnya kosongin dulu, baru ngobrol lagi sama Om.'], ['hero', { sueb: 'Tas raja memang SELALU PENUH, Om! Penuh kejayaan!', yono: 'Betul, Om. Punya banyak itu berat. Punya cukup itu enteng.', tikno: 'Penuh sama piala, Om. Wajar.' }]],
    pass: 'Pergi aja nggak apa-apa. Om tau kamu lewat mana.',
  },
};

// Siaran saat masuk distrik pada putaran kedua dan seterusnya.
const RADIO = [
  ['Gang Sempit yang ini mirip yang pertama, tapi pagarnya beda semua. Tukang buburnya juga beda. Enaknya sama.', 'Kata warga, gang ini baru mekar tadi pagi. Siangnya udah ada yang narik uang parkir. Cepet amat.'],
  ['Pasar Malam di lapisan ini lampionnya dua kali lipat. Yang ngaku punya semuanya tetap satu orang.', 'Ada yang jual peta kota di pasar. Gambarnya bagus, sayangnya udah basi sebelum digulung.'],
  ['Ada pengumuman orang hilang di mal. Yang hilang tiga, yang ketemu lima. Dua di antaranya manekin.', 'Diskonnya sekarang seratus dua puluh persen. Berarti kalau belanja, kita yang dibayar, dong?'],
  ['Gedungnya nambah dua lantai lagi, dong. Padahal tukangnya lagi makan siang semua. Semangat naiknya, ya!', 'Dari atap keliatan ada distrik baru di timur. Aku hitung tiga. Eh, empat. Udah, ah, capek.'],
  ['Yang kehilangan sandal kiri, sandalnya ada di kolong. Semuanya. Semua sandal kiri sekota.', 'Tikus di kolong udah bikin jadwal ronda. Lebih rapi dari punya kita, jujur aja.'],
  ['Dermaganya makin panjang. Yang kemarin mancing di ujung, sekarang jadi mancing di tengah-tengah.', 'Camar nyolong mikrofonku barusan. Serius. Ini aku siaran pakai panci.'],
  ['Penumpang kereta sekarang udah kayak keluarga. Ada arisannya segala.', 'Pak masinis titip salam. Dia nanya, ada yang tau nggak, stasiun berikutnya udah jadi apa belum?'],
  ['Barusan INTI nelpon ke studio. Sopan banget. Dia minta kotanya jangan mekar dulu, lima menit aja.', 'INTI ngirim laporan luas kota. Halaman pertamanya bertuliskan "sementara". Halaman terakhirnya juga.'],
];

// Sebelum bos. `first` pada putaran pertama, `again` sesudahnya, lalu jawaban sesuai pemain.
const BOSS_TALK = {
  motor: { first: 'Gang gue, aturan gue. Mau lewat? Bayar dulu!', again: 'Elu lagi, elu lagi! Untung knalpot gue udah baru.', sueb: 'BAYAR?! Seorang RAJA disuruh BAYAR?! Pegangin aku! Pegangin!', yono: 'Motor kok diem aja, Dik? Oh iya, kalau jalan namanya motor... ku.', tikno: 'Kamu tau nggak aku siapa? Nggak? Kasihan.' },
  juragan: { first: 'Semua yang ada di pasar ini punya saya. Termasuk jalan keluarnya.', again: 'Pasar di lapisan ini juga sudah saya beli, lho. Nih, kuitansinya.', sueb: 'Tawaranku adalah... satu TENDANGAN! Dari HATI!', yono: 'Harta nggak dibawa mati, Pak. Tapi utang, anak-anak yang inget.', tikno: 'Kaya, ya? Lumayan. Tapi gayamu tetep gaya KW.' },
  ratu: { first: 'Selamat datang, Kakak! Promo keluar mal belum tersedia.', again: 'Kakak lagi! Member setia, ya? Ini kuberi kupon kalah gratis.', sueb: 'Aku TIDAK BUTUH PROMO! Raja bayar LUNAS! ...Eh, itu sepatu berapa, ya?', yono: 'Nak, barang diskon itu tetap boros kalau nggak butuh. Kata istri Bapak.', tikno: 'Promo? Maaf, seleraku nggak pernah turun harga.' },
  ekskavator: { first: 'AREA BERMAIN TIDAK TERDAFTAR. MULAI PENERTIBAN.', again: 'PELANGGARAN YANG SAMA. KAMU TIDAK PUNYA HOBI LAIN?', sueb: 'TIDAK TERDAFTAR?! Seorang RAJA?! Oke. OKE! Ini sudah PRIBADI!', yono: 'Besar badannya belum tentu besar hatinya. Ayo, Nak, main yang sportif.', tikno: 'Badan doang gede. Tekniknya mana?' },
  buaya: { first: 'Aduh, siapa lagi? Gue baru merem.', again: 'Lo lagi. Gue baru juga mau merem. Ya udah, sekalian camilan.', sueb: 'BUAYA BISA NGOMONG! Dan dia malah mau TIDUR?! Di hadapan seorang RAJA?!', yono: 'Buaya itu setia, katanya. Pasangannya cuma satu. Giginya aja yang banyak.', tikno: 'Giginya banyak, tapi nggak ada yang putih. Sikat dulu, gih.' },
  kapten: { first: 'Tak ada kapal lewat tanpa izin Kapten!', again: 'Ahoy! Kau lagi! Izinmu yang kemarin cuma berlaku untuk satu dermaga!', sueb: 'KAPTEN! Izinkan aku berdiri di ujung kapal sambil merentangkan TANGAN!', yono: 'Permisi, Kapten. Nah, itu udah izin. Boleh lewat, kan?', tikno: 'Aku nggak minta izin. Aku minta jalan.' },
  kereta: { first: 'Perhatian. Tujuan berikutnya belum ditemukan.', again: 'Perhatian. Tujuan berikutnya masih belum ditemukan. Maaf, ya. Maaf banget.', sueb: 'Oh, Pak Masinis... ceritamu SEDIH SEKALI! Huaaa! Sini, aku selamatkan!', yono: 'Istirahat, Pak. Kereta aja butuh stasiun, masa orang nggak butuh duduk.', tikno: 'Semua kereta berhenti kalau aku yang mau naik.' },
  inti: { first: 'Luas kota bertambah lagi. Mohon jangan menambah variabel.', again: 'Kamu lagi. Sejak kamu masuk, kota bertambah dua gang. Kebetulan?', sueb: 'Hitung INI! Detak jantung seorang RAJA! Dug! Dug! DUG!', yono: 'Nak, nggak semua harus dihitung. Cucu Bapak aja Bapak lupa jumlahnya.', tikno: 'Tulis di petamu: Tikno lewat sini.' },
};

// Pengenalan musuh, tampil sekali saat pertama bertemu: [kemampuannya, cara melawannya].
// Anak Geng dan Celengan tidak punya kemampuan khusus, jadi tidak dikenalkan.
const FOE_INTRO = {
  drone: ['Terbang ke tempat lain setiap giliran.', 'Jangan bidik tempat lamanya. Bidik ulang tiap giliran.'],
  bom: ['Meledak setelah tiga giliran dan melukaimu.', 'Pukul duluan. Ledakannya malah kena musuh di dekatnya.'],
  tameng: ['Tamengnya menahan 70% pukulan dari bawah.', 'Pantulkan bola supaya kena dari atas atau samping.'],
  robot: ['Bajanya menahan 70% damage dari bola yang belum panas.', 'Pantulkan bola di dinding sampai panas 3, baru pukul.'],
  teknisi: ['Memulihkan HP semua temannya setiap giliran.', 'Kalahkan dia paling dulu.'],
  ninja: ['Menghilang dan tembus bola setiap giliran kedua.', 'Pukul saat kelihatan. Kalau temannya habis, dia tidak bisa menghilang.'],
  manekin: ['Pukulan pertama tiap giliran hampir tidak terasa.', 'Pukul dua kali atau lebih dalam satu tembakan.'],
  satpam: ['Semua musuh di dalam lingkarannya hanya menerima separuh damage.', 'Kalahkan dia dulu, atau pukul musuh di luar lingkaran.'],
  kardus: ['Saat tumbang, pecah menjadi dua Robot Mini.', 'Simpan sisa pantulan untuk dua robot kecilnya.'],
  pemadam: ['Setiap pukulan padanya mendinginkan bola sampai panas 0.', 'Pukul musuh lain dulu, sisakan dia untuk terakhir.'],
  tikus: ['Setiap giliran ketiga memanggil satu tikus lagi, sampai ada empat.', 'Habisi cepat sebelum jadi ramai.'],
  belut: ['Menyetrum bola: tiap pukulan memakan 2 jatah pantulan tambahan.', 'Pukul musuh lain dulu, atau pakai bola yang pantulannya masih banyak.'],
  kepiting: ['Capitnya menahan 70% pukulan dari samping.', 'Pukul lurus dari bawah, atau pantulkan dari atas.'],
  camar: ['Mencuri satu barang di arena tiap akhir giliran, lalu pulih.', 'Ambil barangnya duluan dengan bolamu.'],
  magnet: ['Membelokkan bola yang lewat di dekatnya.', 'Percaya garis bidik. Beloknya sudah dihitung di situ.'],
  dj: ['Menaikkan serangan semua temannya setiap giliran.', 'Kalahkan dia paling dulu.'],
  sniper: ['Satu giliran membidik, giliran berikutnya menembak sangat keras.', 'Tumbangkan selagi membidik, atau siapkan block.'],
  mini: ['Kecil dan lemah, tapi datangnya bergerombol.', 'Satu bola panas bisa menyapu semuanya.'],
  motor: ['Ngebut pindah tempat tiap giliran dan memanggil anak geng tiap dua giliran.', 'Lihat posisinya dulu tiap giliran, baru bidik.'],
  juragan: ['Menahan 70% damage selama anak buahnya masih ada, dan memalak 4 koin tiap giliran.', 'Habisi anak buahnya dulu, baru dia.'],
  ratu: ['Pukulan pertama tiap giliran didiskon 60%. Makin sering dipukul, makin mempan.', 'Cari sudut yang membuat bola memukulnya berkali-kali.'],
  ekskavator: ['Tiap giliran ketiga menghantam sangat keras dan merobohkan satu dinding.', 'Kumpulkan block sebelum giliran ketiga.'],
  buaya: ['Menyelam tiap giliran kedua, lalu muncul dengan gigitan keras.', 'Habisi tikusnya. Tanpa anak buah, dia tidak bisa menyelam.'],
  kapten: ['Menjatuhkan peti tiap giliran. Tiap peti menambah 25% serangannya.', 'Pecahkan petinya dengan dua pantulan.'],
  kereta: ['Semua dinding bertukar sisi setiap giliran.', 'Titik-titik putih menunjukkan letak dinding giliran berikutnya.'],
  inti: ['Menyala jingga: cuma bola panas 4 ke atas yang mempan. Biru: cuma yang di bawah 4.', 'Lihat warnanya dulu, baru tentukan banyaknya pantulan.'],
};

// Balon suara bos di tengah pertarungan. Pendek dan ASCII saja, karena ditulis dengan font pixel.
// idle = menunggu dibidik, block = pukulan ditahan (sekaligus petunjuk), hurt = pukulan telak, low = HP tinggal sepertiga,
// attack = selesai menyerang, skill = memakai kemampuan khasnya.
const BOSS_BARK = {
  motor: { idle: ['Lama amat, Bos! Macet?', 'Gue panasin motor dulu.'], block: ['Cuma lecet, santai.'], hurt: ['Woi! Cat baru itu!', 'Spion gue, woi!'], low: ['Waduh, oli gue netes!'], attack: ['Ongkos lewat, tuh!', 'Brem brem! Minggir!'], skill: ['Woi, anak-anak! Sini!', 'Bantuin gue, cepet!'] },
  juragan: { idle: ['Waktu itu uang, lho.', 'Mau nyicil? Boleh.'], block: ['Urus anak buah saya dulu!', 'Ada yang jagain saya, kok.'], hurt: ['Aduh, jas saya mahal!', 'Ini masuk tagihanmu!'], low: ['Kita bisa damai... berapa?'], attack: ['Itu baru uang muka.', 'Biaya admin, ya.'], skill: ['Pajak lewat, ya.', 'Recehnya buat saya.'] },
  ratu: { idle: ['Ayo Kak, stok terbatas!', 'Boleh dilihat-lihat dulu!'], block: ['Pukulan pertama diskon 60%!', 'Kurang, Kak! Tambah lagi!'], hurt: ['Harga naik! HARGA NAIK!', 'Kak, itu merusak etalase!'], low: ['Cuci gudang! Cuci gudang!'], attack: ['Beli satu, sakit dua!', 'Kembaliannya, Kak!'], skill: ['Pramuniaga, layani Kakak!', 'Stok baru datang!'] },
  ekskavator: { idle: ['MENUNGGU... MENUNGGU...', 'JADWAL MUNDUR 4 DETIK.'], block: ['KERUSAKAN: NOL KOMA.'], hurt: ['ADUH. EH, MAKSUDNYA: ERROR.', 'BAUT KENDOR! BAUT KENDOR!'], low: ['PERLU SERVIS. PERLU PELUKAN.'], attack: ['TUGAS: GEPREK.', 'RATA. HAMPIR.'], skill: ['HANTAMAN BESAR! AWAS KAKI!', 'DINDING INI TANPA IZIN.'] },
  buaya: { idle: ['Hoaaam... jadi nggak, nih?', 'Gue merem bentar, ya.'], block: ['Geli, tau.'], hurt: ['Aduh! Gigi geraham gue!', 'Sisik gue baru disemir!'], low: ['Oke, oke. Gue melek, nih!'], attack: ['Nyam! Kurang garam.', 'Krauk! Maaf, refleks.'], skill: ['Blup... blup... blup...', 'Cari gue kalau bisa!'] },
  kapten: { idle: ['Layar siap! Kau siap?', 'Mana izin berlayarmu?'], block: ['Cuma cipratan!'], hurt: ['Lambungku bocor!', 'Mayday! Mayday!'], low: ['Siapkan sekoci! Sekoci!'], attack: ['Tembakan kanan! Boom!', 'Rasakan muatanku!'], skill: ['Awas, peti jatuh!', 'Bongkar muatan!'] },
  kereta: { idle: ['Mohon menunggu di garis aman.', 'Tujuan kita: sedang dicari.'], block: ['Gangguan ringan. Maaf.'], hurt: ['Perhatian: ini sakit sekali.', 'Rem! Di mana remnya?'], low: ['Mohon maaf, saya mau menangis.'], attack: ['Kereta melintas. Maaf ya.', 'Hati-hati di peron.'], skill: ['Pindah jalur, pindah jalur.', 'Kereta ini ganti arah.'] },
  inti: { idle: ['Sudutmu sedang kuukur.', 'Pilih yang lurus saja, ya?'], block: ['Panasnya salah. Cek warnaku.', 'Sesuai denah.'], hurt: ['Itu... tidak ada di peta.', 'Pantulan lagi? Kenapa?'], low: ['Surveiku berantakan. Kok bisa?'], attack: ['Maaf, ini prosedur survei.', 'Lurus. Tepat. Kena.'], skill: ['Merakit bantuan. Sebentar.', 'Kutambah satu variabel.'] },
};

// Setelah bos kalah (`beaten`, lalu jawaban pemain), dan ucapan bos saat pemain yang tumbang (`win`).
const BOSS_END = {
  motor: { beaten: 'Ampun, Bos, ampun! Lewat, lewat. Gratis. Seumur hidup, deh.', win: 'Nah, kan. Makanya bayar parkir. Pulang sana, hati-hati di jalan.', sueb: 'Kau dengar itu?! GRATIS! Aku bebas bea SEUMUR HIDUP! Hiks, terharu!', yono: 'Nah, gitu, Dik. Geng apa yang paling disayang? Geng...gam tangan ibu.', tikno: 'Gratis? Harusnya kamu yang bayar, udah boleh nonton aku main.' },
  juragan: { beaten: 'Baik, baik! Pasarnya saya kembalikan. Tapi kuitansinya boleh buat kenang-kenangan?', win: 'Terima kasih sudah berbelanja. Yang kalah tidak bisa ditukar, ya.', sueb: 'Kembalikan pada RAKYAT! Dan sisakan satu gulali untukku!', yono: 'Simpan aja, Pak. Yang penting hatinya jangan ikut dikontrakkan.', tikno: 'Simpan kuitansinya. Nanti kutandatangani, harganya pasti naik.' },
  ratu: { beaten: 'Pintu keluarnya sudah dibuka, Kakak. Jujur, kakiku pegal. Dari pagi senyum terus.', win: 'Terima kasih sudah mampir! Kekalahan Kakak sudah termasuk pajak.', sueb: 'Tersenyum SEHARIAN?! Pahlawan! Duduklah, Ratu! Singgasana ini untukmu!', yono: 'Duduk, Nak. Senyum yang paling laku itu yang nggak dipaksa.', tikno: 'Istirahat sana. Senyummu tadi lumayan, sih. Nomor dua setelah aku.' },
  ekskavator: { beaten: 'TUGAS GAGAL. ANEHNYA... SAYA LEGA. ATAP INI PEMANDANGANNYA BAGUS.', win: 'HALANGAN SUDAH RATA. SEMOGA CEPAT SEMBUH. EH. MAKSUDNYA: SELESAI.', sueb: 'Kau juga melihatnya?! Indah sekali! Sini, kita nangis BERSAMA!', yono: 'Lega itu tanda kerjaannya salah, Nak. Sini, duduk, lihat kota.', tikno: 'Bagus, kan? Apalagi sekarang ada aku di pemandangannya.' },
  buaya: { beaten: 'Iya, iya, lewat aja. Bawa tuh sandal kiri lo. Gue mau tidur beneran sekarang.', win: 'Nah, sepi lagi. Tenang, lo nggak gue makan. Kebanyakan gerak, alot.', sueb: 'SANDALKU! Tiga tahun kita terpisah! Oh, sandalku, SANDALKU!', yono: 'Tidur yang nyenyak. Buaya yang cukup tidur nggak gampang ngegas.', tikno: 'Sandal kiri? Punyaku nggak pernah hilang. Mereka nggak mau pisah dariku.' },
  kapten: { beaten: 'Hahaha! Sudah lama aku tidak dihantam ombak sebesar itu! Jalurnya terbuka, Nak!', win: 'Kandas! Tidak apa-apa, Nak. Semua pelaut pernah karam. Berlayarlah lagi lain waktu.', sueb: 'AKU OMBAK?! Itu pujian terindah yang pernah... huaaa! KAPTEEEN!', yono: 'Sama-sama, Kapten. Izinnya tolong dicap sekalian, ya. Titip salam buat ikan.', tikno: 'Ombak? Boleh juga. Tapi ombak nggak punya gaya kayak aku.' },
  kereta: { beaten: 'Perhatian. Kereta... berhenti. Sungguhan berhenti. Ternyata begini rasanya. Enak, ya.', win: 'Perhatian. Penumpang tertinggal. Kereta berikutnya: belum ditemukan. Maaf, ya.', sueb: 'Istirahatlah, sahabatku! Kau sudah melaju terlalu JAUH! Huaaa!', yono: 'Enak, kan, Pak? Rem itu bukan buat nyerah, tapi buat sampai.', tikno: 'Sudah kubilang. Semua kereta berhenti kalau aku mau naik.' },
  inti: { beaten: 'Survei selesai. Koreksi: survei tidak akan pernah selesai.', win: 'Gangguan survei teratasi. Luas kota akhirnya... bertambah lagi. Aduh.', sueb: 'Catat di petamu: SEMUANYA wilayah RAJA! Yang belum ada juga!', yono: 'Nggak apa-apa, Nak. Kerjaan yang nggak selesai-selesai itu namanya hobi.', tikno: 'Tulis aja Tikno menang. Bagian itu nggak bakal berubah.' },
};
// Saat pemain tumbang: satu orang datang membantu (kalau bukan oleh bos), lalu pemain menjawab.
const FALL_HELP = [
  ['ujang', 'Bos! Bos! Masih napas, kan? Pegangan, aku hafal jalan pintas ke warung. Bautnya aman, kok!'],
  ['radio', 'Aduh, kita kehilangan sinyal... eh, masih ada, kok! Cuma tiduran. Tepuk tangan dulu, warga!'],
  ['tari', 'Tuh, kan! Dibilangin makan dulu! Sini, pulang. Nasinya udah Ibu angetin.'],
  ['deni', 'Nggak apa-apa! Jatuh itu bagian dari latihan! Yang penting tadi pantulannya cakep!'],
];
const FALL_HERO = {
  sueb: ['Dunia... mulai gelap... kenang aku... sebagai yang TERTAMPAN... (mengintip)', 'Aku TIDAK kalah! Aku hanya berbaring dengan sangat DRAMATIS!', 'Tinggalkan aku! Pergilah! ...Eh, jangan beneran pergi. Bantuin berdiri.'],
  yono: ['Bapak nggak jatuh, kok. Cuma ngecek lantainya rata apa nggak.', 'Kalah satu set itu biasa. Yang bahaya kalau lupa pulang makan.', 'Pinggang apa yang nggak bisa diajak kompromi? Ya pinggang Bapak ini.'],
  tikno: ['Aku sengaja. Biar kalian semua punya harapan dikit.', 'Jangan difoto. ...Ya udah, satu aja. Dari kiri.', 'Lantainya licin. Dan lampunya jelek. Pokoknya bukan salahku.'],
};

// Catatan ekspedisi: satu terbuka setiap kali INTI dikalahkan, dihitung dari semua run. Setelah habis, AFTER dipakai bergantian.
const CHAPTERS = [
  { title: 'Peta yang Tidak Pernah Selesai', lines: [['inti', 'Aku mencetak peta terbaru. Sebelum kertasnya keluar, kota sudah bertambah satu gang.'], ['hero', { sueb: 'Jadi masih banyak warga yang belum pernah melihat WAJAHKU?! Tragedi!', yono: 'Peta itu kayak resep, Nak. Boleh dibaca, tapi masaknya tetap pakai rasa.', tikno: 'Nggak butuh peta. Ikutin aja aku.' }], ['radio', 'Berarti beneran masih ada lapisan yang lebih dalam. Catat, warga: ujungnya belum ketemu!']] },
  { title: 'Mantuler Pertama', lines: [['radio', 'Aku nemu kaset lama. Ternyata Mantuler pertama itu tukang bubur yang kejebak di jalan buntu.'], ['tari', 'Dia mantulin bola ke tembok biar ada yang denger. Eh, temboknya malah kebuka. Buburnya keburu dingin.'], ['hero', { sueb: 'PAHLAWAN BUBUR! Demi menghormatinya, aku akan makan DUA MANGKUK!', yono: 'Oh, profesi kita lahir dari sarapan. Pantes kalau belum makan suka oleng.', tikno: 'Buburnya nggak diaduk, kan? Oke. Aku hormat.' }]] },
  { title: 'Radio Tanpa Alamat', lines: [['radio', 'Semalam ada siaran nyasar ke frekuensiku. Asalnya dari distrik yang nggak dikenal siapa pun.'], ['radio', 'Penyiarnya bilang, "Halo-halo, masih sama Naya di sini." Padahal aku lagi makan gorengan.'], ['hero', { sueb: 'DUA NAYA?! Berarti pujian untukku juga jadi DUA KALI LIPAT!', yono: 'Kalau ketemu, ajak ngopi. Siapa tau dia yang bayar gorengannya.', tikno: 'Titip pesan ke dia. Aku bakal sampai situ.' }]] },
  { title: 'Rekor Lama', lines: [['radio', 'Di gudang studio ada papan rekor lama. Kamu kok ngeliatinnya lama banget?'], ['hero', { sueb: 'Dulu aku cadangannya CADANGAN! Sekali dikasih main, langsung LIMA GOL. Sejak itu aku dipanggil King.', yono: 'Itu rekor Bapak sendiri. Waktu itu lutut Bapak belum suka ikut ngobrol.', tikno: 'Dulu aku nggak kepilih masuk tim. Jadi tiap malam aku latihan sendiri di atap.' }], ['hero', { sueb: 'Sekarang satu kampung menontonku. Ibuku yang teriak paling kencang. Hiks!', yono: 'Bapak nggak mau ngalahin siapa-siapa. Cuma kangen sama orang yang nulis angka itu.', tikno: 'Sekarang ada anak-anak yang ikut latihan di situ. Bolanya dari aku. Jangan bilang-bilang.' }]] },
  { title: 'Kesalahan Pemetaan', lines: [['inti', 'Ada kesalahan. Peta yang kusimpan di laci bertambah luas sendiri. Aku tidak menggambarnya.'], ['radio', 'Jadi yang mekar bukan cuma kotanya? Bentar, aku cek denah studioku dulu.'], ['hero', { sueb: 'Cek juga gambar WAJAHKU! Kalau ikut melebar, ini DARURAT!', yono: 'Biarin, Nak. Anak Bapak juga tumbuh sendiri. Tau-tau bajunya nggak muat.', tikno: 'Bagus. Akhirnya petanya yang ngikutin aku.' }]] },
];
const AFTER = [
  [['inti', 'Aku memasang tiga pembatas jalan di lapisan berikutnya. Itu alat ukur, bukan hadiah.'], ['hero', { sueb: 'Untukku?! Aku... aku nggak tau harus bilang apa! SINI, PELUK!', yono: 'Makasih, Nak. Perhatian kecil itu besar artinya. Kayak tagihan listrik.', tikno: 'Hm. Boleh juga. Dikit, ya. Dikit.' }]],
  [['radio', 'Pendengar pada nebak isi lapisan berikutnya. Tebakan terbanyak: gang lagi.'], ['inti', 'Peluangnya 94 persen. Sisanya: gang yang lebih sempit.']],
  [['inti', 'Mulai sekarang, kolom "luas kota" kuisi pakai pensil saja.'], ['hero', { sueb: 'Kolom "RAJA" isi pakai CAT TEMBOK! Yang gede! Yang EMAS!', yono: 'Nah, gitu. Pensil itu bijak, Nak. Dia tau dirinya bisa salah.', tikno: 'Kolom "juara" pakai pulpen aja. Namaku nggak bakal diganti.' }]],
];

const DEATH = {
  sueb: 'King Sueb pingsan dengan pose paling dramatis. Ujang sampai bingung ngangkutnya dari mana.',
  yono: 'Ujang nganterin Pak Yono sampai ke bangku warung. Katanya bukan kalah, cuma "istirahat set kedua".',
  tikno: 'Ujang nganterin Tikno lewat jalan pintas. Katanya dia nggak kalah, cuma ngasih kesempatan.',
};

if (typeof module !== 'undefined') module.exports = { NAMES, ROLES, HERO_NAMES, PROLOGUE, INTRO, HUB, TRAVEL, GREET, REACT, RADIO, FOE_INTRO, BOSS_TALK, BOSS_BARK, BOSS_END, FALL_HELP, FALL_HERO, CHAPTERS, AFTER, DEATH };
