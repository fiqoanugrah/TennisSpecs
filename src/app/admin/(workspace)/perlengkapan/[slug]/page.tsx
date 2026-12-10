import { EquipmentEditor } from "../../editorial-ui";

export const metadata = { title: `Edit perlengkapan` };

export default async function Page({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  return <EquipmentEditor slug={(await params).slug} searchParams={searchParams} />;
}
