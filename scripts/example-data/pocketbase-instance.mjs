// ========================================================================================
//  Beschreibung:
//
//  - Verbindet mit einem laufenden PocketBase oder startet es selbst, nur für den eigenen
//    Rechner. Beendet wird nur eine selbst gestartete Instanz.
//========================================================================================

import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import {
  describeMissingPocketBase,
  getServeArguments,
} from "../lib/processes.mjs";

const START_TIMEOUT_MS = 30_000;
const REQUEST_TIMEOUT_MS = 5_000;

export async function connectPocketBase({ port, dataDir, binaryPath }) {
  const url = `http://127.0.0.1:${port}`;
  if (await isRunning(url)) {
    return { url, stop: async () => {} };
  }
  if (!existsSync(binaryPath)) {
    throw new Error(describeMissingPocketBase(binaryPath));
  }
  // Ohne Datenbank gibt es keinen Superuser. PocketBase würde beim Start seinen
  // Einrichtungslink im Browser öffnen.
  if (!existsSync(join(dataDir, "data.db"))) {
    throw new Error(
      `Noch keine Datenbank vorhanden: ${dataDir}\n` +
        "Zuerst das Konto des Superusers anlegen, siehe „Admin-Konto anlegen“ in README.md.",
    );
  }
  return startInstance(url, { port, dataDir, binaryPath });
}

async function startInstance(url, { port, dataDir, binaryPath }) {
  const child = spawn(binaryPath, getServeArguments({ port, dataDir }));
  const output = [];
  let startError = null;
  child.on("error", (error) => (startError = error));
  child.stdout.on("data", (chunk) => output.push(chunk));
  child.stderr.on("data", (chunk) => output.push(chunk));

  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline && !startError && isAlive(child)) {
    if (await isRunning(url)) {
      return { url, stop: () => stopInstance(child) };
    }
    await sleep(100);
  }
  await stopInstance(child);
  throw new Error(
    `PocketBase startet nicht. ${startError?.message ?? ""}\n${Buffer.concat(output)}`,
  );
}

async function stopInstance(child) {
  // Ohne pid ist der Prozess nie gestartet.
  if (child.pid === undefined || !isAlive(child)) return;
  const exited = once(child, "exit");
  child.kill();
  await exited;
}

function isAlive(child) {
  return child.exitCode === null && child.signalCode === null;
}

// Wirft einen Fehler, wenn unter der Adresse etwas anderes als PocketBase antwortet.
async function isRunning(url) {
  let health;
  try {
    const response = await fetch(`${url}/api/health`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    health = await response.json();
  } catch (error) {
    if (error.cause?.code === "ECONNREFUSED") return false;
    throw new Error(`Unter ${url} antwortet kein PocketBase.`, {
      cause: error,
    });
  }
  if (health?.message !== "API is healthy.") {
    throw new Error(`Unter ${url} antwortet kein PocketBase.`);
  }
  return true;
}
