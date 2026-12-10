import { createHash, randomUUID } from "node:crypto";
import { copyFile, mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const modelUrl = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const modelChecksum = "59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a";
const poseDirectory = fileURLToPath(new URL("../public/pose/", import.meta.url));
const installedWasm = join(dirname(fileURLToPath(import.meta.resolve("@mediapipe/tasks-vision"))), "wasm");
const publicWasm = join(poseDirectory, "wasm");
const modelPath = join(poseDirectory, "pose_landmarker_lite.task");

function matchesModel(bytes) {
  return createHash("sha256").update(bytes).digest("hex") === modelChecksum;
}

await mkdir(publicWasm, { recursive: true });
const wasmFiles = (await readdir(installedWasm)).filter((name) => /^vision_wasm_\w+\.(?:js|wasm)$/.test(name));
if (wasmFiles.length === 0) throw new Error("Berkas WebAssembly MediaPipe tidak ada. Jalankan npm ci.");
await Promise.all(wasmFiles.map((name) => copyFile(join(installedWasm, name), join(publicWasm, name))));

const existing = await readFile(modelPath).catch((error) => {
  if (error.code === "ENOENT") return null;
  throw error;
});

if (!existing || !matchesModel(existing)) {
  const response = await fetch(modelUrl, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Unduhan model MediaPipe gagal (HTTP ${response.status}).`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!matchesModel(bytes)) throw new Error("Checksum model pose tidak cocok.");

  const temporaryPath = `${modelPath}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporaryPath, bytes, { flag: "wx" });
    await rename(temporaryPath, modelPath);
  } finally {
    await rm(temporaryPath, { force: true });
  }
  console.info("Model MediaPipe siap dijalankan dari origin TennisSpecs.");
}
