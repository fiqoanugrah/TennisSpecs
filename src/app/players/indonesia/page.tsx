import { PlayerDirectory, playerDescriptions } from "@/components/player-directory";
import type { CatalogQuery } from "@/data/directory";
import { pageMetadata } from "@/server/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({ title: "Pemain Indonesia", description: playerDescriptions.indonesia, path: "/players/indonesia" });

export default function IndonesiaPlayersPage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  return <PlayerDirectory section="indonesia" searchParams={searchParams} />;
}
