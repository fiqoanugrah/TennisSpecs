import { notFound } from "next/navigation";
import { ArticleDetail } from "@/components/public-editorial";
import { articlePath } from "@/data/editorial";
import { getPublicArticle } from "@/server/editorial";
import { pageMetadata } from "@/server/seo";

export const dynamic = "force-dynamic";
export default ArticleDetail;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const article = await getPublicArticle((await params).slug);
  if (!article) notFound();
  return pageMetadata({ title: article.title, description: article.summary, path: articlePath(article.slug), isDemo: article.isDemo });
}
