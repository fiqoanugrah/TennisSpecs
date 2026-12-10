import type { Metadata } from "next";
import Link from "next/link";
import { strokeDemos } from "@/data/stroke-demos";
import { publicOrigin } from "@/server/seo";
import { listPublicStrokeClips } from "@/server/stroke-clips";
import { StrokeGallery, type GalleryClip } from "./stroke-gallery";
import styles from "./gallery.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Gaya Pukulan",
  description: "Tonton galeri video forehand dan backhand pemain tenis dari berbagai sudut lapangan.",
  robots: { index: false, follow: false },
};

const filters = [
  { query: "", label: "Semua" },
  { query: "forehand", label: "Forehand" },
  { query: "backhand", label: "Backhand" },
] as const;

type GalleryPageProps = { searchParams: Promise<{ shot?: string | string[] }> };

export default async function StrokesPage({ searchParams }: GalleryPageProps) {
  const { shot } = await searchParams;
  const filter = filters.find(({ query }) => query === shot) ?? filters[0];
  const kind = filter.query === "forehand" ? "FOREHAND" : filter.query === "backhand" ? "BACKHAND" : undefined;
  const published = await listPublicStrokeClips(undefined, kind);
  const demos: GalleryClip[] = published.length === 0 && !publicOrigin()
    ? strokeDemos.filter((clip) => !kind || clip.kind === kind).map((clip) => ({ ...clip, player: null }))
    : [];
  const clips: GalleryClip[] = published.length > 0
    ? published.map(({ id, title, kind, angle, credit, sourceUrl, videoUrl, previewUrl, player }) => ({
      id, title, kind, angle, credit, sourceUrl, videoUrl, previewUrl, player,
    }))
    : demos;

  return (
    <article className={styles.page}>
      <header className={styles.hero}>
        <div className={`container ${styles.heroInner}`}>
          <div>
            <h1>Gaya Pukulan</h1>
            <p>Amati gerak forehand dan backhand lewat cuplikan di lapangan.</p>
          </div>
          <Link href="/analysis/forehand" className="button button-primary">Analisis forehand kamu</Link>
        </div>
      </header>

      <section className={`container ${styles.collection}`} aria-label="Koleksi klip gaya pukulan">
        <nav className={styles.filters} aria-label="Jenis pukulan">
          {filters.map(({ query, label }) => (
            <Link className={styles.filter} key={label} href={query ? `/strokes?shot=${query}` : "/strokes"}
              aria-current={query === filter.query ? "page" : undefined} scroll={false}>
              {label}
            </Link>
          ))}
        </nav>
        {demos.length > 0 && <p className={styles.demoNote}>Cuplikan demo menampilkan pemain latihan.</p>}
        {clips.length > 0 ? (
          <StrokeGallery key={filter.query} clips={clips} />
        ) : (
          <div className={styles.empty}>
            <h2>{kind ? `Belum ada video ${filter.label.toLowerCase()}` : "Belum ada video yang terbit"}</h2>
            <p>Video pemain muncul di sini setelah diterbitkan.</p>
          </div>
        )}
      </section>
    </article>
  );
}
