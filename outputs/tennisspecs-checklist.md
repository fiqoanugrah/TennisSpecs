# Checklist TennisSpecs

Centang berarti tersedia di preview lokal. Konten contoh berlabel simulasi. [Buka TennisSpecs](http://127.0.0.1:8775/)

## Halaman publik

- [x] `/` — hero, kartu unggulan, dan pintasan pencarian.
- [x] `/search` — pencarian pemain, raket, perlengkapan, merek, dan artikel.
- [x] `/players` — direktori, kategori ATP, WTA, dan Indonesia, filter negara, tur, dan merek raket, serta pengurutan.
- [x] `/players/[slug]` — profil, setup, riwayat versi, tanggal observasi, status klaim, dan sumber.
- [x] `/equipment` — hub perlengkapan. `/rackets`, `/strings`, `/shoes`, `/grips`, dan `/accessories` memiliki daftar dan halaman detail.
- [x] `/brands` dan `/brands/[slug]` — daftar, profil merek, dan produk terkait.
- [x] `/compare` — pilih dua atau tiga raket, bagikan URL, dan lihat spesifikasi retail dalam satuan yang konsisten. Nilai yang belum tersedia ditampilkan sebagai —.
- [x] `/articles` dan `/articles/[slug]` — daftar panduan, isi artikel, dan tautan ke pemain atau perlengkapan terkait.
- [x] `/methodology` — cara membaca status verifikasi dan sumber.
- [x] `/strokes` — galeri berfilter forehand dan backhand, cuplikan berulang, pemutar klip penuh, dan tautan profil.
- [x] `/analysis/forehand` — pilot analisis pose di browser, pencocokan dengan klip terbit yang sebanding, dan pemutaran berdampingan per fase.
- [x] Halaman 404, tampilan saat data gagal dimuat, dan `/api/health` untuk mengecek koneksi database.

## Halaman admin

- [x] `/admin/login` dan `/admin` — login satu editor lokal dan navigasi workspace.
- [x] `/admin/beranda` — edit copy, foto, titik fokus foto untuk desktop dan ponsel, serta pilihan unggulan.
- [x] `/admin/pemain` — buat profil atau edit profil yang ada, pilih raket, dan catat perubahan setup, status klaim, sumber, serta tanggal observasi.
- [x] `/admin/raket` — buat atau edit raket, foto, karakter, dan spesifikasi retail terstruktur.
- [x] `/admin/perlengkapan` dan `/admin/merek` — kelola senar, sepatu, grip, aksesori, dan mereknya.
- [x] `/admin/artikel` — tulis artikel, pilih cover, hubungkan ke katalog, dan terbitkan.
- [x] `/admin/media` — unggah dan pakai ulang JPEG, PNG, atau WebP hingga 8 MB. Catat deskripsi dan kredit foto.
- [x] `/admin/aktivitas` — lihat jejak aksi editor.
- [x] `/admin/klip` — siapkan draft MP4 forehand atau backhand, catat izin, terbitkan ke galeri dan profil pemain, dan tarik akses publik.

## Alur dan verifikasi

- [x] Simpan draft, periksa pratinjau, lalu terbitkan. Konten terbit muncul di kartu dan halaman terkait.
- [x] Tanpa sesi admin, rute editor dialihkan ke login. Foto yang belum terbit tetap terbatas pada admin.
- [x] Preview memakai `noindex`. `robots.txt`, sitemap, dan konfigurasi metadata disiapkan untuk peluncuran.
- [x] Typecheck, build, empat migrasi dari database kosong, 15 tes unit, dan empat tes integrasi PostgreSQL lulus pada pengujian terakhir.
- [x] Uji HTTP mencakup 24 rute publik, tujuh pengalihan admin, 404, robots, dan sitemap. QA browser mencakup publikasi raket, pemain, artikel, dan perlengkapan, unggah foto sampai tampil di halaman raket, crop hero, aktivitas, serta tampilan 390 piksel.
- [x] Uji pilot forehand dari video lokal sampai perbandingan fase, serta draft, autoplay, penarikan, dan akses klip di browser dengan database terpisah.

## Tersisa sebelum peluncuran

- [ ] Isi katalog dengan data pro yang terverifikasi dan foto dengan izin penggunaan.
- [ ] Tambah klip forehand dan backhand pro berizin. Uji kemiripan forehand bersama pelatih. Analisis backhand dan koleksi serve termasuk tahap lanjutan.
- [ ] Autentikasi produksi dan pengelolaan beberapa editor beserta perannya.
- [ ] Batasi hak akses akun database aplikasi, siapkan akun migrasi terpisah, dan terapkan pembaruan keamanan database serta dependensi.
- [ ] Galeri halaman detail, crop per penempatan kartu atau galeri, dan foto khusus tiap kartu.
- [ ] Siapkan penyimpanan media, backup dan uji pemulihan, monitoring, serta deployment AWS setelah persetujuan.

## Cara review

1. Buka pencarian atau katalog publik. Coba buka satu profil dan ikuti tautannya ke raket terkait.
2. Bandingkan dua raket. Periksa satuan dan tampilan nilai kosong.
3. Buka `/admin`, buat atau edit entri contoh, pilih foto, simpan draft, lalu cek pratinjau sebelum menerbitkan.
