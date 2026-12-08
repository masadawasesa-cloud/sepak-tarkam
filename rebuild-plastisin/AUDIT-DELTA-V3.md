# Audit Delta — Tahap D vs Kontrak Gabungan (v3 + override Ndoro 17:19)

Kontrak gabungan: master prompt v3 PENUH, kecuali (1) §8 HUD v3 tidak dipakai —
hierarki berjalan yang dipakai; (2) §4 "seluruh lapangan selalu muat" tidak
dipakai — kamera broadcast follow blueprint yang dipakai, sisa §4 berlaku;
(3) §6 efek jurus v3 tidak dipakai bila beda dari dossier terkunci §6.5 v2.
Pelengkap: template aset §7.3 v2 + semantik orientasi per peran §5 v2.

| # | Butir | Status | Bukti / tindakan |
|---|---|---|---|
| 1 | HUD (override 1) | PASS | Frame D: scoreboard+89:xx kiri atas, TIME LEFT raksasa tengah, PASS CHAIN → STOPPAGE bawah tengah, JURUS METER kanan atas, crowd/sprint/legenda utuh. §8 v3 tidak dipakai. |
| 2 | Kamera (override 2 + sisa §4) | PASS | Follow smoothing dipertahankan (±70% terlihat); y-sort by foot Y; sprite foot-anchored; contact shadow; bola udara = badan terangkat + bayangan tanah terpisah. Read-only: lihat #5. |
| 3 | Efek jurus (override 3) | PASS | Semantik dossier §6.5 v2 berjalan (BRICK WALL tangkapan pasti per charge; WHIRLWIND +2; BRASS ELBOW merebut bola; GHOST PANNA putus chain + kuras meter; GOLDEN BICYCLE sepertiga akhir; MAGNET/IRON HEAD/IRON BELL/LIGHTNING HEEL/TIGER CURVE bola api). Tabel beda di §6 v3 tidak dipakai. JURUSTEST 1-1. |
| 4 | Kesatuan gaya §3/§7.5 | PASS (catatan #8) | Backdrop v3 + 12 sprite + 2 bola satu bahasa plastisin-comic; bebas teks terverifikasi visual. |
| 5 | Kontrak kode facing §5 v3 | DIPERBAIKI | Sebelumnya facing dihitung di draw (melanggar §5 aturan 3). Sekarang `updateFacingAll` (players.js) di fase update: target per peran v2 (kiper lintasan tembakan; bola lepas intersep tLead ≤ 0,35; pembawa/pendukung ke gawang serang; bek ke pembawa), dead-zone 24 + kunci 0,25 dtk persis kontrak; `facingFlip` render hanya membaca `p.faceRight`. Harness identik; frame live identik perilakunya. |
| 6 | Aset bola §7.4 A04 | DIPERBAIKI | Bola bukan lagi primitif kode: `game/assets/ball.png` + `ball-fire.png` (plastisin) dimuat renderer; bola api mempertahankan bentuk bola jelas; lingkaran kode hanya fallback saat aset belum termuat. Terlihat di frame D + frame live. |
| 7 | Varian dive/bicycle | DIPERBAIKI (visual BELUM) | `home-1-dive.png` + `away-10-bicycle.png` plastisin dibuat & dipotong bersih; jalur loader aktif lagi. Potongan terverifikasi di strip aset; momen aksinya di frame live belum tertangkap foto. |
| 8 | Kepala KaliUrang chibi | PASS + catatan | Kelima uji §7.5 lolos per sprite; variasi proporsi ada di kedua tim. Bukan pelanggaran; penilaian akhir di tinjauan Ndoro. |
| 9 | Lonceng ±170px | PASS + catatan | Target ±120px = pemain tipikal tengah lapangan (terpenuhi); kiper gawang dekat terbesar oleh perspektif piringan; di frame D ia menyelam. |
| 10 | Jaringan & determinisme §0.5/§10 | PASS | grep `game/src` + `index.html`: nol fetch/XHR/URL remote; render.js nol Math.random/shadowBlur/filter; RNG gameplay satu stream terseed. |
| 11 | Nomor jersey §5.5 v3 | MEKANISME BEDA, HASIL SESUAI | Kontrak v3: nomor digambar kode dari sprite tanpa nomor. Berjalan: nomor menempel di seni + lapisan NUMRECT menggambar ulang dari seni asli saat terflip — hasil teramati memenuhi maksud klausul (nomor selalu terbaca benar; terverifikasi frame D + live). Mengganti ke nomor kode datar merusak kesatuan gaya; ditinggalkan sebagai keputusan Ndoro, tidak diubah sepihak di tingkat D. |
| 12 | OCR §7.6 / FPS 60 / asersi NaN §10 | BELUM DIVERIFIKASI | Bebas teks visual saja (tanpa OCR); render headless bukan ukuran FPS; tak ada harness asersi NaN (tak ada NaN teramati di semua tes). |

Catatan kosmetik: label nama "LONCENG BESI" melayang di atas kiper yang
menyelam pada fixture cover — sudah ada sejak build tersubmit, bukan regresi.

Tes: SELFTEST DONE; JURUSTEST score=1-1; SHOTTEST normal goals=6/20 —
identik build tersubmit (nol perubahan gameplay). Server lokal mati di tengah
sesi dan direstart (bukan kegagalan build).
