"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import styles from "./gallery.module.css";

export type GalleryClip = {
  id: string;
  title: string;
  kind: "FOREHAND" | "BACKHAND";
  angle: "SIDE" | "REAR";
  credit: string;
  sourceUrl: string | null;
  videoUrl: string;
  previewUrl: string | null;
  posterUrl?: string;
  player: { slug: string; name: string; isDemo: boolean } | null;
};

const PREVIEW_SECONDS = 4;

function ClipPreview({ clip, suspended, reducedMotion, onOpen }: {
  clip: GalleryClip;
  suspended: boolean;
  reducedMotion: boolean;
  onOpen: (button: HTMLButtonElement) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [intent, setIntent] = useState<"auto" | "play" | "pause">("auto");
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const kind = clip.kind === "FOREHAND" ? "Forehand" : "Backhand";

  useEffect(() => {
    if (!frame.current || typeof IntersectionObserver !== "function") return;
    const observer = new IntersectionObserver(([entry]) => {
      const inView = Boolean(entry?.isIntersecting && entry.intersectionRatio >= .5);
      setVisible(inView);
      if (inView) setReady(true);
    }, { threshold: .5 });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = preview.current;
    if (!video || !ready || failed) return;
    const inView = visible || typeof IntersectionObserver !== "function";
    const shouldPlay = intent === "play" || (intent === "auto" && visible && !reducedMotion);
    if (inView && shouldPlay && !suspended) void video.play().catch(() => undefined);
    else video.pause();
  }, [failed, intent, ready, reducedMotion, suspended, visible]);

  function togglePreview() {
    if (playing) {
      setIntent("pause");
      preview.current?.pause();
    } else {
      setReady(true);
      setIntent("play");
      if (ready && !suspended && (visible || typeof IntersectionObserver !== "function")) {
        void preview.current?.play().catch(() => undefined);
      }
    }
  }

  return (
    <div className={styles.frame} ref={frame}>
      <video ref={preview} src={ready ? clip.previewUrl ?? clip.videoUrl : undefined}
        poster={clip.posterUrl} muted loop playsInline preload="metadata" aria-hidden="true"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => setFailed(true)}
        onTimeUpdate={(event) => {
          if (event.currentTarget.currentTime > PREVIEW_SECONDS) event.currentTarget.currentTime = 0;
        }} />
      <button type="button" className={styles.openClip} aria-label={`Putar video penuh ${clip.title}`}
        onClick={(event) => onOpen(event.currentTarget)}>
        <span className={`${styles.circle} ${styles.play}`} aria-hidden="true" />
      </button>
      <span className={styles.kind}>{kind}</span>
      {!failed && (
        <button type="button" className={`${styles.circle} ${styles.previewButton} ${playing ? styles.pause : styles.play}`}
          aria-label={`${playing ? "Jeda" : "Putar"} cuplikan ${clip.title}`} onClick={togglePreview} />
      )}
    </div>
  );
}

export function StrokeGallery({ clips }: { clips: readonly GalleryClip[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const dialogHeading = useId();
  const [active, setActive] = useState<GalleryClip | null>(null);
  const [failed, setFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(motion.matches);
    const updateVisibility = () => setPageVisible(document.visibilityState === "visible");
    updateMotion();
    updateVisibility();
    motion.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      motion.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (active && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [active]);

  function openVideo(clip: GalleryClip, button: HTMLButtonElement) {
    opener.current = button;
    setFailed(false);
    setActive(clip);
  }

  function closeVideo() {
    setActive(null);
    opener.current?.focus();
    opener.current = null;
  }

  return (
    <>
      <ul className={styles.grid} role="list">
        {clips.map((clip) => (
          <li className={styles.card} key={clip.id}>
            <ClipPreview clip={clip} suspended={!pageVisible || active !== null} reducedMotion={reducedMotion}
              onOpen={(button) => openVideo(clip, button)} />
            <div className={styles.cardBody}>
              <h2>{clip.title}</h2>
              <p>{clip.angle === "SIDE" ? "Dari samping" : "Dari belakang"}</p>
              {clip.player ? (
                <Link href={`/players/${clip.player.slug}#gaya-pukulan`}>
                  {clip.player.name}{clip.player.isDemo ? " · Simulasi" : ""}
                </Link>
              ) : <p className={styles.demoLabel}>Demo · Pemain latihan</p>}
            </div>
          </li>
        ))}
      </ul>

      <dialog className={styles.dialog} ref={dialog} aria-labelledby={dialogHeading} onClose={closeVideo}
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        {active && (
          <div className={styles.dialogPanel}>
            <header>
              <h2 id={dialogHeading}>{active.title}</h2>
              <button type="button" className={styles.close} onClick={() => dialog.current?.close()} aria-label="Tutup video" autoFocus>×</button>
            </header>
            {failed ? <p className={styles.videoError} role="status">Video gagal dimuat.</p> : (
              <video key={active.id} src={active.videoUrl} poster={active.posterUrl} controls autoPlay muted playsInline preload="metadata"
                aria-label={active.title} onError={() => setFailed(true)} />
            )}
            <footer>
              <p>{active.credit}</p>
              {active.sourceUrl && <a href={active.sourceUrl} rel="noopener noreferrer">Sumber video</a>}
            </footer>
          </div>
        )}
      </dialog>
    </>
  );
}
