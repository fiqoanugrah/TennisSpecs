"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  MAX_STROKE_DURATION,
  MIN_STROKE_DURATION,
  type StrokeHand,
  type StrokeSignature,
} from "@/lib/strokes/matching";
import styles from "../../../admin.module.css";
import { saveClipDraft } from "../actions";
import clipStyles from "../clip-admin.module.css";

type PlayerOption = { id: string; name: string; isPublished: boolean; isDemo: boolean };
type LocalVideo = { url: string; size: number };
type StrokeKind = "FOREHAND" | "BACKHAND";

const maxUploadBytes = 8 * 1024 * 1024;

export function NewClipForm({ players }: { players: PlayerOption[] }) {
  const [state, save, pending] = useActionState(saveClipDraft, {});
  const [kind, setKind] = useState<StrokeKind>("FOREHAND");
  const [hand, setHand] = useState<StrokeHand>("RIGHT");
  const [localVideo, setLocalVideo] = useState<LocalVideo | null>(null);
  const [previewBytes, setPreviewBytes] = useState(0);
  const [signature, setSignature] = useState<StrokeSignature | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [analysisError, setAnalysisError] = useState("");
  const ownVideoUrl = useRef<string | null>(null);
  const analysis = useRef<AbortController | null>(null);
  const runVideo = useRef<HTMLVideoElement>(null);
  const tooLarge = (localVideo?.size ?? 0) + previewBytes > maxUploadBytes;
  const needsAnalysis = kind === "FOREHAND";
  const canSave = localVideo !== null && (!needsAnalysis || signature !== null) && !tooLarge && !pending;

  useEffect(() => () => {
    analysis.current?.abort();
    if (ownVideoUrl.current) URL.revokeObjectURL(ownVideoUrl.current);
  }, []);

  function resetAnalysis() {
    analysis.current?.abort();
    analysis.current = null;
    setSignature(null);
    setProgress(null);
    setAnalysisError("");
  }

  function setFullVideo(file: File | undefined) {
    resetAnalysis();
    if (ownVideoUrl.current) URL.revokeObjectURL(ownVideoUrl.current);
    ownVideoUrl.current = file ? URL.createObjectURL(file) : null;
    setLocalVideo(file && ownVideoUrl.current ? { url: ownVideoUrl.current, size: file.size } : null);
  }

  async function runAnalysis() {
    if (!needsAnalysis || !runVideo.current || tooLarge) return;
    const video = runVideo.current;
    resetAnalysis();
    const job = new AbortController();
    analysis.current = job;
    setProgress(0);

    try {
      const { analyzeForehand } = await import("@/lib/strokes/analyze-video");
      if (job.signal.aborted) return;
      const result = await analyzeForehand(video, {
        hand,
        signal: job.signal,
        onProgress(value) {
          if (analysis.current === job) setProgress(value);
        },
      });
      if (analysis.current === job) setSignature(result);
    } catch (error) {
      if (analysis.current === job) {
        setAnalysisError(error instanceof Error
          ? error.message
          : "Analisis gerakan gagal. Coba ulangi atau pilih rekaman lain.");
      }
    } finally {
      if (analysis.current === job) {
        analysis.current = null;
        setProgress(null);
      }
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave) return;

    const data = new FormData(event.currentTarget);
    if (needsAnalysis && signature) data.set("signature", JSON.stringify(signature));
    startTransition(() => save(data));
  }

  return (
    <form className={`${styles.panel} ${styles.formStack} ${clipStyles.createForm}`} onSubmit={submit}>
      {state.error ? <p className={styles.error} role="alert">{state.error}</p> : null}
      <fieldset className={styles.fieldset} disabled={pending}>
        <legend>Informasi klip</legend>
        <div className={styles.fields}>
          <label className={styles.field}>
            Pemain
            <select name="playerId" required defaultValue="">
              <option value="" disabled>Pilih pemain</option>
              {players.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.name}{player.isDemo ? " (contoh)" : ""}{player.isPublished ? "" : " · Draft"}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            Jenis pukulan
            <select name="kind" value={kind} onChange={(event) => {
              resetAnalysis();
              setKind(event.currentTarget.value === "BACKHAND" ? "BACKHAND" : "FOREHAND");
            }}>
              <option value="FOREHAND">Forehand</option>
              <option value="BACKHAND">Backhand</option>
            </select>
          </label>
          <label className={`${styles.field} ${styles.full}`}>
            Judul klip
            <input name="title" required maxLength={120} />
          </label>
          <label className={styles.field}>
            Sudut kamera
            <select name="angle" required>
              <option value="SIDE">Tampak samping</option>
              <option value="REAR">Dari belakang</option>
            </select>
          </label>
          <label className={styles.field}>
            Tangan dominan
            <select name="hand" value={hand} onChange={(event) => {
              resetAnalysis();
              setHand(event.currentTarget.value === "LEFT" ? "LEFT" : "RIGHT");
            }}>
              <option value="RIGHT">Kanan</option>
              <option value="LEFT">Kiri</option>
            </select>
          </label>
        </div>
      </fieldset>
      <fieldset className={styles.fieldset} disabled={pending}>
        <legend>Sumber dan izin</legend>
        <div className={styles.fields}>
          <label className={styles.field}>
            Kredit rekaman
            <input name="credit" required maxLength={160} />
          </label>
          <label className={styles.field}>
            Tanggal rekaman (opsional)
            <input name="observedAt" type="date" />
          </label>
          <label className={`${styles.field} ${styles.full}`}>
            Tautan sumber HTTPS (opsional)
            <input name="sourceUrl" type="url" maxLength={500} placeholder="https://" />
          </label>
          <label className={`${styles.field} ${styles.full}`}>
            Catatan izin (internal)
            <textarea name="rightsNote" rows={3} required maxLength={1000} aria-describedby="rights-hint" />
          </label>
        </div>
        <p className={styles.hint} id="rights-hint">Catat pemilik rekaman, dasar izin publikasi, dan batas penggunaan jika ada.</p>
      </fieldset>
      <fieldset className={styles.fieldset} disabled={pending}>
        <legend>Rekaman MP4</legend>
        <div className={styles.fields}>
          <label className={styles.field}>
            Video utama
            <input
              name="video"
              type="file"
              accept="video/mp4,.mp4"
              required
              aria-describedby="video-hint upload-limit"
              onChange={(event) => setFullVideo(event.currentTarget.files?.[0])}
            />
          </label>
          <label className={styles.field}>
            Video cuplikan (opsional)
            <input
              name="preview"
              type="file"
              accept="video/mp4,.mp4"
              aria-describedby="preview-hint upload-limit"
              onChange={(event) => setPreviewBytes(event.currentTarget.files?.[0]?.size ?? 0)}
            />
          </label>
        </div>
        <p className={styles.hint} id="video-hint">
          {needsAnalysis
            ? `Video utama memakai MP4 (H.264) berdurasi ${MIN_STROKE_DURATION}–${MAX_STROKE_DURATION} detik dengan seluruh tubuh terlihat saat satu ayunan forehand dari level lapangan.`
            : "Video utama memakai MP4 (H.264) yang menampilkan satu ayunan backhand dari level lapangan."}
        </p>
        <p className={styles.hint} id="preview-hint">Jika tersedia, gunakan cuplikan MP4 2–4 detik untuk pratinjau di galeri.</p>
        <p className={styles.hint} id="upload-limit">Total ukuran kedua file maksimal 8 MB.</p>
      </fieldset>
      {tooLarge ? <p className={styles.error} role="alert">Total ukuran video dan cuplikan melebihi 8 MB.</p> : null}
      {localVideo ? (
        <div className={clipStyles.analysis}>
          <video
            key={localVideo.url}
            ref={runVideo}
            className={clipStyles.video}
            src={localVideo.url}
            controls
            playsInline
            preload="metadata"
            aria-label="Pratinjau video utama"
          />
          {needsAnalysis ? <button
            className={`${styles.button} ${styles.secondary}`}
            type="button"
            onClick={() => void runAnalysis()}
            disabled={pending || progress !== null || tooLarge}
          >
            {signature ? "Analisis ulang" : "Analisis gerakan"}
          </button> : null}
          {progress !== null ? (
            <>
              <progress value={progress} max={1} aria-label="Progres analisis gerakan" />
              <p className={styles.hint} role="status">Menganalisis rekaman…</p>
            </>
          ) : null}
          {analysisError ? <p className={styles.error} role="alert">{analysisError}</p> : null}
          {signature ? <p className={styles.notice} role="status">
            Analisis selesai. Kualitas pelacakan pose {Math.round(signature.quality * 100)}%.
          </p> : null}
        </div>
      ) : null}
      <div className={styles.actions}>
        <button className={`${styles.button} ${styles.primary}`} disabled={!canSave}>
          {pending ? "Menyimpan…" : "Simpan draft"}
        </button>
      </div>
    </form>
  );
}
