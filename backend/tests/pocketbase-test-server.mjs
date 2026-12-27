// ========================================================================================
//  Beschreibung:
//
//  - Startet PocketBase für Tests mit den Migrationen und Hooks des Projekts, aber mit einer
//    leeren Wegwerf-Datenbank im Temp-Ordner. backend/pb_data/ wird nie verwendet.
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

export const SUPERUSER = {
  identity: "superuser@example.com",
  password: "test-superuser-123",
};

export function isPocketBaseInstalled() {
  return existsSync(BINARY_PATH);
}

export async function startTestServer() {
  const tempDir = mkdtempSync(join(tmpdir(), "virtuaboard-pb-"));
  const options = [
    `--dir=${join(tempDir, "pb_data")}`,
    `--migrationsDir=${join(BACKEND_DIR, "pb_migrations")}`,
    `--hooksDir=${join(BACKEND_DIR, "pb_hooks")}`,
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
