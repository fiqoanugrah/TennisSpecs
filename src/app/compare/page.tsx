import Image from "next/image";
import Link from "next/link";
import { CatalogMasthead, CatalogSelect, EmptyCatalog } from "@/components/public-directory";
import styles from "@/components/public-directory.module.css";
import { isUploadedImage, racketPath } from "@/data/catalog";
import { comparisonValue, racketMetrics, type CatalogQuery } from "@/data/directory";
import { getRacketComparison } from "@/server/public-directory";
import { pageMetadata } from "@/server/seo";

const description = "Bandingkan dua atau tiga raket berdasarkan spesifikasi retail dengan satuan yang sama.";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata({ title: "Bandingkan raket", description, path: "/compare" });

export default async function ComparePage({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const { availableRackets, fields, rackets, hasDuplicates, hasUnavailable } = await getRacketComparison(await searchParams);
  const options = availableRackets.map(({ slug, brand, name, isDemo }) => ({
    value: slug,
    label: `${brand} · ${name}${isDemo ? " (simulasi)" : ""}`,
  }));
  const metrics = racketMetrics.map((metric) => ({
    ...metric,
    measurements: rackets.map((racket) => ({ slug: racket.slug, value: comparisonValue(racket.specs, metric) })),
  })).filter(({ measurements }) => measurements.some(({ value }) => value !== null));

  return (
    <div className={styles.page}>
      <CatalogMasthead title="Bandingkan raket" description={description} action={{ href: "/rackets", label: "Buka katalog raket" }} />
      <div className="container">
        {options.length > 1 && (
          <form action="/compare" method="get" className={`${styles.filters} ${styles.compareFilters}`} aria-label="Pilih raket pembanding">
            {fields.map(({ field, slug }, index) => (
              <CatalogSelect key={field} label={index === 2 ? "Raket ketiga (opsional)" : `Raket ${index + 1}`} name={field} value={slug} options={options} placeholder="Pilih raket" />
            ))}
            <div className={styles.formActions}>
              <button className="button button-primary" type="submit">Bandingkan pilihan</button>
              <Link className={styles.clearLink} href="/compare">Reset pilihan</Link>
            </div>
          </form>
        )}

        {(hasDuplicates || hasUnavailable) && (
          <div role="status" className={styles.notice}>
            {hasDuplicates && <p>Pilihan yang sama ditampilkan satu kali.</p>}
            {hasUnavailable && <p>Sebagian raket belum dapat dipilih. Gunakan pilihan yang ada di katalog.</p>}
          </div>
        )}

        {rackets.length > 1 ? (
          <section className={styles.comparison} aria-labelledby="comparison-title">
            <h2 id="comparison-title">Spesifikasi retail</h2>
            <p>Tanda — berarti data belum tersedia dalam satuan perbandingan.</p>
            <p id="comparison-scroll" className={styles.scrollHint}>Geser tabel ke samping untuk melihat raket lain.</p>
            {metrics.length > 0 ? (
              <div role="region" aria-label="Tabel perbandingan raket" aria-describedby="comparison-scroll" className={styles.tableRegion} tabIndex={0}>
                <table className={styles.comparisonTable}>
                  <thead>
                    <tr>
                      <th scope="col">Atribut</th>
                      {rackets.map(({ slug, image, name, brand, isDemo }) => (
                        <th key={slug} scope="col">
                          <div className={styles.comparisonCover}>
                            <Image src={image.path} alt="" fill sizes="192px" unoptimized={isUploadedImage(image.path)} />
                          </div>
                          <Link className={styles.compareProduct} href={racketPath(slug)}>{name}</Link>
                          <span className={styles.compareBrand}>{brand}{isDemo && " · Simulasi"}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.map(({ key, label, measurements }) => (
                      <tr key={key}>
                        <th scope="row">{label}</th>
                        {measurements.map(({ slug, value }) => <td key={slug}>{value ?? <span className={styles.missing} aria-label="Data belum tersedia">—</span>}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <EmptyCatalog title="Spesifikasi belum tersedia" description="Pilih raket yang memiliki data retail untuk dibandingkan." />}
          </section>
        ) : <EmptyCatalog
          title={options.length < 2 ? "Katalog belum punya dua raket" : "Pilih minimal dua raket berbeda"}
          description={options.length < 2 ? "Perbandingan tersedia setelah ada dua model yang sudah terbit." : "Isi dua pilihan pertama. Kamu juga bisa menambahkan raket ketiga."}
        />}
      </div>
    </div>
  );
}
