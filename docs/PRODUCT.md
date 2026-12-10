# Product Definition

## Ringkasan

TennisSpecs adalah database editorial perlengkapan tenis profesional: pengunjung dapat mencari pemain, memahami setup aktual mereka, membedakannya dari produk retail yang di-endorse, menelusuri sumber, lalu mempelajari implikasi teknisnya. Nilai utama tersedia tanpa registrasi.

## Sasaran pengguna

- Pemain rekreasional Indonesia, khususnya pemula dan intermediate.
- Equipment enthusiasts yang membutuhkan detail teknis dan provenance.
- Fans pemain ATP, WTA, dan atlet Indonesia.
- Pelatih dan kreator konten yang membutuhkan referensi terstruktur.

## Smallest viable MVP

MVP awal sebaiknya membuktikan satu loop bernilai tinggi: **cari pemain → buka profil → pahami setup → verifikasi sumber → jelajahi equipment terkait**.

Ruang lingkup peluncuran yang direkomendasikan:

1. Homepage editorial dengan global search dan featured players.
2. Player directory dengan search serta filter kategori, negara, dan brand.
3. Player profile dengan satu atau lebih setup bertanggal, claim-level verification, sumber, dan unknown states.
4. Racket serta string detail yang membedakan retail specs dan pro setup.
5. Perbandingan maksimal tiga raket dengan unit konsisten dan missing states.
6. Artikel editorial dasar yang menghubungkan player dan equipment pages.
7. Admin terbatas untuk player, equipment, setup, claim, source, dan article.

Target isi 20–30 profil, 30–50 raket, 20 senar, dan 10 artikel tetap menjadi target launch, tetapi tidak menjadi syarat prototype. Data nyata masuk bertahap sesuai kemampuan verifikasi.

## Di luar MVP

Akun publik, community feed, matchmaking, court booking, marketplace, payment, AI coaching, native app, recommendation engine kompleks, mass publishing, dan microservices.

## User journeys utama

### Menemukan setup pemain

Search atau directory → pilih pemain → lihat active setup → pahami retail vs actual/pro stock → cek status dan sumber → buka equipment terkait.

### Membandingkan raket

Equipment directory atau player profile → tambah hingga tiga raket → bandingkan hanya atribut tersedia → buka detail produk atau pemain terkait.

### Belajar memilih equipment

Search/SEO landing → artikel → konsep teknis → equipment/player examples → related comparison.

### Mengelola data

Admin sign-in → buat/edit entity → tambahkan claim dan source → tandai status → preview → publish → rekam histori.

## Sitemap awal

```text
/
├── players
│   ├── atp
│   ├── wta
│   ├── indonesia
│   └── [slug]
├── equipment
│   ├── rackets/[slug]
│   ├── strings/[slug]
│   ├── shoes/[slug]
│   └── accessories/[slug]
├── brands/[slug]
├── compare
├── articles/[slug]
├── search
├── methodology
└── admin
```

`/methodology` penting untuk menjelaskan definisi status, sumber, dan cara koreksi data.

