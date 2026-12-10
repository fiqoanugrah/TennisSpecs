import Link from "next/link";
import { findCatalogMatches } from "@/data/catalog";
import { getSearchCatalog } from "@/server/catalog";
import { pageMetadata } from "@/server/seo";
import styles from "../reading.module.css";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({ title: "Pencarian", description: "Cari pemain, raket, perlengkapan, merek, dan artikel di TennisSpecs.", path: "/search", isDemo: true });

export default async function SearchPage({ searchParams }: {searchParams: Promise<{ q?: string | string[] }>}) {
  const { q } = await searchParams;
  const query = (typeof q === "string" ? q : q?.[0] ?? "").trim().slice(0, 120);
  const groups = query ? findCatalogMatches(await getSearchCatalog(), query) : [];
  const count = groups.reduce((total, { items }) => total + items.length, 0);

  return (
    <div className={`container ${styles.page}`}>
      <h1>Pencarian</h1>
      <p className={styles.lead}>Cari pemain, raket, perlengkapan, merek, atau artikel.</p>
      <form className={styles.searchForm} action="/search" role="search" aria-label="Pencarian katalog">
        <input name="q" type="search" aria-label="Kata kunci" defaultValue={query} maxLength={120} required />
        <button className="button button-primary" type="submit">Cari</button>
      </form>
      {!query ? <p>Masukkan kata kunci untuk mulai mencari.</p> : <p>{count ? `${count} hasil untuk “${query}”.` : `Tidak ada hasil untuk “${query}”. Coba kata kunci yang lebih singkat.`}</p>}
      <div className={styles.results}>
        {groups.map(({ title, items }) => (
          <section key={title} aria-label={`Hasil ${title.toLowerCase()}`}>
            <h2>{title}</h2>
            <ul>{items.map(({ href, name, detail, isDemo }) => <li key={href}><Link href={href}>{name}<small>{detail}{isDemo && " · Simulasi"}</small></Link></li>)}</ul>
          </section>
        ))}
      </div>
    </div>
  );
}
