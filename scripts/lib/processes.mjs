// ========================================================================================
//  Beschreibung:
//
//  - Gemeinsame Prozessverwaltung für dev.mjs und start.mjs: startet PocketBase und weitere
//    Programme. Endet ein Prozess, werden alle beendet.
//  - Pfade und Startoptionen von PocketBase, auch für scripts/example-data/.
//========================================================================================

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const PROJECT_ROOT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);

// Fest, weil das Frontend den Port kennt (frontend/src/environments/).
export const POCKETBASE_PORT = 8090;
const BACKEND_DIR = join(PROJECT_ROOT, "backend");
export const POCKETBASE_DATA_DIR = join(BACKEND_DIR, "pb_data");
export const POCKETBASE_PATH = join(
  BACKEND_DIR,
  process.platform === "win32" ? "pocketbase.exe" : "pocketbase",
);

const children = [];

// Ohne Angabe von host ist PocketBase nur auf diesem Rechner erreichbar.
export function startPocketBase(host = "127.0.0.1") {
  if (!existsSync(POCKETBASE_PATH)) {
    console.error(describeMissingPocketBase(POCKETBASE_PATH));
    process.exit(1);
  }
  startProcess("backend", POCKETBASE_PATH, getServeArguments({ host }));
}

export function describeMissingPocketBase(path) {
  return `PocketBase fehlt: ${path}\nZuerst ausführen: npm run setup:pb`;
}

export function getServeArguments({
  host = "127.0.0.1",
  port = POCKETBASE_PORT,
  dataDir = POCKETBASE_DATA_DIR,
} = {}) {
  return [
    "serve",
    `--http=${host}:${port}`,
    `--dir=${dataDir}`,
    `--migrationsDir=${join(BACKEND_DIR, "pb_migrations")}`,
    `--hooksDir=${join(BACKEND_DIR, "pb_hooks")}`,
    // Absichtlich nicht vorhanden: PocketBase soll keine Frontend-Dateien ausliefern. Ohne
    // die Option würde es backend/pb_public verwenden.
    `--publicDir=${join(BACKEND_DIR, "pb_public_disabled")}`,
  ];
}

export function startProcess(name, command, args, cwd = PROJECT_ROOT) {
  const child = spawn(command, args, { cwd, stdio: "inherit" });
  child.on("error", (error) => {
    console.error(`[${name}] Start fehlgeschlagen: ${error.message}`);
    stopAll(1);
  });
  child.on("exit", (code) => {
    console.log(`[${name}] beendet (Code ${code ?? "Signal"})`);
    stopAll(code ?? 0);
  });
  children.push(child);
  return child;
}

export function stopAllOnSignal() {
  process.on("SIGINT", () => stopAll(0));
  process.on("SIGTERM", () => stopAll(0));
}

export function stopAll(exitCode) {
  for (const child of children) {
    if (child.exitCode === null && !child.killed) {
      child.kill();
    }
  }
  process.exitCode ||= exitCode;
}
