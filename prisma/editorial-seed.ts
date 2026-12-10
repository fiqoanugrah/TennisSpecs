import type { Prisma, PrismaClient } from "../src/generated/prisma/client";

const publishedAt = new Date("2025-01-10T00:00:00.000Z");

const items = [
  {
    slug: "axis-spin-125", category: "STRING", name: "Axis Spin 125",
    description: "Senar fiktif untuk memperlihatkan cara katalog menampilkan material dan ukuran senar.",
    specifications: ["Material: Poliester (simulasi)", "Diameter: 1,25 mm (simulasi)", "Warna: Biru (simulasi)"],
  },
  {
    slug: "axis-court-one", category: "SHOE", name: "Axis Court One",
    description: "Sepatu tenis fiktif untuk memperlihatkan informasi permukaan lapangan dan jenis sol.",
    specifications: ["Permukaan: Lapangan keras (simulasi)", "Sol luar: Karet (simulasi)"],
  },
  {
    slug: "axis-grip-soft", category: "GRIP", name: "Axis Grip Soft",
    description: "Overgrip raket fiktif sebagai contoh kartu dan spesifikasi grip.",
    specifications: ["Jenis: Overgrip (simulasi)", "Isi: 3 lembar (simulasi)"],
  },
  {
    slug: "axis-bag-six", category: "ACCESSORY", name: "Axis Bag Six",
    description: "Tas raket fiktif sebagai contoh aksesori yang dapat ditambahkan ke katalog.",
    specifications: ["Jenis: Tas raket (simulasi)", "Kapasitas: 6 raket (simulasi)"],
  },
] satisfies Omit<Prisma.EquipmentItemCreateManyInput, "brandId" | "publishedAt">[];

const articles = [
  {
    slug: "cara-membaca-setup-pemain", title: "Cara membaca setup pemain",
    summary: "Cek versi setup, tanggal observasi, dan sumber sebelum memakai satu angka sebagai acuan.",
    relatedPlayerSlug: "nara-pradipta", relatedRacketSlug: "axis-98",
    body: [
      "Mulai dari judul profil dan tanggal observasi. Satu pemain bisa memiliki lebih dari satu catatan, jadi tanggal membantu menempatkan angka pada konteksnya.",
      "## Ikuti status dan sumber",
      "Buka Catatan sumber pada profil pemain. Jika sumber melaporkan dua angka berbeda, baca keduanya bersama catatan dan tanggalnya. Simpan tautan ke sumber saat kamu mendokumentasikan setup sendiri.",
      "## Periksa model retail",
      "Nama produk di halaman raket merujuk model retail. Catatan pada profil pemain dapat menjelaskan modifikasi atau informasi yang masih belum diketahui. Gunakan profil simulasi Nara untuk mencoba alur ini.",
    ].join("\n\n"),
  },
  {
    slug: "catatan-senar-untuk-setup-sendiri", title: "Membuat catatan senar untuk setup sendiri",
    summary: "Catat nama senar, tanggal, satuan, dan perubahan yang kamu lakukan dari satu pemasangan ke pemasangan berikutnya.",
    relatedEquipmentSlug: "axis-spin-125",
    body: [
      "Mulai dengan mencatat tanggal pemasangan, model raket, nama senar, angka tension yang diminta, dan satuannya. Jika memakai senar berbeda untuk arah vertikal dan horizontal, catat keduanya secara terpisah.",
      "## Buat catatan yang bisa dibandingkan",
      "Gunakan format dan satuan yang sama setiap kali. Catat hal yang kamu ubah dan kapan kamu mencoba raket itu. Simpan pengamatan tentang rasa pukulan dalam kolom terpisah agar mudah dibaca kembali.",
      "## Kenali batas catatan",
      "Jika kamu tidak ingat salah satu angka, beri label belum diketahui. Kartu senar simulasi di bawah memperlihatkan bentuk informasi produk yang bisa dirujuk saat mengisi catatan.",
    ].join("\n\n"),
  },
] satisfies Prisma.ArticleCreateManyInput[];

export async function seedEditorial(db: PrismaClient) {
  await db.$transaction(async (tx) => {
    await tx.brand.createMany({ data: [{
      slug: "atelier-court", name: "Atelier Court",
      description: "Merek fiktif untuk mendemonstrasikan hubungan raket dan perlengkapan dalam katalog TennisSpecs.",
      isDemo: true, publishedAt,
    }], skipDuplicates: true });
    const brand = await tx.brand.findUnique({ where: { slug: "atelier-court" }, select: { id: true, isDemo: true } });
    const brandId = brand?.isDemo ? brand.id : undefined;
    await tx.equipmentItem.createMany({ data: items.map((item) => ({ ...item, brandId, isDemo: true, publishedAt })), skipDuplicates: true });
    await tx.article.createMany({ data: articles.map((article) => ({ ...article, isDemo: true, publishedAt })), skipDuplicates: true });
  });
}
