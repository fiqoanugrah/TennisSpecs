# TennisSpecs

**Behind every player is a setup.**

TennisSpecs adalah platform intelligence perlengkapan tenis untuk menemukan setup raket, senar, tension, kustomisasi, sepatu, dan perlengkapan pemain profesional—dimulai dari komunitas tenis Indonesia.

**MVP lokal siap direview.** Pengunjung bisa menelusuri pemain dan perlengkapan, membandingkan raket, serta membaca artikel. Editor bisa membuat, meninjau, dan menerbitkan konten melalui `/admin`. Lihat [checklist fitur dan halaman](outputs/tennisspecs-checklist.md).

## Jalankan preview lokal

Gunakan Node.js 22.12+ atau 24 LTS. Jika memakai nvm, jalankan `nvm use` di folder proyek. Siapkan PostgreSQL lewat Docker Compose atau instalasi lokal.

```sh
npm ci
cp -n .env.example .env
docker compose up -d --wait postgres
npm run db:migrate
npm run db:seed
npm run admin:init
npm run dev
```

Jika PostgreSQL sudah terpasang di laptop, ganti langkah Docker dengan `npm run db:local`. Skrip membuat klaster development tersendiri di `work/postgres-local`. Kedua cara memakai `127.0.0.1:55438`. Jika instalasi PostgreSQL ada di lokasi lain, arahkan `TENNISSPECS_PG_BIN` ke folder bin PostgreSQL yang sesuai.

Buka [127.0.0.1:3000](http://127.0.0.1:3000) untuk menjalankan server dari terminal. [Preview review lokal](http://127.0.0.1:8775/) tersedia selama server review aktif.

Untuk preview tim di AWS, baca [panduan deploy Lightsail](docs/DEPLOY_LIGHTSAIL.md).

- `/search` mencari pemain, raket, perlengkapan, merek, dan artikel.
- `/players` menyediakan filter tur, negara, dan merek raket. Profil memuat versi setup, status klaim, dan sumber.
- `/equipment` menyediakan akses ke raket, senar, sepatu, grip, dan aksesori. Pilih dua atau tiga raket di `/compare` untuk membandingkan spesifikasi retail.
- `/brands`, `/articles`, dan `/methodology` menghubungkan katalog, panduan, serta cara membaca klaim.
- `/strokes` menampilkan galeri forehand dan backhand dengan cuplikan berulang di tiap kartu dan pemutar klip penuh.
- `/analysis/forehand` membuka pilot perbandingan gerakan dari video.

Jalankan `npm run typecheck` untuk memeriksa tipe. Jalankan `npm run build` lalu `npm start` untuk mencoba hasil build secara lokal. [Preview Phase 1](outputs/design-system/index.html) tersimpan sebagai referensi awal.

## Masuk editor lokal

Jalankan `npm run db:migrate` pada database lokal dan `npm run admin:init` untuk menyiapkan password pertama. Buka `.env` di VS Code, salin nilai `TENNISSPECS_ADMIN_PASSWORD`, dan masukkan di `/admin/login`. Jalankan ulang server jika konfigurasi baru ditambahkan setelah server berjalan. Perintah `admin:init` mempertahankan password yang sudah ada.

Menu admin mencakup Beranda, Pemain, Raket, Perlengkapan, Merek, Artikel, Media, dan Aktivitas. Buat atau pilih entri, simpan sebagai draft, periksa pratinjau, lalu terbitkan. Isi spesifikasi retail dari editor Raket dan klaim setup beserta sumbernya dari editor Pemain.

Unggah foto melalui Media atau langsung di editor. Gambar tersimpan di `work/media` secara default. Set `TENNISSPECS_MEDIA_DIR` jika server dijalankan dari salinan build dan perlu direktori media yang sama. Titik fokus foto hero dapat diatur terpisah untuk desktop dan ponsel.

## Galeri gaya pukulan dan analisis forehand

Pilih video satu forehand sepanjang 2–12 detik dari samping atau belakang. Analisis pose berjalan di browser. Video pengguna dan hasilnya berada di sesi halaman. Browser mencocokkan fase gerakan dengan klip referensi terbit yang punya sudut dan tangan dominan sama. Jika referensinya kosong atau kualitas gerak kurang, halaman menampilkan alasannya.

Admin menyiapkan klip dari `/admin/klip`. Pilih profil dan jenis pukulan, catat kredit serta izin, unggah MP4 utama dan cuplikan opsional 2–4 detik, lalu simpan draft. Jalankan analisis gerakan sebelum menyimpan forehand. Backhand bisa langsung disimpan. Setelah diperiksa dan diterbitkan, klip tampil di galeri dan profil pemain. Batas gabungan file 8 MiB. Klip admin tersimpan di `work/clips`. Set `TENNISSPECS_CLIP_DIR` ke direktori absolut jika menjalankan server dari salinan build.

Perintah `npm run dev` dan `npm run build` menyiapkan model MediaPipe untuk disajikan dari origin TennisSpecs. Unduhan pertama memerlukan koneksi internet. Referensi pro diisi melalui editor dengan izin penggunaan. Penilaian awal membandingkan pose dan waktu fase, dan masih perlu diuji dengan kumpulan klip yang ditinjau pelatih.

## Tes integrasi database

Buat database lokal terpisah dengan nama berakhiran `_test`, misalnya `tennisspecs_phase3_test`. Gunakan URL database tersebut untuk migrasi, seed, dan tes. Ganti URL contoh jika konfigurasi lokal berbeda.

```sh
export TEST_DATABASE_URL=postgresql://tennisspecs:tennisspecs_local@127.0.0.1:55438/tennisspecs_phase3_test
DATABASE_URL="$TEST_DATABASE_URL" npm run db:migrate
DATABASE_URL="$TEST_DATABASE_URL" npm run db:seed
npm run test:integration
```

Untuk tes unit, jalankan `node --conditions=react-server --import tsx --test tests/catalog-editor.test.ts tests/directory.test.ts tests/stroke-analysis.test.ts`.

## Mulai membaca

- [Product](docs/PRODUCT.md)
- [Design direction](docs/DESIGN.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database model](docs/DATABASE.md)
- [SEO strategy](docs/SEO.md)
- [Data and verification](docs/DATA_SOURCES.md)
- [Roadmap and acceptance criteria](docs/ROADMAP.md)
- [Decisions, assumptions, and open questions](docs/DECISIONS.md)
- [Progress](docs/PROGRESS.md)

## Milestone berikutnya

Pekerjaan menuju peluncuran mencakup data pro terverifikasi dan hak penggunaan foto, autentikasi produksi dengan pengelolaan editor, galeri dan crop per penempatan di halaman detail, serta infrastruktur AWS. Preview memakai satu akun admin lokal dan konten contoh.

