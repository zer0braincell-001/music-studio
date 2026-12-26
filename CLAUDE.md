# Music Studio: catatan untuk sesi berikutnya

Aplikasi web yang mengubah permainan piano jadi animasi dengan tangan, partitur, dan video untuk Reels. Situs: https://music-studio-beta-five.vercel.app. Push ke `main` langsung tayang lewat Vercel (project `music-studio`, paket Hobby).

## Sudah jadi (piano)
Rekaman ke animasi dan partitur, main live lewat MIDI, partitur/MIDI/MusicXML ke animasi, duet empat tangan, ekspor MP4 landscape dan portrait, library pribadi dengan login Google. Empat gaya: manusia atau tengkorak, sinematik atau cat air.

## Peta kode (`public/`)
- `engine.js`: adegan three.js, dua gaya render (`cine`, `water`), material, bangun geometri tangan (`handGeo`), not jatuh.
- `motion.js`: penjarian (pemrograman dinamis), `Reach` (pergelangan yang bisa menjangkau tuts), putaran lengan (`turning`), lengkung loncatan (`arcs`), IK jari (`Hand.pose`).
- `score.js`: baca MIDI dan MusicXML, bagi tangan dan pemain, dinamika, pedal. `skor.js`: tulis partitur dan MIDI.
- `dengar.js`, `dengar/`: model Transkun di browser, khusus piano. `live.js`: Web MIDI. `kamera.js`: jalur kamera.
- `app.js`, `pustaka.js`: tampilan. `api/`, `server/`: login dan library.

Kode sengaja padat, tanpa langkah build untuk situsnya. Teks antarmuka bahasa Indonesia sehari-hari.

## Cara mengecek
- `npm test`: aturan akses library, duet, penjarian. Harus lolos sebelum push.
- `node alat/ukur.mjs lagu.mid`: angka penjarian dan ketepatan jari.
- `python3 alat/bidik.py lagu.mid 10 0.1 8 human_cine hasil.jpg`: lihat gerakannya per gambar. Angka bagus belum tentu enak dilihat, jadi selalu lihat gambarnya.

## Pelajaran
- Penjarian harus otomatis. Pengguna tidak mau mengatur jari satu per satu.
- Ukur dulu keluhan dengan lagu sulit sungguhan, baru perbaiki. Hampir semua keluhan "aneh" ternyata punya sebab yang bisa dihitung.
- Tangan terlihat hidup karena pergelangan, putaran lengan, dan jari yang lepas lebih awal, bukan karena teksturnya.
- MuseScore.com melarang unduhan otomatis. Sumber bebas yang dipakai: Mutopia. Cantumkan kredit di `lisensi/`.
- Jangan masukkan rekaman pribadi, email, atau rahasia ke repo ini, karena publik.

## Belum
- Main live dengan piano sungguhan belum pernah diuji.
- Perubahan jari dan birama tersimpan per perangkat, belum ikut akun.

## Fase berikutnya: biola
Belum ada kode. Yang bisa dipakai ulang: gaya render, bentuk tangan dan IK jari, pembaca MusicXML, ekspor video, library, tampilan.

Yang harus baru:
1. Pemetaan nada: satu nada bisa dimainkan di beberapa senar dan posisi. Perlu pemilih senar, posisi, dan jari, mirip penjarian piano tapi dengan biaya pindah posisi dan pindah senar.
2. Tangan kiri: jari menekan senar, perpindahan posisi, vibrato, not rangkap.
3. Tangan kanan: gesekan. Arah naik turun, sudut busur per senar, kecepatan, legato dari slur di partitur, pizzicato.
4. Model biola dan busur 3D buatan sendiri atau berlisensi bebas.
5. Suara biola berlisensi bebas. Sampel per not mudah terdengar kaku di legato.
6. Rekaman biola: Transkun tidak bisa. Perlu model lain.
7. Main live: biola tidak punya MIDI, jadi harus lewat mikrofon.

Urutan yang disarankan: mockup sudut kamera dulu, lalu satu lagu solo dari MusicXML dengan satu gaya, baru rekaman, lalu live. Jangan mengubah perilaku piano; `npm test` menjaganya.
