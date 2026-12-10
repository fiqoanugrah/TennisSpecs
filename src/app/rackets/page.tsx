import { CatalogCard, CatalogFilters, CatalogMasthead, CatalogSelect, EmptyCatalog, optionList } from "@/components/public-directory";
import styles from "@/components/public-directory.module.css";
import { racketPath } from "@/data/catalog";
import { comparePath, comparisonValue, headSizeOptions, racketMetrics, racketSort, weightOptions, type CatalogQuery } from "@/data/directory";
import { getRacketDirectory } from "@/server/public-directory";
import { pageMetadata } from "@/server/seo";

const description = "Saring raket tenis berdasarkan merek, berat tanpa senar, atau ukuran kepala, lalu bandingkan spesifikasinya.";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata({ title: "Katalog raket", description, path: "/rackets" });

export default async function RacketsPage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const { rackets, brands, selected } = await getRacketDirectory(await searchParams);

  return (
    <div className={styles.page}>
      <CatalogMasthead title="Katalog raket" description={description} action={{ href: comparePath(), label: "Bandingkan raket" }} />
      <div className="container">
        <CatalogFilters path="/rackets" q={selected.q} placeholder="Cari model atau merek" resultCount={`${rackets.length} raket ditemukan`}>
          <CatalogSelect label="Merek" name="brand" value={selected.brand} options={optionList(brands)} placeholder="Semua merek" />
          <CatalogSelect label="Berat tanpa senar" name="weight" value={selected.weight} options={weightOptions} placeholder="Semua berat" />
          <CatalogSelect label="Ukuran kepala" name="head" value={selected.headSize} options={headSizeOptions} placeholder="Semua ukuran" />
          <CatalogSelect label="Urutkan" name="sort" value={selected.sort} options={racketSort} />
        </CatalogFilters>

        {rackets.length > 0 ? (
          <ul className={styles.grid} aria-label="Hasil raket">
            {rackets.map((racket) => {
              const summary = racketMetrics.slice(0, 2).map((metric) => comparisonValue(racket.specs, metric)).filter(Boolean).join(" · ");
              return (
                <li key={racket.slug}>
                  <CatalogCard
                    title={racket.name}
                    description={racket.brand}
                    subtitle={summary || undefined}
                    image={racket.image}
                    href={racketPath(racket.slug)}
                    compareHref={comparePath(racket.slug)}
                    isDemo={racket.isDemo}
                  />
                </li>
              );
            })}
          </ul>
        ) : <EmptyCatalog title="Raket belum ditemukan" description="Coba model lain atau reset filter untuk melihat pilihan yang tersedia." />}
      </div>
    </div>
  );
}
