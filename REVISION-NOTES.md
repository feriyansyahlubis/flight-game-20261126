# REVISION-NOTES — Meridian Ridge Run (revisi, commit kedua)

Reviser play-test + perbaikan nyata atas build pertama (commit
53a24622e26d65176a741c5671876d2448664352). Bukan tulis ulang: semua
perubahan berupa edit terarah pada `game/src/*.js`, `game/index.html`,
dan screenshot yang di-render ulang.

## Play-test yang dilakukan

- **Browser live (Chromium 1255 + Playwright, input keyboard nyata):**
  title → Enter → terbang (Shift+W 6 detik) → bank kanan (D 2 detik) →
  pause (P). Scene beranimasi, HUD hidup (ALT/SPD/HDG berubah), bank
  dan attitude indicator merespons, ring 1–2 terlihat di depan.
- **Autopilot Node (fisika + logika misi end-to-end):** 8/8 ring lolos
  (semua perfect +350), lalu go-around → lineup → **landed, kualitas
  91%, skor 4487, fuel tersisa 85,6**. Dua percobaan autopilot awal
  menabrak terrain — keduanya artefak autopilot (mengejar titik yang
  sudah terlewati), bukan bug game: setelah target final diganti ke
  runway centre, pendaratan berhasil.
- **Catatan desain (bukan bug):** ring 8 berada ~300 m sebelum threshold
  pada ketinggian ~240 m, jadi pendaratan langsung setelah ring 8
  praktis mustahil — pilot harus go-around sekali. Pesan misi diubah
  menjadi "circle back and land on runway 09!" supaya pemain baru
  tidak mengira game-nya rusak saat percobaan pertama gagal.

## Bug yang ditemukan saat play-test

1. **Label kompas hilang saat terbang live (hud.js).** Tape kompas hanya
   menampilkan tick tanpa angka di sebagian besar heading — `Math.round
   (hdg + off)` membuat tidak ada satu pun tick yang jatuh tepat di
   kelipatan 30° bila bagian pecahan heading ~0,5. Di screenshot beku
   (?shot=) label kebetulan muncul, jadi bug ini lolos dari builder.
   Perbaikan: tick di-snap ke grid 5° (`Math.round((hdg+off)/5)*5`),
   label 330/N/30/60 kini selalu tampil. Terverifikasi di live flight.
2. **Console error favicon 404 (index.html).** Browser meminta
   /favicon.ico dua kali → console error. Perbaikan: `<link rel="icon"
   href="data:,">`. Setelah ini console bersih (0 error).

## Perbaikan visual / gameplay (alasan: kriteria juri #1 — game flight
## harus terbaca dari screenshot; foreground build pertama terlalu datar)

- **terrain.js — `terrainColour`:** padang rumput kini patchwork
  (ladang jerami + blob hutan konifer gelap dari noise skala besar),
  jadi lantai lembah tidak lagi monoton hijau.
- **render.js — `drawValleyRibbon` (baru):** sungai biru + jalan lembah
  yang berliku mengikuti course, diproyeksikan menempel terrain
  dengan fog — memberi garis pandu visual yang bisa diikuti pilot.
- **render.js — `drawTrees` (baru):** ~260 pohon konifer deterministik
  di sisi lembah (jauh→dekat, fog-shaded), memberi tekstur vertikal
  pada foreground.
- **render.js — shading matahari di `drawTerrain`:** quad yang naik ke
  arah kamera lebih terang, yang menjauh lebih gelap — bukit kini
  punya relief, bukan datar.
- **render.js — `drawPlane`:** pesawat dibesarkan ~14% (skala 1,14 +
  faktor kecepatan) + outline gelap tipis pada fuselage supaya tetap
  terbaca di atas salju/langit cerah.
- **render.js — `drawRings`:** halo luar tambahan, kolom pandu lebih
  tebal/nyata, angka ring diberi outline gelap + ukuran lebih besar —
  ring dan nomornya terbaca dari jauh.
- **render.js — `drawRunway`:** lampu approach (5 titik putih di
  centreline sebelum threshold) + PAPI merah/putih di samping
  threshold + garis tepi lebih tebal — runway 09 terbaca dari final
  approach.
- **render.js — `drawTown`:** bayangan tanah di bawah tiap bangunan —
  rumah tidak lagi terlihat melayang.
- **game.js + shots.js:** pesan setelah ring terakhir menjadi
  "ALL RINGS CLEAR — circle back and land on runway 09!".

## Screenshot (di-render ulang, headless Chromium, 1280×800 JPEG q80)

- `1-start.jpg` (75.100 byte) — title di atas lembah, kini dengan
  sungai, jalan, dan pepohonan.
- `2-play.jpg` (79.433 byte) — ring 3 di depan dengan halo + angka,
  sungai/jalan/ladang/hutan di bawah.
- `3-ring.jpg` (77.325 byte) — ring 5 memenuhi frame, ring 6 di
  belakangnya, angka terbaca jelas.
- `4-landing.jpg` (81.889 byte) — final approach: runway 09 + lampu
  approach + PAPI, kota dengan bayangan tanah, pesan "circle back".
- Semua ≤256 KiB, tiap file dilihat langsung dan dinilai bagus.

## Verifikasi akhir

- 12 modul game import bersih di Node 24 (ESM); `main.ts` hanya butuh
  `window` (wajar — browser-only).
- `MAKEFUN_OUTPUT_DIR=out node main.ts` 2× → output byte-identik
  (`diff -r` bersih); `out/` berisi `game/`, `screenshots/`,
  `dossier.json`.
- Tidak ada referensi `http(s):` di `game/` (grep kosong).
- Browser live pasca-revisi: 0 console error, 0 request gagal/eksternal.
- README badge + GitHub About tidak diubah; About dicek ulang dengan
  `gh api` setelah push (homepage https://make.fun, topic makefun).
