import { CatalogList } from "../catalog-ui";
import { requireAdmin } from "@/server/admin-auth";
import { getDb } from "@/server/db";

export default async function AdminPlayers() {
  await requireAdmin();
  const players = await getDb().player.findMany({
    orderBy: { name: "asc" },
    select: {
      slug: true, name: true, country: true, tour: true, isDemo: true, publishedAt: true,
      portrait: { select: { path: true, alt: true } },
      contentDraft: { select: { playerId: true } },
    },
  });

  return (
    <CatalogList
      kind="pemain"
      title="Pemain"
      description="Tambah profil atau edit identitas, foto, setup, dan sumber pada pemain yang sudah ada."
      items={players.map((player) => ({
        slug: player.slug,
        name: player.name,
        subtitle: `${player.country} · ${player.tour}`,
        photo: player.portrait,
        draft: Boolean(player.contentDraft),
        isDemo: player.isDemo,
        visible: Boolean(player.publishedAt && player.publishedAt <= new Date()),
      }))}
    />
  );
}
