import { ArticleEditor } from "../../editorial-ui";

export const metadata = { title: `Tulis artikel` };

export default function Page({ searchParams }: { searchParams: Promise<{ status?: string | string[] }> }) {
  return <ArticleEditor slug={null} searchParams={searchParams} />;
}
