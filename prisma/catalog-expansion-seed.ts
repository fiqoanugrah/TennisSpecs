import type { PrismaClient } from "../src/generated/prisma/client";

const publishedAt = new Date("2025-01-11T00:00:00Z");
const credit = "Ilustrasi simulasi TennisSpecs";

type Measurement = { key: string; label: string; value: string; numericValue?: number; unit?: string };

const racketFixtures: { slug: string; name: string; brand: string; description: string; character: string[]; specs: Measurement[] }[] = [
  {
    slug: "meridian-100", name: "Meridian 100", brand: "Sirkuit Court",
    description: "Model simulasi untuk melihat posisi raket 100 in² dalam perbandingan katalog.", character: ["Serbaguna", "Pola 16 × 19"],
    specs: [
      { key: "weight-unstrung", label: "Berat tanpa senar", value: "290 g", numericValue: 290, unit: "g" },
      { key: "head-size", label: "Head size", value: "100 in²", numericValue: 100, unit: "in2" },
      { key: "balance-unstrung", label: "Balance tanpa senar", value: "325 mm", numericValue: 325, unit: "mm" },
      { key: "string-pattern", label: "Pola senar", value: "16 × 19" },
      { key: "beam", label: "Beam", value: "24 mm", numericValue: 24, unit: "mm" },
    ],
  },
  {
    slug: "tempo-105", name: "Tempo 105", brand: "Atelier Court",
    description: "Model simulasi dengan head size lebih besar. Beberapa spesifikasi sengaja belum diisi untuk memperlihatkan cara katalog menangani data kosong.", character: ["Ringan", "Head size besar"],
    specs: [
      { key: "weight-unstrung", label: "Berat tanpa senar", value: "275 g", numericValue: 275, unit: "g" },
      { key: "head-size", label: "Head size", value: "105 in²", numericValue: 105, unit: "in2" },
      { key: "string-pattern", label: "Pola senar", value: "16 × 19" },
    ],
  },
];

export async function seedCatalogExpansion(db: PrismaClient) {
  await db.$transaction(async (tx) => {
    for (const { specs, ...racket } of racketFixtures) {
      await tx.racket.upsert({ where: { slug: racket.slug }, update: {}, create: {
        ...racket, isDemo: true, publishedAt,
        image: { create: { path: "/images/axis-98.jpg", alt: `Ilustrasi raket simulasi ${racket.name}`, credit } },
        specs: { create: specs.map((spec, position) => ({ ...spec, position })) },
      } });
    }

    const slug = "sari-kencana";
    if (await tx.player.findUnique({ where: { slug }, select: { id: true } })) return;
    const first = await tx.racket.findUnique({ where: { slug: "tempo-105" }, select: { id: true, isDemo: true } });
    const current = await tx.racket.findUnique({ where: { slug: "meridian-100" }, select: { id: true, isDemo: true } });
    if (!first?.isDemo || !current?.isDemo) return;

    await tx.player.create({ data: {
      slug, name: "Sari Kencana", country: "Indonesia", tour: "WTA", hand: "Tangan kanan", isDemo: true, publishedAt,
      description: "Pemain fiktif untuk mencoba filter tur dan melihat pergantian setup dari waktu ke waktu.",
      portrait: { create: { path: "/images/tennis-campaign-v2.jpg", alt: "Ilustrasi atlet fiktif Sari Kencana", credit } },
      setups: { create: [
        { racketId: first.id, version: 1, publishedAt: new Date("2025-01-12T00:00:00Z"), observedAt: new Date("2025-01-10T00:00:00Z") },
        { racketId: current.id, version: 2, publishedAt: new Date("2025-06-12T00:00:00Z"), observedAt: new Date("2025-06-10T00:00:00Z"), claims: { create: {
          key: "tension-senar", label: "Tension senar", status: "UNKNOWN", position: 0, note: "Belum ada catatan stringing untuk contoh ini.",
        } } },
      ] },
    } });
  });
}
