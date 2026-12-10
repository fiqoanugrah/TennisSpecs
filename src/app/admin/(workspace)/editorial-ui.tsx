import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import MediaPicker from "@/components/admin-media-picker";
import { EditorialProse } from "@/components/public-editorial";
import { articlePath, brandPath, equipmentCategories, equipmentCategoryKeys, equipmentPath, validEditorialSlug } from "@/data/editorial";
import { listMediaAssets, mediaErrorText } from "@/server/admin-media";
import { requireAdmin } from "@/server/admin-auth";
import { getDb } from "@/server/db";
import styles from "../admin.module.css";
import { CatalogSubmit } from "./catalog-submit";
import { publishArticleDraft, publishBrandDraft, publishEquipmentDraft, saveArticleDraft, saveBrandDraft, saveEquipmentDraft } from "./editorial-actions";

type Kind = "artikel" | "perlengkapan" | "merek";
type Search = Promise<{ status?: string | string[] }>;

const kinds = {
  artikel: { title: "Artikel", description: "Siapkan panduan dan tautkan pemain atau perlengkapan terkait.", create: "Tulis artikel" },
  perlengkapan: { title: "Perlengkapan", description: "Kelola senar, sepatu, grip, dan aksesori beserta spesifikasinya.", create: "Tambah perlengkapan" },
  merek: { title: "Merek", description: "Siapkan merek untuk mengelompokkan raket dan perlengkapan.", create: "Tambah merek" },
} as const;

const notices: Record<string, string> = {
  saved: "Draft tersimpan. Cek pratinjau sebelum menerbitkannya.",
  published: "Konten sudah diterbitkan.",
  invalid: "Isi semua kolom wajib dan ikuti batas panjang setiap kolom.",
  "invalid-equipment": "Isi semua kolom wajib. Untuk spesifikasi, tulis satu pasangan Nama: Nilai per baris.",
  slug: "Gunakan huruf kecil, angka, dan tanda hubung untuk URL. Kata baru dicadangkan.",
  reference: "Pilihan terkait belum terbit. Pilih entri lain yang tersedia.",
  duplicate: "Nama atau URL ini sudah dipakai.",
  stale: "Draft berubah. Periksa pratinjau terbaru sebelum menerbitkannya.",
  failed: "Perubahan belum tersimpan. Coba lagi.",
};

function Notice({ status }: { status?: string | string[] }) {
  if (typeof status !== "string") return null;
  const mediaCode = status.startsWith("media-") ? status.slice(6) : "";
  const message = Object.hasOwn(mediaErrorText, mediaCode) ? mediaErrorText[mediaCode as keyof typeof mediaErrorText]
    : Object.hasOwn(notices, status) ? notices[status] : null;
  if (!message) return null;
  const success = status === "saved" || status === "published";
  return <p className={success ? styles.notice : styles.error} role={success ? "status" : "alert"}>{message}</p>;
}

function validateSlug(slug: string | null) {
  if (slug && !validEditorialSlug(slug)) notFound();
}

function translatedStatus(publishedAt: Date | null, draft?: object | null) {
  if (!publishedAt || publishedAt > new Date()) return "Belum terbit";
  return draft ? "Terbit · Ada draft" : "Terbit";
}

export async function EditorialAdminList({ kind }: { kind: Kind }) {
  await requireAdmin();
  const db = getDb();
  const orderBy = { slug: "asc" } as const;
  const draft = { select: { updatedAt: true } } as const;
  const rows = kind === "artikel" ? (await db.article.findMany({ orderBy, include: { draft } })).map((article) => ({ ...article, label: article.title, category: "Artikel" }))
    : kind === "perlengkapan" ? (await db.equipmentItem.findMany({ orderBy, include: { draft } })).map((item) => ({ ...item, label: item.name, category: equipmentCategories[item.category].label }))
      : (await db.brand.findMany({ orderBy, include: { draft } })).map((brand) => ({ ...brand, label: brand.name, category: "Merek" }));
  const details = kinds[kind];
  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <div className={styles.intro}><p className={styles.kicker}>Editor TennisSpecs</p><h1>{details.title}</h1><p>{details.description}</p></div>
        <Link href={`/admin/${kind}/baru`} className={`${styles.button} ${styles.primary}`}>{details.create}</Link>
      </header>
      {rows.length ? <div className={styles.cardGrid}>{rows.map(({ slug, label, category, publishedAt, isDemo, draft: pending }) => (
        <Link key={slug} href={`/admin/${kind}/${slug}`} className={styles.card}>
          <p className={styles.kicker}>{category}{isDemo ? " · Simulasi" : ""}</p><h2>{label}</h2>
          <p>{translatedStatus(publishedAt, pending)}</p><span className={styles.cardCta}>Edit</span>
        </Link>
      ))}</div> : <p className={styles.panel}>Belum ada entri. Buka formulir untuk membuat draft pertama.</p>}
    </div>
  );
}

function FormLayout({ kind, heading, status, children, preview }: { kind: Kind; heading: string; status?: string | string[]; children: ReactNode; preview?: ReactNode }) {
  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <div className={styles.intro}><p className={styles.kicker}>Editor TennisSpecs</p><h1>{heading}</h1></div>
        <Link className={`${styles.button} ${styles.secondary}`} href={`/admin/${kind}`}>Lihat semua {kinds[kind].title.toLowerCase()}</Link>
      </header>
      <Notice status={status} />
      <div className={styles.editorGrid}>{children}{preview}</div>
    </div>
  );
}

function SlugField({ slug }: { slug: string | null }) {
  return slug ? <p className={styles.hint}>Slug <code>{slug}</code></p> : (
    <label className={styles.field}>Slug URL <span className={styles.hint}>Opsional. Jika kosong, slug dibuat dari nama.</span>
      <input name="slug" maxLength={100} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" />
    </label>
  );
}

function DemoFlag({ checked }: { checked?: boolean }) {
  return <label><input name="isDemo" type="checkbox" defaultChecked={checked} /> Tandai sebagai data simulasi</label>;
}

function RelatedField({ name, title, options, value }: { name: string; title: string; options: ReadonlyArray<{ id: string; label: string }>; value?: string | null }) {
  return (
    <label className={styles.field}>{title}
      <select name={name} defaultValue={value ?? ""}>
        <option value="">Tidak ada</option>
        {options.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
  );
}

function EditorialPreview({ label, description, image, updatedAt, publish, publishedAt, publicPath, children }: {
  label: string; description: string; image?: { path: string; alt: string } | null; updatedAt?: Date;
  publish: (form: FormData) => Promise<void>; publishedAt: Date | null; publicPath: string; children?: ReactNode;
}) {
  return (
    <aside className={`${styles.panel} ${styles.preview}`} aria-labelledby="editorial-preview">
      <h2 id="editorial-preview">{updatedAt ? "Pratinjau draft" : "Konten terbit"}</h2>
      {image && <img className={styles.image} src={image.path} alt={image.alt} />}
      <h3>{label}</h3>
      <p>{description}</p>
      {children}
      {updatedAt && (
        <form action={publish} className={styles.publishForm}>
          <input type="hidden" name="version" value={updatedAt.toISOString()} />
          <p>Terbitkan versi draft yang tersimpan di atas.</p>
          <CatalogSubmit label="Terbitkan draft" pendingLabel="Menerbitkan…" />
        </form>
      )}
      {publishedAt && publishedAt <= new Date() && <Link className={`${styles.button} ${styles.secondary}`} href={publicPath}>Buka halaman publik</Link>}
    </aside>
  );
}

export async function ArticleEditor({ slug, searchParams }: { slug: string | null; searchParams: Search }) {
  await requireAdmin();
  validateSlug(slug);
  const db = getDb();
  const where = { publishedAt: { lte: new Date() } };
  const select = { slug: true, name: true, isDemo: true } as const;
  const [article, assets, players, rackets, equipment, { status }] = await Promise.all([
    slug ? db.article.findUnique({ where: { slug }, include: { cover: true, draft: { include: { cover: true } } } }) : null,
    listMediaAssets(),
    db.player.findMany({ where, select, orderBy: { name: "asc" } }),
    db.racket.findMany({ where, select, orderBy: { name: "asc" } }),
    db.equipmentItem.findMany({ where, select, orderBy: { name: "asc" } }),
    searchParams,
  ]);
  if (slug && !article) notFound();
  const content = article?.draft ?? article;
  const options = (items: typeof players) => items.map(({ name, slug: id, isDemo }) => ({ id, label: `${name}${isDemo ? " (simulasi)" : ""}` }));
  return (
    <FormLayout kind="artikel" heading={slug ? `Edit ${content?.title}` : "Tulis artikel"} status={status} preview={article && content && (
      <EditorialPreview label={content.title} description={content.summary} image={content.cover} updatedAt={article.draft?.updatedAt}
        publish={publishArticleDraft.bind(null, article.slug)} publishedAt={article.publishedAt} publicPath={articlePath(article.slug)}>
        <EditorialProse text={content.body} />
      </EditorialPreview>
    )}>
      <form action={saveArticleDraft.bind(null, slug)} className={`${styles.panel} ${styles.formStack}`}>
        <label className={styles.field}>Judul<input name="title" defaultValue={content?.title} required maxLength={115} /></label>
        <SlugField slug={slug} />
        <label className={styles.field}>Ringkasan<textarea name="summary" rows={3} defaultValue={content?.summary} required maxLength={280} /></label>
        <label className={styles.field}>Isi artikel<span className={styles.hint}>Pisahkan paragraf dengan satu baris kosong. Awali judul bagian dengan ##.</span>
          <textarea name="body" rows={13} defaultValue={content?.body} required maxLength={20_000} />
        </label>
        <MediaPicker assets={assets} selectedId={content?.coverId ?? ""} legend="Foto sampul opsional" />
        <fieldset className={styles.fieldset}>
          <legend>Tautan terkait</legend>
          <div className={styles.fields}>
            <RelatedField name="relatedPlayerSlug" title="Pemain" options={options(players)} value={content?.relatedPlayerSlug} />
            <RelatedField name="relatedRacketSlug" title="Raket" options={options(rackets)} value={content?.relatedRacketSlug} />
            <RelatedField name="relatedEquipmentSlug" title="Perlengkapan" options={options(equipment)} value={content?.relatedEquipmentSlug} />
          </div>
        </fieldset>
        <DemoFlag checked={content?.isDemo} />
        <div className={styles.actions}><CatalogSubmit label="Simpan draft" pendingLabel="Menyimpan…" /></div>
      </form>
    </FormLayout>
  );
}

export async function EquipmentEditor({ slug, searchParams }: { slug: string | null; searchParams: Search }) {
  await requireAdmin();
  validateSlug(slug);
  const db = getDb();
  const [item, assets, brands, { status }] = await Promise.all([
    slug ? db.equipmentItem.findUnique({ where: { slug }, include: { image: true, draft: { include: { image: true } } } }) : null,
    listMediaAssets(),
    db.brand.findMany({ where: { publishedAt: { lte: new Date() } }, select: { id: true, name: true, isDemo: true }, orderBy: { name: "asc" } }),
    searchParams,
  ]);
  if (slug && !item) notFound();
  const content = item?.draft ?? item;
  return (
    <FormLayout kind="perlengkapan" heading={slug ? `Edit ${content?.name}` : "Tambah perlengkapan"} status={status} preview={item && content && (
      <EditorialPreview label={content.name} description={content.description} image={content.image} updatedAt={item.draft?.updatedAt}
        publish={publishEquipmentDraft.bind(null, item.slug)} publishedAt={item.publishedAt} publicPath={equipmentPath(item.category, item.slug)}>
        {content.specifications.length > 0 && <ul>{content.specifications.map((line, index) => <li key={index}>{line}</li>)}</ul>}
      </EditorialPreview>
    )}>
      <form action={saveEquipmentDraft.bind(null, slug)} className={`${styles.panel} ${styles.formStack}`}>
        <label className={styles.field}>Nama perlengkapan<input name="name" defaultValue={content?.name} required maxLength={100} /></label>
        <SlugField slug={slug} />
        {item ? <p className={styles.hint}>Kategori {equipmentCategories[item.category].label}</p> : (
          <label className={styles.field}>Kategori<select name="category" required>{equipmentCategoryKeys.map((key) => <option key={key} value={key}>{equipmentCategories[key].label}</option>)}</select></label>
        )}
        <RelatedField name="brandId" title="Merek opsional" options={brands.map(({ id, name, isDemo }) => ({ id, label: `${name}${isDemo ? " (simulasi)" : ""}` }))} value={content?.brandId} />
        <label className={styles.field}>Deskripsi<textarea name="description" rows={4} defaultValue={content?.description} required maxLength={950} /></label>
        <label className={styles.field}>Spesifikasi<span className={styles.hint}>Satu per baris dengan format Nama: Nilai. Kosongkan jika belum tersedia.</span>
          <textarea name="specifications" rows={7} defaultValue={content?.specifications.join("\n")} maxLength={4_000} />
        </label>
        <MediaPicker assets={assets} selectedId={content?.imageId ?? ""} legend="Foto perlengkapan opsional" />
        <DemoFlag checked={content?.isDemo} />
        <div className={styles.actions}><CatalogSubmit label="Simpan draft" pendingLabel="Menyimpan…" /></div>
      </form>
    </FormLayout>
  );
}

export async function BrandEditor({ slug, searchParams }: { slug: string | null; searchParams: Search }) {
  await requireAdmin();
  validateSlug(slug);
  const [brand, { status }] = await Promise.all([
    slug ? getDb().brand.findUnique({ where: { slug }, include: { draft: true } }) : null, searchParams,
  ]);
  if (slug && !brand) notFound();
  const content = brand?.draft ?? brand;
  return (
    <FormLayout kind="merek" heading={slug ? `Edit ${content?.name}` : "Tambah merek"} status={status} preview={brand && content && (
      <EditorialPreview label={content.name} description={content.description} updatedAt={brand.draft?.updatedAt}
        publish={publishBrandDraft.bind(null, brand.slug)} publishedAt={brand.publishedAt} publicPath={brandPath(brand.slug)} />
    )}>
      <form action={saveBrandDraft.bind(null, slug)} className={`${styles.panel} ${styles.formStack}`}>
        <label className={styles.field}>Nama merek<input name="name" defaultValue={content?.name} required maxLength={100} /></label>
        <SlugField slug={slug} />
        <label className={styles.field}>Deskripsi<textarea name="description" rows={5} defaultValue={content?.description} required maxLength={950} /></label>
        <DemoFlag checked={content?.isDemo} />
        <div className={styles.actions}><CatalogSubmit label="Simpan draft" pendingLabel="Menyimpan…" /></div>
      </form>
    </FormLayout>
  );
}
