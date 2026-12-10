import { PlayerDirectory, playerDescriptions } from "@/components/player-directory";
import type { CatalogQuery } from "@/data/directory";
import { pageMetadata } from "@/server/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({ title: "Direktori pemain", description: playerDescriptions.all, path: "/players" });

export default function PlayersPage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  return <PlayerDirectory section="all" searchParams={searchParams} />;
}
