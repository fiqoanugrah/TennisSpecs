# Project Progress

## Current milestone

**MVP lokal siap direview.** Katalog publik, pencarian, perbandingan, artikel, dan pengelolaan konten sudah terhubung. Preview tersedia di `http://127.0.0.1:8775/` selama server review berjalan.

Kode, migrasi, aset aplikasi, dan checklist dikelola di branch `main` repo TennisSpecs. Konfigurasi rahasia, database lokal, unggahan, dan gambar referensi desain tersimpan lokal. [Repositori TennisSpecs](https://github.com/fiqoanugrah/TennisSpecs)

Panduan staging VPS Jakarta mencakup database kosong atau restore dari laptop, penyimpanan media yang persisten, deploy Next.js dengan systemd, dan preview HTTPS berpassword. [Panduan deploy Lightsail](DEPLOY_LIGHTSAIL.md)

## Penyegaran UI editorial

- Beranda memakai hero ilustratif baru dan kartu editorial mengikuti arah visual Velocity Club. Navigasi, footer, katalog, detail pemain dan raket, artikel, serta galeri pukulan memakai palet putih hangat, sage, dan evergreen. [Arah desain dan prompt aset](DESIGN.md)
- Admin Beranda menampilkan foto bawaan baru di pratinjau. Foto unggahan, teks, pilihan unggulan, dan pengaturan fokus tetap dipakai. Uji dengan database terpisah membuktikan bahwa foto unggahan dan fokus ponsel tampil setelah draft diterbitkan.
- Build, typecheck, 15 tes unit, empat tes integrasi, dan pemeriksaan HTTP pada 11 rute lulus. Tampilan beranda diperiksa pada 320, 390, 1280, dan 1440 piksel. Pencarian, tautan lewati konten, dan filter backhand diuji di browser.

## Galeri gaya pukulan

- `/strokes` menampilkan klip terbit dalam grid dengan filter Semua, Forehand, dan Backhand. Cuplikan MP4 berulang tanpa suara saat terlihat, dapat dijeda, dan mengikuti preferensi pengurangan gerakan. Pemutar klip penuh menampilkan kredit dan sumber.
- `/admin/klip` menyimpan forehand dengan analisis pose dan backhand untuk ditonton di galeri. Migrasi menetapkan klip yang sudah ada sebagai forehand. Pilot analisis hanya mengambil referensi forehand.
- Preview menggunakan cuplikan stok berlabel Demo ketika koleksi yang dipilih kosong. Data contoh tidak masuk ke analisis pose pemain. [Rekaman baseline](https://mixkit.co/free-stock-video/tennis-players-at-an-outdoor-court-869/) · [Rekaman samping](https://mixkit.co/free-stock-video/tennis-player-during-a-match-876/) · [Rekaman jarak dekat](https://mixkit.co/free-stock-video/man-playing-tennis-877/)
- Build, typecheck, 15 tes unit, empat tes integrasi katalog, dan lima migrasi dari database kosong lulus. Migrasi galeri juga diterapkan ke database utama lokal setelah backup. Pengujian memverifikasi draft, publikasi, streaming, penarikan backhand, serta filter, autoplay, jeda, dan pemutar penuh di browser. Galeri tampil dengan empat kolom di desktop dan dua kolom pada lebar 390 piksel.

Preview review pada port 8775 memakai hasil restore database lokal di luar iCloud (PostgreSQL port 55439) karena klaster di folder proyek mengalami timeout saat membaca berkas. Data sebelum migrasi sudah dicadangkan.

## Pilot analisis forehand

- `/analysis/forehand` membaca video 2–12 detik dengan MediaPipe di perangkat pengguna. Sistem memeriksa kualitas pelacakan dan membandingkan pose serta waktu fase dengan klip terbit dari sudut dan tangan dominan serupa. Hasil dapat dilihat berdampingan per fase. UI menyampaikan alasan ketika rekaman belum terbaca, koleksi kosong, atau kemiripan terlalu lemah.
- Admin mengelola MP4 utama dan cuplikan opsional, kredit, sumber, dan catatan izin melalui `/admin/klip`. Klip draft dan klip yang ditarik tetap terbatas pada admin. Profil pemain menyediakan bagian Gaya Pukulan. Cuplikan dapat diputar tanpa suara saat terlihat dan menyediakan tombol jeda serta mengikuti pengaturan pengurangan gerakan.
- Build, typecheck, 15 tes unit, empat tes integrasi katalog, dan empat migrasi bersih lulus. Migrasi klip juga berhasil di database utama lokal. Pengujian penyimpanan memeriksa draft, publikasi, penarikan, hak akses, validasi MP4, dan streaming byte range.
- Di browser, model lokal menolak klip terlalu pendek serta pose yang tertutup saat ayunan. Satu klip baseline berizin lolos di database uji, dianalisis lewat editor, disimpan sebagai draft, diterbitkan ke profil, dan ditarik kembali. Cuplikan berulang tanpa suara, kontrol jeda serta video penuh berfungsi, dan tombol fase mengarahkan kedua video ke waktu yang sama saat klip uji dibandingkan dengan versinya sendiri. Profil dan klip uji hanya dipakai di database uji. [Sumber klip QA](https://mixkit.co/free-stock-video/tennis-players-at-an-outdoor-court-869/)
- Halaman analisis pada lebar 390 piksel tidak meluber horizontal dan memakai `noindex`.
- Katalog utama menunggu rekaman pro berizin. Data simulasi dikecualikan dari pembanding pemain pro. Heuristik pencocokan membutuhkan penilaian pelatih pada beberapa rekaman per pemain sebelum perluasan ke backhand dan serve.

## Hasil dan verifikasi MVP lokal

- Katalog pemain menyediakan kategori ATP, WTA, dan Indonesia, filter, serta detail setup dan sumber. Katalog perlengkapan mencakup raket, senar, sepatu, grip, aksesori, dan merek. Pencarian menyatukan katalog dan artikel. Perbandingan menampilkan hingga tiga raket.
- Admin bisa membuat dan menerbitkan pemain, raket, merek, perlengkapan, dan artikel. Spesifikasi retail disunting terpisah dari setup pemain. Admin dapat memakai ulang media, mengatur titik fokus hero pada desktop dan ponsel, dan memeriksa aktivitas perubahan.
- Typecheck strict dan build produksi lulus pada salinan staging lokal. Tiga migrasi berjalan dari database kosong. Tujuh tes unit, empat tes integrasi PostgreSQL, serta uji HTTP untuk 24 rute publik dan tujuh pengalihan admin lulus.
- QA browser menguji penerbitan raket dengan berat 301 g, pemain dengan raket terkait dan tanggal observasi setup, artikel dengan foto cover, serta tautan merek dan senar. Foto baru diunggah ke pustaka, dipilih di editor raket, dan berhasil dimuat di halaman publik setelah terbit. Uji juga mencakup hasil crop hero, aktivitas admin, tanda — untuk nilai perbandingan yang hilang, lebar 390 piksel, dan `noindex` di preview.
- Skenario perubahan konten memakai database uji terpisah. Preview utama memakai database lokal yang sudah ada. Editor memiliki satu akun lokal, dan dataset contoh tetap berlabel simulasi.
- Beranda pada 1.440 piksel dan perbandingan pada 390 piksel tidak meluber secara horizontal. Area tabel perbandingan menerima fokus keyboard dan memiliki penanda header baris serta kolom. Audit aksesibilitas menyeluruh tercatat di tahap kesiapan peluncuran.
- [Checklist fitur dan halaman](../outputs/tennisspecs-checklist.md) mencatat fitur terverifikasi dan pekerjaan yang tersisa sebelum peluncuran.

## Hasil dan verifikasi editor konten

- `/admin` membuka editor Beranda, Pemain, Raket, dan Media setelah login lokal. Login memakai sesi PostgreSQL dengan cookie HttpOnly dan SameSite Strict.
- Editor memisahkan draft, pratinjau, dan publikasi. Beranda menerbitkan revisi baru. Pemain dan raket menerbitkan foto dan teks ke entri dengan URL yang sama, lalu kartu terkait membaca perubahan itu.
- Pustaka menyimpan dan dapat memakai ulang foto JPEG, PNG, dan WebP yang dinormalisasi ke JPEG. Aset yang belum terbit hanya dapat diakses lewat sesi admin.
- Migrasi berhasil dari database kosong dan saat menaikkan versi database lokal. Build, typecheck, dan empat tes integrasi katalog lulus. Login salah, login sukses, logout, unggah, pilih dari pustaka, draft, dan publikasi ketiga editor diuji di browser dengan database terpisah. Uji HTTP memastikan foto terbit tersedia, foto yang belum terbit mengembalikan 404 bagi pengunjung, dan data publik utama tetap memakai konten awal.
- [Checklist fitur dan halaman](../outputs/tennisspecs-checklist.md) memisahkan apa yang sudah tersedia di preview dari pekerjaan berikutnya.

## Hasil dan verifikasi Phase 3

- Prisma dan PostgreSQL memasok copy dan foto hero, kartu unggulan, pencarian, profil pemain, dan spesifikasi raket. Foto dan urutan kartu tersimpan dalam model yang dapat dipakai oleh editor di Phase 5.
- Draft dan publikasi bertanggal mendatang tersaring. Profil menampilkan nilai yang belum diketahui serta kedua laporan berbeda bersama sumbernya. Spesifikasi retail tetap berada pada tabel tersendiri.
- Migrasi berhasil dari database kosong. Seed ulang terverifikasi sebagai no-op. Empat tes integrasi, typecheck, build, dan HTTP 200/404 lulus. Preview tetap `noindex`.
- Pemeriksaan 390, 768, dan 1440 px memastikan gambar utama tampil dan tidak ada scroll horizontal pada tiga halaman. Alur pencarian, panel sumber dengan keyboard, dan navigasi raket terkait berfungsi.
- Foto hero terang tersedia di `public/images/tennis-campaign-v2.jpg`. Pembuatan aset tercatat di [catatan aset Phase 3](../outputs/phase-3-assets.md).

## Completed

- Reviewed master instruction and both visual references.
- Confirmed empty starting workspace and available local Node, npm, Git, and Docker tooling.
- Defined smallest viable MVP, user journeys, sitemap, architecture, data model, SEO, verification policy, design direction, standards, roadmap, risks, and phase acceptance criteria.
- Preserved visual references under `docs/references/` for internal study.
- Menyiapkan preview yang memuat hero, profil atlet fiktif, tabel spesifikasi, komponen sumber, palet, tipografi, dan status verifikasi di `outputs/design-system/`.
- Mencatat AWS sebagai preferensi deployment. Pilihan layanan, region, dan cakupan Terraform dievaluasi pada Phase 7.

## Hasil Phase 2

- Homepage di `/` memakai hero biru dan oranye, pencarian demo, serta akses ke profil dan raket unggulan. Layar kecil memakai aksen lime pada headline dan tombol utama.
- Profil `/players/nara-pradipta` menampilkan potret, setup, status per klaim, dan catatan sumber. Detail `/rackets/axis-98` menampilkan spesifikasi retail terpisah dan tautan ke pemain terkait.
- Data fiktif disimpan di `src/data/demo.ts`. Tiga rute diprarender dengan Next.js App Router dan TypeScript strict. Preview hanya disajikan secara lokal.
- Dua referensi terbaru tersimpan di `docs/references/`. Foto ilustratif berada di `public/images/` dan prompt tersimpan di [catatan aset Phase 2](../outputs/phase-2-assets.md).

## Verifikasi Phase 2

- `npm run typecheck` dan `npm run build` lulus dari instalasi bersih.
- Ketiga rute mengembalikan HTTP 200. Contoh slug tak dikenal mengembalikan HTTP 404. Metadata dan header preview menyatakan `noindex, nofollow`.
- Ketiga halaman diuji di browser pada lebar 390, 768, dan 1440 px. Seluruhnya tampil tanpa scroll horizontal dan gambar utama termuat melalui optimasi gambar Next.js.
- Pencarian menerima nama, kombinasi nama dan negara, serta model raket. Keadaan kosong dan tombol Hapus diuji. Fokus kembali ke kolom pencarian setelah dihapus. Skip link, pemilihan hasil dengan Enter, panel sumber dengan Enter dan Space, serta tautan pemain–raket diuji.

## Verifikasi Phase 1

- Review visual hero dan kartu profil dengan browser. Lebar 320, 390, 768, dan 1440 px tidak memerlukan scroll horizontal.
- Skip link memindahkan fokus ke konten. Tautan profil dan sistem desain menuju bagian yang sesuai. Enter dan Space membuka dan menutup panel sumber dengan indikator fokus 3 px.
- Kedua gambar termuat. Preview menyatakan `noindex, nofollow`. Pasangan warna utama dan status yang diukur mencapai rasio kontras minimum 4.5:1.

## Milestone berikutnya

Review alur lokal dan mulai kurasi data pro serta foto berizin. Pekerjaan peluncuran mencakup autentikasi produksi, peran editor, galeri serta crop di halaman detail, dan infrastruktur AWS setelah persetujuan.

