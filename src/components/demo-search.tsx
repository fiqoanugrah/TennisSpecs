"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { findCatalogMatches, type SearchCatalog } from "@/data/catalog";
import styles from "./demo-search.module.css";

export default function DemoSearch(catalog: SearchCatalog) {
  const [input, setInput] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const id = useId();
  const query = input.trim();
  const groups = findCatalogMatches(catalog, query);
  const total = groups.reduce((count, group) => count + group.items.length, 0);
  const noResults = Boolean(query) && total === 0;

  function clear() {
    setInput("");
    field.current?.focus();
  }

  return (
    <form action="/search" className={styles.search} role="search" aria-label="Pencarian TennisSpecs">
      <label className={styles.visuallyHidden} htmlFor={id}>Cari di TennisSpecs</label>
      <div className={styles.field}>
        <span className={styles.searchIcon} aria-hidden="true" />
        <input
          ref={field}
          id={id}
          type="search"
          name="q"
          placeholder="Cari pemain, perlengkapan, artikel…"
          autoComplete="off"
          maxLength={120}
          value={input}
          onChange={(event) => setInput(event.currentTarget.value)}
        />
        {input && <button type="button" className={styles.clear} onClick={clear}>Hapus</button>}
      </div>

      <p className={noResults ? styles.empty : styles.visuallyHidden} role="status">
        {noResults ? "Tidak ada hasil. Coba kata kunci yang lebih singkat." : query ? `${total} hasil ditemukan.` : ""}
      </p>

      {total > 0 && <>
        <div className={styles.results}>
          {groups.map(({ title, items }) => (
            <section key={title} aria-label={`Hasil ${title.toLowerCase()}`}>
              <p className={styles.group}>{title}</p>
              <ul>{items.slice(0, 3).map(({ href, name, detail, isDemo }) => (
                <li key={href}><Link href={href}><span>{name}</span><small>{detail}{isDemo && " · Simulasi"}</small></Link></li>
              ))}</ul>
            </section>
          ))}
        </div>
        <button type="submit" className={`button button-outline ${styles.allResults}`}>Lihat semua hasil ({total})</button>
      </>}
    </form>
  );
}
