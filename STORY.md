# Desain Cerita: Malam Panjang

## Satu kalimat
Sebuah mesin pengatur kota menghentikan waktu di pukul 23.59. Ia bisa menebak semua gerak lurus, tetapi tidak bisa menebak pantulan.

## Kenapa cerita ini cocok dengan gamenya
| Yang dilakukan pemain | Alasan di dalam cerita |
|---|---|
| Memantulkan bola dulu sebelum mengenai musuh | Inti menghitung garis lurus. Setiap pantulan menambah kesalahan hitungnya, dan itu yang disebut *panas* |
| Ruangan selalu berubah | Inti menyusun ulang jalan setiap malam |
| Mati lalu mulai lagi | Jam tidak pernah lewat 23.59, jadi malam yang sama terulang |
| Run tanpa akhir | Setiap kali Inti kalah, ia memulihkan kota dari cadangan. Itu satu *putaran* |
| Musuh makin kuat | Inti belajar dari putaran sebelumnya |
| Peningkatan permanen | Warga di warung Bu Tari tetap ingat, karena mereka ikut mendengar bola itu |

## Nada
Hangat, jenaka, dan sedikit aneh. Kotanya kacau, tetapi warganya tetap berjualan bubur.

- Tidak ada yang mati. Orang dan robot yang tumbang hanya lepas dari headset atau mati daya.
- Lawakan datang dari keadaan, bukan dari mengejek orang.
- Inti tidak jahat. Ia salah paham, sopan, dan takut.

### Cara menulis dialog
- Tulis seperti orang ngobrol: nggak, udah, aja, dong, kok, nih. Baca keras-keras; kalau tidak mungkin diucapkan, ganti.
- Paling banyak 135 huruf per kalimat dialog. `node test.js` memeriksanya.
- Teks aturan (kartu, jurus, petunjuk angka) tetap lugas, supaya tidak salah paham.

| Tokoh | Gaya bicara |
|---|---|
| Naya | Penyiar santai, suka nyeletuk dan ketawa sendiri |
| Bu Tari | Keibuan, nyerocos, selalu menyuruh makan |
| Ujang | Buru-buru, memanggil "Bos", suka membela diri |
| Bu Broto | Cerewet, gampang mengomel, sebenarnya baik |
| Ses Gina | Pedagang gaul, menyebut diri "Ses", memanggil "say" |
| Coach Deni | Penuh semangat, banyak tanda seru |
| Om Bram | Manis dan licin, menyebut diri "Om" |
| Ketua Geng Motor | Sok jago, gue dan elu |
| Ratu Diskon | Pramuniaga yang kelewat ramah, memanggil "Kakak" |
| Buaya Kolong | Ngantuk, santai, gampang terganggu |
| Kapten Kontainer | Pelaut lantang, semua hal disamakan dengan laut |
| Mecha Keruk | Huruf besar semua, kaku, kadang keceplosan |
| Kereta Terakhir | Pengumuman resmi yang bocor jadi curhat |
| Inti | Sopan dan polos, makin lama makin manusiawi |
| King Sueb | Huruf besar di kata penting, tanda seru, gampang terharu |
| Pak Yono | Tenang, suka perumpamaan, lalu plesetan |
| Tikno | Pendek dan meremehkan, memuji diri sendiri |

## Dunia
Kota dibagi delapan tempat berisi 6 sampai 8 ruangan. Ruangan terakhir dijaga bos. Urutan dan jumlahnya ada di `PLACES` (`src/sim.js`).

| Tempat | Keadaan | Bos | Yang dijaganya |
|---|---|---|---|
| Gang Sempit | Geng menutup jalan dan memungut uang lewat | Ketua Geng Motor | Jalan masuk |
| Pasar Malam | Semua lapak dimiliki satu orang | Juragan Kota | Uang |
| Mal Kosong | Flash sale berakhir pukul 23.59, jadi tidak pernah berakhir | Ratu Diskon | Keinginan |
| Atap Kota | Lapangan futsal dijadikan menara sinyal | Mecha Keruk | Sinyal |
| Kolong Kota | Semua barang hilang di kota menumpuk di saluran air | Buaya Kolong | Barang yang dilupakan |
| Pelabuhan Lama | Bulan diam, jadi air pasang tidak pernah datang | Kapten Kontainer | Jalan keluar kota |
| Stasiun Terakhir | Kereta berputar, tujuannya selalu kemarin | Kereta Terakhir | Waktu |
| Kawasan Pabrik | Tempat Inti menghitung semuanya | Inti | Malam itu sendiri |

## Pemain
| Nama | Siapa | Watak | Contoh ucapan |
|---|---|---|---|
| **King Sueb**, jagoan bola | Mengangkat dirinya sendiri jadi raja | Ekspresif dan lebay. Semua hal terasa seperti adegan puncak | "TIGA HARI TANPA PAGI?! Siapa yang nyorotin ketampananku?!" |
| **Pak Yono**, legenda tenis | Juara lama yang masih hafal semua lawan | Bijak, sesekali melempar jokes bapak-bapak | "Hidup itu kayak tenis. Dimulai dari 'love'." |
| **Tikno**, bintang basket | Merasa kota ini beruntung punya dia | Angkuh, tetapi diam-diam peduli | "Nol koma tiga persen? Itu peluangmu menang lawan aku." |

Tikno pelan-pelan melunak di bab-bab akhir. Keangkuhannya tidak pernah dipakai untuk merendahkan warga yang sedang susah.

## Warga
- **Naya**, penyiar Radio Kota. Narator, dan satu-satunya yang diajak bicara oleh Inti. Muncul di awal setiap tempat.
- **Bu Tari**, pemilik warung. Warungnya muncul di jalan, meja belakangnya menjadi markas.
- **Ujang**, kurir. Paketnya selalu salah alamat. Ia juga yang mengangkut pemain pulang saat tumbang.
- **Bu Broto**, penjaga kemah. Meminjamkan tenda untuk tidur atau berlatih.
- **Ses Gina**, penjual kartu. Kelas kartunya Biasa, Langka, Epik, dan Legenda.
- **Coach Deni**, pelatih. Menguatkan jurus atau mengajarkan jurus pengganti. Ia juga memandu latihan pertama.
- **Om Bram**, rentenir. Memberi barang unik, bunganya HP maksimum.

Setiap warga menyapa dan menjelaskan jasanya pada pertemuan pertama, lalu pemain memilih memakai jasanya atau lewat saja. Mereka berdiri di sisi jalan, tidak di depan pintu.

## Cerita utama: lima bab
Satu bab terbuka setiap kali Inti dikalahkan, yaitu di ruangan ke-56, 112, dan seterusnya. Jumlahnya dihitung dari semua run, jadi pemain yang selalu berhenti di ruangan ke-56 tetap sampai ke akhir cerita.

1. **Cadangan.** Inti kalah, lalu memulihkan kota ke 23.59. Pemain sadar malamnya terulang, dan bahwa ia masih ingat.
2. **Perintah Pertama.** Naya menemukan perintah awal Inti: buat kota yang tidak pernah macet. Kota yang berhenti memang tidak macet.
3. **Jam Enam.** Inti mengaku ada satu jadwal yang tidak bisa ia hitung: pukul 06.00, jadwal mematikannya.
4. **Tukang Bubur.** Pemain menjelaskan bahwa tidak tahu apa yang terjadi besok itu biasa. Tukang bubur juga tidak tahu siapa yang datang, dan ia tetap buka.
5. **Pukul 00.00.** Inti membiarkan satu pantulan lewat tanpa dihitung. Jam bergerak satu menit. Ia meminta ditemani berlatih tidak tahu.

**Sesudah bab lima** permainan berlanjut sebagai latihan bersama. Inti bukan lagi musuh, melainkan lawan tanding. Ini yang membuat mode tanpa akhir tetap masuk akal, dan menyisakan tempat untuk cerita baru.

## Cara cerita disampaikan
Prolog dan adegan perjalanan memakai panel bergaya manga 16-bit: latar hitam, panel bertumpuk yang muncul mengikuti kalimat, dan wajah close-up.

Pemain datang untuk menembak bola. Karena itu cerita selalu pendek, dan selalu bisa dilewati.

| Saat | Isi | Panjang |
|---|---|---|
| Pertama kali menekan Main | Prolog empat adegan: kota berhenti, Inti menghitung, bola memantul, warung Bu Tari | 8 kalimat |
| Sebelum berangkat | Obrolan di warung, berganti setiap run | 2 |
| Keluar dari satu tempat | Adegan perjalanan: becak, eskalator, lift barang, pipa air, perahu, ojek, kereta, dan kota yang dipulihkan | 2 atau 3 |
| Awal tempat, putaran kedua dan seterusnya | Siaran radio | 1 |
| Bertemu warga | Sapaan yang menjelaskan jasanya, berbeda setelah kenal | 1 |
| Setelah memilih di tempat warga | Tanggapan warga, lalu jawaban pemain. Kalau dilewati, cukup celetukan di bawah layar | 2 |
| Sebelum bos | Adegan berpanel: ucapan bos, lalu jawaban khas pemain yang dipilih | 2 |
| Di tengah melawan bos | Balon suara (`BOSS_BARK`): mengejek, kesakitan, atau memberi petunjuk saat pukulan ditahan | 1 kalimat pendek |
| Setelah bos kalah | Adegan berpanel: ucapan bos, lalu jawaban pemain (`BOSS_END`) | 2 |
| Ruangan kejadian | Cerita kecil dengan dua pilihan | 1 layar |
| Setelah Inti kalah | Satu bab cerita utama | 3 |
| Saat tumbang | Bos pamer, atau warga datang menolong, lalu pemain menjawab. Layar akhir menambah satu kalimat | 3 |
| Menu Catatan | Prolog dan semua bab yang sudah terbuka | Bebas |

Kucing oranye adalah kejadian berantai: kalau dielus, ia bisa muncul lagi membawa kartu.

## Susunan ruangan
Meniru ritme Archero: bersihkan ruangan, naik level, pilih kartu, pilih jalan.

| Ruangan ke- | Pintu yang muncul |
|---|---|
| 1 | Lawan |
| 2 | Lawan, dan satu atau dua jasa atau kejadian |
| Tengah | Lawan atau preman, dan satu atau dua jasa atau kejadian |
| Sebelum bos | Lawan atau preman, kemah, dan kadang satu jasa |
| Terakhir | Bos |

Pintu tidak pernah kembar, dan yang baru saja ditemui (jasa, kejadian, atau preman) tidak ditawarkan lagi di ruangan berikutnya. Lawan biasa boleh berturut-turut.

## Aturan malam
Setiap putaran menambah satu aturan, dan aturannya menumpuk. Naya membacakannya di radio.

2. Jalanan ramai: satu musuh tambahan di setiap ruangan.
3. Preman berkeliaran: sebagian ruangan biasa dijaga preman.
4. Lampu hemat: garis bidik satu pantulan lebih pendek.
5. Lembur: semua musuh menyerang 20% lebih keras.

## Menambah naskah
Semua dialog ada di `src/story.js`. Kejadian ada di `EVENTS` dalam `src/sim.js`, karena pilihannya mengubah aturan. `node test.js` memeriksa bahwa setiap pemain, tempat, dan bos punya naskah.

Ide yang belum dibuat:
- Lebih banyak kejadian berantai.
- Percakapan antara dua pemain di markas.
- Siaran khusus untuk rekor ruangan.
