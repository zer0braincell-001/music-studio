# Music Studio

Mengubah permainan piano jadi animasi dengan not berjatuhan dan tangan yang ikut main, lengkap dengan partitur dan video. Semua pengolahan berjalan di browser, dan rekaman tidak diunggah ke mana pun.

**[Buka aplikasinya](https://music-studio-beta-five.vercel.app/)** di Chrome atau Edge.

![Tampilan animasi](public/thumb.jpg)

## Fitur

- **Rekaman piano:** MP3, WAV, atau video dibaca jadi not, animasi, dan draf partitur. Suara rekaman aslinya tetap dipakai.
- **Main live:** piano digital lewat kabel USB. Not naik dari tuts, lalu permainannya langsung jadi animasi.
- **Partitur dan MIDI:** file `.mid`, `.musicxml`, atau `.mxl` jadi animasi.
- **Duet empat tangan:** partitur atau MIDI untuk dua pemain tampil dengan empat tangan, masing-masing dengan warnanya sendiri. Dikenali otomatis, bisa diubah di Gaya, bagian Pemain.
- **Library pribadi:** partitur dan MIDI tersimpan di akun, bisa dibuka dari perangkat mana pun setelah login Google. Tiap akun hanya melihat file miliknya.
- **Simpan:** MP4 landscape atau portrait, MusicXML, dan MIDI.

Tangannya bisa manusia atau tengkorak, suasananya sinematik atau cat air. Jari dan bentuk akor diatur otomatis.

## Menjalankan di laptop sendiri

Pakai Chrome atau Edge di laptop. Aplikasi ini butuh server web kecil, jadi `index.html` tidak bisa diklik dua kali:

```
python3 -m http.server 8000 -d public
```

Lalu buka http://localhost:8000. Library tidak muncul di sini karena butuh server. Untuk versi satu file yang bisa diklik dua kali:

```
npm install
npm run satu-file
```

Hasilnya ada di `hasil/Music Studio.html`.

## Library

Berjalan di Vercel dengan Vercel Blob privat. Variabel yang dibutuhkan:

| Nama | Isi |
|---|---|
| `GOOGLE_CLIENT_ID` | Client ID dari Google Cloud, jenis Web application |
| `LIBRARY_EMAILS` | Email yang boleh masuk, dipisah koma |
| `SESSION_SECRET` | Teks acak minimal 32 karakter |
| `BLOB_READ_WRITE_TOKEN` | Diisi Vercel saat Blob disambungkan |

Kalau salah satu dari tiga yang pertama kosong, bagian Library disembunyikan. Uji aturan aksesnya dengan `npm test`.

## Isi

Aplikasinya ada di `public/`, bagian servernya di `api/` dan `server/`.

| File | Isi |
|---|---|
| `app.js` | Tampilan, pemutar, ekspor video |
| `engine.js` | Adegan 3D, gaya sinematik dan cat air |
| `motion.js` | Penjarian dan gerak tangan |
| `kamera.js` | Jalur kamera |
| `score.js` | Membaca MIDI dan MusicXML, dinamika, pedal |
| `skor.js` | Menulis partitur dan MIDI |
| `dengar.js`, `dengar/` | Audio ke not |
| `pustaka.js` | Tampilan library |
| `live.js` | Piano lewat USB dan keyboard laptop |

## Batasan

- Kalau semua not duet ada di satu jalur, pembagian pemainnya tebakan. Kalau tiap tangan atau tiap pemain punya jalur sendiri, hasilnya jauh lebih tepat.
- Rekaman audio selalu dibaca sebagai satu orang, kecuali diubah sendiri.
- Partitur dari rekaman atau main live adalah draf. Triplet belum terbaca, dan tempo bebas bisa meleset.
- Main live lewat USB belum diuji dengan piano sungguhan.
- Foto dan PDF partitur belum bisa dibaca.
- Safari dan Firefox belum diuji. Safari tidak mendukung MIDI.

## Lisensi

Komponen pihak ketiga dan lagu punya lisensi masing-masing, lihat [`lisensi/`](lisensi/README.md). Saat mengunggah video, cantumkan kredit suara piano, dan penyunting partitur untuk Ballade No. 1 dan kedua karya Diabelli.
