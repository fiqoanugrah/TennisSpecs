import type { Metadata } from "next";
import { UploadMediaFields } from "@/components/admin-media-picker";
import { requireAdmin } from "@/server/admin-auth";
import { listMediaAssets, mediaErrorText } from "@/server/admin-media";
import styles from "@/app/admin/admin.module.css";
import { addMedia } from "./actions";
import media from "./media.module.css";

export const metadata: Metadata = { title: "Pustaka media" };
export const dynamic = "force-dynamic";

type PageProps = { searchParams: Promise<{ result?: string | string[] }> };

export default async function MediaPage({ searchParams }: PageProps) {
  await requireAdmin();
  const [{ result }, assets] = await Promise.all([searchParams, listMediaAssets()]);
  const success = result === "uploaded";
  const error = typeof result === "string" && Object.hasOwn(mediaErrorText, result)
    ? mediaErrorText[result as keyof typeof mediaErrorText]
    : undefined;

  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <h1>Pustaka media</h1>
        <p>Unggah foto sekali, lalu pilih kembali dari editor beranda, pemain, atau raket.</p>
      </header>
      {success && <p role="status" className={styles.notice}>Foto tersimpan di pustaka media.</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}

      <section className={`${styles.panel} ${media.upload}`} aria-labelledby="upload-heading">
        <h2 id="upload-heading">Unggah foto</h2>
        <form action={addMedia} className={styles.formStack}>
          <UploadMediaFields requireFile />
          <div className={styles.actions}>
            <button type="submit" className={`${styles.button} ${styles.primary}`}>Simpan foto</button>
          </div>
        </form>
      </section>

      <section className={media.library} aria-labelledby="library-heading">
        <h2 id="library-heading">Foto tersimpan</h2>
        {assets.length === 0 ? <p>Pustaka masih kosong.</p> : (
          <ul className={media.gallery}>
            {assets.map((asset) => (
              <li key={asset.id} className={media.photo}>
                <img src={asset.path} alt="" loading="lazy" />
                <div>
                  <p>{asset.alt || "Foto dekoratif"}</p>
                  {asset.credit && <small>{asset.credit}</small>}
                  {asset.width && asset.height && <small>{asset.width} × {asset.height} px</small>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
