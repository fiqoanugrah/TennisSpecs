import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClaimStatus, DetailBreadcrumb, DetailStats, EvidenceNotes, ObservationDate } from "@/components/detail-page";
import styles from "@/components/detail.module.css";
import { PlayerStrokes } from "@/components/player-strokes";
import { isUploadedImage, playerPath, racketPath } from "@/data/catalog";
import { getPublishedPlayer } from "@/server/catalog";
import { pageMetadata } from "@/server/seo";

type PlayerPageProps = { params: Promise<{ slug: string }> };
type PlayerClaims = NonNullable<Awaited<ReturnType<typeof getPublishedPlayer>>>["claims"];

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PlayerPageProps): Promise<Metadata> {
  const player = await getPublishedPlayer((await params).slug);

  if (!player) notFound();

  return pageMetadata({
    title: `${player.name} — Setup pemain`,
    description: player.description,
    path: playerPath(player.slug),
    isDemo: player.isDemo,
  });
}

function SetupClaims({ claims, name, isDemo }: { claims: PlayerClaims; name: string; isDemo: boolean }) {
  if (claims.length === 0) return <p>Belum ada spesifikasi untuk setup ini.</p>;

  return (
    <>
      <table className={styles.specTable}>
        <caption className={styles.screenReader}>Spesifikasi raket dan senar {name}</caption>
        <thead><tr><th scope="col">Spesifikasi</th><th scope="col">Nilai</th><th scope="col">Status</th></tr></thead>
        <tbody>
          {claims.map((claim) => (
            <tr key={claim.key}>
              <th scope="row">{claim.label}</th>
              <td>{claim.value ?? "—"}</td>
              <td><ClaimStatus status={claim.hasConflict ? "conflict" : claim.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>

      <details className={styles.evidence}>
        <summary>Catatan sumber</summary>
        <div>
          {isDemo && <p>Sumber dan angka pada profil ini merupakan contoh simulasi TennisSpecs.</p>}
          <dl className={styles.evidenceList}>
            {claims.map((claim) => (
              <div key={claim.key}>
                <dt>{claim.label}</dt>
                <dd>
                  {claim.alternatives.length > 0 && <p><strong>{claim.value ?? "Belum diketahui"}</strong> · <ClaimStatus status={claim.status} /></p>}
                  <EvidenceNotes note={claim.note} sources={claim.sources} />
                  {claim.alternatives.map((alternative) => (
                    <div key={alternative.id}>
                      <p><strong>{alternative.value ?? "Belum diketahui"}</strong> · <ClaimStatus status={alternative.status} /></p>
                      <EvidenceNotes note={alternative.note} sources={alternative.sources} />
                    </div>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </details>
    </>
  );
}

export default async function PlayerPage({ params }: PlayerPageProps) {
  const player = await getPublishedPlayer((await params).slug);

  if (!player) notFound();

  const { claims, racket, observedAt, setupVersion, historicalSetups } = player;
  const highlights = claims.filter(({ hasConflict }) => !hasConflict).slice(0, 3);

  return (
    <article className={styles.detail}>
      <section className={`${styles.stage} ${styles.playerStage}`} aria-labelledby="player-title">
        <div className="container">
          <DetailBreadcrumb label={player.name} section={{ label: "Pemain", href: "/players" }} />

          <div className={styles.hero}>
            <div className={styles.heroCopy}>
              <p className={styles.kicker}>{player.isDemo ? "Profil pemain fiktif" : "Profil pemain"}</p>
              <h1 className={styles.title} id="player-title">{player.name}</h1>
              <ul className={styles.facts} aria-label="Identitas pemain">
                <li>{player.country}</li>
                <li>{player.tour}</li>
                <li>{player.hand}</li>
              </ul>
              <p>{player.description}</p>
              <div className={styles.heroActions}>
                <Link className="button button-primary" href="#setup">Lihat spesifikasi</Link>
                {historicalSetups.length > 0 && <Link className="button button-outline" href="#riwayat">Lihat riwayat</Link>}
              </div>
            </div>

            <div className={`${styles.heroMedia} ${styles.portrait}`}>
              <Image
                alt={player.portrait.alt}
                src={player.portrait.path}
                unoptimized={isUploadedImage(player.portrait.path)}
                fill
                sizes="(max-width: 680px) 100vw, (max-width: 1250px) 46vw, 535px"
                preload
              />
            </div>
          </div>

          {highlights.length > 0 && <DetailStats items={highlights} />}
        </div>
      </section>

      <section className={`container ${styles.content}`} id="setup" aria-labelledby="setup-title">
        <div className={styles.sectionHeading}>
          {player.isDemo && <p className={styles.kicker}>Data simulasi</p>}
          <h2 id="setup-title">Setup Pemain</h2>
          {setupVersion !== undefined && <p>Versi {setupVersion}{observedAt && <> · Observasi <ObservationDate value={observedAt} /></>}</p>}
        </div>

        <div className={styles.contentColumns}>
          <div className={styles.panel}>
            <h3>Raket &amp; senar</h3>
            {setupVersion === undefined ? <p>Belum ada setup yang diterbitkan.</p> : (
              <SetupClaims claims={claims} name={player.name} isDemo={player.isDemo} />
            )}
          </div>

          {racket && (
            <aside className={styles.related} aria-labelledby="related-racket-title">
              <p className={styles.kicker}>Raket terkait</p>
              <h3 id="related-racket-title">{racket.name}</h3>
              <p>Lihat spesifikasi model retail dan karakter raket.</p>
              <Link className={styles.relatedLink} href={racketPath(racket.slug)}>Buka detail raket</Link>
            </aside>
          )}
        </div>
        {historicalSetups.length > 0 && (
          <section id="riwayat" className={styles.history} aria-labelledby="history-title">
            <div className={styles.sectionHeading}><h2 id="history-title">Riwayat setup</h2></div>
            {historicalSetups.map((setup) => (
              <details key={setup.id} className={styles.historyEntry}>
                <summary>
                  Versi {setup.version}{setup.observedAt
                    ? <> · Observasi <ObservationDate value={setup.observedAt} /></>
                    : setup.publishedAt && <> · Terbit <ObservationDate value={setup.publishedAt} /></>}
                  {setup.racket && <> · {setup.racket.name}</>}
                </summary>
                <div className={styles.historyBody}>
                  {setup.racket && <p>Raket terkait <Link href={racketPath(setup.racket.slug)}>{setup.racket.name}</Link></p>}
                  <SetupClaims claims={setup.claims} name={`${player.name}, versi ${setup.version}`} isDemo={player.isDemo} />
                </div>
              </details>
            ))}
          </section>
        )}
      </section>
      <PlayerStrokes slug={player.slug} />
    </article>
  );
}
