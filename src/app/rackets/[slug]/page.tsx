import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DetailBreadcrumb, DetailStats } from "@/components/detail-page";
import styles from "@/components/detail.module.css";
import { isUploadedImage, playerPath, racketPath } from "@/data/catalog";
import { comparePath } from "@/data/directory";
import { getPublishedRacket } from "@/server/catalog";
import { pageMetadata } from "@/server/seo";

type RacketPageProps = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: RacketPageProps): Promise<Metadata> {
  const racket = await getPublishedRacket((await params).slug);

  if (!racket) notFound();

  return pageMetadata({
    title: `${racket.name} — Raket`,
    description: racket.description,
    path: racketPath(racket.slug),
    isDemo: racket.isDemo,
  });
}

export default async function RacketPage({ params }: RacketPageProps) {
  const racket = await getPublishedRacket((await params).slug);

  if (!racket) notFound();

  const relatedPlayers = racket.players;

  return (
    <article className={styles.detail}>
      <section className={`${styles.stage} ${styles.racketStage}`} aria-labelledby="racket-title">
        <div className="container">
          <DetailBreadcrumb label={racket.name} section={{ label: "Raket", href: "/rackets" }} />

          <div className={`${styles.hero} ${styles.productHero}`}>
            <div className={styles.heroCopy}>
              <p className={styles.kicker}>{racket.brand}{racket.isDemo && " · Model fiktif"}</p>
              <h1 className={styles.title} id="racket-title">{racket.name}</h1>
              <p>{racket.description}</p>
              <div className={styles.heroActions}>
                <Link className="button button-primary" href="#spesifikasi">Lihat spesifikasi</Link>
                <Link className="button button-outline" href={comparePath(racket.slug)}>Bandingkan raket</Link>
              </div>
            </div>

            <div className={`${styles.heroMedia} ${styles.productImage}`}>
              <Image
                src={racket.image.path}
                unoptimized={isUploadedImage(racket.image.path)}
                alt={racket.image.alt}
                fill
                sizes="(max-width: 680px) 100vw, (max-width: 1250px) 53vw, 640px"
                preload
              />
            </div>
          </div>

          {racket.specs.length > 0 && <DetailStats items={racket.specs.slice(0, 3)} />}
        </div>
      </section>

      <section className={`container ${styles.content}`} id="spesifikasi" aria-labelledby="retail-title">
        <div className={styles.sectionHeading}>
          {racket.isDemo && <p className={styles.kicker}>Data simulasi</p>}
          <h2 id="retail-title">Spesifikasi Retail</h2>
          <p>Angka berikut menggambarkan model retail. Setup pemain terkait punya catatan spesifikasi sendiri.</p>
        </div>

        <div className={styles.contentColumns}>
          <div className={styles.panel}>
            <h3>Lembar teknis</h3>
            {racket.specs.length > 0 ? <dl className={styles.retailSpecs}>
              {racket.specs.map(({ id, label, value }) => (
                <div key={id}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl> : <p>Belum ada spesifikasi retail yang diterbitkan.</p>}
          </div>

          <aside className={styles.sidePanels} aria-label="Karakter dan pemain terkait">
            {racket.character.length > 0 && (
              <div className={styles.character}>
                <h3>Karakter raket</h3>
                <ul>
                  {racket.character.map((trait) => <li key={trait}>{trait}</li>)}
                </ul>
              </div>
            )}

            {relatedPlayers.length > 0 && (
              <div className={styles.related}>
                <h3>Pemain terkait</h3>
                <ul className={styles.relatedPlayers}>
                  {relatedPlayers.map((player) => (
                    <li key={player.slug}>
                      <Link className={styles.relatedLink} href={playerPath(player.slug)}>{player.name}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </section>
    </article>
  );
}
