import { requireAdmin } from "@/server/admin-auth";
import { getDb } from "@/server/db";
import styles from "../../admin.module.css";
import activity from "./activity.module.css";

export const metadata = { title: "Aktivitas publikasi" };

export default async function ActivityPage() {
  await requireAdmin();
  const events = await getDb().publicationEvent.findMany({ orderBy: [{ occurredAt: "desc" }, { id: "desc" }], take: 50 });
  const date = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

  return (
    <section className={styles.page}>
      <header className={styles.intro}>
        <h1>Aktivitas publikasi</h1>
        <p>50 publikasi dan perubahan konten terbit terakhir. Waktu ditampilkan dalam WIB.</p>
      </header>
      {events.length ? <ul className={activity.log}>
        {events.map((event) => <li key={event.id.toString()}>
          <time dateTime={event.occurredAt.toISOString()}>{date.format(event.occurredAt)}</time>
          <div><strong>{event.label}</strong><p>{event.entity} · {event.action === "publish" ? "Terbit" : "Konten diperbarui"}</p></div>
        </li>)}
      </ul> : <p>Belum ada aktivitas sejak pencatatan publikasi diaktifkan.</p>}
    </section>
  );
}
