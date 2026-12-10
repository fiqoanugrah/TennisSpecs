import assert from "node:assert/strict";
import { test } from "node:test";

import { summarizeForehandTrack } from "../src/lib/strokes/analyze-video";
import {
  findStrokeMatches,
  isStrokeSignature,
  strokeSignatureSchema,
  type StrokeSignature,
} from "../src/lib/strokes/matching";

function signature(offset = 0, hand: StrokeSignature["hand"] = "RIGHT"): StrokeSignature {
  return {
    version: 1,
    hand,
    duration: 4,
    quality: 0.95,
    phases: {
      preparation: { time: 0.8 + offset, elbowAngle: 86, wristHeight: -0.3, wristReach: 0.6, shoulderSpan: 0.4 },
      drive: { time: 1.15 + offset, elbowAngle: 139, wristHeight: -0.2, wristReach: 1.1, shoulderSpan: 0.9 },
      finish: { time: 1.5 + offset, elbowAngle: 67, wristHeight: 0.7, wristReach: 0.7, shoulderSpan: 0.65 },
    },
  };
}

const user = { angle: "SIDE", hand: "RIGHT", signature: signature() } as const;

test("validates version, duration, timing, ranges, and rejects raw or unknown data", () => {
  const valid = signature();
  assert.ok(isStrokeSignature(valid));
  assert.ok(!isStrokeSignature({ ...valid, version: 2 }));
  assert.ok(!isStrokeSignature({ ...valid, hand: "AMBIDEXTROUS" }));
  assert.ok(!isStrokeSignature({ ...valid, duration: 1.99 }));
  assert.ok(!isStrokeSignature({ ...valid, duration: 12.01 }));
  assert.ok(!isStrokeSignature({ ...valid, landmarks: [0.3] }));
  assert.ok(!isStrokeSignature({ ...valid, quality: Number.NaN }));
  assert.ok(!isStrokeSignature({ ...valid, quality: Infinity }));
  assert.ok(!isStrokeSignature({ ...valid, phases: { ...valid.phases, finish: { ...valid.phases.finish, time: 4.1 } } }));
  const reversed = signature();
  reversed.phases.preparation.time = reversed.phases.finish.time;
  assert.ok(!isStrokeSignature(reversed));
  const instant = signature();
  instant.phases.drive.time = instant.phases.preparation.time + 0.001;
  assert.ok(!isStrokeSignature(instant));
  const badPose = signature();
  badPose.phases.drive.elbowAngle = 180.1;
  assert.ok(!isStrokeSignature(badPose));
});

test("ignores other views, other hands, and mismatches with saved hand metadata", () => {
  const references = [
    { ...user, id: "side" },
    { ...user, id: "rear", angle: "REAR" as const },
    { ...user, id: "left", hand: "LEFT" as const, signature: signature(0, "LEFT") },
    { ...user, id: "metadata-mismatch", hand: "RIGHT" as const, signature: signature(0, "LEFT") },
  ];
  assert.deepEqual(findStrokeMatches(user, references).map(({ reference }) => reference.id), ["side"]);
  assert.deepEqual(findStrokeMatches({ ...user, angle: "REAR" }, references).map(({ reference }) => reference.id), ["rear"]);
  assert.deepEqual(findStrokeMatches({ ...user, hand: "LEFT", signature: signature(0, "LEFT") }, references).map(({ reference }) => reference.id), ["left"]);
});

test("returns a sorted, bounded list with phase synchronization and observable explanations", () => {
  const changedArm = (degrees: number) => {
    const result = signature(1);
    result.phases.drive.elbowAngle -= degrees;
    return result;
  };
  const references = [
    { ...user, id: "lower", signature: changedArm(30) },
    { ...user, id: "exact", signature: signature(1) },
    { ...user, id: "close", signature: changedArm(12) },
    { ...user, id: "very-close", signature: changedArm(6) },
  ];
  const matches = findStrokeMatches(user, references);
  assert.deepEqual(matches.map(({ reference }) => reference.id), ["exact", "very-close", "close"]);
  assert.equal(matches[0].score, 100);
  assert.ok(matches[1].score > matches[2].score);
  assert.ok(matches.every(({ score, explanations }) => score >= 0 && score <= 100 && explanations.length >= 2));
  assert.deepEqual(matches[0].timestamps, {
    user: { preparation: 0.8, drive: 1.15, finish: 1.5 },
    reference: { preparation: 1.8, drive: 2.15, finish: 2.5 },
  });
  assert.match(matches[0].explanations.join(" "), /Sudut siku|pergelangan/);
});

test("rejects poor tracking and dissimilar pose matches, even with a matching view and hand", () => {
  const weak = signature();
  weak.quality = 0.69;
  const different = signature();
  for (const phase of Object.values(different.phases)) {
    phase.wristHeight += 1.3;
    phase.wristReach += 1.1;
    phase.shoulderSpan += 1;
  }
  assert.deepEqual(findStrokeMatches(user, [
    { ...user, signature: weak }, { ...user, signature: different }, { ...user, signature: { version: 99 } },
  ]), []);
  assert.deepEqual(findStrokeMatches({ ...user, signature: weak }, [user]), []);
});

test("distinguishes phase tempo without depending on how the beginning of a clip was trimmed", () => {
  const sameTiming = signature(1.5);
  const differentTiming = signature();
  differentTiming.phases.drive.time = 1.8;
  differentTiming.phases.finish.time = 2.65;
  const matches = findStrokeMatches(user, [
    { ...user, signature: differentTiming }, { ...user, signature: sameTiming },
  ]);
  assert.equal(matches[0].score, 100);
  assert.ok(matches[1].score < matches[0].score);
});

function samplesAt(position: (time: number) => number = () => 0) {
  return Array.from({ length: 48 }, (_, index) => {
    const time = index / 12;
    return {
      time,
      pose: {
        torso: 0.25,
        wrist: { x: position(time), y: 0.1 },
        visibility: 0.95,
        elbowAngle: 86 + position(time) * 120,
        wristHeight: -0.4,
        wristReach: 0.7,
        shoulderSpan: 0.6,
      },
    };
  });
}

function singleSwing(time: number, center = 1.5) {
  const fraction = Math.max(0, Math.min(1, (time - center + 0.28) / 0.56));
  return 0.36 * fraction ** 2 * (3 - 2 * fraction);
}

test("extracts ordered phase times and only aggregate features from a tracked wrist movement", () => {
  const result = summarizeForehandTrack(samplesAt(singleSwing), 4, "RIGHT");
  assert.ok(strokeSignatureSchema.safeParse(result).success);
  assert.ok(result.phases.preparation.time < 1.5 && result.phases.finish.time > 1.5);
  assert.ok(Math.abs(result.phases.drive.time - 1.5) <= 0.12);
  assert.ok(!Object.hasOwn(result.phases.drive, "wrist"));
  assert.ok(!Object.hasOwn(result.phases.drive, "landmarks"));
});

test("accepts a fully visible swing even when the arm is hidden before and after it", () => {
  const samples = samplesAt(singleSwing).map((sample) => ({
    ...sample, pose: sample.time >= 0.85 && sample.time <= 2.15 ? sample.pose : null,
  }));
  const result = summarizeForehandTrack(samples, 4, "RIGHT");
  assert.ok(result.quality >= 0.7);
  assert.ok(result.phases.preparation.time < 1.5 && result.phases.finish.time > 1.5);
});

test("rejects static, cropped, interrupted and repeated motion tracks", () => {
  assert.throws(() => summarizeForehandTrack(samplesAt(), 4, "RIGHT"), /Satu ayunan/);
  assert.throws(() => summarizeForehandTrack(samplesAt((time) => singleSwing(time, 0.14)), 4, "RIGHT"), /Satu ayunan/);
  assert.throws(() => summarizeForehandTrack(samplesAt(singleSwing).map((sample, index) => ({
    ...sample, pose: index < 25 ? null : sample.pose,
  })), 4, "RIGHT"), /Bahu, pinggul|Satu ayunan/);
  assert.throws(() => summarizeForehandTrack(samplesAt(singleSwing).map((sample) => ({
    ...sample, pose: sample.time > 1.5 && sample.time < 1.79 ? null : sample.pose,
  })), 4, "RIGHT"), /Bahu, pinggul|Satu ayunan/);
  assert.throws(() => summarizeForehandTrack(samplesAt((time) => singleSwing(time, 1) + singleSwing(time, 2.7)), 4, "RIGHT"), /lebih dari satu gerakan/);
});
