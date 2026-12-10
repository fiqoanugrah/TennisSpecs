import { requireAdmin } from "@/server/admin-auth";
import { listMediaAssets } from "@/server/admin-media";
import { availableBrands } from "@/server/catalog-editor";
import { getDb } from "@/server/db";
import { createRacketDraft } from "../../catalog-actions";
import { NewCatalogEntry } from "../../catalog-ui";

export default async function NewRacket({ searchParams }: {
  searchParams: Promise<{ status?: string | string[]; message?: string | string[] }>;
}) {
  await requireAdmin();
  const [{ status, message }, assets, brands] = await Promise.all([searchParams, listMediaAssets(), availableBrands(getDb())]);
  return <NewCatalogEntry kind="raket" assets={assets} save={createRacketDraft} status={status} message={message} brands={brands} />;
}
