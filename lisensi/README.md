# Komponen pihak ketiga

| Komponen | Dipakai untuk | Lisensi |
|---|---|---|
| [three.js](https://github.com/mrdoob/three.js) 0.170.0 | Grafis 3D | MIT |
| [Mediabunny](https://github.com/Vanilagy/mediabunny) 1.64.0 | Membuat MP4 | MPL-2.0 |
| [Verovio](https://github.com/rism-digital/verovio) 6.5.0 | Menggambar partitur | LGPL-3.0 |
| [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) 1.31.1 | Menjalankan model audio | MIT |
| [Transkun](https://github.com/Yujia-Yan/Transkun) 2.0, Yujia Yan dan Zhiyao Duan | Model audio ke not, diekspor ke ONNX dan dikecilkan ke 16 bit | MIT |
| [WebXR generic hand](https://github.com/immersive-web/webxr-input-profiles) | Bentuk tangan manusia di `hand.json` | MIT |
| Salamander Grand Piano, Alexander Holm | Suara piano di `piano/` | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), Versilian Studios | Suara biola di `biola/nada/` | CC0 1.0 |
| [Discord GM Bank](https://github.com/sfzinstruments/Discord-SFZ-GM-Bank), gitar Martin HD-28 rekaman Jeff Learman | Suara gitar di `gitar/nada/` | CC0 1.0 |

## Lagu di `songs.json`

Semua dari [Mutopia Project](https://www.mutopiaproject.org/).

| Lagu | Penyunting | Lisensi |
|---|---|---|
| Für Elise, Beethoven | Stelios Samelis | CC0 |
| Prelude Op. 28 No. 20, Chopin | Magnus Lewis-Smith | CC0 |
| Gymnopédie No. 1, Satie | Evin Robertson | CC0 |
| Prelude in C BWV 846, Bach | Tobias Erbsland | CC0 |
| Clair de lune, Debussy | Keith OHara | CC0 |
| Ballade No. 1, Chopin | Javier Ruiz-Alma | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Melodische Übungsstücke Op. 149 No. 28, Diabelli | Alberto Simões | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Sonatina Op. 163 No. 1, Rondo, Diabelli | Alberto Simões | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Fantasia K. 594, Mozart | Felix Braun | CC0 |

Peta tempo Ballade No. 1 diganti: tempo tiap bagian dibulatkan dari median 17 permainan di [ASAP dataset](https://github.com/fosfrancesco/asap-dataset) (Foscarin dkk., 2020, CC BY-NC-SA 4.0). Bobot di `public/napas.js` juga dipelajari dari dataset itu. Rekaman dan anotasinya tidak disertakan di sini.

MIDI kedua karya Diabelli dirender ulang supaya tiap tangan punya jalur sendiri.

Paket 49 lagu untuk library juga dari Mutopia. Penyunting dan lisensi tiap lagu ada di [`public/paket/kredit.txt`](../public/paket/kredit.txt).

Teks lisensi ada di folder ini. Font Schibsted Grotesk, Lora, dan Poppins dimuat dari Google Fonts.

## Lagu gitar di `gitar/lagu.js`

Skip to My Lou, Amazing Grace, When the Saints Go Marching In, Silent Night, Auld Lang Syne, dan Twinkle, Twinkle, Little Star: lagu dan lirik domain publik. Chord dan letak katanya ditulis sendiri untuk aplikasi ini.

## Lagu biola di `biola/lagu/`

Canon in D, Ode to Joy, Minuet in G, dan Twinkle, Twinkle: melodi domain publik, partiturnya ditulis sendiri untuk aplikasi ini.
