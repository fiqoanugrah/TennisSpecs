import Link from "next/link";
import { requireAdmin } from "@/server/admin-auth";
import { getDb } from "@/server/db";
import styles from "../../../admin.module.css";
import { NewClipForm } from "./new-clip-form";

export const metadata = { title: "Tambah klip pukulan" };

export default async function NewClipPage() {
  await requireAdmin();
  const players = await getDb().player.findMany({
    select: { id: true, name: true, publishedAt: true, isDemo: true },
    orderBy: { name: "asc" },
  });
  const now = new Date();

  return (
    <section className={styles.page}>
      <header className={styles.head}>
        <div className={styles.intro}>
          <p className={styles.kicker}>Klip pukulan</p>
          <h1>Tambah klip</h1>
          <p>Pilih pemain dan jenis pukulan, isi sumber serta izin rekaman, lalu unggah video. Untuk forehand, jalankan analisis gerakan sebelum menyimpan draft.</p>
        </div>
        <Link className={`${styles.button} ${styles.secondary}`} href="/admin/klip">Kembali ke daftar</Link>
      </header>
      {players.length === 0 ? (
        <div className={styles.panel}>
          <p>Tambahkan <Link href="/admin/pemain">pemain</Link> sebelum membuat klip.</p>
        </div>
      ) : (
        <NewClipForm players={players.map(({ publishedAt, ...player }) => ({
          ...player,
          isPublished: publishedAt !== null && publishedAt <= now,
        }))} />
      )}
    </section>
  );
}
