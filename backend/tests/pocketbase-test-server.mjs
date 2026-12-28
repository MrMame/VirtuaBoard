// ========================================================================================
//  Beschreibung:
//
//  - Startet PocketBase für Tests mit den Migrationen und Hooks des Projekts, aber mit einer
//    leeren Wegwerf-Datenbank im Temp-Ordner. backend/pb_data/ wird nie verwendet.
//  - Für Migrationstests lassen sich Datenordner, Migrationen und Hooks vorgeben.
//========================================================================================

import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const BACKEND_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BINARY_PATH = join(
  BACKEND_DIR,
  process.platform === "win32" ? "pocketbase.exe" : "pocketbase",
);
const START_TIMEOUT_MS = 30_000;

export const MIGRATIONS_DIR = join(BACKEND_DIR, "pb_migrations");

export const SUPERUSER = {
  identity: "superuser@example.com",
  password: "test-superuser-123",
};

export function isPocketBaseInstalled() {
  return existsSync(BINARY_PATH);
}

// Ein übergebener dataDir bleibt nach stop() erhalten, der Aufrufer löscht ihn selbst.
export async function startTestServer({
  dataDir,
  migrationsDir = MIGRATIONS_DIR,
  hooksDir = join(BACKEND_DIR, "pb_hooks"),
} = {}) {
  const tempDir = mkdtempSync(join(tmpdir(), "virtuaboard-pb-"));
  const options = [
    `--dir=${dataDir ?? join(tempDir, "pb_data")}`,
    `--migrationsDir=${migrationsDir}`,
    `--hooksDir=${hooksDir}`,
    `--publicDir=${join(tempDir, "pb_public")}`,
    "--automigrate=false",
  ];
  let child;
  let output = "";

  async function stop() {
    if (child && child.exitCode === null && child.signalCode === null) {
      const exited = once(child, "exit");
      child.kill();
      await exited;
    }
    // Windows gibt die Datenbankdateien erst kurz nach dem Prozessende frei.
    rmSync(tempDir, { recursive: true, maxRetries: 10, retryDelay: 200 });
  }

  try {
    const { identity, password } = SUPERUSER;
    execFileSync(
      BINARY_PATH,
      ["superuser", "upsert", identity, password, ...options],
      { stdio: "pipe" },
    );
    const address = `127.0.0.1:${await findFreePort()}`;
    child = spawn(BINARY_PATH, ["serve", `--http=${address}`, ...options]);
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    const url = `http://${address}`;
    await waitUntilReady(url, child);
    return { url, stop };
  } catch (error) {
    await stop();
    throw new Error(`PocketBase startet nicht.\n${output}`, { cause: error });
  }
}

// Macht die letzten Migrationen rückgängig. PocketBase verlangt dafür eine Bestätigung.
export function migrateDown(dataDir, count) {
  execFileSync(
    BINARY_PATH,
    [
      "migrate",
      "down",
      String(count),
      `--dir=${dataDir}`,
      `--migrationsDir=${MIGRATIONS_DIR}`,
      `--hooksDir=${join(BACKEND_DIR, "pb_hooks")}`,
    ],
    { input: "y\n", stdio: "pipe" },
  );
}

async function findFreePort() {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  server.close();
  await once(server, "close");
  return port;
}

async function waitUntilReady(url, child) {
  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Prozess beendet (Code ${child.exitCode})`);
    }
    const response = await fetch(`${url}/api/health`).catch(() => null);
    if (response?.ok) return;
    await sleep(100);
  }
  throw new Error(`Keine Antwort nach ${START_TIMEOUT_MS} ms`);
}
