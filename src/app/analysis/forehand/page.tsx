import type { Metadata } from "next";
import Link from "next/link";
import { StrokeLab, type ForehandReference } from "@/components/stroke-lab";
import styles from "@/components/strokes.module.css";
import { listPublicStrokeClips } from "@/server/stroke-clips";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Analisis forehand",
  description: "Lihat kemiripan gerakan forehand dengan klip pro TennisSpecs dari sudut yang sebanding.",
  robots: { index: false, follow: false },
};

export default async function ForehandAnalysisPage() {
  const clips = await listPublicStrokeClips(undefined, "FOREHAND");
  const references = clips.flatMap((clip): ForehandReference[] => {
    if (clip.player.isDemo || !clip.signature) return [];
    const { id, title, hand, angle, signature, videoUrl, credit, player } = clip;
    return [{ id, title, hand, angle, signature, videoUrl, credit, player: { slug: player.slug, name: player.name } }];
  });

  return (
    <article className={styles.lab}>
      <header className={styles.labHeader}>
        <div className="container">
          <p className="eyebrow">Uji coba · Forehand</p>
          <h1>Forehand kamu mirip siapa?</h1>
          <p>Bandingkan persiapan, ayunan, dan akhir gerakanmu dengan klip pemain pro dari sudut serupa.</p>
        </div>
      </header>
      <div className={`container ${styles.labBody}`}>
        <p className={styles.privacy}>Video kamu diproses di browser ini dan tidak dikirim ke server.</p>
        <StrokeLab references={references} />
        <Link href="/strokes?shot=forehand" className={styles.returnLink}>Lihat galeri forehand</Link>
      </div>
    </article>
  );
}
