import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { isUploadedImage } from "@/data/catalog";
import styles from "./public-directory.module.css";

export function CatalogMasthead({ title, description, action }: {
  title: string;
  description: string;
  action?: { href: string; label: string };
}) {
  return (
    <header className={styles.masthead}>
      <div className={`container ${styles.mastheadInner}`}>
        <div><h1>{title}</h1><p>{description}</p></div>
        {action && <Link className="button button-primary" href={action.href}>{action.label}</Link>}
      </div>
    </header>
  );
}

export function CatalogSelect({ label, name, value, options, placeholder }: {
  label: string;
  name: string;
  value: string;
  options: readonly { value: string; label: string }[];
  placeholder?: string;
}) {
  return (
    <label className={styles.field}>
      {label}
      <span className={styles.selectWrap}>
        <select name={name} defaultValue={value}>
          {placeholder && <option value="">{placeholder}</option>}
          {options.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </span>
    </label>
  );
}

export function CatalogFilters({ path, q, placeholder, resultCount, children }: {
  path: string;
  q: string;
  placeholder: string;
  resultCount: string;
  children: ReactNode;
}) {
  return (
    <form action={path} method="get" className={styles.filters} aria-label="Cari dan filter katalog">
      <label className={styles.searchField}>
        Cari
        <input type="search" name="q" maxLength={100} defaultValue={q} placeholder={placeholder} />
      </label>
      {children}
      <div className={styles.formActions}>
        <button type="submit" className="button button-primary">Terapkan filter</button>
        <Link className={styles.clearLink} href={path}>Reset filter</Link>
        <p className={styles.resultCount}>{resultCount}</p>
      </div>
    </form>
  );
}

export function optionList(values: readonly string[]) {
  return values.map((value) => ({ value, label: value }));
}

export function CatalogCard({ title, description, subtitle, image, href, compareHref, isDemo, portrait = false }: {
  title: string;
  description: string;
  subtitle?: string;
  image: { path: string; alt: string };
  href: string;
  compareHref?: string;
  isDemo: boolean;
  portrait?: boolean;
}) {
  return (
    <article className={styles.card}>
      <Link className={styles.cardMain} href={href}>
        <div className={`${styles.cover}${portrait ? ` ${styles.portrait}` : ""}`}>
          <Image
            src={image.path}
            alt=""
            unoptimized={isUploadedImage(image.path)}
            fill
            sizes="(max-width: 672px) 90vw, (max-width: 960px) 45vw, 30vw"
          />
        </div>
        <div className={styles.cardBody}>
          <p>{description}</p>
          <h2>{title}</h2>
          {subtitle && <p className={styles.cardMeta}>{subtitle}</p>}
          {isDemo && <span className={styles.demoLabel}>Simulasi</span>}
        </div>
      </Link>
      {compareHref && <div className={styles.cardActions}><Link href={compareHref} aria-label={`Bandingkan ${title}`}>Bandingkan</Link></div>}
    </article>
  );
}

export function EmptyCatalog({ title, description }: { title: string; description: string }) {
  return <section className={styles.empty}><h2>{title}</h2><p>{description}</p></section>;
}
