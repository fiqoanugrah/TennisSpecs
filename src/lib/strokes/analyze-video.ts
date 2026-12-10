import type { NormalizedLandmark, PoseLandmarker } from "@mediapipe/tasks-vision";

import {
  MAX_STROKE_DURATION,
  MIN_STROKE_DURATION,
  MIN_STROKE_QUALITY,
  strokeSignatureSchema,
  type StrokeHand,
  type StrokeSignature,
} from "./matching";

const SAMPLE_RATE = 12;
const MEDIA_TIMEOUT = 8_000;
const MODEL_TIMEOUT = 30_000;
const MAX_TRACK_GAP = 0.18;
const PHASE_CONTEXT = 0.1;

type Point = { x: number; y: number };
type PoseFrame = Omit<StrokeSignature["phases"]["drive"], "time"> & {
  torso: number;
  wrist: Point;
  visibility: number;
};
type PoseSample = { time: number; pose: PoseFrame | null };
type TrackedPose = PoseFrame & { time: number };
type Motion = { frame: TrackedPose; speed: number };
type AnalyzeOptions = { hand: StrokeHand; onProgress?: (progress: number) => void; signal?: AbortSignal };

const framingError = "Bahu, pinggul, siku, dan pergelangan tangan pemukul perlu terlihat jelas sepanjang ayunan. Coba rekam ulang dengan kamera diam.";
const movementError = "Satu ayunan yang jelas belum terbaca. Gunakan klip satu forehand dengan jeda sebelum dan sesudah ayunan.";

function distance(first: Point, second: Point): number {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function midpoint(first: Point, second: Point): Point {
  return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
}

function jointAngle(shoulder: Point, elbow: Point, wrist: Point): number {
  const upperArm = { x: shoulder.x - elbow.x, y: shoulder.y - elbow.y };
  const forearm = { x: wrist.x - elbow.x, y: wrist.y - elbow.y };
  const dot = upperArm.x * forearm.x + upperArm.y * forearm.y;
  const cross = upperArm.x * forearm.y - upperArm.y * forearm.x;
  return Math.atan2(Math.abs(cross), dot) * 180 / Math.PI;
}

function readPose(landmarks: NormalizedLandmark[], aspectRatio: number, hand: StrokeHand): PoseFrame | null {
  const dominantIndexes = hand === "RIGHT" ? [12, 14, 16, 24] : [11, 13, 15, 23];
  const oppositeIndexes = hand === "RIGHT" ? [11, 23] : [12, 24];
  const points = [...dominantIndexes, ...oppositeIndexes].map((index) => landmarks[index]);
  if (points.some((point, index) => !point || !Number.isFinite(point.x) || !Number.isFinite(point.y)
    || !Number.isFinite(point.visibility) || point.visibility < (index < 4 ? 0.5 : 0.3)
    || point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1)) return null;

  const [shoulder, elbow, wrist, hip, oppositeShoulder, oppositeHip] = points.map((point) => ({
    x: point.x * aspectRatio,
    y: point.y,
  }));
  const torso = distance(midpoint(shoulder, oppositeShoulder), midpoint(hip, oppositeHip));
  if (torso < 0.09 || distance(shoulder, elbow) < torso * 0.12 || distance(elbow, wrist) < torso * 0.12) return null;

  return {
    torso,
    wrist: { x: wrist.x - shoulder.x, y: wrist.y - shoulder.y },
    visibility: points.reduce((sum, p) => sum + p.visibility, 0) / points.length,
    elbowAngle: jointAngle(shoulder, elbow, wrist),
    wristReach: distance(shoulder, wrist) / torso,
    wristHeight: (shoulder.y - wrist.y) / torso,
    shoulderSpan: distance(shoulder, oppositeShoulder) / torso,
  };
}

function localMotion(frames: readonly TrackedPose[], torsoScale: number): Motion[] {
  return frames.slice(1, -1).flatMap((frame, index) => {
    const before = frames[index];
    const after = frames[index + 2];
    if (frame.time - before.time > MAX_TRACK_GAP || after.time - frame.time > MAX_TRACK_GAP) return [];
    const speed = distance(before.wrist, after.wrist) / torsoScale / (after.time - before.time);
    return [{ frame, speed }];
  });
}

function nearestPose(frames: readonly TrackedPose[], time: number): TrackedPose | null {
  const frame = frames.reduce((nearest, candidate) => Math.abs(candidate.time - time) < Math.abs(nearest.time - time)
    ? candidate : nearest);
  return Math.abs(frame.time - time) <= MAX_TRACK_GAP ? frame : null;
}

export function summarizeForehandTrack(samples: readonly PoseSample[], duration: number, hand: StrokeHand): StrokeSignature {
  const tracked = samples.flatMap(({ time, pose }) => pose ? [{ ...pose, time }] : []);
  if (tracked.length < SAMPLE_RATE) throw new Error(framingError);

  const torsoSizes = tracked.map(({ torso }) => torso).sort((first, second) => first - second);
  const torsoScale = torsoSizes[Math.floor(torsoSizes.length / 2)];
  const frames = tracked.filter(({ torso }) => torso >= torsoScale * 0.58 && torso <= torsoScale * 1.7);
  const motion = localMotion(frames, torsoScale);
  const peak = motion.reduce<Motion | null>((best, current) => !best || current.speed > best.speed ? current : best, null);
  if (!peak || peak.speed < 1.8 || peak.frame.time < 0.23 || peak.frame.time > duration - 0.23) throw new Error(movementError);

  const threshold = Math.max(0.7, peak.speed * 0.4);
  let first = motion.indexOf(peak);
  let last = first;
  while (first > 0 && motion[first - 1].speed >= threshold
    && motion[first].frame.time - motion[first - 1].frame.time <= MAX_TRACK_GAP
    && peak.frame.time - motion[first - 1].frame.time <= 0.65) first -= 1;
  while (last < motion.length - 1 && motion[last + 1].speed >= threshold
    && motion[last + 1].frame.time - motion[last].frame.time <= MAX_TRACK_GAP
    && motion[last + 1].frame.time - peak.frame.time <= 0.75) last += 1;

  const preparationTime = Math.min(peak.frame.time - 0.18, motion[first].frame.time - 0.1);
  const finishTime = Math.max(peak.frame.time + 0.18, motion[last].frame.time + 0.13);
  if (first === last || preparationTime < 0 || finishTime > duration) throw new Error(movementError);
  if (motion.some(({ frame, speed }) => speed >= peak.speed * 0.82
    && Math.abs(frame.time - peak.frame.time) >= 0.75
    && (frame.time < preparationTime - 0.22 || frame.time > finishTime + 0.22))) {
    throw new Error("Ada lebih dari satu gerakan besar dalam klip. Potong video menjadi satu forehand.");
  }

  const preparation = nearestPose(frames, preparationTime);
  const drive = peak.frame;
  const finish = nearestPose(frames, finishTime);
  if (!preparation || !finish) throw new Error(framingError);
  // A resting arm can be hidden outside the swing, particularly from behind the baseline.
  const insideStroke = ({ time }: { time: number }) => time >= preparationTime - PHASE_CONTEXT && time <= finishTime + PHASE_CONTEXT;
  const strokeFrames = frames.filter(insideStroke);
  const coverage = strokeFrames.length / samples.filter(insideStroke).length;
  const visibility = strokeFrames.reduce((sum, frame) => sum + frame.visibility, 0) / strokeFrames.length;
  const quality = 0.75 * coverage + 0.25 * visibility;
  if (coverage < MIN_STROKE_QUALITY || quality < MIN_STROKE_QUALITY
    || strokeFrames[0].time > preparationTime || strokeFrames[strokeFrames.length - 1].time < finishTime
    || strokeFrames.some((frame, index) => index > 0 && frame.time - strokeFrames[index - 1].time > MAX_TRACK_GAP)) {
    throw new Error(framingError);
  }
  if ((distance(preparation.wrist, drive.wrist) + distance(drive.wrist, finish.wrist)) / torsoScale < 0.7) {
    throw new Error(movementError);
  }

  const asPhase = ({ time, elbowAngle, wristReach, wristHeight, shoulderSpan }: TrackedPose) => ({
    time, elbowAngle, wristReach, wristHeight, shoulderSpan,
  });
  const parsed = strokeSignatureSchema.safeParse({
    version: 1,
    hand,
    duration,
    quality,
    phases: {
      preparation: asPhase(preparation),
      drive: asPhase(drive),
      finish: asPhase(finish),
    },
  });
  if (!parsed.success) throw new Error(movementError);
  return parsed.data;
}

function abortError(): DOMException {
  return new DOMException("Analisis dibatalkan.", "AbortError");
}

function checkAbort(signal?: AbortSignal) {
  if (signal?.aborted) throw abortError();
}

function waitForVideo(
  video: HTMLVideoElement,
  events: string[],
  ready: () => boolean,
  start: () => void,
  message: string,
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    checkAbort(signal);

    const cleanup = () => {
      clearTimeout(timer);
      for (const event of events) video.removeEventListener(event, check);
      video.removeEventListener("error", fail);
      signal?.removeEventListener("abort", cancel);
    };
    const check = () => {
      if (!ready()) return;
      cleanup();
      resolve();
    };
    const fail = () => {
      cleanup();
      reject(new Error(message));
    };
    const cancel = () => {
      cleanup();
      reject(abortError());
    };

    const timer = setTimeout(fail, MEDIA_TIMEOUT);
    for (const event of events) video.addEventListener(event, check);
    video.addEventListener("error", fail);
    signal?.addEventListener("abort", cancel, { once: true });
    try {
      start();
      check();
    } catch {
      fail();
    }
  });
}

function createLandmarker(signal?: AbortSignal): Promise<PoseLandmarker> {
  return new Promise((resolve, reject) => {
    checkAbort(signal);
    let stopped = false;
    const cleanUp = () => {
      stopped = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
    };
    const cancel = () => {
      cleanUp();
      reject(abortError());
    };
    const fail = () => {
      cleanUp();
      reject(new Error("Model pose lokal gagal dimuat. Buka ulang halaman atau coba browser terbaru."));
    };

    const timer = setTimeout(fail, MODEL_TIMEOUT);
    signal?.addEventListener("abort", cancel, { once: true });
    void (async () => {
      try {
        const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
        if (stopped) return;
        const files = await FilesetResolver.forVisionTasks("/pose/wasm");
        if (stopped) return;
        const landmarker = await PoseLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: "/pose/pose_landmarker_lite.task", delegate: "CPU" },
          runningMode: "VIDEO",
          numPoses: 2,
          minPoseDetectionConfidence: 0.55,
          minPosePresenceConfidence: 0.55,
          minTrackingConfidence: 0.5,
          outputSegmentationMasks: false,
        });
        if (stopped) {
          landmarker.close();
          return;
        }
        cleanUp();
        resolve(landmarker);
      } catch {
        if (!stopped) fail();
      }
    })();
  });
}

export async function analyzeForehand(video: HTMLVideoElement, { hand, onProgress, signal }: AnalyzeOptions): Promise<StrokeSignature> {
  checkAbort(signal);
  const source = video.currentSrc || video.src;
  if (!source) throw new Error("Pilih video forehand terlebih dahulu.");
  const url = new URL(source, window.location.href);
  if (url.origin !== window.location.origin || !["http:", "https:", "blob:"].includes(url.protocol)) {
    throw new Error("Pilih video dari perangkat ini atau pustaka referensi TennisSpecs.");
  }

  const playback = document.createElement("video");
  playback.preload = "auto";
  playback.muted = true;
  playback.playsInline = true;
  let landmarker: PoseLandmarker | undefined;

  try {
    onProgress?.(0);
    await waitForVideo(playback, ["loadedmetadata"], () => playback.readyState >= HTMLMediaElement.HAVE_METADATA,
      () => { playback.src = url.href; }, "Video tidak bisa dibuka. Coba MP4 (H.264) atau WebM.", signal);
    const { duration, videoWidth, videoHeight } = playback;
    if (!Number.isFinite(duration) || duration < MIN_STROKE_DURATION || duration > MAX_STROKE_DURATION) {
      throw new Error(`Pilih video berdurasi ${MIN_STROKE_DURATION}–${MAX_STROKE_DURATION} detik.`);
    }
    if (!videoWidth || !videoHeight) throw new Error("File ini tidak memiliki gambar video yang bisa dibaca.");

    onProgress?.(0.05);
    landmarker = await createLandmarker(signal);
    checkAbort(signal);
    onProgress?.(0.12);

    const sampleCount = Math.ceil(duration * SAMPLE_RATE);
    const samples: PoseSample[] = [];
    let multipleSubjects = 0;
    for (let index = 0; index < sampleCount; index += 1) {
      checkAbort(signal);
      const time = 0.035 + (duration - 0.07) * index / (sampleCount - 1);
      await waitForVideo(playback, ["seeked", "loadeddata", "canplay"],
        () => !playback.seeking && playback.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA,
        () => { playback.currentTime = time; }, "Sebagian frame video tidak terbaca. Coba ekspor ulang klip.", signal);
      checkAbort(signal);

      let poses: (PoseFrame | null)[];
      try {
        poses = landmarker.detectForVideo(playback, time * 1_000).landmarks.map((points) => readPose(points, videoWidth / videoHeight, hand));
      } catch {
        throw new Error("Analisis pose terhenti saat membaca video. Coba klip yang lebih pendek atau beresolusi lebih rendah.");
      }
      const [primary, secondary] = poses;
      if (primary && secondary && secondary.torso > primary.torso * 0.6) multipleSubjects += 1;
      samples.push({ time, pose: primary ?? null });
      onProgress?.(0.12 + 0.86 * (index + 1) / sampleCount);
    }

    if (multipleSubjects >= sampleCount * 0.15) throw new Error("Lebih dari satu orang terlihat jelas. Gunakan klip yang menampilkan satu pemain.");
    const signature = summarizeForehandTrack(samples, duration, hand);
    onProgress?.(1);
    return signature;
  } finally {
    try {
      landmarker?.close();
    } finally {
      playback.removeAttribute("src");
      playback.load();
    }
  }
}
