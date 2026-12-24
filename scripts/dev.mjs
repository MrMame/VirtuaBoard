// ========================================================================================
//  Beschreibung:
//
//  - Startet die Entwicklungsumgebung: PocketBase (backend/) und den Angular-Dev-Server
//    (frontend/) parallel. Endet ein Prozess, werden alle beendet.
//    Aufruf: npm run dev | npm run dev:backend (nur PocketBase, Flag --backend-only)
//========================================================================================

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BACKEND_DIR = join(PROJECT_ROOT, "backend");
const FRONTEND_DIR = join(PROJECT_ROOT, "frontend");
const POCKETBASE_ADDRESS = "127.0.0.1:8090";

const children = [];

main();

function main() {
  startProcess("backend", getPocketBasePath(), [
    "serve",
    `--http=${POCKETBASE_ADDRESS}`,
    `--dir=${join(BACKEND_DIR, "pb_data")}`,
    `--migrationsDir=${join(BACKEND_DIR, "pb_migrations")}`,
    `--hooksDir=${join(BACKEND_DIR, "pb_hooks")}`,
    `--publicDir=${join(BACKEND_DIR, "pb_public")}`,
  ]);

  if (!process.argv.includes("--backend-only")) {
    startProcess(
      "frontend",
      process.execPath,
      [getAngularCliPath(), "serve"],
      FRONTEND_DIR,
    );
  }

  process.on("SIGINT", () => stopAll(0));
  process.on("SIGTERM", () => stopAll(0));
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

function getAngularCliPath() {
  const require = createRequire(join(FRONTEND_DIR, "package.json"));
  return join(
    dirname(require.resolve("@angular/cli/package.json")),
    "bin",
    "ng.js",
  );
}

function startProcess(name, command, args, cwd = PROJECT_ROOT) {
  const child = spawn(command, args, { cwd, stdio: "inherit" });
  child.on("exit", (code) => {
    console.log(`[${name}] beendet (Code ${code ?? "Signal"})`);
    stopAll(code ?? 0);
  });
  children.push(child);
}

function stopAll(exitCode) {
  for (const child of children) {
    if (child.exitCode === null && !child.killed) {
      child.kill();
    }
  }
  process.exitCode = exitCode;
}
