"use client";

export default function CatalogError({ reset }: { reset: () => void }) {
  return (
    <section className="container missing-page" aria-labelledby="catalog-error-title">
      <h1 id="catalog-error-title">Data belum dapat dimuat.</h1>
      <button className="button button-primary" type="button" onClick={reset}>Coba lagi</button>
    </section>
  );
}
