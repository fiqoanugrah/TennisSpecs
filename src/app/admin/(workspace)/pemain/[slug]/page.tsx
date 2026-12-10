import Link from "next/link";
import { notFound } from "next/navigation";
import MediaPicker from "@/components/admin-media-picker";
import { playerPath } from "@/data/catalog";
import { requireAdmin } from "@/server/admin-auth";
import { listMediaAssets } from "@/server/admin-media";
import { latestSetup, readSetupDraft, setupInputs, slugSchema } from "@/server/catalog-editor";
import { getDb } from "@/server/db";
import styles from "@/app/admin/admin.module.css";
import { publishPlayerDraft, savePlayerDraft } from "../../catalog-actions";
import { CatalogSubmit } from "../../catalog-submit";
import { SetupPreview, SetupTechnicalFields } from "../../catalog-specs";
import { CatalogStatus, EntityPreview, PlayerIdentityFields } from "../../catalog-ui";
import catalog from "../../catalog.module.css";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ status?: string | string[]; message?: string | string[] }>;
};

export default async function EditPlayer({ params, searchParams }: Props) {
  await requireAdmin();
  const [{ slug }, { status, message }] = await Promise.all([params, searchParams]);
  if (!slugSchema.safeParse(slug).success) notFound();

  const db = getDb();
  const player = await db.player.findUnique({
    where: { slug },
    include: { portrait: true, contentDraft: { include: { portrait: true } } },
  });
  if (!player) notFound();

  const now = new Date();
  const [assets, setup, rackets] = await Promise.all([
    listMediaAssets(), latestSetup(db, player.id, now),
    db.racket.findMany({
      where: { publishedAt: { lte: now }, ...(!player.isDemo ? { isDemo: false } : {}) },
      select: { id: true, name: true, brand: true, isDemo: true }, orderBy: { name: "asc" },
    }),
  ]);
  const edit = player.contentDraft ?? player;
  const setupDraft = readSetupDraft(player.contentDraft?.setupDraft);
  const technical = setupInputs(setup, setupDraft);

  return (
    <div className={styles.page}>
      <Link className={catalog.backLink} href="/admin/pemain">Semua pemain</Link>
      <div className={styles.intro}>
        <p className={styles.kicker}>{player.isDemo ? "Profil simulasi" : "Profil pemain"}</p>
        <h1>Edit {player.name}</h1>
        <p>Perbarui foto, identitas dan data perlengkapan. Setiap perubahan setup yang terbit menjadi versi baru.</p>
      </div>
      <CatalogStatus status={status} message={message} />

      <div className={catalog.editorGrid}>
        <form key={player.contentDraft?.updatedAt.toISOString() ?? "published"} action={savePlayerDraft.bind(null, slug)} className={`${styles.panel} ${styles.formStack}`}>
          <h2>Identitas dan foto</h2>
          <PlayerIdentityFields entry={edit} />
          <MediaPicker assets={assets} selectedId={edit.portraitId} legend="Foto pemain" />
          <SetupTechnicalFields setup={technical} rackets={rackets} isDemo={player.isDemo} />
          <div className={styles.actions}>
            <CatalogSubmit label="Simpan draft" pendingLabel="Menyimpan…" />
          </div>
        </form>

        <EntityPreview
          key={player.contentDraft?.updatedAt.toISOString() ?? "published"}
          title={edit.name}
          subtitle={`${edit.country} · ${edit.tour} · ${edit.hand}`}
          description={edit.description}
          photo={edit.portrait}
          publicPath={player.publishedAt && player.publishedAt <= now ? playerPath(slug) : null}
          draft={player.contentDraft?.updatedAt}
          publish={publishPlayerDraft.bind(null, slug)}
        >
          <SetupPreview setup={technical} racket={rackets.find(({ id }) => id === technical.racketId)}
            changedKeys={setupDraft?.changes.map(({ key }) => key) ?? []}
            changedRacket={Boolean(setupDraft && setup && setupDraft.racketId !== setup.racketId)} />
        </EntityPreview>
      </div>
    </div>
  );
}
