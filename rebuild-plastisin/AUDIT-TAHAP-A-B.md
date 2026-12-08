# SEPAK TARKAM — Rebuild Plastisin–Comic Cel-Shaded
## Tahap A: verifikasi, branch, audit (8 Des 2026, sesi build)

### Baseline terverifikasi (bukan laporan chat)
- Repo lokal `~/workspace/makefun/sepak-tarkam`, branch aktif sebelum rebuild: `main`.
- HEAD lokal aktual: `8d4cd5a` — isinya identik dengan commit GitHub `f6249cb5` yang BARU SAJA
  ter-submit sebagai entri ronde 3 (submission `01a254f9-470e-70b7-b52e-7630bfc936b0`).
  Push helper membuat commit sisi-GitHub sendiri, jadi SHA lokal ≠ SHA GitHub untuk isi yang sama.
- Commit `8dddb49` yang disebut prompt memang ADA di history lokal (leluhur, era v3.5) —
  BUKAN keadaan sekarang. Membangun ulang dari sana akan membuang perbaikan terverifikasi sesudahnya
  (sistem hadap live, lapisan nomor, sprite Pamer repose, fix flicker). Baseline rebuild = HEAD aktual.
- Submission v1 (`47eae002`) dan ronde 3 (`f6249cb5`) TIDAK disentuh. Rebuild hanya di branch ini.
- Branch kerja: `plastisin-v2` (dari `8d4cd5a`). Tidak di-push; tidak ada merge/submit dari branch ini.
- Working tree bersih saat branch dibuat. Runtime tersedia: headless Chrome Playwright lokal +
  `node serve.ts` (port 8080) — game ter-render (bukti: capture selftest freeze-25 sesi ini).

### Manifest aset aktual (disk + loader)
Loader: `game/src/render.js` memuat `assets/backdrop.jpg` dan `assets/sprites/<team>-<num>.png`
(+ `away-10-bicycle.png`, `home-1-dive.png`). Semua lokal di `game/`, tanpa URL runtime.

| File | Dimensi | Format/alpha | Dipakai untuk |
|---|---|---|---|
| game/assets/backdrop.jpg | 1920×1280 | JPEG RGB | Piringan lapangan plate v2 (2 gawang terlukis) |
| sprites/home-1.png | 918×1206 | PNG RGBA | Tembok berdiri (lukisan) |
| sprites/home-1-dive.png | 1000×517 | PNG RGBA | Tembok menyelam (momen save saja) |
| sprites/home-4.png | 612×788 | PNG RGBA | Kepala Besi |
| sprites/home-7.png | 586×709 | PNG RGBA | Kaki Kilat |
| sprites/home-8.png | 655×761 | PNG RGBA | Si Pengatur |
| sprites/home-9.png | 987×886 | PNG RGBA | Kapten (ada sisa fragmen macan di tepi atas file) |
| sprites/away-1.png | 541×948 | PNG RGBA | Lonceng Besi (frontal) |
| sprites/away-3.png | 586×658 | PNG RGBA | Si Tukang Sikut |
| sprites/away-5.png | 582×603 | PNG RGBA | Si Licik |
| sprites/away-10.png | 1027×1465 | PNG RGBA | Si Pamer umum (repose roster, cel datar) |
| sprites/away-10-bicycle.png | 591×739 | PNG RGBA | Si Pamer khusus Golden Bicycle |
| sprites/away-11.png | 504×870 | PNG RGBA | Si Pelari |

### Tabel audit (§2 prompt) — keadaan baseline
| Persyaratan | Bukti | Status | Tindakan |
|---|---|---|---|
| Kamera broadcast 3/4, follow bola halus, ±60% lapangan, pemain ±120px (§4) | render.js: piringan tetap full-pitch via homografi; `createCamera` dummy; figureHeight 95–107px outfield | **FAIL** | Tahap C: kamera pan/zoom mengikuti bola di atas piringan; frame D membuktikan |
| Sumber arah hadap (§5) | baseline: `facingFlip()` berbasis peran/bola + peta orientasi lukisan + histeresis sticky 24 unit + kunci 0,25s (render.js); moveToward sticky >20 u/s (players.js) | PASS (terverifikasi live sesi ini) | Pertahankan; tambah hadap titik intersep untuk kiper (di bawah) |
| Kiper menghadap lintasan/intersep tembakan (§5.1–5.2) | facingFlip kiper memakai posisi bola/pembawa, bukan titik intersep bola terbang | **FAIL (sebagian)** | Tahap C: cabang kiper memakai proyeksi intersep saat bola terbang ke gawangnya |
| Nomor tidak terbalik saat flip (§5.3, §6.1) | Lapisan nomor NUMRECT menggambar ulang nomor dari art asli (render.js); terverifikasi crop live (3/5/9/10 benar) | PASS | Berlaku juga untuk aset plastisin baru (kotak nomor diukur ulang) |
| Roster & nomor (§6.1) | config.js: KG 1/4/7/8/9, KU 1/3/5/11/10; tidak ada KU #9/#2 | PASS | — |
| Kit (§6.2) | Sprite sesuai: merah/putih, kuning/hitam, sepatu datar, kaus kaki semata kaki | PASS | Jaga di aset baru |
| Gameplay chain/time, 8 trik, 10 jurus, 3 ending (§6.3–6.5) | world/players/ball/tricks/jurus.js; harness Node 34 kasus + jurustest 1-1 + shottest 6/20 terverifikasi sesi ini | PASS (mekanik) | Tidak diubah |
| HUD hierarki (§8) | hud.js tata letak terkunci, teruji buta sebelumnya | PASS | Tidak diubah |
| Gaya PLASTISIN–COMIC CEL-SHADED terpadu (§3) | Backdrop = lukisan gouache; Tembok = lukisan; 9 sprite lain = cel datar TANPA tekstur/volume plastisin → gaya CAMPUR | **FAIL** | Tahap C: backdrop + set sprite plastisin-comic (template §7.3); hanya aset yang gagal yang dibuat |
| Lingkungan kampung malam hujan, crowd di luar pagar (§7.1) | Plate v2: semua elemen ada, crowd di luar pagar | PASS (konten) / FAIL (gaya, lihat di atas) | Backdrop baru mengikuti template §7.3 |
| Bola & Tiger Curve (§7.2) | Bola api melengkung + jejak api, tanpa macan (render.js drawBall) | PASS | Pertahankan |
| Teks AI pada latar (§3.3) | Plate v2: papan warung masih menyisakan teks samar | FAIL (ringan) | Backdrop baru: tanpa kata terbaca (template melarang) |
| Ending seri & kalah sebagai frame staging (§9E) | Comeback terverifikasi screenshot; kalah terverifikasi selftest; seri BELUM pernah di-frame | BELUM DIVERIFIKASI | Tahap E (sesudah frame D disetujui) |
| Fragmen macan pada home-9.png (§7.2 semangat) | Sisa kaki/nyala macan di tepi atas file Kapten masih ter-render kecil di atas bahunya | FAIL (ringan) | Hilang dengan sprite plastisin baru |

## Tahap B: reproduksi bug arah hadap (baseline lama 8dddb49)
Worktree `/tmp/tarkam-old` pada commit `8dddb49` dijalankan (port 8081) dan frame cover
di-capture dari render aslinya: `/tmp/tahapB-old-cover.png`. Temuan pada frame itu:
- Tembok tampil dalam pose MENYELAM pada frame netral dan tubuhnya mengarah keluar gawang,
  membelakangi tembakan Kapten — melanggar §5.2 ganda (dive tanpa state save; hadap salah).
- Nomor cermin di mana-mana: Licik terbaca "2" (cermin 5), Pamer terbaca "01" (cermin 10),
  Sikut terbalik — flip tanpa perlindungan nomor.
- Bek kuning menghadap sesuai arah lukisan masing-masing, beberapa membelakangi bola/aksi.
Akar masalah (dari kode commit itu, render.js:226): flip sprite HANYA dari `Math.cos(p.facing)`
(arah gerak gameplay); staging memaksa `facing = 0` untuk semua demi menghindari nomor cermin,
sehingga orientasi = arah lukisan mentah. Tidak ada logika peran/bola sama sekali; sprite dive
Tembok dipakai sebagai default.
Status reproduksi: **TEREPRODUKSI** pada baseline lama; pada baseline rebuild bug yang sama
sudah tertutup oleh sistem facingFlip + lapisan nomor (bukti frame live sesi ini). Patch terkecil
yang masih kurang menurut prompt baru: (1) hadap intersep kiper, (2) kamera §4, (3) penyatuan
gaya plastisin §3. Itulah isi Tahap C.
