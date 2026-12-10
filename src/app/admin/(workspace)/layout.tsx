import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { logout } from "@/app/admin/auth-actions";
import { requireAdmin } from "@/server/admin-auth";
import styles from "../admin.module.css";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();

  return (
    <div className={`${styles.workspace} container`}>
      <header className={styles.adminBar}>
        <Link href="/admin" className={styles.brand}>Admin TennisSpecs</Link>
        <nav className={styles.nav} aria-label="Navigasi admin">
          <Link href="/admin/beranda">Beranda</Link>
          <Link href="/admin/pemain">Pemain</Link>
          <Link href="/admin/klip">Klip forehand</Link>
          <Link href="/admin/raket">Raket</Link>
          <Link href="/admin/perlengkapan">Perlengkapan</Link>
          <Link href="/admin/merek">Merek</Link>
          <Link href="/admin/artikel">Artikel</Link>
          <Link href="/admin/media">Media</Link>
          <Link href="/admin/aktivitas">Aktivitas</Link>
        </nav>
        <div className={styles.session}>
          <Link href="/" className={`${styles.button} ${styles.secondary}`}>Lihat situs</Link>
          <form action={logout}>
            <button className={`${styles.button} ${styles.secondary}`} type="submit">Keluar</button>
          </form>
        </div>
      </header>
      {children}
    </div>
  );
}
