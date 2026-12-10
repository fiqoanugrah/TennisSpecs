import { requireAdmin } from "@/server/admin-auth";
import { listMediaAssets } from "@/server/admin-media";
import { createPlayerDraft } from "../../catalog-actions";
import { NewCatalogEntry } from "../../catalog-ui";

export default async function NewPlayer({ searchParams }: {
  searchParams: Promise<{ status?: string | string[]; message?: string | string[] }>;
}) {
  await requireAdmin();
  const [{ status, message }, assets] = await Promise.all([searchParams, listMediaAssets()]);
  return <NewCatalogEntry kind="pemain" assets={assets} save={createPlayerDraft} status={status} message={message} />;
}
