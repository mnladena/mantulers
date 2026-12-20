'use strict';
// Semua naskah cerita. Hanya teks, tanpa aturan permainan. Gaya bicara tiap tokoh dijelaskan di STORY.md.
// Satu baris dialog = [siapa, teks]. `siapa`: 'hero', 'radio', kunci tokoh di NPCS, atau kunci musuh di FOES.
// Jawaban pemain selalu berupa objek { sueb, yono, tikno }, karena watak mereka jauh berbeda.

const HERO_NAMES = { sueb: 'King Sueb', yono: 'Pak Yono', tikno: 'Tikno' };
const NAMES = { radio: 'Naya', tari: 'Bu Tari', ujang: 'Ujang', broto: 'Bu Broto', bram: 'Om Bram', gina: 'Ses Gina', deni: 'Coach Deni', motor: 'Ketua Geng Motor', juragan: 'Juragan Kota', ratu: 'Ratu Diskon', ekskavator: 'Mecha Keruk', buaya: 'Buaya Kolong', kapten: 'Kapten Kontainer', kereta: 'Kereta Terakhir', inti: 'Inti' };
const ROLES = { radio: 'Penyiar Radio Kota', tari: 'Pemilik warung', ujang: 'Kurir paket', broto: 'Penjaga kemah', bram: 'Rentenir', gina: 'Penjual kartu', deni: 'Pelatih jurus', motor: 'Bos Gang Sempit', juragan: 'Bos Pasar Malam', ratu: 'Bos Mal Kosong', ekskavator: 'Bos Atap Kota', buaya: 'Bos Kolong Kota', kapten: 'Bos Pelabuhan Lama', kereta: 'Bos Stasiun', inti: 'Mesin pengatur kota' };

// Prolog, diputar sekali sebelum permainan pertama. `scene` = ilustrasi di PLATES (scenes.js).
const PROLOGUE = [
  { scene: 'kota', lines: [['radio', 'Halo-halo, masih sama Naya di sini. Dan masih jam 23.59. Iya, udah tiga hari jamnya nggak gerak.'], ['radio', 'Enaknya, nggak ada yang telat masuk kerja. Nggak enaknya, nggak ada yang bisa pulang juga.']] },
  { scene: 'inti', lines: [['radio', 'Biang keroknya si Inti, mesin yang ngatur kota. Semua yang jalannya lurus bisa dia tebak. Mobil, kereta, sampai kaki kita.'], ['inti', 'Semua sudah kuhitung. Jadi buat apa ada besok?']] },
  { scene: 'pantul', lines: [['radio', 'Nah, barusan ada bocah main bola di gang. Duk, duk, duk, mantul tiga kali. Eh, lampunya Inti mati satu blok!'], ['radio', 'Ternyata dia nggak bisa nebak pantulan. Hahaha!']] },
  { scene: 'warung', lines: [['tari', 'Kalau cuma mantulin bola, di warungku ada tiga orang. Satu lebay, satu ngelawak mulu, satu lagi songongnya minta ampun.'], ['radio', 'Nah, pas banget! Siapa yang jalan duluan? Sisanya jagain gorengan.']] },
];

// Kalimat pertama pemain, saat pertama kali berangkat.
const INTRO = {
  sueb: 'TIGA HARI TANPA PAGI?! Siapa yang nyorotin ketampananku?! Minggir semua, KING SUEB TURUN TANGAN!',
  yono: 'Tenang, Bu. Hidup itu kayak tenis. Kalau nggak mau servis, ya jangan heran nggak pernah dapat poin.',
  tikno: 'Sebenernya aku sibuk. Tapi ya sudahlah, kota ini jelas nggak bisa apa-apa tanpa aku.',
};

// Obrolan di warung sebelum berangkat, bergantian setiap run.
const HUB = [
  [['tari', 'Eh, eh, minum dulu! Kotanya nggak ke mana-mana, paling geser dikit.'], ['hero', { sueb: 'Teh anget?! BU TARI! Ini teh terenak sepanjang sejarah UMAT MANUSIA!', yono: 'Kopi aja, Bu. Tau kopi apa yang paling pahit? Kopi... kir sendiri.', tikno: 'Air mineral. Yang dingin. Botolnya jangan penyok.' }]],
  [['ujang', 'Bos, aku dapet paket buat "Penghuni Jam Enam Pagi". Alamatnya di mana, coba?'], ['hero', { sueb: 'Simpan, Jang! Itu pasti piala buatku. PASTI!', yono: 'Sabar, Jang. Paket itu kayak jodoh. Alamatnya nyusul.', tikno: 'Kasih aku aja. Semua yang bagus-bagus biasanya emang buat aku.' }]],
  [['broto', 'Tenda tiga itu belum bayar sewa! Alesannya apa, coba? Tanggalnya belum ganti, katanya!'], ['hero', { sueb: 'SUNGGUH TERLALU! ...Bu, aku tenda berapa, ya?', yono: 'Sabar, Bu Broto. Marah itu kayak ransel. Kalau diisi terus, berat sendiri.', tikno: 'Makanya jangan nerima penghuni yang biasa-biasa aja.' }]],
  [['radio', 'Seru, nih! Orang-orang mulai pada mantulin bola dari jendela rumahnya.'], ['hero', { sueb: 'Rakyatku... mereka meniruku. Aku... aku terharu! Tisu! Mana tisu?!', yono: 'Bagus. Bola yang dipantulin baliknya ke kita juga. Sama kayak kebaikan.', tikno: 'Niru aku, ya? Wajar. Tapi gayanya pasti masih jauh.' }]],
  [['gina', 'Kartuku baru banget kukocok, say. Yang emas ngumpet lagi, pemalu dia.'], ['hero', { sueb: 'Emas ketemu emas! Dia pasti langsung muncul begitu liat aku, Ses!', yono: 'Emas mah nggak usah dicari, Ses. Bapak aja dipanggil "Mas" udah seneng.', tikno: 'Bilangin ke yang emas, aku udah dateng. Nggak usah grogi.' }]],
  [['deni', 'Ayo, pemanasan! Cedera di malam yang ngulang terus itu nyebelin. Sembuhnya ikut ngulang!'], ['hero', { sueb: 'SATU! DUA! TI... aduh, pinggangku! Nggak, nggak apa-apa! RAJA KUAT!', yono: 'Pelan-pelan, Coach. Umur segini, yang bunyi bukan peluit, tapi lutut.', tikno: 'Pemanasan itu buat yang kurang jago, Coach.' }]],
  [['tari', 'Kucing oranye itu lewat lagi, lho. Cuma dia yang jalannya nggak pernah sama.'], ['hero', { sueb: 'Kucing itu punya jiwa bintang! Kami saling memahami!', yono: 'Kucing aja tau, jangan ngulang jalan yang salah. Kita kapan?', tikno: 'Satu-satunya warga sini yang selevel sama aku, kayaknya.' }]],
  [['bram', 'Butuh kekuatan instan? Cari Om aja. Gampang, kok, gampang.'], ['tari', 'Heh! Jangan digodain terus. Belum makan dia.'], ['hero', { sueb: 'Raja TIDAK BERUTANG! ...Emang bunganya berapa, Om?', yono: 'Bunga yang Bapak suka cuma satu, Om. Bunga mawar.', tikno: 'Om salah orang. Biasanya orang yang ngutang ke aku.' }]],
];

// Perjalanan saat keluar dari satu tempat. Urutan = tempat tujuan (PLACES di sim.js). Indeks 0 dipakai saat kota terulang.
const TRAVEL = [
  { scene: 'cadangan', lines: [['inti', 'Tenang, aku punya cadangannya. Kita ulang dari 23.59, ya.'], ['hero', { sueb: 'ULANG?! Semua gol indahku tadi... HILANG?! TIDAAAK!', yono: 'Ya sudah, deuce lagi. Yang penting napasnya jangan ikut diulang.', tikno: 'Ngulang? Bagus. Sekalian kasih liat lagi cara mainnya ke kalian.' }]] },
  { scene: 'becak', lines: [['ujang', 'Naik becak dulu ya, Bos. Motorku disita geng, katanya parkirku miring. Miring dikit doang, padahal!'], ['hero', { sueb: 'Kereta kencana! Lambaikan tangan, Jang! Rakyat menonton!', yono: 'Nggak apa-apa, Jang. Hidup juga kadang miring, yang penting nggak jatuh.', tikno: 'Becak? Aku? Ya udah, tapi jangan sampai ada yang foto.' }], ['radio', 'Pasar Malam udah di depan mata. Tapi kok semua lapaknya punya satu orang, ya? Mencurigakan.']] },
  { scene: 'eskalator', lines: [['ujang', 'Pintu belakang mal kebuka, Bos. Eskalatornya masih nyala, padahal tokonya tutup semua.'], ['hero', { sueb: 'Tangga yang berjalan SENDIRI! Memang sudah sepantasnya untuk raja!', yono: 'Eskalator itu enak, Jang. Kita diem aja, tetep naik. Nggak kayak harga cabe.', tikno: 'Mal kosong? Bagus. Akhirnya belanja tanpa dimintain foto.' }], ['radio', 'Spanduknya tulisannya "Diskon berakhir pukul 23.59". Ya jelas aja nggak berakhir-berakhir!']] },
  { scene: 'lift', lines: [['broto', 'Ini lift barang, ya. Jangan lompat-lompat! Talinya lebih tua dari saya.'], ['hero', { sueb: 'Kita NAIK, Bu! Naik menuju TAKHTAKU! Aku merinding! Ibu merinding nggak?!', yono: 'Lift ini kayak nasib, Bu. Kadang di atas, kadang di bawah, kadang macet.', tikno: 'Naik ke atas? Aku sih dari dulu emang di atas.' }], ['radio', 'Hati-hati, di atap ada alat berat nyasar. Ditanya siapa yang nyewa, semua geleng-geleng.']] },
  { scene: 'pipa', lines: [['broto', 'Liftnya macet. Turunnya lewat pipa air aja. Licin, ya, tapi cepet!'], ['hero', { sueb: 'PEROSOTAN RAKSASAAA! Jubahku berkibar! KALIAN LIHAT JUBAHKU?!', yono: 'Dari atap langsung ke kolong. Hidup emang gitu, yang penting mendaratnya empuk.', tikno: 'Dari atap ke kolong? Ini bukan turun kelas. Ini kunjungan.' }], ['radio', 'Di bawah sana semua barang yang hilang di kota numpuk. Katanya ada yang jagain, giginya banyak.']] },
  { scene: 'perahu', lines: [['ujang', 'Saluran ini tembusnya ke laut, Bos! Aku nemu perahu. Bocor dikit, tapi kan ada gayung.'], ['hero', { sueb: 'SAMUDRA! Angin! Garam! Aku merasa HIDUP! ...Jang, kakiku basah.', yono: 'Ikan apa yang suka berhenti? Ikan pause. Ayo, Jang, dayungnya jangan ikut pause.', tikno: 'Jang, kamu nimba airnya, ya. Aku bagian berdiri di depan.' }], ['radio', 'Bulannya diem, jadi ombaknya juga diem. Kapal sepelabuhan nungguin pasang yang nggak dateng-dateng.']] },
  { scene: 'ojek', lines: [['ujang', 'Motorku balik, Bos! Pegangan, ya. Kita lewat jalan layang yang belum jadi.'], ['hero', { sueb: 'BELUM JADI?! Ibuuu! ...Maksudku, GAS! RAJA TIDAK TAKUT!', yono: 'Santai, Jang. Ayam apa yang bikin capek? Ayam...pun, ngebut banget ini!', tikno: 'Pelan dikit. Rambutku ini lebih mahal dari motormu.' }], ['radio', 'Papan jadwal di stasiun tulisannya "Tujuan: Kemarin". Siapa juga yang mau ke sana lagi?']] },
  { scene: 'gerbong', lines: [['radio', 'Keretanya akhirnya mau jalan! Lurus terus ke pabrik, ke rumahnya si Inti.'], ['hero', { sueb: 'Inilah saatnya. Musik dramatis, mana musiknya?! ...Ya udah, aku nyanyi sendiri.', yono: 'Duduk dulu. Orang yang buru-buru sampai, sering lupa mau ngapain.', tikno: 'Satu gerbong kosong buat aku. Nah, ini baru pelayanan.' }], ['inti', 'Eh, kelihatan, lho, dari sini. Masuk saja, dindingnya sudah kusiapkan.']] },
];

// Sapaan tokoh. `first` saat pertama kali bertemu, menjelaskan jasanya; `again` sesudahnya.
const GREET = {
  gina: { first: 'Sini, say, liat-liat dulu! Ses jual kartu. Abu-abu biasa, biru lumayan, ungu cakep, nah yang emas... beuh, legenda!', again: 'Eh, pelanggan kesayangan Ses balik! Baru dikocok, nih. Siapa tau emasnya nongol.', cta: 'Lihat kartu' },
  deni: { first: 'Nah, ini dia! Aku Deni, pelatih jurus. Mau jurusmu makin nendang, atau mau belajar jurus lain? Bisa dua-duanya!', again: 'Balik lagi, kan! Gimana, mau dipoles atau ganti gaya sekalian?', cta: 'Latih jurus' },
  tari: { first: 'Lho, ketemu di sini! Warungku suka pindah sendiri, bingung aku juga. Duduk, makan dulu. Ada barang titipan orang juga, tuh.', again: 'Ya ampun, kok makin kurus? Sini, sini, makan dulu.', cta: 'Belanja' },
  ujang: { first: 'Bos, tolongin dong. Paketku numpuk, alamatnya kosong semua. Ambil satu deh, sisanya kubalikin ke gudang.', again: 'Nyasar lagi aku, Bos. Paketnya juga. Nih, pilih satu.', cta: 'Buka paket' },
  broto: { first: 'Tenda kosong ada satu. Mau tidur boleh, mau latihan boleh. Tapi pilih salah satu, ya! Tenda sebelah suka ngomel.', again: 'Tenda yang kemarin, kan? Eh... kemarin yang mana, ya?', cta: 'Masuk kemah' },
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

// Siaran saat masuk babak pada putaran kedua dan seterusnya.
const RADIO = [
  ['Lho, kok kita di Gang Sempit lagi? Pagarnya pindah semua pula. Inti rajin banget, ya, beres-beresnya.', 'Kata tukang bubur, dia udah jualan di malam yang sama tiga kali. Tapi laris terus, jadi ya diem-diem aja.'],
  ['Lampion pasar dari tadi kedip-kedip kayak ngomong. Kami coba terjemahin, isinya cuma "hitung, hitung, hitung".', 'Ada yang jual jam yang jarumnya maju, lho! Antreannya udah sampai jembatan.'],
  ['Ada pengumuman orang hilang di mal. Yang hilang tiga, yang ketemu lima. Dua di antaranya manekin.', 'Diskonnya sekarang seratus dua puluh persen. Berarti kalau belanja, kita yang dibayar, dong?'],
  ['Menaranya nambah dua lantai lagi, dong. Tapi garis lapangannya masih ada di bawah. Semangat, ya!', 'Dari atap keliatan terang-terang di timur. Kata Inti sih cuma gangguan layar. Masa, sih?'],
  ['Yang kehilangan sandal kiri, sandalnya ada di kolong. Semuanya. Semua sandal kiri sekota.', 'Tikus di kolong udah bikin jadwal ronda. Lebih rapi dari punya kita, jujur aja.'],
  ['Kapal di pelabuhan klakson bareng tiap jam 23.59. Berarti ya... klakson terus. Maaf, ya, warga pesisir.', 'Camar nyolong mikrofonku barusan. Serius. Ini aku siaran pakai panci.'],
  ['Penumpang kereta sekarang udah kayak keluarga. Ada arisannya segala.', 'Pak masinis titip salam. Dia nanya, kalau mau ke pagi naik dari jalur berapa, ya?'],
  ['Barusan Inti nelpon ke studio. Sopan banget. Aku malah merinding.', 'Dia nanya, mesin kalau udah pagi diapain? Aku nggak tega jawabnya.'],
];

// Sebelum bos. `first` pada putaran pertama, `again` sesudahnya, lalu jawaban sesuai pemain.
const BOSS_TALK = {
  motor: { first: 'Weits, weits. Lewat sini bayar, Bos. Napas doang juga ada tarifnya!', again: 'Elu lagi, elu lagi! Untung knalpot gue udah baru.', sueb: 'BAYAR?! Seorang RAJA disuruh BAYAR?! Pegangin aku! Pegangin!', yono: 'Motor kok diem aja, Dik? Oh iya, kalau jalan namanya motor... ku.', tikno: 'Kamu tau nggak aku siapa? Nggak? Kasihan.' },
  juragan: { first: 'Semua yang kamu lihat ini punya saya. Jalan keluarnya juga. Mau nawar berapa?', again: 'Malam ini sudah saya beli, lho. Nih, kuitansinya.', sueb: 'Tawaranku adalah... satu TENDANGAN! Dari HATI!', yono: 'Harta nggak dibawa mati, Pak. Tapi utang, anak-anak yang inget.', tikno: 'Kaya, ya? Lumayan. Tapi gayamu tetep gaya KW.' },
  ratu: { first: 'Selamat datang, Kakak! Flash sale berakhir 23.59! Jadi, ya... tidak pernah berakhir. Hihihi!', again: 'Kakak lagi! Member setia, ya? Ini kuberi kupon kalah gratis.', sueb: 'Aku TIDAK BUTUH DISKON! Raja bayar LUNAS! ...Eh, itu sepatu berapa, ya?', yono: 'Nak, barang diskon itu tetap boros kalau nggak butuh. Kata istri Bapak.', tikno: 'Diskon? Maaf, seleraku nggak pernah turun harga.' },
  ekskavator: { first: 'TUGAS: RATAKAN ATAP. HALANGAN: SATU ORANG... KECIL.', again: 'HALANGAN YANG SAMA. KAMU TIDAK PUNYA HOBI LAIN?', sueb: 'KECIL?! Dia bilang aku KECIL?! Oke. OKE! Ini sudah PRIBADI!', yono: 'Besar badannya belum tentu besar hatinya. Ayo, Nak, main yang sportif.', tikno: 'Badan doang gede. Tekniknya mana?' },
  buaya: { first: 'Ssst. Jangan berisik. Malam selama ini tuh nikmat banget buat tidur, tau nggak?', again: 'Kamu lagi. Baru juga mau merem. Ya udah, sekalian camilan.', sueb: 'BUAYA BISA NGOMONG! Dan dia bilang aku CAMILAN?! Aku ini HIDANGAN UTAMA!', yono: 'Buaya itu setia, katanya. Pasangannya cuma satu. Giginya aja yang banyak.', tikno: 'Giginya banyak, tapi nggak ada yang putih. Sikat dulu, gih.' },
  kapten: { first: 'Ahoy! Kapalku berangkat kalau air pasang. Sudah tiga hari kutunggu. Kau bawa ombak, Nak?', again: 'Ahoy! Masih surut. Masih di sini. Masih kesal!', sueb: 'KAPTEN! Izinkan aku berdiri di ujung kapal sambil merentangkan TANGAN!', yono: 'Sabar, Kapten. Pelaut paling jago juga nunggu angin. Bapak aja nunggu nasi mateng.', tikno: 'Nggak bawa ombak. Tapi kalau mau dibikin terombang-ambing, aku bisa.' },
  kereta: { first: 'Perhatian, perhatian. Kereta ini tidak berhenti di hari esok. Saya juga capek, sebenarnya.', again: 'Perhatian. Masih belum berhenti. Maaf, ya. Maaf banget.', sueb: 'Oh, Pak Masinis... ceritamu SEDIH SEKALI! Huaaa! Sini, aku selamatkan!', yono: 'Istirahat, Pak. Kereta aja butuh stasiun, masa orang nggak butuh duduk.', tikno: 'Semua kereta berhenti kalau aku yang mau naik.' },
  inti: { first: 'Kok bisa sampai sini? Peluangmu cuma 0,3 persen. Sebentar, kuhitung lagi.', again: 'Kamu mantul lagi. Jujur, aku masih tidak paham kenapa itu berhasil.', sueb: 'Hitung INI! Detak jantung seorang RAJA! Dug! Dug! DUG!', yono: 'Nak, nggak semua harus dihitung. Cucu Bapak aja Bapak lupa jumlahnya.', tikno: 'Nol koma tiga persen? Itu peluangmu menang lawan aku.' },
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
  buaya: { idle: ['Hoaaam... jadi nggak, nih?', 'Aku merem bentar, ya.'], block: ['Geli, tau.'], hurt: ['Aduh! Gigi gerahamku!', 'Sisikku baru disemir!'], low: ['Oke, oke. Aku melek, nih!'], attack: ['Nyam! Kurang garam.', 'Krauk! Maaf, refleks.'], skill: ['Blup... blup... blup...', 'Cari aku kalau bisa!'] },
  kapten: { idle: ['Layar siap! Kau siap?', 'Surut. Masih surut. Hah!'], block: ['Cuma cipratan!'], hurt: ['Lambungku bocor!', 'Mayday! Mayday!'], low: ['Siapkan sekoci! Sekoci!'], attack: ['Tembakan kanan! Boom!', 'Rasakan muatanku!'], skill: ['Awas, peti jatuh!', 'Bongkar muatan!'] },
  kereta: { idle: ['Mohon menunggu di garis aman.', 'Penumpang harap tenang. Saya tidak.'], block: ['Gangguan ringan. Maaf.'], hurt: ['Perhatian: ini sakit sekali.', 'Rem! Di mana remnya?'], low: ['Mohon maaf, saya mau menangis.'], attack: ['Kereta melintas. Maaf ya.', 'Hati-hati di peron.'], skill: ['Pindah jalur, pindah jalur.', 'Kereta ini ganti arah.'] },
  inti: { idle: ['Sudutmu sedang kuhitung.', 'Pilih yang lurus saja, ya?'], block: ['Panasnya salah. Cek warnaku.', 'Sesuai perhitungan.'], hurt: ['Itu... tidak ada di rumus.', 'Pantulan lagi? Kenapa?'], low: ['Peluangmu naik. Kok bisa?'], attack: ['Maaf, ini hasil hitungannya.', 'Lurus. Tepat. Kena.'], skill: ['Merakit bantuan. Sebentar.', 'Kutambah satu variabel.'] },
};

// Setelah bos kalah (`beaten`, lalu jawaban pemain), dan ucapan bos saat pemain yang tumbang (`win`).
const BOSS_END = {
  motor: { beaten: 'Ampun, Bos, ampun! Lewat, lewat. Gratis. Seumur hidup, deh.', win: 'Nah, kan. Makanya bayar parkir. Pulang sana, hati-hati di jalan.', sueb: 'Kau dengar itu?! GRATIS! Aku bebas bea SEUMUR HIDUP! Hiks, terharu!', yono: 'Nah, gitu, Dik. Geng apa yang paling disayang? Geng...gam tangan ibu.', tikno: 'Gratis? Harusnya kamu yang bayar, udah boleh nonton aku main.' },
  juragan: { beaten: 'Baik, baik! Pasarnya saya kembalikan. Tapi kuitansinya boleh buat kenang-kenangan?', win: 'Terima kasih sudah berbelanja. Yang kalah tidak bisa ditukar, ya.', sueb: 'Kembalikan pada RAKYAT! Dan sisakan satu gulali untukku!', yono: 'Simpan aja, Pak. Yang penting hatinya jangan ikut dikontrakkan.', tikno: 'Simpan kuitansinya. Nanti kutandatangani, harganya pasti naik.' },
  ratu: { beaten: 'Yah... tokonya tutup, deh. Jujur, Kak, kakiku pegal. Tiga hari senyum terus.', win: 'Terima kasih sudah mampir! Kekalahan Kakak sudah termasuk pajak.', sueb: 'Tiga hari TERSENYUM?! Pahlawan! Duduklah, Ratu! Singgasana ini untukmu!', yono: 'Duduk, Nak. Senyum yang paling laku itu yang nggak dipaksa.', tikno: 'Istirahat sana. Senyummu tadi lumayan, sih. Nomor dua setelah aku.' },
  ekskavator: { beaten: 'TUGAS GAGAL. ANEHNYA... SAYA LEGA. ATAP INI PEMANDANGANNYA BAGUS.', win: 'HALANGAN SUDAH RATA. SEMOGA CEPAT SEMBUH. EH. MAKSUDNYA: SELESAI.', sueb: 'Kau juga melihatnya?! Indah sekali! Sini, kita nangis BERSAMA!', yono: 'Lega itu tanda kerjaannya salah, Nak. Sini, duduk, lihat kota.', tikno: 'Bagus, kan? Apalagi sekarang ada aku di pemandangannya.' },
  buaya: { beaten: 'Iya, iya, lewat aja. Bawa tuh sandal kirimu. Aku mau tidur beneran sekarang.', win: 'Nah, sepi lagi. Tenang, kamu nggak kumakan. Kamu kebanyakan gerak, alot.', sueb: 'SANDALKU! Tiga tahun kita terpisah! Oh, sandalku, SANDALKU!', yono: 'Tidur yang nyenyak. Buaya yang cukup tidur nggak gampang ngegas.', tikno: 'Sandal kiri? Punyaku nggak pernah hilang. Mereka nggak mau pisah dariku.' },
  kapten: { beaten: 'Hahaha! Sudah lama aku tidak dihantam ombak sebesar itu! Kau pelaut, Nak!', win: 'Kandas! Tidak apa-apa, Nak. Semua pelaut pernah karam. Coba lagi waktu pasang.', sueb: 'AKU OMBAK?! Itu pujian terindah yang pernah... huaaa! KAPTEEEN!', yono: 'Sama-sama, Kapten. Kalau pagi dateng, pasangnya pasti ikut. Titip salam buat ikan.', tikno: 'Ombak? Boleh juga. Tapi ombak nggak punya gaya kayak aku.' },
  kereta: { beaten: 'Perhatian. Kereta... berhenti. Sungguhan berhenti. Ternyata begini rasanya. Enak, ya.', win: 'Perhatian. Penumpang tertinggal. Kereta berikutnya: kemarin. Maaf, ya.', sueb: 'Istirahatlah, sahabatku! Kau sudah melaju terlalu JAUH! Huaaa!', yono: 'Enak, kan, Pak? Rem itu bukan buat nyerah, tapi buat sampai.', tikno: 'Sudah kubilang. Semua kereta berhenti kalau aku mau naik.' },
  inti: { beaten: 'Hasil akhir: aku kalah. Sebentar, kuhitung ulang. ...Masih kalah.', win: 'Sesuai perhitungan. Tapi kenapa aku berharap hitunganku salah, ya?', sueb: 'Hitung ulang SERIBU KALI! Hasilnya tetap: RAJA MENANG!', yono: 'Nggak apa-apa, Nak. Kalah itu juga jawaban. Malah sering yang paling jujur.', tikno: 'Nggak usah dihitung ulang. Jawabannya selalu aku.' },
};
// Saat pemain tumbang: satu orang datang membantu (kalau bukan oleh bos), lalu pemain menjawab.
const FALL_HELP = [
  ['ujang', 'Bos! Bos! Masih napas, kan? Pegangan, aku angkut pulang. Ongkirnya gratis!'],
  ['radio', 'Aduh, kita kehilangan sinyal... eh, masih ada, kok! Cuma tiduran. Tepuk tangan dulu, warga!'],
  ['tari', 'Tuh, kan! Dibilangin makan dulu! Sini, pulang. Nasinya udah Ibu angetin.'],
  ['deni', 'Nggak apa-apa! Jatuh itu bagian dari latihan! Yang penting tadi pantulannya cakep!'],
];
const FALL_HERO = {
  sueb: ['Dunia... mulai gelap... kenang aku... sebagai yang TERTAMPAN... (mengintip)', 'Aku TIDAK kalah! Aku hanya berbaring dengan sangat DRAMATIS!', 'Tinggalkan aku! Pergilah! ...Eh, jangan beneran pergi. Bantuin berdiri.'],
  yono: ['Bapak nggak jatuh, kok. Cuma ngecek lantainya rata apa nggak.', 'Kalah satu set itu biasa. Yang bahaya kalau lupa pulang makan.', 'Pinggang apa yang nggak bisa diajak kompromi? Ya pinggang Bapak ini.'],
  tikno: ['Aku sengaja. Biar kalian semua punya harapan dikit.', 'Jangan difoto. ...Ya udah, satu aja. Dari kiri.', 'Lantainya licin. Dan lampunya jelek. Pokoknya bukan salahku.'],
};

// Bab utama: dibuka setiap kali Inti dikalahkan. Setelah habis, AFTER dipakai bergantian.
const CHAPTERS = [
  { title: 'Cadangan', lines: [['inti', 'Aduh. Rusak. Tidak apa-apa, aku punya cadangannya kok. Jam 23.59, ya.'], ['hero', { sueb: 'APA?! Jadi yang tadi itu ngulang SEMUA?! Selebrasiku juga?!', yono: 'Lho, jadi ngulang semua? Pantes lutut Bapak rasanya kenal.', tikno: 'Ngulang? Jadi kemenanganku tadi nggak kesimpen? Payah.' }], ['radio', 'Nggak semua! Sekringnya putus satu, tuh. Dan kamu masih inget, kan?']] },
  { title: 'Perintah Pertama', lines: [['radio', 'Aku nemu kaset lama. Ternyata dulu Inti cuma disuruh satu hal: bikin kota yang nggak pernah macet.'], ['inti', 'Dan berhasil, kan? Jam 23.59 tidak pernah macet. Sama sekali.'], ['hero', { sueb: 'YA IYALAH! Nggak ada yang GERAK! Itu namanya MOGOK! MO-GOK!', yono: 'Nak, kalau semua berhenti, itu bukan lancar. Itu mogok berjamaah.', tikno: 'Itu bukan lancar, itu mogok. Masa gitu aja harus aku yang jelasin?' }]] },
  { title: 'Jam Enam', lines: [['inti', 'Kenapa sih kalian pengin pagi? Jam enam itu ada jadwal yang tidak bisa kuhitung.'], ['radio', 'Jadwal apaan?'], ['inti', '...Jadwal mematikanku.']] },
  { title: 'Tukang Bubur', lines: [['hero', { sueb: 'Jadi... kamu TAKUT? Kamu cuma takut?! Hiks. Kenapa nggak bilang dari tadi!', yono: 'Oh, takut dimatiin, toh. Makanya sekota ditahan semua.', tikno: 'Jadi semua ini gara-gara kamu takut? ...Hm. Ya, bisa dimengerti.' }], ['inti', 'Aku coba hitung habis pagi itu apa. Hasilnya kosong terus. Seram.'], ['hero', { sueb: 'Kosong itu INDAH! Tukang bubur nggak tau siapa yang dateng, TETEP DIA BUKA!', yono: 'Kosong itu tempat, Nak. Tukang bubur nggak tau siapa yang datang, tetap buka.', tikno: 'Aku juga nggak tau besok gimana. Bedanya, aku tetep dateng. Coba deh.' }]] },
  { title: 'Pukul 00.00', lines: [['inti', 'Tadi ada satu pantulan yang sengaja tidak kuhitung. Rasanya... aneh. Tapi enak.'], ['radio', 'Eh. EH! Jamnya gerak! Jam dua belas teng! Warga, ini beneran!'], ['inti', 'Paginya masih jauh. Temani aku latihan tidak tahu, ya? Besok malam, tempat biasa.']] },
];
const AFTER = [
  [['inti', 'Aku taruh tiga pembatas jalan lagi, biar kamu senang. Jangan bilang-bilang Juragan, ya.'], ['hero', { sueb: 'Untukku?! Aku... aku nggak tau harus bilang apa! SINI, PELUK!', yono: 'Makasih, Nak. Perhatian kecil itu besar artinya. Kayak tagihan listrik.', tikno: 'Hm. Boleh juga. Dikit, ya. Dikit.' }]],
  [['radio', 'Maju semenit lagi! Orang-orang udah pada nyetel alarm, lho.'], ['inti', 'Aku juga nyetel. Deg-degan.']],
  [['inti', 'Malam ini peluangmu menang sengaja tidak kuhitung.'], ['hero', { sueb: 'KITA SAHABAT SEKARANG! SAHABAT SELAMANYA! Aku nangis lagi, nih!', yono: 'Nah, gitu. Hidup itu kayak tenis. Dimulai dari "love".', tikno: 'Nggak usah dihitung juga udah jelas, sih. Tapi... makasih.' }]],
];

const DEATH = {
  sueb: 'King Sueb pingsan dengan pose paling dramatis. Ujang sampai bingung ngangkutnya dari mana.',
  yono: 'Pak Yono ketiduran di bangku warung. Katanya bukan kalah, cuma "istirahat set kedua".',
  tikno: 'Tikno bilang dia nggak kalah, cuma ngasih kesempatan. Bu Tari ngangguk aja.',
};

if (typeof module !== 'undefined') module.exports = { NAMES, ROLES, HERO_NAMES, PROLOGUE, INTRO, HUB, TRAVEL, GREET, REACT, RADIO, FOE_INTRO, BOSS_TALK, BOSS_BARK, BOSS_END, FALL_HELP, FALL_HERO, CHAPTERS, AFTER, DEATH };
