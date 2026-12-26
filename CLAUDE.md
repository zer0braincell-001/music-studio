# Music Studio: catatan untuk sesi berikutnya

Aplikasi web yang mengubah permainan piano jadi animasi dengan tangan, partitur, dan video untuk Reels. Situs: https://music-studio-beta-five.vercel.app. Push ke `main` langsung tayang lewat Vercel (project `music-studio`, paket Hobby).

## Sudah jadi (piano)
Rekaman ke animasi dan partitur, main live lewat MIDI, partitur/MIDI/MusicXML ke animasi, duet empat tangan, ekspor MP4 landscape dan portrait, library pribadi dengan login Google. Empat gaya: manusia atau tengkorak, sinematik atau cat air.

## Peta kode (`public/`)
- `engine.js`: adegan three.js, dua gaya render (`cine`, `water`), material, bangun geometri tangan (`handGeo`), not jatuh.
- `motion.js`: penjarian (pemrograman dinamis), `Reach` (pergelangan yang bisa menjangkau tuts), putaran lengan (`turning`), lengkung loncatan (`arcs`), IK jari (`Hand.pose`).
- `napas.js`: tempo yang bernapas untuk lagu piano yang temponya rata (tombol "Tempo bernapas"). `napas()` memberi `maju` (detik di partitur ke detik dimainkan) dan `balik`; pakai `main(cur)`/`asli(cur)` di `app.js` setiap kali memakai waktu dari `cur.raw`. Rekaman dan MIDI permainan asli tidak disentuh.
- `musescore.js`: baca `.mscz`/`.mscx` (MuseScore 3 dan 4) dengan mengubahnya ke MusicXML, lalu lewat `readXml`. Dimuat hanya saat dibutuhkan. Di library tersimpan sebagai MusicXML.
- `score.js`: baca MIDI dan MusicXML, bagi tangan dan pemain, dinamika, pedal. `skor.js`: tulis partitur dan MIDI.
- `dengar.js`, `dengar/`: model Transkun di browser, khusus piano. `live.js`: Web MIDI. `kamera.js`: jalur kamera.
- `app.js`, `pustaka.js`: tampilan. `api/`, `server/`: login dan library.

Tampilan (dipilih pengguna dari enam mockup): dua mode, semua di `tema.css`. Terang = buku sketsa cat air. Gelap = alat musiknya sendiri: pernis dan beludru untuk biola, lak hitam untuk piano. `<html data-mode data-alat data-gaya data-sudut data-tab>` diatur `tema()` di `app.js`. Bawaannya `auto`: gaya cat air membuka terang, sinematik membuka gelap; tombol bulan/matahari menguncinya. Ganti mode lewat `ubah()` di `app.js` (permintaan pengguna: jangan patah): terang menyebar dari tombolnya, gelap menariknya kembali ke situ; gambar dan huruf mode satunya diambil lebih dulu (`bahanTema`). Kuning berarti sedang aktif, di dua mode. Gambar latar di `tema/`. Tata letak menyempit di 1240, 900, dan 620 px.

Logo (dipilih pengguna dari empat): lima balok seperti jari tangan, yang kuning sedang menekan. Bentuknya ditulis sekali di `<symbol id="logo">` di `index.html`, empat baloknya ikut `currentColor`. Setelah mengubahnya jalankan `node alat/logo.mjs` untuk membuat ulang `ikon.svg` (tab browser) dan `ikon-180.png` (layar utama iPhone). Di layar sempit hanya lambangnya yang tampil.

Kode sengaja padat, tanpa langkah build untuk situsnya. Teks antarmuka bahasa Indonesia sehari-hari.

## Cara mengecek
- `npm test`: aturan akses library, duet, penjarian, biola, gitar. Harus lolos sebelum push.
- `node alat/ukur.mjs lagu.mid`: angka penjarian dan ketepatan jari.
- `node alat/piano-gerak.mjs lagu.mid`: gerak pergelangan dan ruas jari piano, dengan ukuran yang sama seperti studi rekaman gerak pianis.
- `node alat/kamera-piano.mjs lagu.mid`: seberapa sering tangan keluar layar di tiap sudut kamera piano. Harus 0%.
- `python3 alat/bidik.py lagu.mid 10 0.1 8 human_cine hasil.jpg`: lihat gerakannya per gambar. Angka bagus belum tentu enak dilihat, jadi selalu lihat gambarnya.

## Pelajaran
- Penjarian harus otomatis. Pengguna tidak mau mengatur jari satu per satu.
- Ukur dulu keluhan dengan lagu sulit sungguhan, baru perbaiki. Hampir semua keluhan "aneh" ternyata punya sebab yang bisa dihitung.
- Tangan terlihat hidup karena pergelangan, putaran lengan, dan jari yang lepas lebih awal, bukan karena teksturnya.
- Pergelangan piano dulu diam (0,2 derajat per delapan not; pianis asli 12,6: Goebl & Palmer 2013, doi 10.1371/journal.pone.0050901). Sekarang `wrists` di `motion.js` membuat satu gelombang per frase (turun di not pertama, naik di akhir), ditambah gerak kecil per not dan geser samping (`leading`). Buku jari tidak ikut bergeser, jadi ketepatan tuts tetap. Ujung jari (DIP) masih bergerak lebih sedikit dari pianis asli.
- Ukur bentuk dasarnya juga, bukan hanya rentang geraknya. Pergelangan sudah benar tapi pengguna langsung melihat jarinya salah: telapak terlalu rendah (buku jari 25 mm di atas tuts), jadi ruas pertama menukik ke atas 21 derajat dan jari merayap seperti laba-laba. Acuannya "memegang bola" (foto benar dan salah: Yamaha, "Teaching Tips for Playing Even Scales"). Sekarang `LENGKUNG` menaikkan telapak ke sekitar 50 mm: buku jari menekuk 24-28, tengah 35, ujung 15 derajat. Akor lebar (oktaf) sengaja lebih datar. `Reach(hand,0)` memilih nomor jari dengan tinggi lama, jadi penjarian tidak berubah. Lihat selalu dari samping: `alat/samping.py`.
- Muka depan tuts putih harus kelihatan sekitar 2,4 cm sebelum masuk ke balik papan kayu (permintaan pengguna: tuts jangan nanggung), dan papannya turun sampai menembus lantai supaya piano tidak melayang. Setelah mengubah bentuk tangan atau tuts, perbarui empat gambar di `look/`.
- "Terlalu lambat di beberapa titik, tapi kalau dicepatkan ada yang kecepatan" berarti tempo antarbagian salah, bukan tempo keseluruhan. Ballade No. 1: file Mutopia memakai tempo tebakan (birama 138: 140, pianis sekitar 310). Bandingkan per birama dengan dataset ASAP (17 pianis): selisih khasnya turun dari 45% ke 6%. Tempo tiap bagian ada di `alat/napas/tempo.mjs`. Lagu bawaan lain masih memakai tempo dari filenya.
- Bobot `napas.js` dipelajari dengan `alat/napas/ciri.mjs` lalu `belajar.py` dari ASAP (CC BY-NC-SA, datanya tidak ikut di repo). Pada karya yang disisihkan r sekitar 0,36 per ketukan; pianis dengan pianis lain sekitar 0,78, jadi ini arah yang benar, bukan tiruan pianis.
- Badan piano berhenti 5,5 cm di luar tuts terluar (`PIPI` di `engine.js`), landasan not ikut berhenti di situ. Balok ujung setengah meter pernah dicoba dan langsung terlihat aneh dari samping.
- Piano punya tiga sudut (`KAMERA` di `engine.js`): `atas`, `mata`, `samping`, masing-masing landscape dan portrait. Biola dan piano mengingat sudutnya sendiri (`P.sudut`, `P.kamera`).
- `readXml` dulu membuang istirahat di akhir birama kalau semua suara diam, dan mengabaikan fermata. Uji pembaca partitur dengan file yang sama dalam dua format (OpenScore punya `.mscz` dan `.mxl` berpasangan): bandingkan nada, waktu, dan panjangnya.
- Ekspor MusicXML dari MuseScore membuang tempo yang disembunyikan (ritardando). File `.mscz` aslinya lebih lengkap.
- Nama kelas CSS antarmuka jangan sama dengan kelas SVG partitur (`note`, `stem`, `chord`).
- MuseScore.com melarang unduhan otomatis. Sumber bebas yang dipakai: Mutopia. Cantumkan kredit di `lisensi/`.
- Jangan masukkan rekaman pribadi, email, atau rahasia ke repo ini, karena publik.

## Belum
- D.C., D.S., dan Coda di partitur belum diikuti; ulangan biasa dan kamar 1-2 sudah.
- Main live dengan piano sungguhan belum pernah diuji.
- Perubahan jari dan birama tersimpan per perangkat, belum ikut akun.

## Biola
Tab Piano dan Biola ada di halaman awal dan di studio (`setAlat` di `app.js`). Tiap alat punya mesin dan kanvas sendiri (`#c`, `#cb`); biola baru dimuat saat dipilih pertama kali. Kode di `public/biola/`, memakai ulang gaya, tangan, dan pascaproses dari `engine.js` tanpa mengubahnya. Elemen khusus piano memakai kelas `pno`, khusus biola `bio`.
- `rencana.js`: not ke senar, posisi, jari (pemrograman dinamis dengan biaya pindah posisi dan pindah senar), kapan jari menekan dan lepas, arah dan jatah busur. Slur dibaca langsung dari MusicXML; MIDI memakai satu gesekan per not.
- `tangan.js`: IK tangan kiri (`leftAt`), lengan busur (`rightAt`). `lengan.json`: pose lengan kanan per senar dan bagian busur, dibuat oleh `node alat/biola-lengan.mjs` (bukan ditulis tangan). Pose dasar per posisi dan senar dihitung sekali (`homes`), lalu `leftAt` bergerak di antaranya; hasilnya tersimpan di `kiri.json`.
- `model.js`: biola dan busur berukuran asli (meter). `sudut.js`: tiga kamera, masing-masing portrait dan landscape. `adegan.js`: adegan dan landasan not.

Keputusan pengguna: tiga sudut (`atas`, `mata`, `samping`), semuanya ada landscape. Not meluncur di landasan lurus seperti piano, bukan melayang. Landasannya hanya empat senar (G tebal sampai E tipis), tanpa garis pembatas. Warna not menunjukkan senar. Di landscape biolanya rebah mendatar dan landasan empat senar turun dari atas biola, di atas tangan kiri, bukan di ujungnya. Nada yang sedang ditekan diberi label dan garis warna ke titik jarinya, di semua gaya (`tagG` di `adegan.js`).

Halaman awal biola: tiap senar jadi rak lagu. G mudah, D sedang, A sulit, E punyamu. Kartu hanya judul dan komposer, tanpa gambar not (permintaan pengguna). `rak.js` menggambar rak, cari, dan "Lihat semua"; `biola/lagu/rak.json` dibuat oleh `node alat/biola-rak.mjs`, jalankan lagi kalau lagu bertambah. Lagu biola tidak boleh sama dengan lagu piano (permintaan pengguna), jadi tiap alat punya rak dan lagu terakhirnya sendiri (`terakhir` di `app.js`); partitur yang dibawa pengguna milik alat tempat ia dibuka. Library juga terpisah (permintaan pengguna): di server lagu biola membawa `a:'biola'` di kuncinya dan sidik filenya sendiri, di perangkat tiap lagu menyimpan `alat`; yang tanpa tanda, dari sebelum ada biola, dihitung piano. Lagunya `biola/lagu/*.json`: empat angka per not (nada, mulai, panjang dalam ketukan, nomor slur), dibuat oleh `alat/biola-lagu/` dari sumber Mutopia (LilyPond, lewat `tap.ily`) dan OpenScore String Quartets (MusicXML). Kredit di `lisensi/biola-lagu.txt`. `biola/lagu.js` (`urai`) membacanya, termasuk peta tempo (`tempo`: [mulai, ketukan per menit]). Tingkatnya dihitung `biola/tingkat.js` dari posisi tangan, kecepatan, dan not rangkap; batas angkanya tebakan awal, belum dinilai pemain. Partitur atau MIDI yang dibuka tersimpan otomatis di IndexedDB (`Simpanan`), hanya di perangkat itu; Library di server tetap terpisah.

Cara mengecek: `node --test uji/biola.test.js`; gambar dengan `python3 alat/biola.py public/biola/lagu/canon.musicxml hasil human_cine,samping,8`. Suara: `suara.js` dan `nada/`, dibuat oleh `alat/biola-nada.py` dari VSCO 2 (CC0). Lagu contoh di `lagu/` ditulis sendiri dari melodi domain publik.
- `solo` di `rencana.js` memilih bagian biola; kalau tidak ada, diambil melodinya, jadi lagu piano juga bisa dimainkan biola.

Pelajaran:
- "Kaku" bisa diukur. Versi pertama menempelkan tangan ke busur: pergelangan tidak pernah menekuk ke luar dan geser sampingnya 115 derajat. Pemain asli (22 violinis, HPPA 2024; 29(4)): sekitar 35 ke dalam, 34 ke luar, 21 ke samping, siku membuka dari pangkal ke ujung. Titik sentuh jari di busur tetap, tangan di sekitarnya bergerak; lengan berbalik arah lebih dulu, tangan menyusul.
- Busur 75 cm bergerak mendatar tidak muat di layar 9:16. Sudut `samping` ada karena di situ busur bergerak naik turun. Sudut `atas` hanya memuat gesekan penuh di landscape.
- Tidak ada badan pemain, jadi lengan memudar setelah siku (di cat air: sapuan kuas yang mengering). Kulit tangan aslinya berhenti di pergelangan; `adegan.js` memanjangkannya supaya pergelangan terlihat.
- Gambar diam tidak menangkap galat antarbingkai. Setelah mengubah `adegan.js`, putar satu lagu penuh juga: `python3 alat/biola.py lagu hasil film human_water,atas,640,360,2`.

- Jari punya tebal. `leftAt` dulu hanya mengejar titik di senar, akibatnya jari saling tembus di 63% waktu (The Entertainer) sampai 17 mm. Sekarang jari yang menganggur minggir (`touch`, `FAT`), dihaluskan 5 bingkai supaya tidak bergetar, dan saat pindah posisi jari ikut tergeser bersama tangan. Ukur dengan `node alat/biola-jari.mjs lagu.json`: tembus di bawah 2,5%, getar p99 sekitar 4 mm.
- Lagu yang "digas terus" ternyata salah baca, bukan salah main: ikatan not (tie) hilang, fermata dan ganti tempo diabaikan, istirahat dipotong. Setelah menambah lagu, cek not terpanjang, jumlah jeda, dan durasinya dibanding rekaman biasa. Istirahat hanya dipotong kalau lebih dari 8 detik; not staccato setengah panjang; not yang digesek terpisah diberi celah kecil.
- Yang lambat saat membuka biola bukan unduhannya, melainkan `violin()` yang menembakkan sinar ke pelat atas. `heights()` di `model.js` menggantinya, bentuknya persis sama.

Mulai: `boot` hanya menyiapkan alat yang terakhir dipakai; suara dan alat yang satunya menyusul di belakang (`satu`, `bunyi`, `siapkan`). Berkas baru yang dibutuhkan sejak awal ditambahkan ke daftar `modulepreload` di `index.html`. `lib/three.module.js` sudah dikecilkan dengan esbuild (r170). Tuts di halaman awal bisa dimainkan: `tuts.js`, garisnya diukur dari `tema/tuts-*`.

- Jangan percaya transkripsi bebas untuk karya sulit. Caprice No. 24 di Mutopia punya puluhan salah: kres di cetakan lama berlaku untuk semua oktaf dalam satu birama, tapi filenya hanya menulis satu oktaf; beberapa not dan irama Variasi 6, 7, 8, 11 juga meleset. `alat/biola-lagu/caprice.py` membetulkannya dari cetakan pertama (Ricordi 1818, halaman n47-n49 di archive.org `24capriccipervio00paga`).
- Nada tertinggi biola sekarang F7 (`TINGGI`, `HMAX` di `rencana.js`), dan desima dipegang dengan jari 1 mundur dan jari 4 maju (`LEBAR`), hanya kalau tidak ada cara lain. Cek lagu baru: tidak boleh ada not yang hilang dari `finger()`.

Senar biola terpasang di dua ujung: terkait ke empat fine tuner (permintaan pengguna: keempatnya, bukan cuma E) dan melilit pasaknya (`coil`, `pegX` di `model.js`).

Permintaan lagu yang belum bisa: La Campanella (karyanya bebas, tapi belum ada file biola yang bebas; pengguna bisa membawa `.mscz` sendiri atau PDF bagian biola terbitan 1896 dari IMSLP untuk ditranskripsi) dan Howl's Moving Castle (masih berhak cipta: jangan dimasukkan ke repo, hanya lewat file pengguna sendiri).

Belum: mengganti jari biola dengan klik, pizzicato, rekaman biola (Transkun tidak bisa, perlu model lain), main live lewat mikrofon. Jangan mengubah perilaku piano; `npm test` menjaganya.

## Gitar (tayang di `main` sejak 27 Desember 2026)
Fokusnya **belajar**, bukan partitur jadi animasi. Diputuskan pengguna (26 Desember 2026): gitar akustik senar baja, pemula dari nol, chord satu per satu dan lagu dengan chord berjalan dua-duanya ada, tanpa mode kidal. Dari enam mockup (`alat/gitar-mockup/`) dipilih "Chord 1: leher tegak" (leher berdiri persis seperti diagram chord) dan "Lagu 1: rel chord" (dua tangan di atas, balok chord, panah strum, dan lirik berjalan di bawah). Jari otomatis. Jangan mengubah piano dan biola. Perubahan gitar berikutnya dikerjakan di branch dulu, dan masuk `main` setelah pengguna bilang boleh.

Halamannya lapisan sendiri (`#gitar`) di atas halaman awal dan studio, bukan alat ketiga di `setAlat`: `P.gitar` dan `data-buka=gitar` di `<html>`, sedangkan `P.alat` tetap piano atau biola. Baru dimuat saat dibuka (`bukaGitar` di `app.js`). Kode di `public/gitar/`:
- `halaman.js`: tiga pelajaran. Chord (dengarkan, satu jari dulu, latihan pindah), Strum (lima pola), Lagu (rel, tempo, tunggu sampai jari siap). Waktu dihitung dalam ketukan dari jam audio; `detak` menjadwalkan suara, `lihat` menaruh tangan. Terang memakai gaya cat air, gelap sinematik; manusia atau tengkorak ikut pilihan di piano sampai diganti lewat tombol tengkorak di halaman gitar (`P.tangan`), dan itu tidak mengubah piano. Menu "Ganti lagu" bisa dicari (`cariLagu` di `lagu.js`).
- `awal.js`: halaman awal seperti biola (permintaan pengguna), empat senar: chord pertama, semua chord, strum, lagu; ada cari (`cari()` di `chord.js` mengerti "Db", "f#min7", "c mayor"). Mesin 3D baru dibuat saat pelajaran pertama dibuka (`mesin()`). Gambar lehernya dari `node alat/gitar-gambar.mjs`. `gambar.js`: diagram chord dan panah.
- Ganti tab: `ganti()` di `app.js` memakai view transition, untuk tiga alat dan antarpelajaran gitar; gayanya di akhir `tema.css`. Permintaan pengguna: layar jangan loncat waktu ganti tab. Sebabnya dulu kepala halaman gitar 8-38 px lebih tinggi atau rendah dari biola, scrollbar yang muncul dan hilang, dan piano yang terlihat sekejap waktu pindah dari gitar ke biola. Jadi ukuran `#g-atas`, `#g-hi`, `#g-senar` harus selalu sama dengan `#hh`, `#hi`, `#rak`. Tiap layar punya nama transisi sendiri (-p, -b, -g); nama yang sama membuat isi lama meloncat ke tempat isi baru.
- `chord.js`: 97 chord (12 nada dasar kali 8 jenis, ditambah Cadd9; permintaan pengguna: semua chord). Chord terbuka ditulis fretnya; sisanya bentuk E dan bentuk A yang digeser (`BENTUK`). Nomor jari selalu dari `jari()`, termasuk barre: `tekan()` memberi satu baris per jari, dan `ke` kalau jarinya rebah sampai senar itu. `pindah(a,b)` membuat petunjuk pindah chord.
- `gerak.js`: `Tangan` (pose antarchord; jari yang dipakai dua chord tidak diangkat) dan `ayun` (tangan kanan terus berayun, turun di ketukan, naik di antaranya, lewat di udara kalau tidak bunyi). `saat` memberi kapan tiap senar kena, dipakai suara dan getar senar juga, jadi gambar dan bunyi tidak bisa berbeda.
- `tangan.js` menyelesaikan pose dari chordnya (sekitar 1 detik per chord), jadi hasilnya disimpan di `pose.json`. Setelah menambah chord atau mengubah `tangan.js`/`model.js`: `node alat/gitar-chord.mjs [chord ...]` (meleset, barre terangkat, tembus, tekuk pergelangan, dan menulis `pose.json`; semuanya sekitar 80 detik, atau sebut chordnya saja).
- Arah lengan kiri dihitung dari badan pemain, bukan ditaruh (`BAHU`, `siku` di `tangan.js`). Dulu sikunya titik tetap di bawah leher, sebidang dengan senar; pengguna langsung melihat itu tidak masuk akal, dan memang bahunya 53 cm dari situ padahal lengan atas 29 cm. Sekarang lengan datang dari belakang leher, dari arah badan gitar, dan lengan atasnya hilang di balik leher (`dress` di `adegan.js`).
- `lagu.js`: pola dan 46 lagu yang ditulis tangan. Satu kata per ketukan, chord per birama (`D/3,G/1:` kalau tidak sama panjang). `lagu.json`: 173 lagu lagi dengan melodi, dibuat `node alat/gitar-lagu/buat.mjs <folder OpenEWLD>`, diambil setelah halaman terbuka (`masuk`). Jangan pakai OpenEWLD mentah: pemeriksaan hak ciptanya hanya melihat satu penulis, jadi ada lagu 1940-an di dalamnya. Syaratnya: terbit paling lambat 1930 DAN semua penulis meninggal paling lambat 1955, atau tanpa pencipta. Lagu daerah yang punya nama pencipta (Soleram, Suwe Ora Jamu, Gundul Pacul, Ampar-Ampar Pisang) sengaja tidak dimasukkan. Tingkat dihitung `tingkat()`. Letak kata di 40 lagu tulisan tangan yang baru belum dinilai pendengar.
- `impor.js` (murni, diuji di node): teks chord, ChordPro, MusicXML, MuseScore, dan MIDI jadi lagu. Teks tidak punya irama, jadi tiap chord dapat satu birama kecuali ditulis lain. File tanpa nama chord: chordnya ditebak (`tebak`). `mudahkan` menggeser nada dasar ke chord yang gampang. `tambah.js`: jendelanya, dimuat saat dibuka. Lagu sendiri tersimpan di `localStorage` (`nj-gitar-lagu`), hanya di perangkat itu. `mscxXml(teks,{lirik:true})` membawa chord dan lirik; piano dan biola tidak memintanya.
- `suara.js` dan `nada/`: Martin HD-28 (CC0), dibuat `alat/gitar-nada.py`.
- `model.js`, `adegan.js` (`GuitarEngine`, meminjam `ViolinEngine` tanpa mengubahnya), `sudut.js`.

Cara mengecek: `node --test uji/gitar.test.js`; `alat/gitar.html` punya `shot({a,b,u,e,...})` untuk menggambar saat mana pun, misalnya setengah jalan dari G ke C.

Belum: petikan, capo, penyetem, file Guitar Pro (perlu pembaca sendiri), chord dari rekaman, lagu sendiri belum ikut akun, video dari halaman gitar. Pose tangan belum dibandingkan dengan foto pemain sungguhan, dan belum pernah dinilai pemain gitar.
