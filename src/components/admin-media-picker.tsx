"use client";

import { useEffect, useId, useState } from "react";
import styles from "./admin-media-picker.module.css";

type PhotoChoice = { id: string; path: string; alt: string };

type MediaPickerProps = {
  assets: ReadonlyArray<PhotoChoice>;
  selectedId: string;
  legend?: string;
};

export function UploadMediaFields({
  requireFile = false,
  requireAlt = requireFile,
  onFileChange,
}: {
  requireFile?: boolean;
  requireAlt?: boolean;
  onFileChange?: (file?: File) => void;
}) {
  const hintId = useId();

  return (
    <div className={styles.uploadFields}>
      <label className={styles.field}>
        <span>File foto</span>
        <input
          type="file"
          name="photoFile"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          aria-describedby={hintId}
          required={requireFile}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.setCustomValidity(file?.size === 0 ? "File foto kosong. Pilih file lain." : "");
            onFileChange?.(file);
          }}
        />
      </label>
      <p id={hintId} className={styles.hint}>JPG, PNG, atau WebP, maksimal 8 MB.</p>
      <label className={styles.field}>
        <span>Deskripsi foto</span>
        <input
          name="photoAlt"
          maxLength={180}
          placeholder="Contoh: Atlet memegang raket di lapangan biru"
          required={requireAlt}
          onInvalid={(event) => {
            const disclosure = event.currentTarget.closest("details");
            if (disclosure) disclosure.open = true;
          }}
        />
      </label>
      <label className={styles.field}>
        <span>Kredit foto <small>(opsional)</small></span>
        <input name="photoCredit" maxLength={180} placeholder="Nama fotografer atau pemilik foto" />
      </label>
    </div>
  );
}

export default function MediaPicker(props: MediaPickerProps) {
  return <MediaPickerFields key={props.selectedId} {...props} />;
}

function MediaPickerFields({ assets, selectedId, legend = "Foto" }: MediaPickerProps) {
  const [choice, setChoice] = useState(selectedId);
  const [file, setFile] = useState<File>();
  const [localPreview, setLocalPreview] = useState<string>();
  const chosen = assets.find(({ id }) => id === choice);

  useEffect(() => {
    if (!file || file.size > 8 * 1024 * 1024) {
      setLocalPreview(undefined);
      return;
    }

    const url = URL.createObjectURL(file);
    setLocalPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const preview = localPreview ?? chosen?.path;

  return (
    <fieldset className={styles.picker}>
      <legend>{legend}</legend>
      <div className={styles.selection}>
        {preview && <img src={preview} alt={localPreview ? "Pratinjau foto baru" : chosen?.alt || "Foto terpilih"} className={styles.thumbnail} />}
        <label className={styles.field}>
          <span>Pilih dari pustaka media</span>
          <select name="photoId" value={choice} onChange={(event) => setChoice(event.currentTarget.value)}>
            <option value="">Pilih foto</option>
            {assets.map((asset, index) => (
              <option key={asset.id} value={asset.id}>{index + 1}. {asset.alt || "Foto dekoratif"}</option>
            ))}
          </select>
        </label>
      </div>
      <details className={styles.uploadDisclosure}>
        <summary>Unggah foto baru</summary>
        <p className={styles.hint}>Foto baru dipakai pada draft ini dan tersedia kembali di pustaka media.</p>
        <UploadMediaFields requireAlt={Boolean(file)} onFileChange={setFile} />
      </details>
    </fieldset>
  );
}
