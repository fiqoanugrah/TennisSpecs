import Link from "next/link";
import { listStudioStrokeClips } from "@/server/stroke-clips";
import styles from "../../admin.module.css";
import { changeClipStatus } from "./actions";
import clipStyles from "./clip-admin.module.css";

export const metadata = { title: "Kelola klip pukulan" };

const messages = {
  draft: "Draft tersimpan. Putar rekamannya sebelum menerbitkan.",
  published: "Klip diterbitkan.",
  withdrawn: "Klip dikembalikan ke draft.",
  error: "Status klip belum berubah. Periksa status pemain dan detail klip, lalu coba lagi.",
} as const;

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "long",
  timeZone: "Asia/Jakarta",
});
const angleLabels = { SIDE: "Tampak samping", REAR: "Dari belakang" };
const handLabels = { RIGHT: "Kanan", LEFT: "Kiri" };
const kindLabels = { FOREHAND: "Forehand", BACKHAND: "Backhand" };

type Clip = Awaited<ReturnType<typeof listStudioStrokeClips>>[number];

function ClipCard({ clip, now }: { clip: Clip; now: Date }) {
  const isPublished = clip.publishedAt !== null && clip.publishedAt <= now;
  const playerPublished = clip.player.publishedAt !== null && clip.player.publishedAt <= now;
  const needsAnalysis = clip.kind === "FOREHAND";
  const canPublish = playerPublished && (!needsAnalysis || clip.signature !== null);
  const publicPlayer = `/players/${clip.player.slug}`;

  return (
    <article id={`klip-${clip.id}`} className={`${styles.panel} ${clipStyles.clip}`}>
      <header className={clipStyles.clipHeader}>
        <div className={clipStyles.clipLabels}>
          <span className={clipStyles.kind}>{kindLabels[clip.kind]}</span>
          <strong>{isPublished ? "Terbit" : "Draft"}</strong>
        </div>
        <h2>{clip.title}</h2>
        <p>
          {playerPublished ? <Link href={publicPlayer}>{clip.player.name}</Link> : clip.player.name}
          {clip.player.isDemo ? " (contoh)" : ""}
          {" · "}{angleLabels[clip.angle]}{" · Tangan "}{handLabels[clip.hand].toLowerCase()}
        </p>
      </header>
      <div className={clipStyles.videoStack}>
        <video src={clip.videoUrl} className={clipStyles.video} controls playsInline preload="none" aria-label={`Video penuh ${clip.title}`} />
        {clip.previewUrl ? (
          <details>
            <summary>Putar video cuplikan</summary>
            <video src={clip.previewUrl} className={clipStyles.video} controls playsInline preload="none" aria-label={`Cuplikan ${clip.title}`} />
          </details>
        ) : null}
      </div>
      <dl className={clipStyles.detail}>
        <div>
          <dt>Kredit</dt>
          <dd>{clip.credit}</dd>
        </div>
        {clip.observedAt ? <div>
          <dt>Tanggal rekaman</dt>
          <dd><time dateTime={clip.observedAt.toISOString()}>{dateFormat.format(clip.observedAt)}</time></dd>
        </div> : null}
        {clip.sourceUrl ? <div>
          <dt>Sumber</dt>
          <dd><a href={clip.sourceUrl} target="_blank" rel="noopener noreferrer">Buka sumber rekaman</a></dd>
        </div> : null}
        <div>
          <dt>Catatan izin (internal)</dt>
          <dd>{clip.rightsNote}</dd>
        </div>
        {needsAnalysis ? <div>
          <dt>Analisis gerakan</dt>
          <dd>{clip.signature ? `Kualitas pelacakan pose ${Math.round(clip.signature.quality * 100)}%` : "Belum tersedia"}</dd>
        </div> : null}
      </dl>
      <form action={changeClipStatus} className={styles.publishForm}>
        <input type="hidden" name="id" value={clip.id} />
        <input type="hidden" name="intent" value={isPublished ? "withdraw" : "publish"} />
        <button
          className={`${styles.button} ${isPublished ? styles.secondary : styles.primary}`}
          disabled={!isPublished && !canPublish}
        >
          {isPublished ? "Tarik dari publikasi" : "Terbitkan klip"}
        </button>
        {!isPublished && !playerPublished ? <p className={styles.hint}>Terbitkan profil pemain sebelum menerbitkan klip ini.</p> : null}
        {!isPublished && needsAnalysis && !clip.signature ? <p className={styles.hint}>Klip forehand perlu memiliki hasil analisis gerakan.</p> : null}
      </form>
    </article>
  );
}

export default async function ClipStudioPage({ searchParams }: { searchParams: Promise<{ status?: string | string[] }> }) {
  const [clips, { status }] = await Promise.all([listStudioStrokeClips(), searchParams]);
  const message = typeof status === "string" && Object.hasOwn(messages, status)
    ? messages[status as keyof typeof messages]
    : null;
  const now = new Date();

  return (
    <section className={styles.page}>
      <header className={styles.head}>
        <div className={styles.intro}>
          <p className={styles.kicker}>Editor TennisSpecs</p>
          <h1>Klip pukulan</h1>
          <p>Kelola rekaman forehand dan backhand dari level lapangan. Tinjau klip sebelum menerbitkannya ke galeri profil pemain.</p>
        </div>
        <Link className={`${styles.button} ${styles.primary}`} href="/admin/klip/baru">Tambah klip</Link>
      </header>
      {message ? <p className={status === "error" ? styles.error : styles.notice} role={status === "error" ? "alert" : "status"}>{message}</p> : null}
      {clips.length ? (
        <div className={clipStyles.clipList}>
          {clips.map((clip) => <ClipCard key={clip.id} clip={clip} now={now} />)}
        </div>
      ) : (
        <div className={styles.panel}>
          <p>Belum ada klip. Gunakan rekaman yang sudah mendapat izin untuk dipublikasikan.</p>
        </div>
      )}
    </section>
  );
}
