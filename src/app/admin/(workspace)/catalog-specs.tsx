import Link from "next/link";
import type { ComponentProps } from "react";
import styles from "@/app/admin/admin.module.css";
import { retailInputs, setupInputs, setupStatuses } from "@/server/catalog-editor";
import catalog from "./catalog.module.css";

const statusLabels = {
  UNKNOWN: "Belum diketahui", REPORTED: "Dilaporkan", ESTIMATED: "Estimasi", VERIFIED: "Terverifikasi",
};

type SetupForm = ReturnType<typeof setupInputs>;
type SpecForm = ReturnType<typeof retailInputs>;

export function RetailSpecFields({ rows }: { rows: SpecForm }) {
  return (
    <fieldset className={catalog.technical}>
      <legend>Spesifikasi retail</legend>
      <input type="hidden" name="retail-editor" value="yes" />
      <p className={styles.hint}>Isi angka sesuai satuan. Kosongkan spesifikasi yang belum diketahui.</p>
      <div className={styles.fields}>
        {rows.map(({ key, label, suffix, value, unit }) => (
          <label key={key} className={styles.field}>{label}{suffix && ` (${suffix})`}
            <input name={`retail-${key}`} inputMode={unit === "idr" ? "numeric" : unit ? "decimal" : undefined}
              defaultValue={value} maxLength={32} placeholder={unit ? undefined : "16 × 19"} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type RacketOption = { id: string; name: string; brand: string; isDemo: boolean };

export function SetupTechnicalFields({ setup, rackets, isDemo }: { setup: SetupForm; rackets: RacketOption[]; isDemo: boolean }) {
  return (
    <fieldset className={catalog.technical}>
      <legend>Setup pemain dan sumber</legend>
      <input type="hidden" name="setup-editor" value="yes" />
      {rackets.length === 0 && <p className={styles.hint}>Belum ada raket yang bisa dipilih. <Link href="/admin/raket/baru">Buat raket</Link> dan terbitkan dulu.</p>}
      <div className={styles.fields}>
        <label className={styles.field}>Raket terkait
          <select name="setup-racket" defaultValue={setup.racketId}>
            <option value="">Belum ada setup</option>
            {rackets.map(({ id, name, brand, isDemo }) => <option key={id} value={id}>{name} · {brand}{isDemo ? " (simulasi)" : ""}</option>)}
          </select>
        </label>
        <label className={styles.field}>Tanggal observasi
          <input type="date" name="setup-observed" defaultValue={setup.observedAt} />
        </label>
      </div>
      <p className={styles.hint}>Saat raket berubah, nilai dari raket sebelumnya tetap di riwayat. Perbarui nilai dan buktinya pada setup baru. Klaim faktual yang diisi membutuhkan tautan sumber.</p>
      <div className={catalog.claims}>
        {setup.claims.map(({ key, label, value, status, note, example, source, alternative }) => {
          const prefix = `setup-${key}`;
          const statuses = isDemo && status !== "VERIFIED" ? setupStatuses.filter((item) => item !== "VERIFIED") : setupStatuses;
          return (
            <details className={catalog.claimCard} key={key}>
              <summary><strong>{label}</strong><span>{value || statusLabels[status]}</span></summary>
              <div className={styles.fields}>
                <label className={styles.field}>Nilai {label.toLowerCase()}
                  <input name={`${prefix}-value`} placeholder={example} defaultValue={value} maxLength={120} />
                </label>
                <label className={styles.field}>Status {label.toLowerCase()}
                  <select name={`${prefix}-status`} defaultValue={status}>
                    {statuses.map((item) => <option value={item} key={item}>{statusLabels[item]}</option>)}
                  </select>
                </label>
                <Field label="Tautan sumber" name={`${prefix}-url`} defaultValue={source.url} maxLength={500} placeholder="https://…" inputMode="url" />
                <Field label="Nama sumber" name={`${prefix}-source`} defaultValue={source.label} maxLength={120} />
                <label className={`${styles.field} ${styles.full}`}>Catatan klaim
                  <textarea name={`${prefix}-note`} defaultValue={note} maxLength={240} rows={2} />
                </label>
                <p className={`${styles.hint} ${styles.full}`}>Untuk laporan yang bertentangan, isi nilai alternatif dan tautan buktinya.</p>
                <Field label="Nilai alternatif" name={`${prefix}-alt`} defaultValue={alternative?.value} maxLength={120} />
                <Field label="Tautan sumber alternatif" name={`${prefix}-alt-url`} defaultValue={alternative?.source.url} maxLength={500} placeholder="https://…" inputMode="url" />
              </div>
            </details>
          );
        })}
      </div>
    </fieldset>
  );
}

function Field({ label, ...props }: { label: string } & ComponentProps<"input">) {
  return <label className={styles.field}>{label}<input {...props} /></label>;
}

export function SetupPreview({ setup, racket, changedKeys, changedRacket }: {
  setup: SetupForm;
  racket?: RacketOption;
  changedKeys: readonly string[];
  changedRacket: boolean;
}) {
  if (!setup.racketId) return null;
  return (
    <div>
      <h4 className={catalog.previewHeading}>Setup · {racket?.name ?? "Raket terkait"}</h4>
      {setup.observedAt && <p className={styles.hint}>Observasi <time dateTime={setup.observedAt}>{setup.observedAt}</time></p>}
      {changedRacket && <p className={styles.hint}>Nilai yang belum diperbarui akan tampil sebagai belum diketahui.</p>}
      <dl className={catalog.previewSpecs}>
        {setup.claims.map(({ key, label, value, status, alternative }) => {
          const reset = changedRacket && !changedKeys.includes(key);
          return <div key={key}><dt>{label}</dt><dd>{!reset && value ? `${value} · ${alternative ? "Sumber berbeda" : statusLabels[status]}` : statusLabels.UNKNOWN}</dd></div>;
        })}
      </dl>
    </div>
  );
}

export function RetailSpecPreview({ rows }: { rows: SpecForm }) {
  const known = rows.filter(({ value }) => Boolean(value));
  if (!known.length) return null;
  return (
    <div>
      <h4 className={catalog.previewHeading}>Spesifikasi retail</h4>
      <dl className={catalog.previewSpecs}>
        {known.map(({ key, label, value, suffix }) => <div key={key}><dt>{label}</dt><dd>{[value, suffix].filter(Boolean).join(" ")}</dd></div>)}
      </dl>
    </div>
  );
}
