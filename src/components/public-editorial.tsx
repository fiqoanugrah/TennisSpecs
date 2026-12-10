import Image from "next/image";
import Link from "next/link";
import { isUploadedImage, playerPath, racketPath } from "@/data/catalog";
import { articleBlocks, articlePath, brandPath, equipmentCategories, equipmentCategoryKeys, equipmentPath, readSpecLine, validEditorialSlug, type EquipmentCategoryValue } from "@/data/editorial";
import { getPublicArticle, getPublicEquipment, listPublicBrands, listPublicEquipment } from "@/server/editorial";
import { pageMetadata, publicOrigin } from "@/server/seo";
import { notFound } from "next/navigation";
import styles from "./editorial.module.css";

type Photo = { path: string; alt: string };

export function PublicationBreadcrumb({ entries }: { entries: ReadonlyArray<{ href?: string; label: string }> }) {
  return (
    <nav aria-label="Jejak navigasi" className={styles.crumbs}>
      <ol>
        <li><Link href="/">Beranda</Link></li>
        {entries.map(({ href, label }) => (
          <li key={label}>{href ? <Link href={href}>{label}</Link> : <span aria-current="page">{label}</span>}</li>
        ))}
      </ol>
    </nav>
  );
}

export function PublicationIntro({ kicker, title, description }: { kicker: string; title: string; description?: string }) {
  return (
    <header className={styles.intro}>
      <p className={styles.eyebrow}>{kicker}</p>
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </header>
  );
}

export function CardPhoto({ photo, label, decorative = false, eager = false }: { photo?: Photo | null; label: string; decorative?: boolean; eager?: boolean }) {
  if (!photo) return <div className={styles.placeholder} aria-hidden="true">{label}</div>;
  return (
    <div className={styles.photo}>
      <Image src={photo.path} alt={decorative ? "" : photo.alt} fill sizes="(max-width: 700px) 94vw, 46vw" preload={eager} unoptimized={isUploadedImage(photo.path)} />
    </div>
  );
}

export function ArticleCard({ article }: { article: { slug: string; title: string; summary: string; isDemo: boolean; cover?: Photo | null } }) {
  return (
    <Link className={styles.card} href={articlePath(article.slug)}>
      <CardPhoto photo={article.cover} label="Panduan" decorative />
      <div className={styles.cardBody}>
        <p className={styles.eyebrow}>{article.isDemo ? "Artikel contoh" : "Panduan"}</p>
        <h2>{article.title}</h2>
        <p>{article.summary}</p>
      </div>
    </Link>
  );
}

type BrandLink = { name: string; publishedAt: Date | null; isDemo: boolean };

function brandIsPublic(brand?: BrandLink | null) {
  return brand?.publishedAt && brand.publishedAt <= new Date() && (!brand.isDemo || !publicOrigin());
}

export function EquipmentCard({ item }: { item: { slug: string; category: EquipmentCategoryValue; name: string; description: string; isDemo: boolean; image?: Photo | null; brand?: BrandLink | null } }) {
  const category = equipmentCategories[item.category];
  return (
    <Link className={styles.card} href={equipmentPath(item.category, item.slug)}>
      <CardPhoto photo={item.image} label={category.label} decorative />
      <div className={styles.cardBody}>
        <p className={styles.eyebrow}>{category.label}{item.isDemo ? " · Simulasi" : ""}</p>
        <h3>{item.name}</h3>
        {item.brand && brandIsPublic(item.brand) && <p>{item.brand.name}</p>}
        <p>{item.description}</p>
      </div>
    </Link>
  );
}

export function EditorialProse({ text }: { text: string }) {
  return (
    <div className={styles.body}>
      {articleBlocks(text).map((block, index) => block.startsWith("## ") && !block.includes("\n")
        ? <h2 key={index}>{block.slice(3)}</h2>
        : <p key={index}>{block}</p>
      )}
    </div>
  );
}

function categories(category?: EquipmentCategoryValue) {
  return (
    <nav className={styles.categories} aria-label="Kategori perlengkapan">
      <Link href="/equipment" aria-current={category ? undefined : "page"}>Semua</Link>
      <Link href="/rackets">Raket</Link>
      {equipmentCategoryKeys.map((key) => <Link key={key} href={equipmentPath(key)} aria-current={key === category ? "page" : undefined}>{equipmentCategories[key].label}</Link>)}
      <Link href="/brands">Merek</Link>
    </nav>
  );
}

function shortQuery(value?: string | string[]) {
  return typeof value === "string" ? value.trim().slice(0, 80) : "";
}

type DirectoryProps = { searchParams: Promise<{ q?: string | string[]; brand?: string | string[] }> };

export async function EquipmentDirectory({ searchParams, category }: DirectoryProps & { category?: EquipmentCategoryValue }) {
  const params = await searchParams;
  const q = shortQuery(params.q);
  const brandInput = shortQuery(params.brand);
  const brand = validEditorialSlug(brandInput) ? brandInput : "";
  const [items, brands] = await Promise.all([listPublicEquipment({ category, q, brand }), listPublicBrands()]);
  const selected = category ? equipmentCategories[category] : null;
  const path = category ? equipmentPath(category) : "/equipment";
  return (
    <section className={`container ${styles.page}`}>
      <PublicationBreadcrumb entries={selected ? [{ label: "Perlengkapan", href: "/equipment" }, { label: selected.label }] : [{ label: "Perlengkapan" }]} />
      <PublicationIntro kicker="Katalog tenis" title={selected?.label ?? "Perlengkapan"} description={selected?.description ?? "Temukan raket, senar, sepatu, grip, dan aksesori untuk setup tenis."} />
      {categories(category)}
      <form className={styles.filters} action={path} aria-label="Filter perlengkapan">
        <label className={styles.field}>Cari perlengkapan<input type="search" name="q" maxLength={80} defaultValue={q} placeholder="Nama, merek, atau deskripsi" /></label>
        <label className={styles.field}>Merek<select name="brand" defaultValue={brand}><option value="">Semua merek</option>{brands.map((item) => <option key={item.slug} value={item.slug}>{item.name}{item.isDemo ? " (simulasi)" : ""}</option>)}</select></label>
        <button type="submit" className="button button-primary">Terapkan filter</button>
        {(q || brand) && <Link className="button button-outline" href={path}>Hapus filter</Link>}
      </form>
      <section aria-labelledby="equipment-results" className={styles.section}>
        <h2 id="equipment-results">Hasil katalog</h2>
        {items.length ? <div className={styles.grid}>{items.map((item) => <EquipmentCard key={item.slug} item={item} />)}</div>
          : <p className={styles.empty}>{q || brand ? "Tidak ada perlengkapan yang cocok dengan filter ini." : "Belum ada perlengkapan terbit pada kategori ini."}</p>}
      </section>
    </section>
  );
}

type DetailProps = { params: Promise<{ slug: string }> };

export function equipmentDetailRoute(category: EquipmentCategoryValue) {
  async function generateMetadata({ params }: DetailProps) {
    const { slug } = await params;
    const item = await getPublicEquipment(category, slug);
    if (!item) notFound();
    return pageMetadata({ title: item.name, description: item.description, path: equipmentPath(category, slug), isDemo: item.isDemo });
  }

  async function Page({ params }: DetailProps) {
    const item = await getPublicEquipment(category, (await params).slug);
    if (!item) notFound();
    const categoryName = equipmentCategories[category].label;
    const rows = item.specifications.flatMap((line) => {
      const parsed = readSpecLine(line);
      return parsed ? [parsed] : [];
    });
    return (
      <article className={`container ${styles.page}`}>
        <PublicationBreadcrumb entries={[{ label: "Perlengkapan", href: "/equipment" }, { label: categoryName, href: equipmentPath(category) }, { label: item.name }]} />
        <div className={styles.split}>
          <div>
            <PublicationIntro kicker={categoryName} title={item.name} description={item.description} />
            {item.isDemo && <p className={styles.demo}>Perlengkapan ini fiktif. Spesifikasi ditampilkan sebagai contoh.</p>}
            {item.brand && brandIsPublic(item.brand) && <ul className={styles.links}><li><Link href={brandPath(item.brand.slug)}>Lihat merek {item.brand.name}</Link></li></ul>}
          </div>
          <CardPhoto photo={item.image} label={categoryName} eager />
        </div>
        <section className={styles.section} aria-labelledby="equipment-specifications">
          <h2 id="equipment-specifications">Spesifikasi</h2>
          {rows.length ? <dl className={styles.specs}>{rows.map(({ label, value }, index) => <div key={`${label}-${index}`}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
            : <p className={styles.empty}>Spesifikasi belum tersedia.</p>}
        </section>
      </article>
    );
  }

  return { Page, generateMetadata };
}

export async function ArticleDetail({ params }: DetailProps) {
  const article = await getPublicArticle((await params).slug);
  if (!article) notFound();
  const links = [
    article.player && { href: playerPath(article.player.slug), label: article.player.name },
    article.racket && { href: racketPath(article.racket.slug), label: article.racket.name },
    article.item && { href: equipmentPath(article.item.category, article.item.slug), label: article.item.name },
  ].filter((value) => value !== null);
  const date = article.publishedAt;

  return (
    <article className={`container ${styles.page}`}>
      <PublicationBreadcrumb entries={[{ href: "/articles", label: "Artikel" }, { label: article.title }]} />
      <PublicationIntro kicker={article.isDemo ? "Artikel contoh" : "Panduan TennisSpecs"} title={article.title} description={article.summary} />
      {date && <p className={styles.eyebrow} style={{ marginBottom: "1rem" }}><time dateTime={date.toISOString()}>{new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" }).format(date)}</time></p>}
      {article.cover && <div className={styles.cover}><CardPhoto photo={article.cover} label="Artikel" eager /></div>}
      <EditorialProse text={article.body} />
      {links.length > 0 && (
        <section className={styles.section} aria-labelledby="related-editorial">
          <h2 id="related-editorial">Terkait dengan artikel ini</h2>
          <ul className={styles.links}>{links.map(({ href, label }) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
        </section>
      )}
    </article>
  );
}
