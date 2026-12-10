import { redirect } from "next/navigation";
import { hasAdminSession, isAdminConfigured } from "@/server/admin-auth";
import { login } from "../auth-actions";
import styles from "../admin.module.css";

export const metadata = { title: "Masuk admin" };

export default async function LoginPage({ searchParams }: {
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  if (await hasAdminSession()) redirect("/admin");

  const configured = isAdminConfigured();
  const { status } = await searchParams;
  const message = status === "invalid" ? "Password kurang tepat. Coba lagi."
    : status === "wait" ? "Terlalu banyak percobaan. Coba lagi dalam satu menit." : null;

  return (
    <div className={styles.loginPage}>
      <section className={styles.panel} aria-labelledby="admin-login-title">
        <p className={styles.kicker}>TennisSpecs Studio</p>
        <h1 id="admin-login-title">Masuk admin</h1>
        <p>Kelola foto hero, profil pemain, dan konten raket.</p>
        {message && <p className={styles.error} role="alert">{message}</p>}
        {configured ? (
          <form action={login} className={styles.formStack}>
            <label className={styles.field}>
              Password admin
              <input type="password" required name="password" autoComplete="current-password" maxLength={256} />
            </label>
            <button className={`${styles.button} ${styles.primary}`} type="submit">Masuk</button>
          </form>
        ) : <p className={styles.notice}>Siapkan akun editor lokal lewat <code>npm run admin:init</code>, lalu jalankan ulang server.</p>}
      </section>
    </div>
  );
}
