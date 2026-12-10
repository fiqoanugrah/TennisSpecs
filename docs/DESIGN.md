# Design Direction

## Creative thesis

TennisSpecs menggabungkan energi campaign olahraga premium dengan ketelitian lembar spesifikasi. Homepage menonjolkan fotografi atlet dan tipografi editorial. Halaman detail memudahkan pembaca menemukan spesifikasi, status klaim, dan sumber.

Referensi *Tennis — Premium Sports Equipment Landing Page Design* mengarahkan komposisi desktop dengan potret atlet, biru kobalt elektrik, dan aksen oranye hangat. Referensi *Tennis World* mengarahkan hierarki di ponsel dengan panel biru, aksen lime pada informasi penting, dan kontrol ringkas. Referensi awal Chalobah tetap menjadi acuan untuk menata identitas atlet dan ringkasan setup.

## Arah visual terbaru

Referensi Velocity Club mengarahkan komposisi olahraga editorial. Beranda memakai foto besar dalam bingkai membulat, teks Inter dengan spasi huruf rapat, kartu pemain dan raket dengan proporsi berbeda, dan ruang kosong antarbagiannya. Palet pada beranda, navigasi, galeri pukulan, dan katalog memakai putih hangat `#f8f7f2`, tinta `#162019`, hijau evergreen `#1d3930`, dan sage `#dce9dc`.

Beranda tetap menampilkan teks, pilihan pemain dan raket, foto, dan titik fokus dari Admin Beranda. Aset bawaan untuk hero contoh kini memakai ilustrasi atlet tenis fiktif. Gaya Pukulan dan analisis forehand memakai tautan dan label yang menjelaskan tujuannya.

## Fondasi visual Phase 3

- Pada Phase 3, referensi Tennis World mengarahkan palet berbasis biru dan lime. Electric Blue `#087DE4` dan Court Blue `#075CC6` membentuk area hero. Tennis Lime `#D1F94E` menandai tindakan dan metrik. White Sky `#F5FAFF` dan Sky `#E9F4FF` menjaga kartu dan halaman detail tetap terang.
- Foto atlet baru memakai lapangan biru dengan pencahayaan siang. Bidang biru solid menjaga teks kontras pada layar kecil.
- Anton untuk headline besar, Barlow Condensed untuk heading komponen, Inter untuk isi, dan IBM Plex Mono untuk spesifikasi dan label.
- Pakai garis pemisah tipis, grid editorial, dan ruang antarbagian yang mengikuti lebar layar. Bentuk membulat dipakai pada label, statistik, dan kontrol ringkas. Fotografi tetap punya tepi yang tegas.

## Arah halaman

- Homepage membuka dengan headline `Know your gear. Own your game.`, foto editorial pembuka, dan tautan ke setup pemain, katalog, serta galeri pukulan. Pencarian memberi akses langsung ke detail dari nama pemain atau perlengkapan.
- Profil pemain menempatkan potret dan identitas di dekat ringkasan setup. Tabel memuat klaim, ketidakpastian, dan catatan sumber. Raket terkait bisa dibuka langsung dari profil.
- Detail raket menonjolkan foto produk dan spesifikasi retail simulasi. Tautan balik ke profil membantu pembaca mengaitkan produk dengan contoh setup atlet.

## Interaction and accessibility

- Body minimal 16px; labels umum minimal 14px; mono metadata 12–13px hanya bila sekunder.
- Keyboard navigation, visible focus, semantic headings, alt text, sufficient contrast, dan 44px touch targets.
- Motion hanya untuk reveal, image depth, dan feedback; nonessential motion dinonaktifkan lewat reduced-motion.
- Important copy tidak ditanam dalam image.

## Komponen dasar

| Komponen | Acuan implementasi |
| --- | --- |
| Header | Wordmark, navigasi singkat, skip link, dan fokus yang terlihat. |
| Hero | Foto atlet, komposisi asimetris, dan kontras yang menjaga keterbacaan headline. Potongan foto menyesuaikan layar kecil. |
| CTA | Kontrol bentuk pil dengan kontras yang jelas terhadap foto atau bidang latar. Ikon panah mendampingi label tindakan. |
| Kartu profil | Identitas, potret, dan spesifikasi ringkas. Grid menyesuaikan layar kecil agar nama, metrik, dan tautan mudah dipindai. |
| Tabel spesifikasi | Header kolom dan baris, satuan eksplisit, dan status per klaim. Nilai kosong memakai teks “Belum diketahui”. |
| Panel sumber | Disclosure yang dapat dibuka dengan Enter atau Space. Isi produksi menampilkan sumber, tanggal observasi, dan catatan yang tersedia. |

[Preview desain Phase 1](../outputs/design-system/index.html) dan [catatan asetnya](../outputs/design-system/ASSETS.md) menyimpan versi awal untuk referensi.

## Asset policy

Gunakan foto berlisensi atau aset yang memiliki izin. Prototype boleh memakai placeholder yang ditandai jelas. Referensi visual disimpan untuk internal design study dan tidak dipublikasikan sebagai aset situs.

Nara Pradipta dan Axis 98 merupakan entitas fiktif untuk menguji alur profil dan detail raket. Angka dan status klaim pada prototype merupakan simulasi.

Foto pembuka [tennis-editorial-hero.webp](../public/images/tennis-editorial-hero.webp) dibuat dengan ImageGen bawaan, lalu diekspor sebagai WebP 1902 × 827 piksel. Prompt yang digunakan tercatat di bawah.

```text
Use case: photorealistic-natural.
Asset: widescreen editorial sports photography for the TennisSpecs website hero, composed as an approximately 2.3:1 panoramic web banner.
At court level on a muted green outdoor hardcourt, a single original fictional adult female tennis athlete is caught mid-forehand. She wears a contemporary ivory tennis polo and deep pine-green tennis skirt or shorts, all unbranded. Authentic play and natural body mechanics, true-to-life proportions and hands, one recognizable regulation tennis racket held correctly. Include a small unobtrusive ball only if its position naturally fits the swing.
Composition: place the athlete’s head and torso centered around 72% of the width, visually concentrated on the right. Leave room above her head and keep her essential action and racket away from the outer edges so the composition survives narrower crops. Keep the left 45% open and low detail with clear darker blue sky and a low shaded pine-green court edge, suitable behind a white website headline added separately. Court-level angle, a small amount of distant olive-green trees, minimal unobtrusive setting. Warm bright afternoon daylight, clear blue sky, natural warm highlights and shadows, crisp textile and court textures. Understated editorial sports campaign photography with naturally flowing hair and clothing.
No overlays, no text, no logos or identifiable brands, no watermark, no graphic elements, no interface, no extra people.
```

