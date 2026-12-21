# MANTULERS — The Endless City

> Kota tanpa ujung. Pantulan tanpa batas.

Status: desain naratif revisi, menggantikan konsep Malam Panjang. P0 di bagian 15 sudah diterapkan; P1 dan P2 belum. Pemicu cerita di kode dijelaskan di `WALKTHROUGH.md`.

## 1. Identitas game

- Genre: infinite dungeon ricochet roguelike, dengan struktur ruangan seperti Archero.
- Dunia: kota Indonesia surealis, retrofuturistik, pixel art 16-bit.
- Nada: komedi absurd, petualangan, misteri ringan, hangat.
- Fantasi pemain: menjadi legenda jalanan dengan bola, kreativitas, dan pantulan.
- Fokus: combat dan build 65%, eksplorasi 20%, karakter dan humor 10%, lore 5% (pedoman desain, bukan metrik wajib).

## 2. Premise

Dua puluh tahun lalu, Kota Mantara mengalami fenomena yang disebut Pemekaran Besar. Dalam semalam, gang baru muncul di antara rumah, gedung mendapat lantai yang tidak ada dalam denah, dan jalan buntu membuka akses ke distrik asing.

Kota tidak pernah berhenti tumbuh. Pemerintah menyerah memetakannya. Wilayah baru dihuni robot liar, benda aneh, geng jalanan, dan penguasa yang mengangkat dirinya sendiri.

Warga justru menemukan peluang: profesi Mantuler, penjelajah yang menggunakan bola khusus untuk membuka jalur, menaklukkan arena, dan membawa pulang barang berharga. Profesi ini berkembang menjadi Liga Mantul Liar, kompetisi ekspedisi yang mengukur rekor kedalaman, bukan turnamen dengan akhir tetap.

King Sueb ingin menjadi legenda. Pak Yono ingin memecahkan rekor lamanya. Tikno ingin membuktikan bahwa dirinya yang terbaik. Tidak ada yang pernah menemukan ujung Mantara.

## 3. Aturan dunia

- Pemekaran mengubah susunan jalan dan menciptakan lapisan distrik baru. Distrik yang mirip dapat ditemukan kembali, tetapi bukan tempat yang sama persis.
- Bola Mantuler menyerap energi anomali dari permukaan kota. Pantulan mengakumulasi panas dan memperkuat benturan. Lintasan tetap mengikuti fisika yang dapat diprediksi.
- Musuh manusia menyerah atau pingsan; mesin mati daya. Tidak ada kematian eksplisit.
- Warung Bu Tari berada di wilayah stabil dan menjadi titik pulang ekspedisi.
- Ujang dan jaringan kurir mengenal jalur evakuasi. Saat pemain tumbang, ia membawa pemain pulang bersama baut yang berhasil diselamatkan.
- Asal Pemekaran tetap misterius. Tidak ada dalang tunggal yang harus dikalahkan untuk mengakhiri fenomena.
- INTI adalah penguasa Kawasan Pabrik, bukan antagonis final dunia. Ia berusaha menghitung luas kota yang selalu bertambah.

## 4. Pilar naratif

1. Gameplay dahulu: cerita singkat, opsional, tidak menghentikan ritme run.
2. Dunia modular: setiap distrik memiliki konflik lokal yang dapat dinikmati secara mandiri.
3. Progres tanpa akhir: kemenangan berarti rekor dan wilayah baru, bukan menyelesaikan dunia.
4. Humor dari situasi dan karakter, bukan merendahkan warga.
5. Misteri memberi rasa penasaran tanpa menjanjikan ending wajib.

## 5. Hubungan gameplay dan lore

| Mekanik | Alasan naratif |
|---|---|
| Ruangan prosedural | Jalur hasil Pemekaran berubah setiap ekspedisi. |
| Panas +15% per pantulan | Bola menyerap energi anomali. |
| Jatah pantulan | Kapasitas bola mempertahankan energi terbatas. |
| Garis bidik | Teknik membidik Mantuler; fisika tetap konsisten. |
| Kartu bekal | Teknik dan pengetahuan jalanan. |
| Barang unik | Temuan ekspedisi yang memperkuat build. |
| Block saat bola kembali | Teknik menerima kembali bola. |
| Baut | Komponen yang dipakai untuk peningkatan permanen. |
| Bos | Penguasa lokal yang menghalangi jalur. |
| Putaran | Memasuki lapisan kota yang lebih dalam. |
| Aturan tambahan | Kondisi ekspedisi yang semakin berat. |
| Tumbang | Evakuasi ke markas; ekspedisi berikutnya dimulai dari zona awal. |

Tidak ada perubahan angka combat, fisika, ekonomi, atau balancing dalam revisi naratif ini.

## 6. Pemain

| Nama | Identitas dan motivasi | Bola dan gaya bicara |
|---|---|---|
| King Sueb | Jagoan tarkam berbaju bola nomor 10. "King" cuma julukan dari warga karena ia jago. Ingin menjadi legenda yang dibanggakan kampungnya. | Sepak: dorong dan benturan. Pede duluan, ciut belakangan. Banyak ngobrol. |
| Pak Yono | Legenda tenis senior yang ingin memecahkan rekor ekspedisinya sendiri. | Tenis: reli dan kritis. Kalem, datar, suka cerita hidupnya yang nggak nyambung tapi kena. |
| Tikno | Bintang basket muda, berbaju basket nomor 23 dan ikat kepala. Ingin menjadi Mantuler nomor satu. | Basket: bakar dan penjalaran. Singkat dan gengsian. Kalimat keduanya sering membocorkan yang sebenarnya. |

Contoh dialog:

- King Sueb: “Aku nggak nyasar, Bu. Aku menjelajah. Bedanya di percaya diri.”
- Pak Yono: “Katanya jalan ini buntu. Empat puluh tahun main tenis, Bapak belum pernah ketemu tembok yang nggak bisa diajak main.”
- Tikno: “Om, senyumnya jangan gitu. Serem.”

Perkembangan karakter disampaikan lewat dialog rekor dan pertemuan berulang, bukan arc wajib yang mengakhiri petualangan.

## 7. Delapan distrik awal

Pertahankan urutan, jumlah ruangan, bos, aset dan musik yang ada di `PLACES`. Total satu putaran tetap 56 ruangan.

| Distrik | Bos | Konflik lokal | Dialog bos sebelum bertarung |
|---|---|---|---|
| Gang Sempit | Ketua Geng Motor | Menguasai jalan pintas dan menarik uang lewat. | “Gang gue, aturan gue. Mau lewat? Bayar dulu!” |
| Pasar Malam | Juragan Kota | Mengklaim seluruh lapak sebagai miliknya. | “Semua yang ada di pasar ini punya saya. Termasuk jalan keluarnya.” |
| Mal Kosong | Ratu Diskon | Robot promosi menolak membiarkan pengunjung pulang tanpa belanja. | “Selamat datang, Kakak! Promo keluar mal belum tersedia.” |
| Atap Kota | Mecha Keruk | Mengubah lapangan menjadi proyek konstruksi tanpa akhir. | “AREA BERMAIN TIDAK TERDAFTAR. MULAI PENERTIBAN.” |
| Kolong Kota | Buaya Kolong | Menjaga tumpukan barang hilang dan tempat tidurnya. | “Aduh, siapa lagi? Gue baru merem.” |
| Pelabuhan Lama | Kapten Kontainer | Menguasai jalur kargo menuju wilayah baru. | “Tak ada kapal lewat tanpa izin Kapten!” |
| Stasiun Terakhir | Kereta Terakhir | Rute berubah lebih cepat daripada jadwal keberangkatan. | “Perhatian. Tujuan berikutnya belum ditemukan.” |
| Kawasan Pabrik | INTI | Mesin pemetaan menganggap penjelajah sebagai gangguan survei. | “Luas kota bertambah lagi. Mohon jangan menambah variabel.” |

Setelah kalah, bos membuka akses lokal. Mereka dapat muncul kembali sebagai penguasa wilayah serupa pada lapisan berikutnya, bukan hasil reset waktu.

Contoh dialog kalah: INTI: “Survei selesai. Koreksi: survei tidak akan pernah selesai.”

## 8. Warga dan markas

| Warga | Peran | Gaya bicara |
|---|---|---|
| Naya | Penyiar radio, rumor distrik dan laporan rekor. | Santai, suka nyeletuk. |
| Bu Tari | Pemilik warung, makanan dan markas. | Keibuan, selalu menyuruh makan. |
| Ujang | Kurir, paket dan evakuasi. | Buru-buru, memanggil Bos. |
| Bu Broto | Penyewaan kemah, istirahat dan latihan. | Cerewet tetapi baik. |
| Ses Gina | Penjual kartu teknik. | Gaul, memanggil say. |
| Coach Deni | Pelatih jurus dan tutorial. | Penuh semangat. |
| Om Bram | Peminjam barang unik dengan biaya HP maksimum. | Manis dan licin. |

Pertahankan layanan dan biaya yang ada. Warung adalah pusat komunitas Mantuler, bukan basis militer. Papan rekor, album, trofi dan peta ekspedisi merupakan opsi pengembangan, bukan kebutuhan revisi awal.

## 9. Prolog (empat panel, delapan kalimat)

### Panel 1 — Pemekaran
- Naya: “Dua puluh tahun lalu, Kota Mantara mendadak mekar. Semalam doang.”
- Naya: “Gang nambah, gedung numbuh lantai, jalan buntu malah tembus. Besoknya satu kota telat masuk kerja.”

### Panel 2 — Kota liar
- Naya: “Pemerintah nyerah bikin peta. Warga? Langsung buka warung di jalan yang baru.”
- Naya: “Dari situ lahir para Mantuler. Penjelajah kota, modalnya cuma bola sama nekat.”

### Panel 3 — Liga Mantul Liar
- Coach Deni: “Gampang! Pantulin bolanya, kumpulin bekal, beresin arenanya! Napas jangan lupa!”
- Naya: “Yang jalannya paling jauh jadi legenda. Yang nyasar paling jauh... ya, sama aja, sih.”

### Panel 4 — Warung
- Bu Tari: “Makan dulu. Tumbang karena dihajar itu keren. Tumbang karena belum sarapan itu malu-maluin.”
- Naya: “Nah, Mantuler baru! Kira-kira kamu kuat sampai mana?”

Lanjutkan ke pemilihan pemain dan tutorial yang sudah ada. Prolog dapat dilewati dan diputar ulang.

## 10. Progres ekspedisi dan infinite mode

- Putaran pertama: delapan distrik yang dikenal, berakhir dengan INTI di ruangan 56.
- Setelah INTI kalah, pemain memasuki lapisan kota berikutnya tanpa mengulang waktu atau mereset build.
- Putaran berikutnya menggunakan distrik dan aset yang sama dengan susunan ruangan serta tingkat kesulitan yang berubah.
- Kemenangan INTI berikutnya merupakan pencapaian ekspedisi, bukan penyelesaian cerita utama.
- Saat tumbang, pemain kembali ke warung, mempertahankan progres permanen sesuai aturan yang sudah ada.

Pertahankan aturan tambahan yang menumpuk: putaran 2 Jalanan Ramai, 3 Preman Berkeliaran, 4 Lampu Hemat, 5 Lembur. Sebutan “aturan malam” dapat diganti menjadi “kondisi ekspedisi” pada UI tanpa mengganti logika internal.

Contoh transisi setelah ruangan 56:

- INTI: “Pemetaan lapisan ini selesai. Lapisan berikutnya terdeteksi. ...Padahal aku baru mau istirahat.”
- Naya: “Satu lapisan beres! Eh, di belakang pabrik ada jalan lagi. Siapa yang naruh, coba?”
- King Sueb: “Masih ada lagi? Bagus! Kakiku udah mati rasa, jadi nggak kerasa capek!”

## 11. Catatan ekspedisi (pengganti lima bab wajib)

Gunakan penghitung kemenangan INTI yang sudah ada untuk membuka catatan opsional. Tidak ada ending wajib dan tidak ada penguncian gameplay karena lore.

| Kemenangan kumulatif | Catatan |
|---|---|
| 1 | Peta yang Tidak Pernah Selesai — konfirmasi bahwa kota memiliki lapisan lebih dalam. |
| 2 | Mantuler Pertama — asal profesi penjelajah. |
| 3 | Radio Tanpa Alamat — Naya menemukan siaran dari distrik tak dikenal. |
| 4 | Rekor Lama — cerita pribadi karakter yang sedang dimainkan. |
| 5 | Kesalahan Pemetaan — INTI menemukan peta yang bertambah luas sendiri. |
| 6+ | Rekor dan celetukan berulang; lore baru dapat ditambahkan secara modular. |

Contoh catatan pertama: “Peta terbaru kucetak. Sebelum kertasnya keluar, kota sudah nambah satu gang. Printernya kumatikan.”

## 12. Kejadian kecil dan berantai

Pertahankan 16 event yang ada, revisi teks yang masih merujuk pada time loop. Event baru bersifat opsional dan menggunakan `EVENTS` serta `when`.

| Event usulan | Pilihan | Kelanjutan |
|---|---|---|
| Paket Salah Gang | Bantu Ujang atau lewat. | Paket ditemukan lagi di distrik lain. |
| Kucing Pemandu | Elus atau abaikan. | Kucing dapat kembali membawa kartu, sesuai event yang sudah ada. |
| Peta Abal-abal | Percaya pedagang atau menolak. | Bertemu pedagang lagi dengan alasan baru. |
| Tantangan Tarkam | Terima tantangan atau lewat. | Rival mengakui rekor pemain pada pertemuan berikutnya. |

Efek hadiah baru harus melalui balancing terpisah. Jangan menambah quest engine hanya untuk event ini.

## 13. Penyampaian cerita

| Pemicu | Isi | Panjang target |
|---|---|---|
| Main pertama | Prolog manga 16-bit | 8 kalimat |
| Berangkat dari warung | Sapaan atau komentar rekor | 2 kalimat |
| Keluar distrik | Perjalanan menuju lokasi berikutnya | 2–3 kalimat |
| Awal distrik pada putaran lanjut | Siaran Naya | 1 kalimat |
| Bertemu warga | Sapaan dan layanan | 1 kalimat |
| Memilih layanan | Tanggapan warga dan pemain | 2 kalimat |
| Sebelum bos | Tantangan bos dan jawaban pemain | 2 kalimat |
| Saat bertarung | BOSS_BARK kontekstual | 1 kalimat |
| Bos kalah | Reaksi bos dan pemain | 2 kalimat |
| INTI kalah | Transisi lapisan dan catatan jika baru | Maksimal 3 kalimat per adegan |
| Tumbang | Evakuasi, komentar, rekor | 3 kalimat |

Gunakan bahasa percakapan Indonesia. Maksimal 135 karakter per kalimat dialog. Semua cutscene dapat dilewati. Hindari mengulang prolog setiap run. Teks aturan tetap lugas.

## 14. Ekspansi dunia

Distrik tambahan dapat ditempatkan pada lapisan lebih dalam atau rotasi wilayah tanpa mengubah premise: Kampung Tenggelam, Taman Hiburan Liar, Kantor Abadi, Gunung Rongsok, Pecinan Neon, Terminal Nol.

Karakter baru dapat berasal dari olahraga lain, tetapi setiap bola harus memiliki identitas mekanik yang berbeda. Liga dapat mendukung kontrak, tantangan dan rekor lokal; leaderboard daring bukan syarat dan tidak termasuk scope offline saat ini.

## 15. Rencana implementasi

### P0 — Revisi naratif minimum

- `src/story.js`: revisi prolog, `TRAVEL`, `RADIO`, `GREET`, `BOSS_TALK`, `BOSS_BARK`, `BOSS_END`, dialog tumbang, dan catatan kemenangan.
- `src/sim.js`: audit teks `EVENTS`, nama kondisi ekspedisi dan referensi time loop; pertahankan seluruh angka dan aturan.
- `src/game.js`: ubah label bab menjadi catatan ekspedisi dan narasi transisi putaran. Gunakan penghitung progres yang sudah ada jika kompatibel.
- `src/manga.js` dan `src/scenes.js`: gunakan panel dan aset lama sebisa mungkin; ubah storyboard prolog bila diperlukan.
- `README.md`: perbarui premise dan penjelasan putaran/catatan.
- `WALKTHROUGH.md`: dokumentasikan pemicu catatan dan transisi setelah implementasi diverifikasi.

### P1 — Pengayaan opsional

Dialog rekor, variasi sapaan markas, event berantai tambahan, papan rekor lokal dan koleksi trofi.

### P2 — Ekspansi

Distrik, bos, karakter, kartu, barang unik, dan kondisi ekspedisi baru. Jangan mengubah siklus 56 ruangan sebelum desain pacing dan balancing disetujui.

### Batasan teknis

HTML, CSS, JavaScript polos; tanpa dependency, server atau internet. Pertahankan penyimpanan lokal, musik, seni prosedural, sistem preview deterministik, dan seluruh mekanik combat. Jika struktur save berubah, audit versi dan migrasi; jangan menghapus progres pengguna tanpa keputusan eksplisit.

### Kriteria penerimaan

- `node test.js` lulus; semua karakter, distrik, bos dan dialog tetap tervalidasi.
- `node test.js --balance 50` digunakan untuk membandingkan baseline dan revisi bila ada perubahan sim; jangan mengklaim balancing sama tanpa verifikasi.
- Prolog, tutorial, skip, dialog bos, transisi ruangan 56 ke 57, kekalahan, reload dan catatan diuji di browser.
- Tidak ada ending yang menghentikan run atau mewajibkan kemenangan tertentu untuk melanjutkan.
- Tidak ada referensi naratif aktif terhadap pukul 23.59, reset waktu atau INTI sebagai musuh final.
- Tidak ada perubahan gameplay yang tidak disetujui.

## 16. Deskripsi game

Mantara adalah kota yang tidak pernah berhenti tumbuh. Gang baru muncul, distrik misterius terbentuk, dan penguasa-penguasa aneh menghalangi jalan.

Jadilah Mantuler, penjelajah jalanan yang menggunakan kekuatan pantulan untuk menaklukkan arena. Kumpulkan kartu, temukan barang langka, ciptakan kombinasi serangan absurd, dan kalahkan penguasa distrik.

Seberapa jauh kamu bisa pergi sebelum kota menelanmu?

**Kota tanpa ujung. Pantulan tanpa batas.**
