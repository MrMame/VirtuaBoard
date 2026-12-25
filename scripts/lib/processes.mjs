// ========================================================================================
//  Beschreibung:
//
//  - Gemeinsame Prozessverwaltung für dev.mjs und start.mjs: startet PocketBase und weitere
//    Programme. Endet ein Prozess, werden alle beendet.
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
export const POCKETBASE_ADDRESS = "127.0.0.1:8090";

const BACKEND_DIR = join(PROJECT_ROOT, "backend");

const children = [];

export function startPocketBase() {
  startProcess("backend", getPocketBasePath(), [
    "serve",
    `--http=${POCKETBASE_ADDRESS}`,
    `--dir=${join(BACKEND_DIR, "pb_data")}`,
    `--migrationsDir=${join(BACKEND_DIR, "pb_migrations")}`,
    `--hooksDir=${join(BACKEND_DIR, "pb_hooks")}`,
    // Absichtlich nicht vorhanden: PocketBase soll keine Frontend-Dateien ausliefern. Ohne
    // die Option würde es backend/pb_public verwenden.
    `--publicDir=${join(BACKEND_DIR, "pb_public_disabled")}`,
  ]);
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

function getPocketBasePath() {
  const binaryName =
    process.platform === "win32" ? "pocketbase.exe" : "pocketbase";
  const binaryPath = join(BACKEND_DIR, binaryName);
  if (!existsSync(binaryPath)) {
    console.error(
      `PocketBase fehlt: ${binaryPath}\nZuerst ausführen: npm run setup:pb`,
    );
    process.exit(1);
  }
  return binaryPath;
}
