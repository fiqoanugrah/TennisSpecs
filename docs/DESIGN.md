# Design Direction

## Creative thesis

TennisSpecs menggabungkan energi campaign olahraga premium dengan ketelitian lembar spesifikasi. Homepage menonjolkan fotografi atlet dan tipografi editorial. Halaman detail memudahkan pembaca menemukan spesifikasi, status klaim, dan sumber.

Referensi *Tennis — Premium Sports Equipment Landing Page Design* mengarahkan komposisi desktop dengan potret atlet, biru kobalt elektrik, dan aksen oranye hangat. Referensi *Tennis World* mengarahkan hierarki di ponsel dengan panel biru, aksen lime pada informasi penting, dan kontrol ringkas. Referensi awal Chalobah tetap menjadi acuan untuk menata identitas atlet dan ringkasan setup.

## Fondasi visual Phase 3

- Referensi Tennis World menjadi acuan palet aktif. Electric Blue `#087DE4` dan Court Blue `#075CC6` membentuk area hero. Tennis Lime `#D1F94E` menandai tindakan dan metrik. White Sky `#F5FAFF` dan Sky `#E9F4FF` menjaga kartu dan halaman detail tetap terang.
- Foto atlet baru memakai lapangan biru dengan pencahayaan siang. Bidang biru solid menjaga teks kontras pada layar kecil.
- Anton untuk headline besar, Barlow Condensed untuk heading komponen, Inter untuk isi, dan IBM Plex Mono untuk spesifikasi dan label.
- Pakai garis pemisah tipis, grid editorial, dan ruang antarbagian yang mengikuti lebar layar. Bentuk membulat dipakai pada label, statistik, dan kontrol ringkas. Fotografi tetap punya tepi yang tegas.

## Arah halaman

- Homepage membuka dengan headline `KNOW YOUR GEAR. OWN YOUR GAME.`, foto editorial atlet di lapangan biru, serta tautan untuk menjelajahi pemain dan raket. Pencarian memberi akses langsung ke detail dari nama pemain atau perlengkapan.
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
| CTA | Lime dengan teks gelap untuk tindakan utama. Tindakan sekunder memakai garis tepi dan warna yang kontras dengan latarnya. |
| Kartu profil | Identitas, potret, dan spesifikasi ringkas. Grid menyesuaikan layar kecil agar nama, metrik, dan tautan mudah dipindai. |
| Tabel spesifikasi | Header kolom dan baris, satuan eksplisit, dan status per klaim. Nilai kosong memakai teks “Belum diketahui”. |
| Panel sumber | Disclosure yang dapat dibuka dengan Enter atau Space. Isi produksi menampilkan sumber, tanggal observasi, dan catatan yang tersedia. |

[Preview desain Phase 1](../outputs/design-system/index.html) dan [catatan asetnya](../outputs/design-system/ASSETS.md) menyimpan versi awal untuk referensi.

## Asset policy

Gunakan foto berlisensi atau aset yang memiliki izin. Prototype boleh memakai placeholder yang ditandai jelas. Referensi visual disimpan untuk internal design study dan tidak dipublikasikan sebagai aset situs.

Nara Pradipta dan Axis 98 merupakan entitas fiktif untuk menguji alur profil dan detail raket. Angka dan status klaim pada prototype merupakan simulasi.

