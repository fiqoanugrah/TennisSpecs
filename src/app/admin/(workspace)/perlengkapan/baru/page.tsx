import { EquipmentEditor } from "../../editorial-ui";

export const metadata = { title: `Tambah perlengkapan` };

export default function Page({ searchParams }: { searchParams: Promise<{ status?: string | string[] }> }) {
  return <EquipmentEditor slug={null} searchParams={searchParams} />;
}
