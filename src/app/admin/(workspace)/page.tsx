import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/server/admin-auth";
import styles from "../admin.module.css";

export const metadata: Metadata = { title: "Admin" };

const sections = [
  { href: "/admin/beranda", label: "Beranda", description: "Ubah foto hero, headline, deskripsi, dan kartu unggulan." },
  { href: "/admin/pemain", label: "Pemain", description: "Perbarui foto dan informasi pada profil pemain." },
  { href: "/admin/raket", label: "Raket", description: "Perbarui foto dan informasi produk pada halaman raket." },
  { href: "/admin/perlengkapan", label: "Perlengkapan", description: "Kelola senar, sepatu, grip, dan aksesori." },
  { href: "/admin/merek", label: "Merek", description: "Kelola profil merek di katalog." },
  { href: "/admin/artikel", label: "Artikel", description: "Tulis panduan, cek draft, dan terbitkan artikel." },
  { href: "/admin/media", label: "Media", description: "Unggah foto dan gunakan kembali aset di berbagai halaman." },
  { href: "/admin/aktivitas", label: "Aktivitas", description: "Lihat catatan publikasi dan perubahan katalog." },
] as const;

export default async function AdminDashboard() {
  await requireAdmin();

  return (
    <section className={styles.page} aria-labelledby="admin-heading">
      <header className={styles.intro}>
        <p className={styles.kicker}>Editor situs</p>
        <h1 id="admin-heading">Kelola konten</h1>
        <p>Pilih halaman yang ingin kamu edit. Simpan dan periksa draft sebelum menerbitkannya ke situs.</p>
      </header>
      <div className={styles.cardGrid}>
        {sections.map(({ href, label, description }) => (
          <Link key={href} href={href} className={styles.card}>
            <h2>{label}</h2>
            <p>{description}</p>
            <span className={styles.cardCta}>Buka {label.toLowerCase()}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
