import { BrandEditor } from "../../editorial-ui";

export const metadata = { title: `Tambah merek` };

export default function Page({ searchParams }: { searchParams: Promise<{ status?: string | string[] }> }) {
  return <BrandEditor slug={null} searchParams={searchParams} />;
}
