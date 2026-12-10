import assert from "node:assert/strict";
import test from "node:test";
import { parseRetailForm, parseSetupForm, setupFields } from "../src/server/catalog-editor";

function blankSetup() {
  const form = new FormData();
  form.set("setup-editor", "yes");
  form.set("setup-racket", "published-racket");
  for (const field of setupFields) form.set(`setup-${field.key}-status`, "UNKNOWN");
  return form;
}

test("normalizes retail pattern and decimal comma without inventing missing numbers", () => {
  const form = new FormData();
  form.set("retail-editor", "yes");
  form.set("retail-string-pattern", "16 x 19");
  form.set("retail-balance-unstrung", "321,5");
  assert.deepEqual(parseRetailForm(form, [], []), [
    { key: "string-pattern", value: "16 × 19" },
    { key: "balance-unstrung", value: "321.5" },
  ]);
  form.set("retail-length", "27 cm");
  assert.throws(() => parseRetailForm(form, [], []), /panjang.*dalam in/);
});

test("allows an unknown setup and requires evidence for factual claims", () => {
  const form = blankSetup();
  assert.deepEqual(parseSetupForm(form, null, null, false)?.changes, []);

  const key = "setup-berat-tanpa-senar";
  form.set(`${key}-value`, "305 g");
  assert.throws(() => parseSetupForm(form, null, null, false), /dan status berat/);

  form.set(`${key}-status`, "REPORTED");
  assert.throws(() => parseSetupForm(form, null, null, false), /tautan sumber/);
  form.set(`${key}-url`, "https://manufacturer.example/frame");
  assert.equal(parseSetupForm(form, null, null, false)?.changes[0]?.source.url, "https://manufacturer.example/frame");
});

test("distinguishes an alternative report and prevents unverifiable verified simulations", () => {
  const form = blankSetup();
  const key = "setup-tension-senar";
  form.set(`${key}-value`, "22 kg");
  form.set(`${key}-status`, "REPORTED");
  form.set(`${key}-alt`, "23 kg");
  assert.throws(() => parseSetupForm(form, null, null, true), /tautan sumber/);
  form.set(`${key}-alt-url`, "https://reporter.example/source");
  assert.equal(parseSetupForm(form, null, null, true)?.changes[0]?.alternative?.value, "23 kg");
  form.set(`${key}-status`, "VERIFIED");
  assert.throws(() => parseSetupForm(form, null, null, true), /Klaim simulasi/);
});
