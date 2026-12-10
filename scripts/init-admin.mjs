import { randomBytes } from "node:crypto";
import { constants } from "node:fs";
import { appendFile, chmod, copyFile, readFile } from "node:fs/promises";

const envFile = new URL("../.env", import.meta.url);
const sample = new URL("../.env.example", import.meta.url);

let current;
try {
  current = await readFile(envFile, "utf8");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
  await copyFile(sample, envFile, constants.COPYFILE_EXCL);
  current = await readFile(envFile, "utf8");
}

if (/^\s*(?:export\s+)?TENNISSPECS_ADMIN_PASSWORD\s*=/m.test(current)) {
  console.log("Konfigurasi admin sudah ada di .env. Password yang ada dipertahankan.");
} else {
  const password = randomBytes(24).toString("base64url");
  const localHttp = /^\s*(?:export\s+)?TENNISSPECS_ADMIN_LOCAL_HTTP\s*=/m.test(current) ? "" : "TENNISSPECS_ADMIN_LOCAL_HTTP=1\n";
  await chmod(envFile, 0o600);
  await appendFile(envFile, `\n# Akun editor untuk preview TennisSpecs lokal\nTENNISSPECS_ADMIN_PASSWORD=${password}\n${localHttp}`);
  console.log("Admin lokal siap. Buka .env untuk menyalin TENNISSPECS_ADMIN_PASSWORD ke halaman login lokal.");
}
