# TennisSpecs Agent Working Agreement

## Sebelum bekerja

1. Baca `README.md`, `docs/PROGRESS.md`, dan dokumen yang relevan.
2. Inspeksi kode dan perubahan pengguna sebelum mengedit.
3. Ikuti milestone yang sudah disetujui; minta persetujuan untuk perubahan arsitektur atau desain yang signifikan.
4. Pisahkan keputusan terkonfirmasi, proposal, dan asumsi.

## Engineering

- Gunakan TypeScript strict, modular monolith, dan solusi sederhana yang mudah dirawat.
- Pisahkan presentation, domain/business rules, data access, dan validation secukupnya.
- Validasi input eksternal, tangani error secara eksplisit, jangan pernah mengekspos secret.
- Jangan menambah dependency atau infrastruktur tanpa kebutuhan yang jelas.
- Jangan membangun akun publik, marketplace, booking, payment, microservices, Redis, Kubernetes, atau dedicated search engine pada MVP.

## Design

- Ikuti `docs/DESIGN.md` dan token yang telah disetujui.
- Homepage bersifat campaign/editorial; halaman detail mengutamakan keterbacaan data.
- Gunakan komponen tajam, whitespace, grid editorial, dan gerak yang halus; hindari generic SaaS cards, glassmorphism, dan dekorasi berlebihan.
- Pastikan mobile usable, keyboard accessible, dan hormati `prefers-reduced-motion`.

## Data integrity

- Dilarang mengarang spesifikasi pemain profesional.
- Tandai mock data dengan jelas dan jangan indeks ke search engine.
- Bedakan retail/manufacturer specs dari player-specific setup.
- Simpan sumber, tanggal observasi, status verifikasi, konflik, dan histori perubahan.
- Gunakan `verified`, `reported`, `estimated`, atau `unknown` pada level klaim bila praktis.

## Quality and safety

- Jalankan pemeriksaan yang relevan: format, typecheck, tests, build, accessibility, SEO, dan browser visual QA.
- Laporkan pemeriksaan yang gagal atau dilewati dengan jujur.
- Pertahankan perubahan pengguna; jangan force-push, rewrite history, menghapus data penting, atau memprovisikan resource berbayar tanpa izin.
- Jangan deploy production tanpa persetujuan Product Owner.
- Update `docs/PROGRESS.md` setelah task material selesai.

