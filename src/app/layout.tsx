import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { publicOrigin } from "@/server/seo";
import "./globals.css";
import navigation from "./site-navigation.module.css";

export const metadata: Metadata = {
  title: { default: "TennisSpecs — Setup Pemain & Perlengkapan Tenis", template: "%s | TennisSpecs" },
  description: "Jelajahi setup pemain tenis, spesifikasi raket, dan sumber di balik setiap klaim.",
  robots: { index: Boolean(publicOrigin()), follow: Boolean(publicOrigin()) },
};

const catalogLinks = [
  { href: "/players", label: "Pemain" },
  { href: "/rackets", label: "Raket" },
  { href: "/equipment", label: "Perlengkapan" },
  { href: "/strokes", label: "Gaya Pukulan" },
  { href: "/articles", label: "Artikel" },
];

function Wordmark() {
  return (
    <Link className={navigation.brand} href="/" aria-label="TennisSpecs, beranda">
      <span className={navigation.brandMark} aria-hidden="true" />
      <span>TennisSpecs</span>
    </Link>
  );
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id">
      <body>
        <a href="#main" className={`skip-link ${navigation.skip}`}>Lewati ke konten</a>
        <header className={navigation.header}>
          <div className={`container ${navigation.headerBar}`}>
            <Wordmark />
            <nav aria-label="Navigasi utama" className={navigation.primary}>
              <div className={navigation.categories}>
                {catalogLinks.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
              </div>
              <Link href="/search" className={navigation.search}>
                <span className={navigation.searchIcon} aria-hidden="true" />
                Cari
              </Link>
            </nav>
          </div>
        </header>
        <main id="main" tabIndex={-1}>{children}</main>
        <footer className={navigation.footer}>
          <div className={`container ${navigation.footerBar}`}>
            <div className={navigation.footerBrand}>
              <Wordmark />
              <p>Setup pemain, perlengkapan tenis, dan sumber di balik setiap klaim.</p>
            </div>
            <nav className={navigation.footerNav} aria-labelledby="footer-catalog">
              <h2 id="footer-catalog">Jelajahi</h2>
              <ul>
                {catalogLinks.map(({ href, label }) => <li key={href}><Link href={href}>{label}</Link></li>)}
              </ul>
            </nav>
            <nav className={navigation.footerNav} aria-labelledby="footer-tools">
              <h2 id="footer-tools">Alat &amp; informasi</h2>
              <ul>
                <li><Link href="/compare">Bandingkan raket</Link></li>
                <li><Link href="/analysis/forehand">Analisis forehand</Link></li>
                <li><Link href="/methodology">Metodologi</Link></li>
                <li><Link href="/admin">Admin</Link></li>
              </ul>
            </nav>
            {!publicOrigin() && <p className={navigation.preview}>Mode preview</p>}
          </div>
        </footer>
      </body>
    </html>
  );
}
