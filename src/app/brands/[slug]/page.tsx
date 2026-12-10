import Link from "next/link";
import { notFound } from "next/navigation";
import { EquipmentCard, PublicationBreadcrumb, PublicationIntro } from "@/components/public-editorial";
import styles from "@/components/editorial.module.css";
import { racketPath } from "@/data/catalog";
import { brandPath } from "@/data/editorial";
import { getPublicBrand } from "@/server/editorial";
import { pageMetadata } from "@/server/seo";

export const dynamic = "force-dynamic";

type DetailProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: DetailProps) {
  const brand = await getPublicBrand((await params).slug);
  if (!brand) notFound();
  return pageMetadata({ title: brand.name, description: brand.description, path: brandPath(brand.slug), isDemo: brand.isDemo });
}

export default async function BrandPage({ params }: DetailProps) {
  const brand = await getPublicBrand((await params).slug);
  if (!brand) notFound();
  return (
    <article className={`container ${styles.page}`}>
      <PublicationBreadcrumb entries={[{ label: "Merek", href: "/brands" }, { label: brand.name }]} />
      <PublicationIntro kicker={brand.isDemo ? "Merek fiktif" : "Merek"} title={brand.name} description={brand.description} />
      <section className={styles.section} aria-labelledby="brand-rackets">
        <h2 id="brand-rackets">Raket</h2>
        {brand.rackets.length ? <ul className={styles.links}>{brand.rackets.map((racket) => <li key={racket.slug}><Link href={racketPath(racket.slug)}>{racket.name}{racket.isDemo ? " (simulasi)" : ""}</Link></li>)}</ul>
          : <p className={styles.empty}>Belum ada raket terbit untuk merek ini.</p>}
      </section>
      <section className={styles.section} aria-labelledby="brand-equipment">
        <h2 id="brand-equipment">Perlengkapan lain</h2>
        {brand.items.length ? <div className={styles.grid}>{brand.items.map((item) => <EquipmentCard key={item.slug} item={item} />)}</div>
          : <p className={styles.empty}>Belum ada perlengkapan terbit untuk merek ini.</p>}
      </section>
    </article>
  );
}
