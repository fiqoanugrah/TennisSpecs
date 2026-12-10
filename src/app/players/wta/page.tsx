import { PlayerDirectory, playerDescriptions } from "@/components/player-directory";
import type { CatalogQuery } from "@/data/directory";
import { pageMetadata } from "@/server/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({ title: "Pemain WTA", description: playerDescriptions.wta, path: "/players/wta" });

export default function WTAPlayersPage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  return <PlayerDirectory section="wta" searchParams={searchParams} />;
}
