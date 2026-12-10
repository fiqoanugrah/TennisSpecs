import Link from "next/link";
import { notFound } from "next/navigation";
import MediaPicker from "@/components/admin-media-picker";
import { racketPath } from "@/data/catalog";
import { requireAdmin } from "@/server/admin-auth";
import { listMediaAssets } from "@/server/admin-media";
import { availableBrands, readRetailDraft, retailInputs, slugSchema } from "@/server/catalog-editor";
import { getDb } from "@/server/db";
import styles from "@/app/admin/admin.module.css";
import { publishRacketDraft, saveRacketDraft } from "../../catalog-actions";
import { CatalogSubmit } from "../../catalog-submit";
import { RetailSpecFields, RetailSpecPreview } from "../../catalog-specs";
import { CatalogStatus, EntityPreview, RacketIdentityFields } from "../../catalog-ui";
import catalog from "../../catalog.module.css";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ status?: string | string[]; message?: string | string[] }>;
};

export default async function EditRacket({ params, searchParams }: Props) {
  await requireAdmin();
  const [{ slug }, { status, message }] = await Promise.all([params, searchParams]);
  if (!slugSchema.safeParse(slug).success) notFound();

  const racket = await getDb().racket.findUnique({
    where: { slug },
    include: { image: true, specs: true, contentDraft: { include: { image: true } } },
  });
  if (!racket) notFound();

  const [assets, brands] = await Promise.all([listMediaAssets(), availableBrands(getDb())]);
  const edit = racket.contentDraft ?? racket;
  const technical = retailInputs(racket.specs, readRetailDraft(racket.contentDraft?.specDraft));

  return (
    <div className={styles.page}>
      <Link className={catalog.backLink} href="/admin/raket">Semua raket</Link>
      <div className={styles.intro}>
        <p className={styles.kicker}>{racket.isDemo ? "Raket simulasi" : "Detail raket"}</p>
        <h1>Edit {racket.name}</h1>
        <p>Isi foto, informasi produk, dan spesifikasi retail yang akan dipakai di katalog dan perbandingan.</p>
      </div>
      <CatalogStatus status={status} message={message} />

      <div className={catalog.editorGrid}>
        <form key={racket.contentDraft?.updatedAt.toISOString() ?? "published"} action={saveRacketDraft.bind(null, slug)} className={`${styles.panel} ${styles.formStack}`}>
          <h2>Konten dan foto</h2>
          <RacketIdentityFields entry={edit} brands={brands} />
          <MediaPicker assets={assets} selectedId={edit.imageId} legend="Foto raket" />
          <RetailSpecFields rows={technical} />
          <div className={styles.actions}>
            <CatalogSubmit label="Simpan draft" pendingLabel="Menyimpan…" />
          </div>
        </form>

        <EntityPreview
          key={racket.contentDraft?.updatedAt.toISOString() ?? "published"}
          title={edit.name}
          subtitle={edit.brand}
          description={edit.description}
          photo={edit.image}
          publicPath={racket.publishedAt && racket.publishedAt <= new Date() ? racketPath(slug) : null}
          draft={racket.contentDraft?.updatedAt}
          publish={publishRacketDraft.bind(null, slug)}
        >
          {edit.character.length > 0 && <ul className={catalog.tags}>{edit.character.map((item) => <li key={item}>{item}</li>)}</ul>}
          <RetailSpecPreview rows={technical} />
        </EntityPreview>
      </div>
    </div>
  );
}
