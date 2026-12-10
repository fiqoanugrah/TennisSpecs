"use client";

import { useFormStatus } from "react-dom";
import styles from "@/app/admin/admin.module.css";

export function CatalogSubmit({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button className={`${styles.button} ${styles.primary}`} type="submit" disabled={pending}>
      {pending ? pendingLabel : label}
    </button>
  );
}
