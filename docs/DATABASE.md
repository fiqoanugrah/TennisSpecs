# Initial Data Model

## Principles

Manufacturer specs and player-specific claims are separate. Historical setups are immutable snapshots or versioned records. Unknown and conflicting claims remain representable. Evidence attaches to individual claims where practical.

## Core entities

| Entity | Purpose / key relationships |
|---|---|
| `Player` | Identity, slug, category, country, handedness, bio, links; has many setups. |
| `Country` | ISO identifiers and localized names. |
| `Brand` | Manufacturer identity and slug. |
| `EquipmentProduct` | Shared product identity, category, brand, generation, retail status. |
| `RacketSpec` | One-to-one manufacturer racket specifications with normalized units. |
| `StringSpec` | One-to-one string material, gauge, construction, and retail specs. |
| `PlayerSetup` | Player setup valid for an observed period; status, notes, published state. |
| `SetupItem` | Equipment used in a setup: racket, strings, shoe, grip, bag, apparel, etc. |
| `SetupClaim` | Atomic player-specific value such as static weight, tension, customization, or unknown. |
| `Source` | URL/citation metadata, publisher, accessed/observed dates, source type. |
| `ClaimEvidence` | Joins claim and source; quote/note locator, verification status, reviewer. |
| `Article` | Localizable editorial content, status, author, published dates. |
| `ArticleRelation` | Links article to players/products/brands. |
| `RetailerReference` | Product, retailer, currency, price, captured date, URL. |
| `AdminUser` | Protected CMS identity and role. |
| `AuditEvent` | Who changed what and when. |

## Important modeling decisions

- `EquipmentProduct` stores retail identity; `SetupClaim` stores actual observed player customization.
- Values with units use normalized numeric columns plus display/source value where needed; never compare incompatible units silently.
- `verification_status` is an enum: `VERIFIED`, `REPORTED`, `ESTIMATED`, `UNKNOWN`.
- Conflicts are preserved as multiple claims/evidence records, with a selected published interpretation and editorial note.
- Localizable copy should use translation tables when a second language is introduced; avoid premature JSON translation blobs in MVP.
- Slugs are stable and unique; deleted/published content should support redirects or archival status.

## Relationship sketch

```text
Player ──< PlayerSetup ──< SetupItem >── EquipmentProduct >── Brand
                         └─< SetupClaim ──< ClaimEvidence >── Source
EquipmentProduct ── RacketSpec | StringSpec
EquipmentProduct ──< RetailerReference
Article ──< ArticleRelation >── Player | EquipmentProduct | Brand
AdminUser ──< AuditEvent
```

## Implementasi Phase 3

- `prisma/schema.prisma` dan migrasi awal menjalankan potongan katalog yang dipakai preview. `Racket` menjadi jenis produk pertama. Merek dan negara disimpan sebagai teks pada tahap ini.
- `RacketSpec` menyimpan nilai tampilan serta pasangan angka dan satuan untuk metrik seperti berat, balance, dan head size. Setup atlet tetap disimpan dalam `PlayerSetup` dan `SetupClaim`.
- `PlayerSetup` memiliki versi dan tanggal publikasi. Klaim dengan key yang sama dapat memiliki beberapa nilai dari sumber berbeda. Indeks parsial membatasi satu klaim utama dan constraint menjaga nilai `UNKNOWN` tetap kosong.
- `MediaAsset` menyimpan lokasi, alt text, kredit, dan dimensi opsional. Foto hero, pemain, dan raket merujuk aset yang sama bila diperlukan. Preview lokal memakai file di `public/images/`. Upload, galeri, dan posisi crop per pemakaian masuk alur admin.
- `HomepageRevision` menyimpan copy dan referensi aset hero. Rangkaian `FeaturedPlayer` dan `FeaturedRacket` menyimpan urutan entitas, sehingga judul, foto utama, dan spesifikasi kartu mengikuti datanya. Revisi dengan `publishedAt` kosong tersimpan sebagai draft.
- `src/server/catalog.ts` menyaring record draft dan record dengan tanggal publikasi di masa depan. Pencarian di browser menerima proyeksi publik yang hanya memuat ringkasan pemain dan raket.
- Seed fiktif dibatasi ke database loopback. Menjalankannya lagi mempertahankan data yang sudah ada.

## Editor konten lokal

- Revisi beranda yang disimpan oleh editor memiliki `publishedAt` kosong. Publikasi membuat snapshot baru dengan tanggal terbit. Data unggulan dan aset ikut disimpan dalam transaksi.
- `PlayerContentDraft` dan `RacketContentDraft` menyimpan foto dan teks versi kerja, satu draft per entri. Publikasi memperbarui entri publik dan menghapus draft dalam satu transaksi. Riwayat setup dan spesifikasi retail memiliki siklus editorial tersendiri.
- `AdminSession` menyimpan digest token sesi dan waktu kedaluwarsa. Password editor lokal berasal dari konfigurasi lingkungan.
- Media unggahan tersimpan di direktori kerja. Metadata tinggal di `MediaAsset`. Rute media melayani akses publik ketika foto dirujuk oleh konten terbit, dan sesi admin mengizinkan pratinjau aset lain.

