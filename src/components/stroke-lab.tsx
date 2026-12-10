"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  findStrokeMatches, MAX_STROKE_DURATION, MIN_STROKE_DURATION,
  type StrokeAngle, type StrokeHand, type StrokeMatch, type StrokeSignature,
} from "@/lib/strokes/matching";
import styles from "./strokes.module.css";

export type ForehandReference = {
  id: string;
  title: string;
  angle: StrokeAngle;
  hand: StrokeHand;
  signature: StrokeSignature;
  videoUrl: string;
  credit: string;
  player: { slug: string; name: string };
};

const phases = [
  { key: "preparation", label: "Persiapan" },
  { key: "drive", label: "Ayunan" },
  { key: "finish", label: "Akhir ayunan" },
] as const;
const angleLabels: Record<StrokeAngle, string> = { SIDE: "Dari samping", REAR: "Dari belakang" };
const handLabels: Record<StrokeHand, string> = { RIGHT: "Kanan", LEFT: "Kiri" };
const maxLocalFileSize = 80 * 1024 * 1024;

function Comparison({ match, userUrl }: { match: StrokeMatch<ForehandReference>; userUrl: string }) {
  const own = useRef<HTMLVideoElement>(null);
  const pro = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<(typeof phases)[number]["key"] | null>(null);
  const { reference, timestamps, explanations } = match;

  function jump(key: (typeof phases)[number]["key"]) {
    const videos = [{ element: own.current, value: timestamps.user[key] }, { element: pro.current, value: timestamps.reference[key] }];
    for (const { element, value } of videos) {
      if (element) {
        element.pause();
        element.currentTime = value;
      }
    }
    setPhase(key);
  }

  return (
    <>
      <div className={styles.comparisonGrid}>
        <figure>
          <figcaption>Video kamu</figcaption>
          <video ref={own} controls muted playsInline preload="metadata" src={userUrl} aria-label="Video forehand kamu" />
        </figure>
        <figure>
          <figcaption><Link href={`/players/${reference.player.slug}#gaya-pukulan`}>{reference.player.name}</Link></figcaption>
          <video ref={pro} controls muted playsInline preload="metadata" src={reference.videoUrl} aria-label={`Video forehand ${reference.player.name}`} />
          <p className={styles.muted}>{reference.title} · {reference.credit}</p>
        </figure>
      </div>
      <div className={styles.phaseControls} role="group" aria-label="Lihat fase pada kedua video">
        {phases.map(({ key, label }) => (
          <button type="button" key={key} className="button button-outline" aria-pressed={phase === key} onClick={() => jump(key)}>{label}</button>
        ))}
      </div>
      <ul className={styles.explanations}>{explanations.map((item) => <li key={item}>{item}</li>)}</ul>
    </>
  );
}

type AnalysisResult = { state: "no-reference" | "no-match" } | { state: "matches"; items: StrokeMatch<ForehandReference>[] };

export function StrokeLab({ references }: { references: ForehandReference[] }) {
  const [angle, setAngle] = useState<StrokeAngle>("SIDE");
  const [hand, setHand] = useState<StrokeHand>("RIGHT");
  const [source, setSource] = useState<{ url: string; name: string } | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [selected, setSelected] = useState(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const localUrl = useRef<string | null>(null);
  const currentRun = useRef<AbortController | null>(null);

  useEffect(() => () => {
    currentRun.current?.abort();
    if (localUrl.current) URL.revokeObjectURL(localUrl.current);
  }, []);

  function resetComparison() {
    currentRun.current?.abort();
    currentRun.current = null;
    setProgress(null);
    setError("");
    setResult(null);
    setSelected(0);
  }

  function clearVideo(resetInput = true) {
    resetComparison();
    if (localUrl.current) URL.revokeObjectURL(localUrl.current);
    localUrl.current = null;
    setSource(null);
    if (resetInput && fileInput.current) fileInput.current.value = "";
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    clearVideo(false);
    if (!file) return;
    if ((file.type && !file.type.startsWith("video/")) || !file.size || file.size > maxLocalFileSize) {
      event.currentTarget.value = "";
      setError("Pilih file video berukuran maksimal 80 MB.");
      return;
    }
    localUrl.current = URL.createObjectURL(file);
    setSource({ url: localUrl.current, name: file.name });
  }

  async function analyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!source || currentRun.current) return;

    const run = new AbortController();
    currentRun.current = run;
    setProgress(0);
    setError("");
    setSelected(0);
    setResult(null);
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.src = source.url;

    try {
      const { analyzeForehand } = await import("@/lib/strokes/analyze-video");
      const signature = await analyzeForehand(video, {
        hand,
        signal: run.signal,
        onProgress: (value) => { if (currentRun.current === run) setProgress(value); },
      });
      if (run.signal.aborted) return;
      const comparable = references.filter((reference) => reference.angle === angle && reference.hand === hand);
      if (comparable.length === 0) {
        setResult({ state: "no-reference" });
      } else {
        const items = findStrokeMatches({ angle, hand, signature }, comparable);
        setResult(items.length ? { state: "matches", items } : { state: "no-match" });
      }
    } catch (reason) {
      if (!run.signal.aborted) {
        setError(reason instanceof Error ? reason.message : "Analisis gagal dijalankan. Coba pilih ulang rekamannya.");
      }
    } finally {
      video.removeAttribute("src");
      video.load();
      if (currentRun.current === run) {
        currentRun.current = null;
        setProgress(null);
      }
    }
  }

  const comparableCount = references.filter((reference) => reference.angle === angle && reference.hand === hand).length;
  const match = result?.state === "matches" ? result.items[selected] : undefined;

  return (
    <>
      <div className={styles.labGrid}>
        <form className={styles.form} onSubmit={analyze} aria-label="Analisis forehand">
          <div className={styles.formGrid}>
            <label>
              Sudut rekaman
              <select value={angle} onChange={(event) => { resetComparison(); setAngle(event.currentTarget.value as StrokeAngle); }}>
                {Object.entries(angleLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label>
              Tangan dominan
              <select value={hand} onChange={(event) => { resetComparison(); setHand(event.currentTarget.value as StrokeHand); }}>
                {Object.entries(handLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </div>
          <label className={styles.fileField}>
            Video forehand
            <input ref={fileInput} type="file" accept="video/*" aria-describedby="forehand-file-note" onChange={chooseFile} />
          </label>
          <p id="forehand-file-note" className={styles.muted}>Satu forehand dalam klip {MIN_STROKE_DURATION}–{MAX_STROKE_DURATION} detik. Batas file 80 MB.</p>
          {source && <p className={styles.selectedFile}>{source.name}</p>}
          {source && !match && <video className={styles.ownVideo} src={source.url} controls muted playsInline preload="metadata" aria-label="Pratinjau video kamu" />}
          <div className={styles.actions}>
            <button className="button button-primary" type="submit" disabled={!source || progress !== null}>Analisis forehand</button>
            {progress !== null && <button className="button button-outline" type="button" onClick={resetComparison}>Batalkan analisis</button>}
            {source && progress === null && <button className="button button-outline" type="button" onClick={() => clearVideo()}>Hapus pilihan video</button>}
          </div>
          {progress !== null && (
            <div className={styles.progress}>
              <p role="status">Sedang membaca gerak tubuh dari video…</p>
              <progress value={progress} max={1} aria-label="Progres analisis forehand" />
            </div>
          )}
          {error && <p className={styles.error} role="alert">{error}</p>}
        </form>
        <aside className={styles.recording} aria-labelledby="forehand-recording">
          <h2 id="forehand-recording">Cara merekam</h2>
          <ol>
            <li>Letakkan kamera diam setinggi lapangan.</li>
            <li>Pastikan seluruh tubuh, termasuk kedua kaki, terlihat dari awal sampai akhir.</li>
            <li>Ambil satu forehand dari persiapan hingga akhir ayunan.</li>
          </ol>
          <p className={styles.referenceStatus} aria-live="polite">
            {comparableCount ? `${comparableCount} klip pembanding untuk pilihan ini.` : "Klip pro untuk sudut dan tangan ini belum tersedia. Kamu tetap bisa mengecek rekamanmu."}
          </p>
        </aside>
      </div>

      {result && (
        <section className={styles.results} aria-labelledby="forehand-results">
          <h2 id="forehand-results">Hasil analisis</h2>
          {result.state === "no-reference" && <p role="status">Gerakan terbaca. Belum ada klip pro yang cocok dengan sudut dan tangan dominan ini.</p>}
          {result.state === "no-match" && <p role="status">Gerakan terbaca. Kemiripannya belum cukup kuat dengan klip pembanding yang tersedia.</p>}
          {result.state === "matches" && match && source && (
            <>
              <p>Perkiraan kemiripan gerakan dari koleksi klip TennisSpecs.</p>
              {result.items.length > 1 && (
                <div className={styles.phaseControls} role="group" aria-label="Pilih pemain pembanding">
                  {result.items.map((item, index) => (
                    <button type="button" key={item.reference.id} className="button button-outline" aria-pressed={selected === index} onClick={() => setSelected(index)}>
                      {item.reference.player.name} · {item.reference.title}
                    </button>
                  ))}
                </div>
              )}
              <Comparison key={match.reference.id} match={match} userUrl={source.url} />
            </>
          )}
        </section>
      )}
    </>
  );
}
