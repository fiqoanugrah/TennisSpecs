import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container missing-page">
      <p className="eyebrow">404</p>
      <h1>Halaman tidak ditemukan.</h1>
      <Link href="/" className="button button-primary">Ke beranda</Link>
    </div>
  );
}
