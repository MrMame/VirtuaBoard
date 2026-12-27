// ========================================================================================
//  Beschreibung:
//
//  - Prüft die Anmeldung des Dungeonmasters und optional des Superusers an einem laufenden
//    PocketBase. Die Zugangsdaten kommen aus .env (Vorlage: env.example). Legt keine Konten
//    an und ändert keine Daten. Aufruf: npm run test:backend:login
//========================================================================================

import { existsSync } from "node:fs";
import { join } from "node:path";
import { PROJECT_ROOT } from "../../scripts/lib/processes.mjs";

const ENV_FILE = join(PROJECT_ROOT, ".env");
const DEFAULT_URL = "http://127.0.0.1:8090";
const TIMEOUT_MS = 10_000;

await main();

async function main() {
  // Bereits gesetzte Umgebungsvariablen haben Vorrang vor den Werten aus .env.
  if (existsSync(ENV_FILE)) {
    process.loadEnvFile(ENV_FILE);
  }

  const missing = ["DM_EMAIL", "DM_PASSWORD"].filter(
    (name) => !process.env[name],
  );
  if (missing.length > 0) {
    reportMissing(missing);
    return;
  }

  await checkLogin(
    "Dungeonmaster",
    "users",
    process.env.DM_EMAIL,
    process.env.DM_PASSWORD,
  );

  if (!process.env.POCKETBASE_SUPERUSER_PASSWORD) {
    console.log(
      "Superuser: übersprungen, POCKETBASE_SUPERUSER_PASSWORD ist leer",
    );
  } else if (!process.env.POCKETBASE_SUPERUSER_EMAIL) {
    reportMissing(["POCKETBASE_SUPERUSER_EMAIL"]);
  } else {
    await checkLogin(
      "Superuser",
      "_superusers",
      process.env.POCKETBASE_SUPERUSER_EMAIL,
      process.env.POCKETBASE_SUPERUSER_PASSWORD,
    );
  }
}

function reportMissing(names) {
  const hint = existsSync(ENV_FILE)
    ? `Bitte eintragen in: ${ENV_FILE}`
    : `Datei fehlt: ${ENV_FILE}\nZuerst env.example nach .env kopieren und ausfüllen.`;
  console.error(`Nicht gesetzt: ${names.join(", ")}\n${hint}`);
  process.exitCode = 1;
}

async function checkLogin(label, collection, identity, password) {
  const error = await login(collection, identity, password);
  if (error) {
    console.error(`${label}: Anmeldung fehlgeschlagen. ${error}`);
    process.exitCode = 1;
  } else {
    console.log(`${label}: Anmeldung erfolgreich (${identity})`);
  }
}

// Liefert eine Fehlermeldung oder null bei Erfolg.
async function login(collection, identity, password) {
  const baseUrl = process.env.POCKETBASE_URL || DEFAULT_URL;
  try {
    const url = new URL(
      `/api/collections/${collection}/auth-with-password`,
      baseUrl,
    );
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identity, password }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = await response.json();
    if (response.ok && body.token) {
      return null;
    }
    if (response.status === 400) {
      return `E-Mail oder Passwort falsch, oder das Konto fehlt in "${collection}".`;
    }
    return `Status ${response.status}: ${body.message ?? "unerwartete Antwort"}`;
  } catch (error) {
    const reason = error.cause?.code ?? error.message;
    return `Keine gültige Antwort von PocketBase unter ${baseUrl} (${reason}). Läuft npm run dev:backend?`;
  }
}
