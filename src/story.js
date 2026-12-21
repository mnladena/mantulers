'use strict';
// Semua naskah cerita. Hanya teks, tanpa aturan permainan. Gaya bicara tiap tokoh ada di STORY.md dan WALKTHROUGH.md.
// Satu baris dialog = [siapa, teks]. `siapa`: 'hero', 'radio', kunci tokoh di NPCS, atau kunci musuh di FOES.
// Jawaban pemain selalu berupa objek { sueb, yono, tikno }, karena watak mereka jauh berbeda.

const HERO_NAMES = { sueb: 'King Sueb', yono: 'Pak Yono', tikno: 'Tikno' };
const NAMES = { radio: 'Naya', tari: 'Bu Tari', ujang: 'Ujang', broto: 'Bu Broto', bram: 'Om Bram', gina: 'Ses Gina', deni: 'Coach Deni', motor: 'Ketua Geng Motor', juragan: 'Juragan Kota', ratu: 'Ratu Diskon', ekskavator: 'Mecha Keruk', buaya: 'Buaya Kolong', kapten: 'Kapten Kontainer', kereta: 'Kereta Terakhir', inti: 'INTI' };
const ROLES = { radio: 'Penyiar Radio Kota', tari: 'Pemilik warung', ujang: 'Kurir paket', broto: 'Penjaga kemah', bram: 'Rentenir', gina: 'Penjual kartu', deni: 'Pelatih jurus', motor: 'Bos Gang Sempit', juragan: 'Bos Pasar Malam', ratu: 'Bos Mal Kosong', ekskavator: 'Bos Atap Kota', buaya: 'Bos Kolong Kota', kapten: 'Bos Pelabuhan Lama', kereta: 'Bos Stasiun', inti: 'Bos Kawasan Pabrik' };

// Prolog, diputar sekali sebelum permainan pertama. `scene` = ilustrasi di PLATES (scenes.js).
const PROLOGUE = [
  { scene: 'kota', lines: [['radio', 'Dua puluh tahun lalu, Kota Mantara mendadak mekar. Semalam doang.'], ['radio', 'Gang nambah, gedung numbuh lantai, jalan buntu malah tembus. Besoknya satu kota telat masuk kerja.']] },
  { scene: 'peta', lines: [['radio', 'Pemerintah nyerah bikin peta. Warga? Langsung buka warung di jalan yang baru.'], ['radio', 'Dari situ lahir para Mantuler. Penjelajah kota, modalnya cuma bola sama nekat.']] },
  { scene: 'pantul', lines: [['deni', 'Gampang! Pantulin bolanya, kumpulin bekal, beresin arenanya! Napas jangan lupa!'], ['radio', 'Yang jalannya paling jauh jadi legenda. Yang nyasar paling jauh... ya, sama aja, sih.']] },
  { scene: 'warung', lines: [['tari', 'Makan dulu. Tumbang karena dihajar itu keren. Tumbang karena belum sarapan itu malu-maluin.'], ['radio', 'Nah, Mantuler baru! Kira-kira kamu kuat sampai mana?']] },
];

// Kalimat pertama pemain, saat pertama kali berangkat.
const INTRO = {
  sueb: 'Tulis di papan: King Sueb berangkat. Pulangnya nanti aku kabarin, kalau nggak nyasar.',
  yono: 'Katanya jalan ini buntu. Empat puluh tahun main tenis, Bapak belum pernah ketemu tembok yang nggak bisa diajak main.',
  tikno: 'Nggak usah didoain, Bu. ...Ya udah, boleh. Yang pendek aja.',
};

// Obrolan di warung sebelum berangkat, bergantian setiap run.
const HUB = [
  [['tari', 'Minum dulu. Kotanya nggak bakal ke mana-mana. Paling nambah.'], ['hero', { sueb: 'Siap, Bu! Catat di bon kayak biasa. ...Bonku udah setebal apa, sih?', yono: 'Kopi satu, Bu. Gulanya dikit, kata dokter. Dokternya nggak ikut ke sini, kan? Ya udah, dua sendok.', tikno: 'Air putih aja. ...Es teh juga boleh. Gorengan kalau kebetulan ada.' }]],
  [['ujang', 'Bos, ada paket buat "Gang Mawar, Lantai Minus Dua". Kemarin gangnya belum ada. Yang pesen siapa, coba?'], ['hero', { sueb: 'Jangan digoyang, Jang. Kalau ada yang gerak di dalem, kita pura-pura nggak ketemu.', yono: 'Raket Bapak dulu tiga tahun baru nyampe. Pas nyampe, Bapak udah pensiun.', tikno: 'Itu kerjaan kamu, Jang, bukan aku. ...Sini. Aku sekalian lewat.' }]],
  [['broto', 'Tenda tiga belum bayar dua minggu! Alesannya, gangnya pindah. Lah, tendanya kan masih di situ!'], ['hero', { sueb: 'Wah, keterlaluan itu orangnya, Bu. Ngomong-ngomong... tendaku nomor berapa, ya?', yono: 'Dulu Bapak juga suka alesan, Bu. Sekarang Bapak bilang lupa. Lebih aman.', tikno: 'Umpetin sepatunya, Bu. Pasti nongol. Jangan bilang itu ide aku.' }]],
  [['radio', 'Papan rekor barusan kulap. Eh, ada satu nama yang luntur. Semoga bukan orang penting.'], ['hero', { sueb: 'Itu pasti namaku! Tulis lagi, Nay! Pakai cat kapal sekalian!', yono: 'Nggak apa-apa. Cucu Bapak aja manggil Bapak pakai nama kucingnya.', tikno: 'Namaku belum pernah ditulis di situ, kok. ...Eh. Lupain.' }]],
  [['gina', 'Kartunya udah Ses kocok, say. Yang emas nyelip. Semoga nyelipnya bukan di dompet Ses.'], ['hero', { sueb: 'Firasatku bagus hari ini, Ses. Kemarin juga, sih. Terus aku pingsan.', yono: 'Santai, Ses. Bapak nyari kacamata sejam, taunya lagi dipakai.', tikno: 'Aku nggak percaya hoki. Yang kiri. Eh, jangan. Yang tengah.' }]],
  [['deni', 'Ayo pemanasan! Kota boleh nambah jalan, lutut kalian tetep cuma dua!'], ['hero', { sueb: 'Satu, dua, ti... bentar. Itu tadi bunyi celana apa bunyi aku?', yono: 'Lutut Bapak udah bunyi dari subuh, Coach. Itungannya udah pemanasan.', tikno: 'Udah. Tadi naik tangga. Dua lantai.' }]],
  [['tari', 'Si oranye lewat lagi. Heran, kucing nggak pernah nyasar. Kalian yang punya mulut buat nanya malah nyasar.'], ['hero', { sueb: 'Aku nggak nyasar, Bu. Aku menjelajah. Bedanya di percaya diri.', yono: 'Bapak pernah ngikutin dia. Sejam jalan, ujungnya tukang ikan.', tikno: 'Dia pernah tidur di tasku. Aku tungguin dua jam. Nggak tega banguninnya.' }]],
  [['bram', 'Butuh tenaga tambahan? Om bantu. Soal bayar gampang, nanti aja dipikirin.'], ['tari', 'Nah, "nanti" itu yang mahal. Udah, abisin dulu nasinya.'], ['hero', { sueb: 'Makasih, Om. Bon di warung aja masih aku cicil pakai senyum.', yono: 'Bapak ini pensiunan, Om. Nanti malah Om yang pusing lihat cicilannya.', tikno: 'Om, senyumnya jangan gitu. Serem.' }]],
];

// Perjalanan saat keluar dari satu tempat. Urutan = tempat tujuan (PLACES di sim.js). Indeks 0 dipakai saat masuk lapisan kota berikutnya, sesudah INTI kalah.
const TRAVEL = [
  { scene: 'lapisan', lines: [['inti', 'Pemetaan lapisan ini selesai. Lapisan berikutnya terdeteksi. ...Padahal aku baru mau istirahat.'], ['radio', 'Satu lapisan beres! Eh, di belakang pabrik ada jalan lagi. Siapa yang naruh, coba?'], ['hero', { sueb: 'Masih ada lagi? Bagus! Kakiku udah mati rasa, jadi nggak kerasa capek!', yono: 'Bapak kira tadi garis finis. Ternyata cuma tempat ganti sepatu.', tikno: 'Bagus. Tadi aku belum serius. ...Duduk dulu, tapi. Dua menit.' }]] },
  { scene: 'becak', lines: [['ujang', 'Naik becak ya, Bos. Motorku disita geng. Katanya parkirku miring. Miring dikit doang!'], ['hero', { sueb: 'Jang, kok yang duduk di depan malah aku? Remnya di mana? ADA REMNYA, KAN?!', yono: 'Pelan aja, Jang. Eh, nggak usah sepelan ini juga. Itu ibu-ibu jalan kaki udah nyalip.', tikno: 'Jangan lewat depan lapangan, Jang. Banyak yang kenal aku di situ.' }], ['radio', 'Pasar Malam udah deket. Katanya semua lapak di sana punya satu orang. Uang kembalianmu juga.']] },
  { scene: 'eskalator', lines: [['ujang', 'Pintu belakang malnya kebuka, Bos. Tokonya tutup, eskalatornya nyala. Yang bayar listrik siapa, ya?'], ['hero', { sueb: 'Fotoin aku, Jang. Yang keliatan kayak lagi belanja, jangan kayak maling.', yono: 'Dulu Bapak nemenin istri ke mal, katanya sebentar. Sebentar itu ternyata enam jam.', tikno: 'Manekin yang itu tadi di kiri. Sekarang di kanan. Jang, tadi di kiri, kan?!' }], ['radio', 'Banyak yang masuk mal itu, belum ada yang keluar. Katanya sih masih milih-milih.']] },
  { scene: 'lift', lines: [['broto', 'Ini lift barang. Jangan lompat, jangan nyender, jangan nanya umur talinya.'], ['hero', { sueb: 'Emang umur talinya bera... oke, Bu. Nggak nanya. Tapi aku merem, ya.', yono: 'Tenang, Bu. Lift ini kayaknya seangkatan Bapak. Masih kuat, cuma suka bunyi.', tikno: 'Aku nggak takut tinggi. Aku cuma nggak suka lantainya bolong.' }], ['radio', 'Lapangan di atap lagi dibangun. Ditanya jadi apa, jawabnya "proses". Ditanya kapan, jawabnya "proses" juga.']] },
  { scene: 'pipa', lines: [['broto', 'Liftnya mogok. Turunnya lewat pipa air aja. Tutup mulut, ya. Pokoknya tutup mulut.'], ['hero', { sueb: 'Emang kenapa harus tutup mul... BLUUUP! Rasanya kayak uang koin, Bu!', yono: 'Bentar, Bu. Kacamata Bapak belum dile... AAAAA!', tikno: 'Nggak. Rambutku baru ditata. Pasti ada tang... JANGAN DIDORONG!' }], ['radio', 'Semua barang hilang ngumpulnya di kolong. Yang jaga giginya banyak. Kayaknya kunci motorku juga di sana.']] },
  { scene: 'perahu', lines: [['ujang', 'Salurannya tembus ke laut, Bos! Aku nemu perahu. Bocor dikit, tapi dapet bonus gayung.'], ['hero', { sueb: 'Jang, bocornya nambah. Gayungnya juga bocor. Terus kenapa cuma kamu yang pakai pelampung?!', yono: 'Santai, Jang. Bapak bisa berenang. Terakhir tahun delapan puluh, sih. Di empang.', tikno: 'Kamu yang dayung, aku yang nunjuk arah. ...Aku nggak tau arah. Terus aja.' }], ['radio', 'Kapal ke wilayah baru ditahan semua. Formulir izinnya ada, pulpennya diumpetin kaptennya.']] },
  { scene: 'ojek', lines: [['ujang', 'Motorku balik, Bos! Pegangan, ya. Kita lewat jalan layang yang belum jadi.'], ['hero', { sueb: 'Belum jadi itu maksudnya belum dicat, kan, Jang? Belum DICAT, KAN?!', yono: 'Jang, dari tadi klaksonmu lebih rajin daripada remmu.', tikno: 'Aku nggak meluk kamu, ya, Jang. Ini anginnya aja yang dorong.' }], ['radio', 'Rute kereta ganti terus. Penumpangnya udah naik, tujuannya belum ada. Mirip skripsiku.']] },
  { scene: 'gerbong', lines: [['radio', 'Keretanya jalan! Tujuannya Kawasan Pabrik, tempat INTI ngukur luas kota. Dari dulu. Belum kelar.'], ['hero', { sueb: 'Aku berdiri aja. Kalau duduk, ketiduran. Kalau ketiduran, bablas ke distrik mana lagi.', yono: 'Kursinya kosong semua, tapi Bapak pilih berdiri. Biar nggak ditawarin duduk.', tikno: 'Enak, sepi. ...Kok jadi sepi banget, ya. Nay, ngomong lagi, dong.' }], ['inti', 'Penjelajah terdeteksi. Mohon keset dulu kakinya. Lantainya baru selesai kuukur.']] },
];

// Sapaan tokoh. `first` saat pertama kali bertemu, menjelaskan jasanya; `again` sesudahnya.
const GREET = {
  gina: { first: 'Sini, say! Ses jual kartu. Abu-abu biasa, biru lumayan, ungu cakep. Yang emas? Ses aja jarang lihat.', again: 'Eh, balik lagi! Kartunya baru dikocok. Tangannya udah dicuci, kok.', cta: 'Lihat kartu' },
  deni: { first: 'Nah, ini dia! Aku Deni, pelatih jurus. Mau dipoles bisa, mau ganti jurus juga bisa! Yang nggak bisa cuma diem!', again: 'Balik lagi! Berarti jurusnya manjur. Atau kurang manjur. Pokoknya ayo!', cta: 'Latih jurus' },
  tari: { first: 'Kok ketemu di sini? Ini gerobak cabang Ibu. Makan dulu. Ada barang titipan juga, yang nitip nggak balik-balik.', again: 'Kok makin kurus? Jangan bilang dari tadi cuma makan gorengan. Duduk.', cta: 'Belanja' },
  ujang: { first: 'Bos, tolongin. Paketku numpuk, alamatnya luntur semua kena hujan. Ambil satu, deh. Anggap aja punyamu.', again: 'Bos! Paketku nambah lagi. Padahal dari pagi aku nganter terus. Mereka beranak apa gimana?', cta: 'Buka paket' },
  broto: { first: 'Tenda kosong tinggal satu. Boleh tidur, boleh latihan. Jangan dua-duanya, saya yang capek lihatnya.', again: 'Oh, kamu. Tendanya masih ada. Pasaknya kurang satu, jadi tidurnya jangan banyak gaya.', cta: 'Masuk kemah' },
  bram: { first: 'Halo. Om punya barang bagus, boleh dibawa sekarang. Bayarnya HP maksimum. Dikit. Tapi selamanya.', again: 'Nah, ketemu lagi. Om seneng sama pelanggan yang nggak kapok.', cta: 'Dengar tawarannya' },
};

// Reaksi setelah pemain memilih. Teks tunggal muncul di layar dagangan; daftar baris diputar sebagai dialog.
// `pass` = dilewati begitu saja, `bye` = pergi setelah membeli.
const REACT = {
  gina: {
    hi: 'Pilih aja, say. Lihat gratis. Pegang lama-lama, bayar.',
    buy: ['Itu kayak nasi goreng, say. Nggak pernah salah.', 'Wih, biru. Boleh juga matanya.', 'Ungu! Sebenernya mau Ses simpen sendiri. Ya udah, ikhlas.', 'EMAS?! Kok bisa kebawa... maksud Ses, selamat, say! Selamat!'],
    shuffle: 'Kocok lagi, ya. Kali ini Ses merem, biar adil.',
    bye: [['gina', 'Makasih, say! Nggak bisa dituker, ya. Ses gampang luluh, jadi tolong jangan dicoba.'], ['hero', { sueb: 'Aku nggak ngerti ini gunanya apa, Ses. Tapi gambarnya bagus.', yono: 'Makasih, Ses. Ini bacanya dari kiri, kan? Bapak lupa bawa kacamata.', tikno: 'Lumayan. ...Ada plastiknya nggak? Biar nggak lecek.' }]],
    pass: 'Nggak jadi? Ya udah. Ses nggak sedih, kok. Cuma kepikiran.',
  },
  deni: {
    hi: 'Mau yang mana? Cepet, keburu aku dingin!',
    up: 'NAH! Itu baru bener! Yang tadi-tadi aku nggak enak ngomongnya!',
    swap: 'Jurus baru! Awalnya kagok, kayak sepatu baru. Lecetnya juga sama!',
    bye: [['deni', 'Inget, keluarinnya pas bola masih terbang! Kalau udah berhenti, itu namanya telat!'], ['hero', { sueb: 'Siap, Coach! ...Yang tengah tadi gimana? Nggak, aku dengerin, kok. Dengerin banget.', yono: 'Semangat banget, Coach. Mirip anak Bapak waktu belum punya cicilan.', tikno: 'Coach, yang tadi ulangin sekali lagi. Buat ngetes Coach-nya hafal apa nggak.' }]],
    pass: 'Nggak latihan? Peregangan aja, deh! Dikit! Ya udah, dadah!',
  },
  tari: {
    hi: 'Mau makan apa? Yang pedes ada, yang bikin nyesel juga ada.',
    food: 'Nah, gitu. Piringnya jangan dibawa, ya. Kemarin hilang dua.',
    item: 'Itu titipan orang, udah tiga bulan. Kalau dia nanya, bilang aja nemu di jalan.',
    bye: [['tari', 'Udah kenyang? Ati-ati di jalan. Kalau ketemu Ujang, suruh balikin rantang Ibu.'], ['hero', { sueb: 'Enak banget, Bu. Aku sampai lupa tadi mau marah sama siapa.', yono: 'Enak, Bu. Hampir kayak masakan istri Bapak. Kata "hampir"-nya jangan sampai kedengeran dia.', tikno: 'Biasa aja. ...Bungkus satu, ya. Buat temen. Temenku banyak makannya.' }]],
    pass: 'Nggak makan? Ya udah. Nanti kalau lemes jangan nyari Ibu. ...Cari aja, deh.',
  },
  ujang: {
    done: [['ujang', 'Makasih, Bos! Berkurang satu. Tinggal empat puluh tujuh. ...Tadi pagi empat puluh lima.'], ['hero', { sueb: 'Jang, itu kamu nganter paket apa dikejar paket?', yono: 'Satu-satu, Jang. Jangan kayak Bapak beresin gudang. Seharian, cuma pindah posisi.', tikno: 'Sini, lima lagi aku bawain. Lima aja. Jangan cerita ke siapa-siapa.' }]],
    pass: 'Nggak apa-apa, Bos. Aku kuat, kok. Ini keringet, bukan yang lain.',
  },
  broto: {
    tidur: [['broto', 'Ngorokmu kenceng banget. Tenda sebelah sampai pindah. Orangnya masih di dalem, lho.'], ['hero', { sueb: 'Masa aku ngorok, Bu? Aku nggak pernah denger, tuh.', yono: 'Maaf, Bu. Tetangga Bapak dulu kira itu genset. Pas mati lampu malah numpang ngecas.', tikno: 'Itu bukan aku. Yang ngigau juga bukan aku. ...Emang dia ngomong apa?' }]],
    latihan: [['broto', 'Dung, dung, dung dari tadi! Pasak saya copot semua! Pohon itu salah apa sama kamu?'], ['hero', { sueb: 'Dia yang mulai duluan, Bu! Dahannya kena kepalaku!', yono: 'Maaf, Bu. Pohonnya jago, lho. Semua bola Bapak dibalikin.', tikno: 'Nanti aku pasang lagi pasaknya. ...Masangnya gimana, sih?' }]],
    pass: 'Nggak jadi? Padahal udah saya sapuin. Nggak apa-apa. Saya emang hobi nyapu.',
  },
  bram: {
    take: [['bram', 'Sepakat. Badannya agak enteng, ya? Itu yang barusan Om ambil.'], ['hero', { sueb: 'Kok agak keliyengan... Om, tadi aku tanda tangan di berapa tempat?', yono: 'Waktu muda Bapak pernah nyicil kayak gini juga. Dapetnya panci.', tikno: 'Segitu doang? Nggak kerasa. ...Om, ada kursi nggak?' }]],
    refuse: [['bram', 'Nggak apa-apa, Om nggak maksa. Om cuma kebetulan ada di tiap tikungan.'], ['hero', { sueb: 'Om, kalau ngomong jangan sambil mundur ke tempat gelap gitu, dong!', yono: 'Makasih, Om. Umur segini yang mau Bapak ambil cuma tidur siang.', tikno: 'Nggak, makasih. Aku baca syarat dan ketentuannya. Semuanya.' }]],
    full: [['bram', 'Wah, tasnya penuh. Kosongin dulu, nanti kita ngobrol. Om tunggu. Om selalu nunggu.'], ['hero', { sueb: 'Isinya aku juga nggak hafal, Om. Mau dibuang nggak tega.', yono: 'Kayak laci di rumah Bapak, Om. Isinya kabel. Kabel apa, nggak ada yang tau.', tikno: 'Penuh, tapi rapi. Jangan disentuh, Om.' }]],
    pass: 'Silakan jalan. Om hafal kok, lewatnya mana.',
  },
};

// Siaran saat masuk distrik pada putaran kedua dan seterusnya.
const RADIO = [
  ['Selamat datang di Gang Sempit. Bukan yang tadi, ini yang lain. Tukang buburnya juga lain, sama-sama ngaku asli.', 'Gang ini baru mekar tadi pagi. Siangnya udah ada yang narik parkir. Motornya aja belum ada.'],
  ['Pasar Malam lagi! Lampionnya dua kali lipat, copetnya juga. Dompet taruh depan, ya.', 'Ada yang jual peta kota di pasar. Bagus, sih. Sayangnya pas digulung udah salah.'],
  ['Pengumuman orang hilang di mal. Yang hilang tiga, yang ketemu lima. Yang dua tangannya dingin banget.', 'Diskonnya sekarang seratus dua puluh persen. Kuitung-itung, kita yang dibayar. Aku siap-siap dulu, ya.'],
  ['Gedungnya nambah dua lantai pas tukangnya lagi makan siang di atas. Sekarang mereka nggak bisa turun.', 'Dari atap keliatan tiga distrik baru di timur. Eh, empat. Udah, ah, aku berhenti ngitung.'],
  ['Yang kehilangan sandal kiri, semuanya ada di kolong. Yang kehilangan sandal kanan, itu di luar kemampuan kami.', 'Tikus di kolong udah punya jadwal ronda. Lengkap, ada yang bawa kopi. RT-ku aja belum.'],
  ['Dermaganya manjang terus. Yang kemarin mancing di ujung, sekarang jadi mancing di tengah jalan.', 'Barusan mikrofonku dibawa kabur camar. Ini aku siaran pakai panci. Kedengeran, kan? Halo?'],
  ['Penumpang kereta udah akrab semua. Ada yang naiknya sendirian, turunnya udah punya mertua.', 'Pak masinis titip tanya, stasiun berikutnya udah jadi belum? Kalau belum, dia mau muter dulu.'],
  ['Barusan INTI nelpon ke studio. Sopan banget. Dia minta kotanya berhenti mekar lima menit aja.', 'INTI ngirim laporan luas kota. Halaman pertama tulisannya "sementara". Halaman terakhirnya "tolong".'],
];

// Sebelum bos. `first` pada putaran pertama, `again` sesudahnya, lalu jawaban sesuai pemain.
const BOSS_TALK = {
  motor: { first: 'Gang gue, aturan gue. Mau lewat? Bayar dulu! Uang pas, gue nggak punya kembalian.', again: 'Elu lagi! Gue baru ganti knalpot gara-gara elu!', sueb: 'Bayar? Bang, aku gede di gang kayak gini. Yang narik parkirnya pamanku!', yono: 'Dik, standar motornya belum dinaikin. Bahaya, lho. Bapak cuma ngingetin.', tikno: 'Segitu buat gang selebar ini? Motormu aja nyangkut.' },
  juragan: { first: 'Semua yang ada di pasar ini punya saya. Termasuk jalan keluarnya.', again: 'Pasar yang ini juga sudah saya beli. Nih, kuitansinya masih anget.', sueb: 'Kalau semuanya punya Juragan, got mampet di depan itu juga, dong?', yono: 'Wah, luas ya, Pak. Yang ngepel siapa?', tikno: 'Topinya bagus. Sisanya enggak.' },
  ratu: { first: 'Selamat datang, Kakak! Promo keluar mal belum tersedia.', again: 'Kakak lagi! Poin member Kakak cukup untuk satu kali kalah gratis.', sueb: 'Aku cuma numpang lewat, Kak. ...Itu sepatu beneran tinggal sembilan ribu?!', yono: 'Bapak cari pintu keluar, Nak. Dari tadi muter, ketemunya bagian panci terus.', tikno: 'Lihat-lihat doang. Jangan diikutin.' },
  ekskavator: { first: 'AREA BERMAIN TIDAK TERDAFTAR. MULAI PENERTIBAN.', again: 'PELANGGARAN YANG SAMA. ORANG YANG SAMA. KAMU TIDAK PUNYA PEKERJAAN?', sueb: 'Nggak terdaftar? Aku main di sini dari SD! Gawangnya aja masih pakai SANDALKU!', yono: 'Daftarnya di loket mana, Nak? Bukanya jam berapa? Tuh, kan. Nggak bisa jawab.', tikno: 'Bilang aja pengin diajak main.' },
  buaya: { first: 'Aduh, siapa lagi? Gue baru merem.', again: 'Lo lagi. Tadi gue mimpi lo nggak dateng. Enak banget mimpinya.', sueb: 'Maaf ganggu, Bang! Numpang lewat aja! ...Bentar. Ini kita ngobrol sama buaya?!', yono: 'Tidur jangan kesorean, Dik. Malemnya susah merem. Bapak udah pengalaman.', tikno: 'Tidur lagi aja, aku lewat pelan-pelan. Itu ekormu di tengah jalan.' },
  kapten: { first: 'Tak ada kapal lewat tanpa izin Kapten!', again: 'Kau lagi! Izinmu yang kemarin cuma berlaku sampai ombak ketiga!', sueb: 'Aku nggak bawa kapal, Kapten. Perahuku barusan tenggelem. Tuh, itu gayungnya.', yono: 'Kapten, itu kapalnya masih keiket di dermaga. Dari tadi, lho.', tikno: 'Aku jalan kaki. Izin jalan kaki ada juga?' },
  kereta: { first: 'Perhatian. Tujuan berikutnya belum ditemukan. Saya juga baru tahu.', again: 'Perhatian. Tujuan berikutnya masih belum ditemukan. Mohon jangan tanya saya.', sueb: 'Pak... terakhir libur kapan? Pak? Kok malah diem?', yono: 'Berhenti dulu, Pak. Penumpangnya juga udah pada lupa mau ke mana.', tikno: 'Aku turun di sini aja. ...Pak, remnya sebelah mana?' },
  inti: { first: 'Luas kota bertambah lagi. Mohon jangan menambah variabel.', again: 'Kamu lagi. Sejak kamu masuk, kota nambah dua gang. Aku tidak menuduh. Aku mencatat.', sueb: 'Variabel itu apaan? ...Nggak usah dijelasin! Langsung aja!', yono: 'Udah istirahat belum, Nak? Dari tadi ngitung terus.', tikno: 'Masukin ke hitunganmu: aku lewat, kamu minggir.' },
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
  motor: { idle: ['Lama amat. Nunggu lampu ijo?', 'Bensin gue abis nih, nungguin elu.'], block: ['Yah, cuma lecet.'], hurt: ['Woi! Cicilannya belum lunas!', 'Spion gue! SPION GUE!'], low: ['Bentar, bentar! Rantai gue lepas!'], attack: ['Nih, kembaliannya!', 'Brem brem! Minggir!'], skill: ['Woi, anak-anak! Bantuin!', 'Gue panggil temen, ya!'] },
  juragan: { idle: ['Santai. Argonya jalan terus.', 'Mikir juga bayar, lho.'], block: ['Urus anak buah saya dulu!', 'Ini gunanya punya karyawan.'], hurt: ['Jas ini cucinya mahal!', 'Ini masuk tagihanmu!'], low: ['Kita bisa damai. Minta berapa?'], attack: ['Itu baru uang muka.', 'Plus biaya admin.'], skill: ['Pajak napas, ya.', 'Recehnya saya bulatkan.'] },
  ratu: { idle: ['Ayo Kak, stok tinggal satu!', 'Dicoba dulu juga boleh, Kak!'], block: ['Pukulan pertama diskon 60%!', 'Kurang dikit lagi, Kak!'], hurt: ['Harga naik! HARGA NAIK!', 'Kak, itu barang pajangan!'], low: ['Cuci gudang! Cuci gudang!'], attack: ['Beli satu, sakit dua!', 'Struknya, Kak!'], skill: ['Mbak, tolong layani Kakak ini!', 'Stok baru datang!'] },
  ekskavator: { idle: ['MENUNGGU. MENUNGGU. MELAMUN.', 'JADWAL MUNDUR 4 DETIK.'], block: ['KERUSAKAN: NOL KOMA.'], hurt: ['ADUH. MAKSUDNYA: ERROR.', 'BAUT SAYA! ITU BAUT SAYA!'], low: ['PERLU SERVIS. PERLU PELUKAN.'], attack: ['TUGAS: GEPREK.', 'RATA. HAMPIR.'], skill: ['HANTAMAN BESAR! AWAS KAKI!', 'DINDING INI TANPA IZIN.'] },
  buaya: { idle: ['Jadi nggak, nih? Gue ngantuk.', 'Bangunin gue kalau udah.'], block: ['Geli, tau.'], hurt: ['Aduh! Gigi geraham gue!', 'Sisik gue baru disemir!'], low: ['Oke, oke! Gue melek, nih!'], attack: ['Nyam. Kurang garem.', 'Krauk! Sori, refleks.'], skill: ['Blup... blup... blup...', 'Cari gue kalau bisa!'] },
  kapten: { idle: ['Cepat, Nak! Aku mulai mabuk laut!', 'Mana izin berlayarmu?'], block: ['Cuma cipratan!'], hurt: ['Lambungku bocor!', 'Mayday! Mayday!'], low: ['Siapkan sekoci! Aku duluan!'], attack: ['Tembakan kanan! Kananku!', 'Rasakan muatanku!'], skill: ['Awas, peti jatuh!', 'Bongkar muatan!'] },
  kereta: { idle: ['Mohon menunggu di garis aman.', 'Tujuan kita: sedang dicari.'], block: ['Gangguan ringan. Maaf.'], hurt: ['Perhatian: ini sakit sekali.', 'Rem! Di mana remnya?'], low: ['Perhatian. Saya mau cuti.'], attack: ['Kereta melintas. Maaf ya.', 'Hati-hati di peron.'], skill: ['Pindah jalur. Jangan tanya.', 'Kereta ini ganti arah.'] },
  inti: { idle: ['Sudutmu sedang kuukur.', 'Pilih yang lurus saja, ya?'], block: ['Panasnya salah. Cek warnaku.', 'Sesuai denah.'], hurt: ['Itu... tidak ada di peta.', 'Pantulan lagi? Kenapa?'], low: ['Surveiku berantakan. Tolong.'], attack: ['Maaf, ini prosedur survei.', 'Lurus. Tepat. Kena.'], skill: ['Merakit bantuan. Sebentar.', 'Kutambah satu variabel.'] },
};

// Setelah bos kalah (`beaten`, lalu jawaban pemain), dan ucapan bos saat pemain yang tumbang (`win`).
const BOSS_END = {
  motor: { beaten: 'Ampun, Bos, ampun! Lewat, lewat. Gratis. Tapi jangan bilang emak gue.', win: 'Nah, kan. Makanya bayar parkir. Pulang sana. Helmnya dipakai.', sueb: 'Gratisnya seumur hidup, kan? Tulis di kertas, Bang. Besok Abang suka lupa.', yono: 'Ya udah. Itu sein kirimu nyala dari tadi, Dik.', tikno: 'Simpen aja uangnya. Beliin pelat nomor.' },
  juragan: { beaten: 'Baik, baik! Pasarnya saya kembalikan. Topinya jangan, ya. Ini dari ibu saya.', win: 'Terima kasih sudah berbelanja. Yang kalah tidak bisa ditukar.', sueb: 'Topinya simpen aja. Tapi gulali yang itu buat aku, ya. Yang pink.', yono: 'Telepon ibunya, Pak. Bilang topinya masih dipakai. Pasti seneng.', tikno: 'Siapa juga yang mau topinya. ...Belinya di mana?' },
  ratu: { beaten: 'Pintu keluarnya di situ, Kakak. Jujur, kakiku pegal. Dari pagi senyum terus.', win: 'Terima kasih sudah mampir! Kekalahan Kakak sudah termasuk pajak.', sueb: 'Duduk dulu, Kak. Aku jagain tokonya. ...Mesin kasirnya nyalainnya gimana?', yono: 'Copot aja sepatunya, Nak. Manekin nggak bakal lapor.', tikno: 'Libur sana. Yang barusan itu senyum beneran. Lebih bagus.' },
  ekskavator: { beaten: 'TUGAS GAGAL. ANEHNYA... SAYA LEGA. ATAP INI PEMANDANGANNYA BAGUS.', win: 'AREA SUDAH RATA. SEMOGA CEPAT SEMBUH. EH. MAKSUDNYA: SELESAI.', sueb: 'Nah, gitu, dong! Sini, kamu jadi kiper. Badanmu udah pas segawang.', yono: 'Duduk sini, Nak. Nggak usah ngapa-ngapain. Itu juga kerjaan, lho.', tikno: 'Bagus, kan? Kalau lagi sebel, aku juga ke sini.' },
  buaya: { beaten: 'Iya, iya, lewat. Sekalian bawa sandal kiri lo. Gue udah capek jagain.', win: 'Nah, sepi lagi. Tenang, lo nggak gue makan. Kebanyakan gerak, alot.', sueb: 'Sandalku! Tiga tahun aku cari! ...Yang kanannya baru kemarin aku buang.', yono: 'Ini bukan punya Bapak, tapi kok pas. Ya udah, rezeki.', tikno: 'Bukan punyaku. ...Yang gambar dinosaurus iya. Sini, cepet.' },
  kapten: { beaten: 'Hahaha! Sudah lama aku tidak dihantam ombak sebesar itu! Jalurnya terbuka, Nak!', win: 'Kandas! Tidak apa-apa, Nak. Aku juga sering. Jangan bilang awakku.', sueb: 'Makasih, Kapten! Foto dulu, dong. Kapten pura-pura kalah. Eh, emang kalah, ya.', yono: 'Sama-sama, Kapten. Talinya jangan lupa dilepas. Itu beneran masih keiket.', tikno: 'Ombak, ya. ...Itu pujian, kan?' },
  kereta: { beaten: 'Perhatian. Kereta... berhenti. Sungguhan berhenti. Ternyata begini rasanya. Enak, ya.', win: 'Perhatian. Penumpang tertinggal. Kereta berikutnya: belum ditemukan. Maaf, ya.', sueb: 'Tidur, Pak. Nanti aku bangunin. Jam berapa? ...Ya udah, nggak usah dibangunin.', yono: 'Pulangnya naik becak aja, Pak. Gantian jadi penumpang.', tikno: 'Tidur aja. Aku jagain pintunya. Lima menit. ...Sepuluh, deh.' },
  inti: { beaten: 'Survei selesai. Koreksi: survei tidak akan pernah selesai.', win: 'Gangguan survei teratasi. Luas kota akhirnya... bertambah lagi. Ya sudah.', sueb: 'Libur sehari aja. Kotanya nggak bakal sadar. Aku nggak bakal lapor.', yono: 'Nggak apa-apa, Nak. Rumah Bapak juga renovasi dari tahun sembilan lima.', tikno: 'Berarti kerjaanmu aman sampai tua. Orang lain nyari kerja aja susah.' },
};
// Saat pemain tumbang: satu orang datang membantu (kalau bukan oleh bos), lalu pemain menjawab.
const FALL_HELP = [
  ['ujang', 'Bos! Masih napas, kan? Naik, aku anter pulang. Bautnya aman, udah aku taruh di jok.'],
  ['radio', 'Kita kehilangan sinyal... eh, ada, kok. Lagi rebahan. Jang, tolong dijemput, ya!'],
  ['tari', 'Tuh, kan. Tadi Ibu bilang apa? Nambah nasi. Sini, pulang. Lauknya udah Ibu pisahin.'],
  ['deni', 'Jatuhnya bagus! Tangannya bener, kakinya bener! Yang salah cuma jatuhnya!'],
];
const FALL_HERO = {
  sueb: ['Aku nggak pingsan. Aku lagi dengerin tanah. Kata tanahnya... pulang aja.', 'Kalau ada yang nanya, bilang musuhnya tujuh. Jangan. Sepuluh.', 'Tinggalin aja aku di sini... eh, kok beneran ditinggal?! Bercanda! WOI!'],
  yono: ['Bapak cuma duduk sebentar. Duduknya aja yang tengkurep.', 'Nggak sakit, kok. Sakitnya baru besok pagi. Umur segini ada jadwalnya.', 'Jangan bilang istri Bapak. Bilangnya kepeleset sabun.'],
  tikno: ['Tadi itu kepeleset. Catat: kepeleset.', 'Jangan difoto. ...Udah? Coba lihat. Yang ini hapus.', 'Aku bisa berdiri sendiri. Bentar. ...Oke, tarik.'],
};

// Catatan ekspedisi: satu terbuka setiap kali INTI dikalahkan, dihitung dari semua run. Setelah habis, AFTER dipakai bergantian.
const CHAPTERS = [
  { title: 'Peta yang Tidak Pernah Selesai', lines: [['inti', 'Peta terbaru kucetak. Sebelum kertasnya keluar, kota sudah nambah satu gang. Printernya kumatikan.'], ['hero', { sueb: 'Namain aja Gang King Sueb. Nggak usah repot, papannya udah aku bikin.', yono: 'Kayak resep istri Bapak, Nak. "Garam secukupnya." Cukupnya segimana, cari sendiri.', tikno: 'Nggak ada yang pakai peta, kok. Semua orang nanya tukang bubur.' }], ['radio', 'Berarti masih ada yang lebih dalem lagi. Catat, warga: ujungnya belum ketemu!']] },
  { title: 'Mantuler Pertama', lines: [['radio', 'Aku nemu kaset lama. Ternyata Mantuler pertama itu tukang bubur. Gerobaknya kejebak di jalan buntu.'], ['tari', 'Dia mantulin bola ke tembok biar ada yang denger. Eh, temboknya kebuka. Buburnya keburu dingin.'], ['hero', { sueb: 'Pantes tiap habis makan bubur aku ngerasa bisa ngapa-ngapain.', yono: 'Bapak kenal orangnya. Buburnya enak. Kembaliannya suka kurang.', tikno: 'Diaduk apa nggak diaduk? ...Nggak, nanya doang.' }]] },
  { title: 'Radio Tanpa Alamat', lines: [['radio', 'Semalam ada siaran nyasar ke frekuensiku. Dari distrik yang nggak ada di daftar mana pun.'], ['radio', 'Penyiarnya bilang, "Halo, masih sama Naya di sini." Padahal aku lagi makan gorengan.'], ['hero', { sueb: 'Jadi Nayanya ada dua? Yang ngutang pulsa ke aku yang mana?', yono: 'Suaranya gimana, Nak? Lebih tua? ...Oh. Ya udah. Nanti kita samperin.', tikno: 'Kalau nyambung lagi, bilangin jangan ke mana-mana. Aku cari.' }]] },
  { title: 'Rekor Lama', lines: [['radio', 'Di gudang studio ada papan rekor lama. Kamu kok ngeliatinnya lama banget?'], ['hero', { sueb: 'Dulu aku cadangannya cadangan. Sekali dikasih main, lima gol. Besoknya satu kampung manggil aku King.', yono: 'Itu nama Bapak. Yang nulis istri Bapak. Dulu dia yang nyatet skornya.', tikno: 'Dulu aku nggak kepilih masuk tim. Katanya kurang tinggi. Jadi aku latihan sendiri di atap.' }], ['hero', { sueb: 'Bolanya masih disimpen Ibu. Dilap tiap minggu. Udah kempes padahal.', yono: 'Bapak nggak ngejar rekornya. Cuma mau nambah satu baris di bawah tulisan dia.', tikno: 'Sekarang ada anak-anak yang ikut latihan di situ. Bolanya dari aku. Jangan bilang-bilang.' }]] },
  { title: 'Kesalahan Pemetaan', lines: [['inti', 'Ada kesalahan. Peta di laciku bertambah luas sendiri. Lacinya sekarang tidak bisa ditutup.'], ['radio', 'Petanya ikut mekar? Bentar, aku cek denah studio. ...Lho, kok kamar mandinya jadi dua?'], ['hero', { sueb: 'Kamar mandi dua itu rezeki, Nay. Diem-diem aja.', yono: 'Biarin, Nak. Anak Bapak juga gitu. Ditinggal sebentar, tau-tau celananya cingkrang.', tikno: 'Kalau petanya nambah sendiri, berarti ada yang gambar. Siapa?' }]] },
];
const AFTER = [
  [['inti', 'Aku memasang tiga pembatas jalan di lapisan berikutnya. Itu alat ukur. Bukan hadiah.'], ['hero', { sueb: 'Kok ada pitanya?', yono: 'Makasih, ya. Pitanya rapi.', tikno: 'Pitanya miring. ...Makasih.' }]],
  [['radio', 'Pendengar pada nebak isi lapisan berikutnya. Jawaban terbanyak: gang lagi.'], ['inti', 'Peluangnya 94 persen. Sisanya: gang, tapi lebih sempit.']],
  [['inti', 'Mulai sekarang, kolom "luas kota" kuisi pakai pensil saja.'], ['hero', { sueb: 'Nah, gitu! Aku juga ngisi bon warung pakai pensil.', yono: 'Bagus, Nak. Penghapusnya beli yang gede sekalian.', tikno: 'Kemajuan. Tinggal belajar bilang "kira-kira".' }]],
];

const DEATH = {
  sueb: 'King Sueb pingsan. Kata Ujang, posenya udah disiapin sebelum jatuh.',
  yono: 'Pak Yono dianter Ujang ke bangku warung. Katanya bukan kalah, cuma pindah tempat duduk.',
  tikno: 'Tikno dianter Ujang lewat jalan belakang. Dia yang minta, biar nggak ada yang lihat.',
};

if (typeof module !== 'undefined') module.exports = { NAMES, ROLES, HERO_NAMES, PROLOGUE, INTRO, HUB, TRAVEL, GREET, REACT, RADIO, FOE_INTRO, BOSS_TALK, BOSS_BARK, BOSS_END, FALL_HELP, FALL_HERO, CHAPTERS, AFTER, DEATH };
