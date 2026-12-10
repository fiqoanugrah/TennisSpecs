import { PlayerDirectory, playerDescriptions } from "@/components/player-directory";
import type { CatalogQuery } from "@/data/directory";
import { pageMetadata } from "@/server/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({ title: "Pemain ATP", description: playerDescriptions.atp, path: "/players/atp" });

export default function ATPPlayersPage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  return <PlayerDirectory section="atp" searchParams={searchParams} />;
}
