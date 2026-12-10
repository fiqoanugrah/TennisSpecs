import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { publicOrigin } from "@/server/seo";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "TennisSpecs — Setup Pemain & Perlengkapan Tenis", template: "%s | TennisSpecs" },
  description: "Jelajahi setup pemain tenis, spesifikasi raket, dan sumber di balik setiap klaim.",
  robots: { index: Boolean(publicOrigin()), follow: Boolean(publicOrigin()) },
};

function Wordmark() {
  return <Link className="wordmark" href="/" aria-label="TennisSpecs, beranda"><span className="tennis-mark" aria-hidden="true"/><span>TENNIS<span>SPECS</span></span></Link>;
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id">
      <body>
        <a href="#main" className="skip-link">Lewati ke konten</a>
        <header className="site-header">
          <div className="container site-bar">
            <Wordmark />
            <nav aria-label="Navigasi utama" className="site-nav">
              <Link href="/players">Pemain</Link>
              <Link href="/rackets">Raket</Link>
              <Link href="/equipment">Perlengkapan</Link>
              <Link href="/articles">Artikel</Link>
              <Link href="/search" className="nav-search"><span className="search-mark" aria-hidden="true"/>Cari</Link>
            </nav>
            {!publicOrigin() && <span className="prototype-label">Preview lokal</span>}
          </div>
        </header>
        <main id="main" tabIndex={-1}>{children}</main>
        <footer className="site-footer">
          <div className="container footer-bar">
            <Wordmark />
            <nav className="footer-nav" aria-label="Navigasi footer">
              <Link href="/compare">Bandingkan raket</Link>
              <Link href="/analysis/forehand">Analisis forehand</Link>
              <Link href="/methodology">Metodologi</Link>
              <Link href="/admin">Admin</Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
