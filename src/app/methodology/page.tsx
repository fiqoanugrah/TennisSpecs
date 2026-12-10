import Link from "next/link";
import { pageMetadata } from "@/server/seo";
import styles from "../reading.module.css";

export const metadata = pageMetadata({ title: "Metodologi", description: "Cara membaca setup pemain, spesifikasi retail, dan status sumber di TennisSpecs.", path: "/methodology" });

export default function Methodology() {
  return (
    <article className={`container ${styles.page}`}>
      <p className="eyebrow">Metodologi</p>
      <h1>Cara kami mencatat setup</h1>
      <p className={styles.lead}>Tiap angka berlaku untuk perlengkapan dan kondisi pengukuran yang dijelaskan di sumbernya.</p>
      <section>
        <h2>Setup pemain dan produk retail</h2>
        <p>Setup pemain mendokumentasikan pengamatan pada waktu tertentu. Spesifikasi retail mengikuti model produk yang disebutkan. Jika model aktual belum diketahui, profil menampilkan informasi yang tersedia beserta statusnya.</p>
      </section>
      <section>
        <h2>Arti status pada spesifikasi</h2>
        <dl className={styles.definitions}>
          <div><dt>Terverifikasi</dt><dd>Bukti langsung mendukung nilai dan konteks yang dicatat.</dd></div>
          <div><dt>Dilaporkan</dt><dd>Sumber menyebutkan nilai tersebut. Catatan sumber menjelaskan asalnya.</dd></div>
          <div><dt>Estimasi</dt><dd>Nilai perkiraan disertai dasar atau keterbatasannya.</dd></div>
          <div><dt>Belum diketahui</dt><dd>Nilai dibiarkan kosong saat bukti belum cukup.</dd></div>
          <div><dt>Sumber berbeda</dt><dd>Catatan sumber menyimpan nilai alternatif agar perbedaannya bisa diperiksa.</dd></div>
        </dl>
      </section>
      <section>
        <h2>Tanggal dan data contoh</h2>
        <p>Tanggal observasi menunjukkan kapan setup dicatat. Histori menyimpan versi lama yang sudah terbit. Entri berlabel Simulasi memakai identitas atau data fiktif untuk mencoba situs.</p>
      </section>
      <Link className="button button-primary" href="/players">Jelajahi pemain</Link>
    </article>
  );
}
