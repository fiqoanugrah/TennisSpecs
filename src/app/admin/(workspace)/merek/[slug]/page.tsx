import { BrandEditor } from "../../editorial-ui";

export const metadata = { title: `Edit merek` };

export default async function Page({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  return <BrandEditor slug={(await params).slug} searchParams={searchParams} />;
}
