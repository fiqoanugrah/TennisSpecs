"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./strokes.module.css";

type PreviewIntent = "automatic" | "play" | "pause";

export function StrokeVideo({ title, videoUrl, previewUrl, autoPreview }: {
  title: string;
  videoUrl: string;
  previewUrl: string | null;
  autoPreview: boolean;
}) {
  const area = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const full = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [intent, setIntent] = useState<PreviewIntent>("automatic");
  const [playing, setPlaying] = useState(false);
  const [fullOpen, setFullOpen] = useState(!previewUrl);

  useEffect(() => {
    if (!area.current || !previewUrl) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setMotionAllowed(!motion.matches);
    updateMotion();
    motion.addEventListener("change", updateMotion);

    const observer = new IntersectionObserver(([entry]) => {
      const inView = Boolean(entry?.isIntersecting);
      setVisible(inView);
      if (inView) setReady(true);
    }, { threshold: .5 });
    observer.observe(area.current);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", updateMotion);
    };
  }, [previewUrl]);

  useEffect(() => {
    const video = preview.current;
    if (!video || !ready) return;
    if (visible && (intent === "play" || (intent === "automatic" && autoPreview && motionAllowed))) {
      void video.play().catch(() => undefined);
    } else {
      video.pause();
    }
  }, [autoPreview, intent, motionAllowed, ready, visible]);

  useEffect(() => {
    if (previewUrl && fullOpen && full.current) {
      void full.current.play().catch(() => undefined);
    }
  }, [fullOpen, previewUrl]);

  function togglePreview() {
    if (playing) {
      setIntent("pause");
      preview.current?.pause();
    } else {
      setReady(true);
      setIntent("play");
      if (ready) void preview.current?.play().catch(() => undefined);
    }
  }

  return (
    <>
      <div className={styles.clipMedia} ref={area}>
        {fullOpen ? (
          <video ref={full} src={videoUrl} controls muted playsInline preload="metadata" aria-label={title} />
        ) : (
          <video ref={preview} src={ready ? previewUrl ?? undefined : undefined} muted loop playsInline preload="metadata"
            aria-label={`Cuplikan ${title}`} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
        )}
      </div>
      {!fullOpen && (
        <div className={styles.clipActions}>
          <button type="button" className="button button-outline" onClick={togglePreview}>{playing ? "Jeda cuplikan" : "Putar cuplikan"}</button>
          <button type="button" className="button button-primary" onClick={() => setFullOpen(true)}>Putar video penuh</button>
        </div>
      )}
    </>
  );
}
