// ========================================================================================
//  Beschreibung:
//
//  - Webserver für Viewer und Dashboard, erreichbar für alle Geräte im Heimnetz. Wird von
//    start.mjs zusammen mit PocketBase gestartet (npm start).
//========================================================================================

import { existsSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { join } from "node:path";
import { POCKETBASE_ADDRESS, PROJECT_ROOT } from "./lib/processes.mjs";
import { createWebApp } from "./lib/web-app.mjs";

const FRONTEND_DIR = join(
  PROJECT_ROOT,
  "frontend",
  "dist",
  "frontend",
  "browser",
);
const DEFAULT_PORT = 8080;

main();

function main() {
  if (!existsSync(join(FRONTEND_DIR, "index.html"))) {
    console.error(
      `Gebautes Frontend fehlt: ${FRONTEND_DIR}\nZuerst ausführen: npm run build`,
    );
    process.exit(1);
  }

  const port = Number(process.env.PORT || DEFAULT_PORT);
  const app = createWebApp({
    frontendDir: FRONTEND_DIR,
    pocketbaseUrl: `http://${POCKETBASE_ADDRESS}`,
  });

  app.listen(port, "0.0.0.0", (error) => {
    if (error) {
      console.error(`Webserver startet nicht: ${error.message}`);
      process.exit(1);
    }
    printAddresses(port);
  });
}

function printAddresses(port) {
  const lanAddresses = Object.values(networkInterfaces())
    .flat()
    .filter((entry) => entry.family === "IPv4" && !entry.internal)
    .map((entry) => entry.address);

  console.log("VirtuaBoard ist erreichbar unter:");
  for (const host of ["localhost", ...lanAddresses]) {
    console.log(`  http://${host}:${port}`);
  }
}
