import Link from "next/link";
import type { ReactNode } from "react";
import styles from "@/app/admin/admin.module.css";
import MediaPicker from "@/components/admin-media-picker";
import { CatalogSubmit } from "./catalog-submit";
import catalog from "./catalog.module.css";

const statuses: Record<string, string> = {
  created: "Draft baru tersimpan. Lengkapi data teknis, simpan lagi, lalu terbitkan dari pratinjau.",
  saved: "Draft tersimpan. Kamu bisa cek pratinjaunya sebelum menerbitkan.",
  published: "Perubahan diterbitkan. Halaman publik dan kartu terkait sudah memakai konten baru.",
  invalid: "Periksa kolom yang wajib diisi dan batas panjangnya, lalu simpan lagi.",
  failed: "Perubahan belum tersimpan. Coba lagi.",
  "missing-draft": "Belum ada draft tersimpan untuk diterbitkan.",
  "stale-draft": "Draft sudah berubah. Cek versi terbaru di pratinjau sebelum menerbitkan.",
  duplicate: "Slug ini sudah dipakai. Gunakan slug lain agar URL tetap unik.",
  slug: "Slug perlu huruf kecil, angka, atau tanda hubung. Contoh: raket-98.",
};

export function CatalogStatus({ status, message }: { status?: string | string[]; message?: string | string[] }) {
  if (typeof status !== "string") return null;
  const text = (status === "media" || status === "input") && typeof message === "string"
    ? message.slice(0, 240)
    : Object.hasOwn(statuses, status) ? statuses[status] : undefined;
  if (!text) return null;
  const success = status === "saved" || status === "published" || status === "created";
  return <p className={success ? styles.notice : styles.error} role={success ? "status" : "alert"}>{text}</p>;
}

type CatalogItem = {
  slug: string;
  name: string;
  subtitle: string;
  photo: { path: string; alt: string };
  draft: boolean;
  isDemo: boolean;
  visible: boolean;
};

export function CatalogList({
  kind, title, description, items,
}: {
  kind: "pemain" | "raket";
  title: string;
  description: string;
  items: CatalogItem[];
}) {
  return (
    <div className={styles.page}>
      <div className={styles.intro}>
        <p className={styles.kicker}>Editor katalog</p>
        <h1>{title}</h1>
        <p>{description}</p>
        <Link className={`${styles.button} ${styles.primary}`} href={`/admin/${kind}/baru`}>Tambah {kind}</Link>
      </div>

      {items.length > 0 ? (
        <ul className={catalog.list} aria-label={title}>
          {items.map(({ slug, name, subtitle, photo, draft, isDemo, visible }) => (
            <li key={slug}>
              <Link href={`/admin/${kind}/${slug}`} className={catalog.entry}>
                <img className={catalog.thumbnail} src={photo.path} alt="" width={76} height={76} />
                <span className={catalog.listText}>
                  <strong>{name}</strong>
                  <span>{subtitle}{isDemo && " · Simulasi"}</span>
                </span>
                {!visible ? <span className={catalog.badge}>Belum terbit</span> : draft && <span className={catalog.badge}>Ada draft</span>}
                <span className={catalog.editLabel}>Edit</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className={styles.panel}>Belum ada {kind}. Gunakan tombol tambah untuk memulai draft.</p>}
    </div>
  );
}

const dateFormat = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

export function EntityPreview({
  title, description, photo, draft, subtitle, publicPath, publish, children,
}: {
  title: string;
  description: string;
  photo: { path: string; alt: string };
  draft?: Date;
  subtitle: string;
  publicPath: string | null;
  publish: (form: FormData) => Promise<void>;
  children?: ReactNode;
}) {
  return (
    <aside className={`${styles.panel} ${catalog.side}`} aria-label="Pratinjau konten">
      <h2>{draft || !publicPath ? "Pratinjau draft" : "Konten terbit"}</h2>
      <img className={catalog.previewImage} src={photo.path} alt={photo.alt} width={360} height={240} />
      <p className={styles.kicker}>{subtitle}</p>
      <h3>{title}</h3>
      <p>{description}</p>
      {children}
      {draft && (
        <form action={publish} className={catalog.publish}>
          <input type="hidden" name="draftVersion" value={draft.toISOString()} />
          <p className={styles.hint}>Draft tersimpan {dateFormat.format(draft)} WIB. Tombol ini menerbitkan versi tersimpan di atas.</p>
          <CatalogSubmit label="Terbitkan draft" pendingLabel="Menerbitkan…" />
        </form>
      )}
      {publicPath && <Link className={catalog.publicLink} href={publicPath}>Buka halaman publik</Link>}
    </aside>
  );
}

type PlayerFields = { name: string; country: string; tour: string; hand: string; description: string };
type RacketFields = { name: string; brand: string; description: string; character: readonly string[] };

export function PlayerIdentityFields({ entry }: { entry?: PlayerFields }) {
  return (
    <div className={styles.fields}>
      <label className={styles.field}>Nama pemain
        <input name="name" defaultValue={entry?.name} required maxLength={100} />
      </label>
      <label className={styles.field}>Negara
        <input name="country" defaultValue={entry?.country} required maxLength={80} />
      </label>
      <label className={styles.field}>Tur
        <input name="tour" list="admin-player-tour" defaultValue={entry?.tour} required maxLength={80} />
        <datalist id="admin-player-tour"><option value="ATP" /><option value="WTA" /><option value="ITF" /><option value="Junior" /><option value="Pemain tunggal" /></datalist>
      </label>
      <label className={styles.field}>Tangan dominan
        <input name="hand" list="admin-player-hand" defaultValue={entry?.hand} required maxLength={80} />
        <datalist id="admin-player-hand"><option value="Tangan kanan" /><option value="Tangan kiri" /><option value="Belum diketahui" /></datalist>
      </label>
      <label className={`${styles.field} ${styles.full}`}>Deskripsi
        <textarea name="description" rows={5} defaultValue={entry?.description} required maxLength={1200} />
      </label>
    </div>
  );
}

export function RacketIdentityFields({ entry, brands = [] }: { entry?: RacketFields; brands?: readonly string[] }) {
  return (
    <div className={styles.fields}>
      <label className={styles.field}>Nama raket
        <input name="name" defaultValue={entry?.name} required maxLength={100} />
      </label>
      <label className={styles.field}>Merek
        <input name="brand" list={brands.length ? "admin-racket-brand" : undefined} defaultValue={entry?.brand} required maxLength={80} />
        {brands.length > 0 && <datalist id="admin-racket-brand">{brands.map((brand) => <option key={brand} value={brand} />)}</datalist>}
      </label>
      <label className={`${styles.field} ${styles.full}`}>Deskripsi
        <textarea name="description" rows={5} defaultValue={entry?.description} required maxLength={1200} />
      </label>
      <label className={`${styles.field} ${styles.full}`}>Karakter raket
        <span className={styles.hint}>Opsional. Pisahkan dengan koma atau baris baru, maksimal 12 karakteristik.</span>
        <textarea name="character" rows={3} defaultValue={entry?.character.join("\n")} maxLength={800} />
      </label>
    </div>
  );
}

export function NewCatalogEntry({
  kind, assets, save, status, message, brands,
}: {
  kind: "pemain" | "raket";
  assets: Parameters<typeof MediaPicker>[0]["assets"];
  save: (form: FormData) => Promise<void>;
  status?: string | string[];
  message?: string | string[];
  brands?: readonly string[];
}) {
  return (
    <div className={styles.page}>
      <Link className={catalog.backLink} href={`/admin/${kind}`}>Semua {kind}</Link>
      <div className={styles.intro}>
        <p className={styles.kicker}>Editor katalog</p>
        <h1>Tambah {kind}</h1>
        <p>Isi identitas dan pilih foto. Draft baru bisa dilengkapi dengan data teknis sebelum diterbitkan.</p>
      </div>
      <CatalogStatus status={status} message={message} />
      <form action={save} className={`${styles.panel} ${styles.formStack} ${catalog.newForm}`}>
        <h2>Identitas dan foto</h2>
        {kind === "pemain" ? <PlayerIdentityFields /> : <RacketIdentityFields brands={brands} />}
        <label className={styles.field}>Slug (opsional)
          <input name="slug" maxLength={120} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" placeholder="contoh-model-98" />
          <span className={styles.hint}>Kosongkan untuk membuat slug dari nama. Alamat dibuat tetap setelah draft dibuat.</span>
        </label>
        <MediaPicker assets={assets} selectedId="" legend={`Foto ${kind}`} />
        <label className={catalog.checkField}><input type="checkbox" name="isDemo" defaultChecked /> Data simulasi</label>
        <p className={styles.hint}>Lepas tanda simulasi hanya untuk data faktual yang siap dikelola dengan rujukan.</p>
        <div className={styles.actions}><CatalogSubmit label="Buat draft" pendingLabel="Membuat…" /></div>
      </form>
    </div>
  );
}
