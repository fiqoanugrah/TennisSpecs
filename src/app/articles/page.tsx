import { ArticleCard, PublicationBreadcrumb, PublicationIntro } from "@/components/public-editorial";
import styles from "@/components/editorial.module.css";
import { listPublicArticles } from "@/server/editorial";
import { pageMetadata } from "@/server/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Artikel tenis",
  description: "Panduan membaca setup pemain dan memilih perlengkapan tenis.",
  path: "/articles",
});

export default async function ArticlesPage() {
  const articles = await listPublicArticles();
  return (
    <section className={`container ${styles.page}`}>
      <PublicationBreadcrumb entries={[{ label: "Artikel" }]} />
      <PublicationIntro kicker="Panduan TennisSpecs" title="Artikel tenis" description="Pelajari cara membaca setup pemain dan membandingkan perlengkapan dengan lebih jelas." />
      {articles.length ? <div className={styles.grid}>{articles.map((article) => <ArticleCard key={article.slug} article={article} />)}</div>
        : <p className={styles.empty}>Belum ada artikel terbit.</p>}
    </section>
  );
}
