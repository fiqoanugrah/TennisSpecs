import { CatalogList } from "../catalog-ui";
import { requireAdmin } from "@/server/admin-auth";
import { getDb } from "@/server/db";

export default async function AdminRackets() {
  await requireAdmin();
  const rackets = await getDb().racket.findMany({
    orderBy: { name: "asc" },
    select: {
      slug: true, name: true, brand: true, isDemo: true, publishedAt: true,
      image: { select: { path: true, alt: true } },
      contentDraft: { select: { racketId: true } },
    },
  });

  return (
    <CatalogList
      kind="raket"
      title="Raket"
      description="Tambah raket atau edit foto, informasi produk, dan spesifikasi retail untuk perbandingan."
      items={rackets.map((racket) => ({
        slug: racket.slug,
        name: racket.name,
        subtitle: racket.brand,
        photo: racket.image,
        draft: Boolean(racket.contentDraft),
        isDemo: racket.isDemo,
        visible: Boolean(racket.publishedAt && racket.publishedAt <= new Date()),
      }))}
    />
  );
}
