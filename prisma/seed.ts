import "dotenv/config";
import { players, rackets } from "../src/data/demo";
import { getDb } from "../src/server/db";
import type { ClaimStatus } from "../src/generated/prisma/enums";
import { seedCatalogExpansion } from "./catalog-expansion-seed";
import { seedEditorial } from "./editorial-seed";

const homepageId = "phase-3-demo-homepage";
const publishedAt = new Date("2025-01-10T00:00:00.000Z");
const observedAt = new Date("2025-01-09T00:00:00.000Z");
const illustrationCredit = "Ilustrasi ImageGen untuk TennisSpecs";
const claimStatuses = {
  reported: "REPORTED",
  estimated: "ESTIMATED",
  unknown: "UNKNOWN",
} as const satisfies Record<(typeof players)[number]["claims"][number]["status"], ClaimStatus>;

const retailMeasurements: Record<string, { key: string; numericValue?: number; unit?: string }> = {
  "Berat tanpa senar": { key: "weight-unstrung", numericValue: 305, unit: "g" },
  "Head size": { key: "head-size", numericValue: 98, unit: "in2" },
  "Pola senar": { key: "string-pattern" },
  "Balance tanpa senar": { key: "balance-unstrung", numericValue: 320, unit: "mm" },
  Panjang: { key: "length", numericValue: 27, unit: "in" },
  Beam: { key: "beam", numericValue: 22, unit: "mm" },
};

async function seed() {
  const url = process.env.DATABASE_URL;
  if (!url || !["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname)) {
    throw new Error("Seed fiktif hanya dapat dijalankan pada PostgreSQL lokal.");
  }
  const db = getDb();

  try {
    const created = await db.$transaction(async (tx) => {
      const existing = await tx.homepageRevision.findUnique({ where: { id: homepageId }, select: { id: true } });
      if (existing) return false;

      const { image: racketPath, specs, character, ...racketDetails } = rackets[0];
      const racket = await tx.racket.create({
        data: {
          ...racketDetails,
          character: [...character],
          publishedAt,
          isDemo: true,
          image: { create: { path: racketPath, alt: `Ilustrasi raket ${racketDetails.name}`, credit: illustrationCredit } },
          specs: {
            create: specs.map((spec, position) => {
              const measurement = retailMeasurements[spec.label];
              if (!measurement) throw new Error(`Spesifikasi retail contoh belum dipetakan: ${spec.label}`);
              return { ...spec, ...measurement, position };
            }),
          },
        },
      });

      const { image: portraitPath, racketSlug, claims, ...playerDetails } = players[0];
      if (racketSlug !== racket.slug) throw new Error("Raket di setup contoh belum tersedia.");

      const player = await tx.player.create({
        data: {
          ...playerDetails,
          publishedAt,
          isDemo: true,
          portrait: { create: { path: portraitPath, alt: `Potret ilustratif ${playerDetails.name}`, credit: illustrationCredit } },
        },
      });

      const primarySource = await tx.source.create({ data: { label: "Catatan pengukuran simulasi A", isDemo: true } });
      const alternativeSource = await tx.source.create({ data: { label: "Catatan pengukuran simulasi B", isDemo: true } });
      const balanceClaim = claims.find((claim) => claim.label === "Balance tanpa senar");
      if (!balanceClaim) throw new Error("Klaim balance contoh belum tersedia.");

      await tx.playerSetup.create({
        data: {
          playerId: player.id,
          racketId: racket.id,
          version: 1,
          publishedAt,
          observedAt,
          claims: {
            create: [
              ...claims.map((claim, position) => ({
                key: claim.label.toLowerCase().replaceAll(" ", "-"),
                label: claim.label,
                value: claim.value,
                status: claimStatuses[claim.status],
                note: claim.note,
                position,
                evidence: claim.value === null ? undefined : { create: { sourceId: primarySource.id, observedAt } },
              })),
              {
                key: "balance-tanpa-senar",
                label: balanceClaim.label,
                value: "326 mm",
                status: "REPORTED",
                note: "Catatan simulasi kedua melaporkan hasil yang berbeda. Angka ini dipertahankan sebagai nilai alternatif.",
                position: claims.length,
                isPrimary: false,
                evidence: { create: { sourceId: alternativeSource.id, observedAt } },
              },
            ],
          },
        },
      });

      await tx.homepageRevision.create({
        data: {
          id: homepageId,
          headlinePrimary: "KNOW YOUR GEAR.",
          headlineSecondary: "OWN YOUR GAME.",
          eyebrow: "Behind every player is a setup.",
          description: "Bedah raket, senar, dan detail setup di balik permainan pro favoritmu.",
          hero: { create: { path: "/images/tennis-campaign-v2.jpg", alt: "", credit: illustrationCredit } },
          publishedAt,
          featuredPlayers: { create: { playerId: player.id, position: 0 } },
          featuredRackets: { create: { racketId: racket.id, position: 0 } },
        },
      });

      return true;
    });

    await seedCatalogExpansion(db);
    await seedEditorial(db);
    console.log(created ? "Data simulasi TennisSpecs siap." : "Data contoh tambahan diperiksa. Entri yang ada dipertahankan.");
  } finally {
    await db.$disconnect();
  }
}

seed().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Seed data simulasi gagal.");
  process.exitCode = 1;
});
