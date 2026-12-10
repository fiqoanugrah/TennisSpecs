import Link from "next/link";
import type { ClaimStatusValue } from "@/data/catalog";
import styles from "./detail.module.css";

const dateFormatter = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" });

export function ObservationDate({ value }: { value: Date }) {
  return <time dateTime={value.toISOString().slice(0, 10)}>{dateFormatter.format(value)}</time>;
}

export function DetailBreadcrumb({ label, section }: { label: string; section?: { label: string; href: string } }) {
  return (
    <nav aria-label="Jejak navigasi" className={styles.breadcrumb}>
      <ol>
        <li><Link href="/">Beranda</Link></li>
        {section && <li><Link href={section.href}>{section.label}</Link></li>}
        <li aria-current="page">{label}</li>
      </ol>
    </nav>
  );
}

export function DetailStats({
  items,
}: {
  items: readonly { label: string; value: string | null }[];
}) {
  return (
    <dl className={styles.stats}>
      {items.map(({ label, value }) => (
        <div key={label} className={styles.stat}>
          <dt>{label}</dt>
          <dd className={value === null ? styles.missingStat : undefined}>
            {value ?? "Belum diketahui"}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const statusLabels: Record<ClaimStatusValue | "conflict", string> = {
  verified: "Terverifikasi",
  reported: "Dilaporkan",
  estimated: "Estimasi",
  unknown: "Belum diketahui",
  conflict: "Sumber berbeda",
};

export function ClaimStatus({ status }: { status: ClaimStatusValue | "conflict" }) {
  return (
    <span className={styles.status} data-status={status}>
      {statusLabels[status]}
    </span>
  );
}

export function EvidenceNotes({ note, sources }: {
  note: string;
  sources: readonly { id: string; label: string; url?: string; observedAt: Date | null }[];
}) {
  return (
    <>
      <p>{note}</p>
      {sources.length > 0 && <ul>
        {sources.map((source) => (
          <li key={source.id}>
            {source.url ? <a href={source.url}>{source.label}</a> : source.label}
            {source.observedAt && <> · <ObservationDate value={source.observedAt} /></>}
          </li>
        ))}
      </ul>}
    </>
  );
}
