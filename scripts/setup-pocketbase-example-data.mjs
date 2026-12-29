// ========================================================================================
//  Beschreibung:
//
//  - Ersetzt nach Rückfrage und Sicherung alle Spieldaten in backend/pb_data/ durch
//    Beispieldaten. Die Zugangsdaten kommen aus .env (Vorlage: env.example).
//    Aufruf: npm run setup:pb:example-data
//========================================================================================

import { existsSync } from "node:fs";
import { join } from "node:path";
import { setupExampleData } from "./example-data/setup-example-data.mjs";
import {
  POCKETBASE_DATA_DIR,
  POCKETBASE_PATH,
  POCKETBASE_PORT,
  PROJECT_ROOT,
} from "./lib/processes.mjs";

const ENV_FILE = join(PROJECT_ROOT, ".env");

await main();

async function main() {
  // Bereits gesetzte Umgebungsvariablen haben Vorrang vor den Werten aus .env.
  if (existsSync(ENV_FILE)) {
    process.loadEnvFile(ENV_FILE);
  }
  try {
    // Adresse und Datenordner stehen fest, damit nie eine fremde Datenbank gelöscht wird.
    await setupExampleData({
      port: POCKETBASE_PORT,
      dataDir: POCKETBASE_DATA_DIR,
      binaryPath: POCKETBASE_PATH,
      env: process.env,
      input: process.stdin,
      output: process.stdout,
    });
  } catch (error) {
    console.error(`\nFehler: ${error.message}`);
    process.exitCode = 1;
  }
}
