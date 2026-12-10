import Link from "next/link";
import { PublicationBreadcrumb, PublicationIntro } from "@/components/public-editorial";
import styles from "@/components/editorial.module.css";
import { brandPath } from "@/data/editorial";
import { listPublicBrands } from "@/server/editorial";
import { pageMetadata } from "@/server/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({ title: "Merek tenis", description: "Lihat merek dalam katalog TennisSpecs.", path: "/brands" });

export default async function BrandsPage() {
  const brands = await listPublicBrands();
  return (
    <section className={`container ${styles.page}`}>
      <PublicationBreadcrumb entries={[{ label: "Perlengkapan", href: "/equipment" }, { label: "Merek" }]} />
      <PublicationIntro kicker="Katalog tenis" title="Merek" description="Temukan raket dan perlengkapan berdasarkan merek." />
      {brands.length ? <div className={styles.grid}>{brands.map((brand) => (
        <Link key={brand.slug} className={styles.card} href={brandPath(brand.slug)}>
          <div className={styles.cardBody}>
            {brand.isDemo && <p className={styles.eyebrow}>Merek fiktif</p>}
            <h2>{brand.name}</h2>
            <p>{brand.description}</p>
          </div>
        </Link>
      ))}</div> : <p className={styles.empty}>Belum ada merek terbit.</p>}
    </section>
  );
}
