import assert from "node:assert/strict";
import { test } from "node:test";
import {
  comparePath,
  comparisonChoices,
  comparisonValue,
  matchesHeadSize,
  matchesPlayerSection,
  matchesText,
  matchesWeight,
  optionValue,
  racketMetrics,
} from "../src/data/directory";

test("catalog search matches accents, case, and words across fields", () => {
  assert.ok(matchesText("  GarcIA WTA ", "García", "Spanyol", "WTA Tour"));
  assert.ok(!matchesText("garcia atp", "García", "WTA Tour"));
  assert.equal(optionValue({ country: "iNDONESIA" }, "country", ["Indonesia"]), "Indonesia");
  assert.equal(optionValue({ country: ["Indonesia", "Spanyol"] }, "country", ["Indonesia", "Spanyol"]), "");
});

test("player categories use country or complete tour tokens", () => {
  assert.ok(matchesPlayerSection("indonesia", { country: "INA", tour: "Pemain tunggal" }));
  assert.ok(matchesPlayerSection("wta", { country: "Indonesia", tour: "WTA / ITF" }));
  assert.ok(!matchesPlayerSection("atp", { country: "Indonesia", tour: "ATPAX" }));
});

test("filter intervals stay adjacent and exclude unknowns only when active", () => {
  assert.ok(matchesWeight(null, ""));
  assert.ok(!matchesWeight(null, "light"));
  assert.ok(matchesWeight(295, "medium"));
  assert.ok(matchesWeight(305, "medium"));
  assert.ok(matchesWeight(305.1, "heavy"));
  assert.ok(matchesHeadSize(98, "small"));
  assert.ok(matchesHeadSize(98.1, "medium"));
  assert.ok(matchesHeadSize(102, "medium"));
  assert.ok(matchesHeadSize(102.1, "large"));
});

test("comparison uses canonical measurements and a stable shareable URL", () => {
  const weight = { key: "weight-unstrung", value: "0,3 kg", numericValue: 0.3, unit: "kg" };
  const size = { key: "head-size", value: "98 in²", numericValue: { toNumber: () => 98 }, unit: "in2" };
  const pattern = { key: "string-pattern", value: "16 x 19", numericValue: null, unit: null };
  assert.equal(comparisonValue([weight], racketMetrics[0]), null);
  assert.equal(comparisonValue([size], racketMetrics[1]), "98 in²");
  assert.equal(comparisonValue([pattern], racketMetrics[5]), "16 × 19");
  assert.equal(comparePath("axis-98"), "/compare?r1=axis-98");
  assert.deepEqual(comparisonChoices({ r1: "axis-98", r2: "court-100", r3: "", r4: "extra" }).map(({ slug }) => slug), ["axis-98", "court-100", ""]);
});
