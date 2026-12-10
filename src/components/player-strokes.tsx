import Link from "next/link";
import { listPublicStrokeClips } from "@/server/stroke-clips";
import { ObservationDate } from "./detail-page";
import { StrokeVideo } from "./stroke-video";
import styles from "./strokes.module.css";

export async function PlayerStrokes({ slug }: { slug: string }) {
  const clips = await listPublicStrokeClips(slug);

  return (
    <section className={`container ${styles.profile}`} id="gaya-pukulan" aria-labelledby="player-strokes-title">
      <div className={styles.profileHeading}>
        <div>
          <h2 id="player-strokes-title">Gaya pukulan</h2>
          {clips.length === 0 && <p>Belum ada video forehand yang diterbitkan untuk profil ini.</p>}
        </div>
        <Link href="/analysis/forehand" className="button button-outline">Analisis forehand kamu</Link>
      </div>
      {clips.length > 0 && (
        <ul className={styles.clipGrid}>
          {clips.map((clip, index) => (
            <li key={clip.id}>
              <StrokeVideo title={clip.title} videoUrl={clip.videoUrl} previewUrl={clip.previewUrl} autoPreview={index === 0} />
              <div className={styles.clipDescription}>
                <p className="eyebrow">Forehand · {clip.angle === "SIDE" ? "Samping" : "Belakang"}{clip.player.isDemo ? " · Simulasi" : ""}</p>
                <h3>{clip.title}</h3>
                <p className={styles.muted}>{clip.credit}{clip.observedAt && <> · <ObservationDate value={clip.observedAt} /></>}</p>
                {clip.sourceUrl && <a href={clip.sourceUrl} rel="noopener noreferrer">Sumber video</a>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
