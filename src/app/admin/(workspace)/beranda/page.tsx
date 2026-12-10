import type { Metadata } from "next";
import Link from "next/link";
import MediaPicker from "@/components/admin-media-picker";
import { homepageHeading, homepageHeroPath } from "@/data/homepage";
import { requireAdmin } from "@/server/admin-auth";
import { listMediaAssets } from "@/server/admin-media";
import styles from "../../admin.module.css";
import { publishHomeDraft, saveHomeDraft } from "./actions";
import { loadHomeEditor, revisionFingerprint } from "./home-draft";

export const metadata: Metadata = { title: "Edit Beranda" };

const notices = {
  draft: { text: "Draft beranda tersimpan. Cek pratinjau sebelum menerbitkannya.", error: false },
  published: { text: "Beranda berhasil diterbitkan. Perubahan sudah tampil di situs.", error: false },
  invalid: { text: "Cek isian teks dan pilih kartu yang sudah terbit.", error: true },
  media: { text: "Foto tidak dapat digunakan. Pilih foto dari Media atau unggah foto lain.", error: true },
  stale: { text: "Draft berubah atau kartu unggulan sudah tidak tersedia. Cek dan simpan draft lagi.", error: true },
  failed: { text: "Perubahan belum dapat diproses. Coba lagi.", error: true },
} as const;

export default async function HomeEditor({ searchParams }: { searchParams: Promise<{ status?: string; detail?: string }> }) {
  await requireAdmin();

  const [{ draft, published, players, rackets }, media, query] = await Promise.all([
    loadHomeEditor(), listMediaAssets(), searchParams,
  ]);
  const revision = draft ?? published;
  const heroHeading = revision && homepageHeading(revision);
  const notice = query.status && Object.hasOwn(notices, query.status) ? notices[query.status as keyof typeof notices] : null;
  const mediaDetail = query.status === "media" && typeof query.detail === "string" ? query.detail.slice(0, 160) : null;
  const firstPlayer = revision?.featuredPlayers[0];
  const firstRacket = revision?.featuredRackets[0];

  return (
    <section className={styles.page} aria-labelledby="home-editor-title">
      <header className={styles.head}>
        <div className={styles.intro}>
          <p className={styles.kicker}>Editor halaman</p>
          <h1 id="home-editor-title">Beranda</h1>
          <p>Atur foto dan teks pembuka, lalu pilih pemain dan raket yang ingin ditonjolkan.</p>
        </div>
        <Link href="/" className={`${styles.button} ${styles.secondary}`}>Lihat beranda publik</Link>
      </header>

      {notice && <p className={notice.error ? styles.error : styles.notice} role={notice.error ? "alert" : "status"}>{mediaDetail ?? notice.text}</p>}

      <div className={styles.editorGrid}>
        <form action={saveHomeDraft} className={`${styles.panel} ${styles.formStack}`} aria-label="Editor beranda">
          <fieldset className={styles.fieldset}>
            <legend>Judul dan deskripsi</legend>
            <div className={styles.fields}>
              <label className={`${styles.field} ${styles.full}`}>
                Teks di atas judul
                <input name="eyebrow" defaultValue={revision?.eyebrow} maxLength={80} required />
              </label>
              <label className={styles.field}>
                Headline baris pertama
                <input name="headlinePrimary" defaultValue={revision?.headlinePrimary} maxLength={64} required />
              </label>
              <label className={styles.field}>
                Headline baris kedua
                <input name="headlineSecondary" defaultValue={revision?.headlineSecondary} maxLength={64} required />
              </label>
              <label className={`${styles.field} ${styles.full}`}>
                Deskripsi
                <textarea name="description" defaultValue={revision?.description} rows={3} maxLength={320} required />
              </label>
            </div>
          </fieldset>

          <MediaPicker assets={media.map((asset) => ({ ...asset, path: homepageHeroPath(asset) }))}
            selectedId={revision?.heroId ?? ""} legend="Foto hero" />

          <fieldset className={styles.fieldset}>
            <legend>Fokus foto hero</legend>
            <p className={styles.hint}>Gunakan 0–100. Nilai 50 berada di tengah. Simpan draft untuk melihat potongan baru.</p>
            <div className={styles.fields}>
              <label className={styles.field}>Desktop kiri–kanan<input type="number" name="heroDesktopX" min={0} max={100} defaultValue={revision?.heroDesktopX ?? 63} required /></label>
              <label className={styles.field}>Desktop atas–bawah<input type="number" name="heroDesktopY" min={0} max={100} defaultValue={revision?.heroDesktopY ?? 48} required /></label>
              <label className={styles.field}>Ponsel kiri–kanan<input type="number" name="heroMobileX" min={0} max={100} defaultValue={revision?.heroMobileX ?? 74} required /></label>
              <label className={styles.field}>Ponsel atas–bawah<input type="number" name="heroMobileY" min={0} max={100} defaultValue={revision?.heroMobileY ?? 44} required /></label>
            </div>
          </fieldset>

          <fieldset className={styles.fieldset}>
            <legend>Kartu unggulan</legend>
            <div className={styles.fields}>
              <label className={styles.field}>
                Pemain utama
                <select name="featuredPlayerId" defaultValue={firstPlayer?.playerId ?? ""}>
                  <option value="">Tanpa pemain utama</option>
                  {players.map(({ id, name, isDemo }) => <option key={id} value={id}>{name}{isDemo ? " (contoh)" : ""}</option>)}
                </select>
              </label>
              <label className={styles.field}>
                Raket utama
                <select name="featuredRacketId" defaultValue={firstRacket?.racketId ?? ""}>
                  <option value="">Tanpa raket utama</option>
                  {rackets.map(({ id, name, isDemo }) => <option key={id} value={id}>{name}{isDemo ? " (contoh)" : ""}</option>)}
                </select>
              </label>
            </div>
            <p className={styles.hint}>Pilihan utama tampil lebih dulu. Nama dan foto kartu mengikuti profil pemain atau produk raket yang dipilih.</p>
          </fieldset>

          <div className={styles.actions}>
            <button type="submit" className={`${styles.button} ${styles.primary}`}>Simpan draft</button>
            <p className={styles.hint}>Perubahan tersimpan untuk editor sampai draft diterbitkan.</p>
          </div>
        </form>

        <section className={`${styles.panel} ${styles.preview}`} aria-labelledby="home-preview-title">
          <div>
            <p className={styles.kicker}>{draft ? "Draft tersimpan" : "Versi publik"}</p>
            <h2 id="home-preview-title">Pratinjau beranda</h2>
          </div>
          {revision ? (
            <>
              <div className={styles.previewHero}>
                {/* Direct request keeps the admin session available for private media. */}
                <img src={homepageHeroPath(revision.hero)} alt="" className={styles.previewPhoto} style={{objectPosition: `${revision.heroDesktopX}% ${revision.heroDesktopY}%`}} />
                <div className={styles.previewCopy}>
                  <p className={styles.previewKicker}>{revision.eyebrow}</p>
                  <p className={styles.previewHeadline}>{heroHeading?.primary}<br /><span>{heroHeading?.secondary}</span></p>
                  <p>{revision.description}</p>
                </div>
              </div>
              <figure className={styles.cropPreview}>
                <figcaption>Potongan foto ponsel</figcaption>
                <img src={homepageHeroPath(revision.hero)} alt={revision.hero.alt} style={{objectPosition: `${revision.heroMobileX}% ${revision.heroMobileY}%`}} />
              </figure>
              <dl className={styles.previewDetails}>
                <div><dt>Pemain utama</dt><dd>{firstPlayer?.player.name ?? "Belum dipilih"}</dd></div>
                <div><dt>Raket utama</dt><dd>{firstRacket?.racket.name ?? "Belum dipilih"}</dd></div>
              </dl>
            </>
          ) : <p className={styles.hint}>Simpan draft untuk melihat pratinjau beranda.</p>}

          {draft && (
            <form action={publishHomeDraft} className={styles.publishForm}>
              <input type="hidden" name="fingerprint" value={revisionFingerprint(draft)} />
              <p>Pastikan foto dan isi draft sudah sesuai. Tombol ini menjadikan draft tersimpan sebagai versi publik.</p>
              <button type="submit" className={`${styles.button} ${styles.primary}`}>Terbitkan beranda</button>
            </form>
          )}
        </section>
      </div>
    </section>
  );
}
