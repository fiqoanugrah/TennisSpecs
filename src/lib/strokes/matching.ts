import { z } from "zod";

export const MIN_STROKE_DURATION = 2;
export const MAX_STROKE_DURATION = 12;
export const MIN_STROKE_QUALITY = 0.7;

export type StrokeAngle = "SIDE" | "REAR";
export type StrokeHand = "RIGHT" | "LEFT";

const phaseNames = ["preparation", "drive", "finish"] as const;
export type StrokePhase = (typeof phaseNames)[number];

const strokePhaseSchema = z.strictObject({
  time: z.number().min(0).max(MAX_STROKE_DURATION),
  elbowAngle: z.number().min(0).max(180),
  wristReach: z.number().min(0).max(6),
  wristHeight: z.number().min(-6).max(6),
  shoulderSpan: z.number().min(0).max(4),
});

export const strokeSignatureSchema = z.strictObject({
  version: z.literal(1),
  hand: z.enum(["RIGHT", "LEFT"]),
  duration: z.number().min(MIN_STROKE_DURATION).max(MAX_STROKE_DURATION),
  quality: z.number().min(0).max(1),
  phases: z.strictObject({
    preparation: strokePhaseSchema,
    drive: strokePhaseSchema,
    finish: strokePhaseSchema,
  }),
}).superRefine(({ duration, phases }, context) => {
  if (phases.drive.time - phases.preparation.time < 0.08
    || phases.finish.time - phases.drive.time < 0.08
    || phases.finish.time - phases.preparation.time > 2
    || phases.finish.time > duration) {
    context.addIssue({
      code: "custom",
      path: ["phases"],
      message: "Penanda fase ayunan harus berurutan dan berada di dalam klip.",
    });
  }
});

export type StrokeSignature = z.infer<typeof strokeSignatureSchema>;
type PhaseSignature = StrokeSignature["phases"][StrokePhase];

export function isStrokeSignature(value: unknown): value is StrokeSignature {
  return strokeSignatureSchema.safeParse(value).success;
}

type StrokeClip = {
  angle: StrokeAngle;
  hand: StrokeHand;
  signature: unknown;
};

type StrokeTimes = Record<StrokePhase, number>;

export type StrokeMatch<T extends StrokeClip> = {
  reference: T;
  score: number;
  explanations: string[];
  timestamps: { user: StrokeTimes; reference: StrokeTimes };
};

const phaseLabels: Record<StrokePhase, string> = {
  preparation: "persiapan",
  drive: "ayunan utama",
  finish: "gerak lanjutan",
};

const poseFeatures: {
  key: Exclude<keyof PhaseSignature, "time">;
  tolerance: number;
  weight: number;
  label: string;
}[] = [
  { key: "elbowAngle", tolerance: 52, weight: 0.24, label: "Sudut siku lengan pemukul" },
  { key: "wristReach", tolerance: 0.8, weight: 0.22, label: "Jarak pergelangan tangan dari bahu" },
  { key: "wristHeight", tolerance: 0.9, weight: 0.22, label: "Tinggi pergelangan tangan relatif terhadap bahu" },
  { key: "shoulderSpan", tolerance: 0.75, weight: 0.14, label: "Lebar bahu yang terlihat dari kamera" },
];

function timestamps({ phases }: StrokeSignature): StrokeTimes {
  return {
    preparation: phases.preparation.time,
    drive: phases.drive.time,
    finish: phases.finish.time,
  };
}

function compareSignatures(user: StrokeSignature, reference: StrokeSignature) {
  const features = poseFeatures.map(({ key, tolerance, weight, label }) => {
    const differences = phaseNames.map((phase) => ({
      phase,
      distance: Math.abs(user.phases[phase][key] - reference.phases[phase][key]) / tolerance,
    }));
    const average = differences.reduce((sum, { distance }) => sum + distance, 0) / differences.length;
    const closest = differences.reduce((best, current) => current.distance < best.distance ? current : best);
    return { average, weight, label, phase: closest.phase };
  });

  const userTimes = timestamps(user);
  const referenceTimes = timestamps(reference);
  const userSpan = userTimes.finish - userTimes.preparation;
  const referenceSpan = referenceTimes.finish - referenceTimes.preparation;
  const userDriveShare = (userTimes.drive - userTimes.preparation) / userSpan;
  const referenceDriveShare = (referenceTimes.drive - referenceTimes.preparation) / referenceSpan;
  const timingDifference = 0.6 * Math.abs(userDriveShare - referenceDriveShare) / 0.35
    + 0.4 * Math.abs(Math.log(userSpan / referenceSpan)) / Math.log(2.5);
  const distance = features.reduce((sum, feature) => sum + feature.average * feature.weight, 0)
    + timingDifference * 0.18;

  const aligned = features.filter(({ average }) => average <= 0.32).sort((first, second) => first.average - second.average);
  if (distance > 0.38 || aligned.length < 2) return null;

  const explanations = aligned.slice(0, 2).map(({ label, phase }) => `${label} paling mirip pada fase ${phaseLabels[phase]}.`);
  if (timingDifference <= 0.26) explanations.push("Jeda antar fase ayunannya juga mirip.");
  if (timingDifference >= 0.65) explanations.push("Tempo antar fase terlihat berbeda.");

  return { score: Math.round(100 * (1 - distance)), explanations, timestamps: { user: userTimes, reference: referenceTimes } };
}

export function findStrokeMatches<T extends StrokeClip>(input: StrokeClip, references: readonly T[]): StrokeMatch<T>[] {
  if (input.angle !== "SIDE" && input.angle !== "REAR") return [];
  const user = strokeSignatureSchema.safeParse(input.signature);
  if (!user.success || user.data.hand !== input.hand || user.data.quality < MIN_STROKE_QUALITY) return [];

  const matches: StrokeMatch<T>[] = [];
  for (const reference of references) {
    if (reference.angle !== input.angle || reference.hand !== input.hand) continue;
    const parsed = strokeSignatureSchema.safeParse(reference.signature);
    if (!parsed.success || parsed.data.hand !== reference.hand || parsed.data.quality < MIN_STROKE_QUALITY) continue;
    const result = compareSignatures(user.data, parsed.data);
    if (result) matches.push({ ...result, reference });
  }

  return matches.sort((first, second) => second.score - first.score).slice(0, 3);
}
