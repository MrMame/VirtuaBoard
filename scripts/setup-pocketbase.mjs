// ========================================================================================
//  Beschreibung:
//
//  - Lädt die PocketBase-Binary für das aktuelle Betriebssystem und die aktuelle
//    CPU-Architektur von GitHub Releases, prüft die SHA-256-Prüfsumme und entpackt sie
//    nach backend/. Aufruf: npm run setup:pb [-- --force]
//========================================================================================

import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { unzipSync } from "fflate";

const POCKETBASE_VERSION = "0.40.6";
const RELEASE_URL = `https://github.com/pocketbase/pocketbase/releases/download/v${POCKETBASE_VERSION}`;

const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BACKEND_DIR = join(PROJECT_ROOT, "backend");

const PLATFORMS = { win32: "windows", linux: "linux", darwin: "darwin" };
const ARCHITECTURES = { x64: "amd64", arm64: "arm64", arm: "armv7" };

await main();

async function main() {
  const binaryName =
    process.platform === "win32" ? "pocketbase.exe" : "pocketbase";
  const binaryPath = join(BACKEND_DIR, binaryName);

  if (existsSync(binaryPath) && !process.argv.includes("--force")) {
    console.log(
      `PocketBase ist bereits vorhanden: ${binaryPath} (neu laden mit --force)`,
    );
    return;
  }

  const assetName = getAssetName();
  console.log(`Lade ${assetName} ...`);

  const [archive, checksums] = await Promise.all([
    download(`${RELEASE_URL}/${assetName}`),
    download(`${RELEASE_URL}/checksums.txt`),
  ]);
  verifyChecksum(archive, assetName, checksums.toString("utf8"));

  const files = unzipSync(new Uint8Array(archive));
  const binary = files[binaryName];
  if (!binary) {
    throw new Error(
      `${binaryName} wurde im Archiv ${assetName} nicht gefunden.`,
    );
  }

  mkdirSync(BACKEND_DIR, { recursive: true });
  writeFileSync(binaryPath, binary);
  if (process.platform !== "win32") {
    chmodSync(binaryPath, 0o755);
  }
  console.log(`PocketBase ${POCKETBASE_VERSION} installiert: ${binaryPath}`);
}

function getAssetName() {
  const platform = PLATFORMS[process.platform];
  const arch = ARCHITECTURES[process.arch];
  if (!platform || !arch) {
    throw new Error(
      `Nicht unterstützte Plattform: ${process.platform}/${process.arch}`,
    );
  }
  return `pocketbase_${POCKETBASE_VERSION}_${platform}_${arch}.zip`;
}

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Download fehlgeschlagen (${response.status}): ${url}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

function verifyChecksum(archive, assetName, checksums) {
  const line = checksums
    .split("\n")
    .find((entry) => entry.trim().endsWith(assetName));
  if (!line) {
    throw new Error(
      `Keine Prüfsumme für ${assetName} in checksums.txt gefunden.`,
    );
  }
  const expected = line.trim().split(/\s+/)[0];
  const actual = createHash("sha256").update(archive).digest("hex");
  if (actual !== expected) {
    throw new Error(
      `Prüfsumme stimmt nicht für ${assetName}: ${actual} statt ${expected}`,
    );
  }
}
