import { ArticleEditor } from "../../editorial-ui";

export const metadata = { title: `Edit artikel` };

export default async function Page({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  return <ArticleEditor slug={(await params).slug} searchParams={searchParams} />;
}
