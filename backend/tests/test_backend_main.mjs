// ========================================================================================
//  Beschreibung:
//
//  - Startet alle Backend-Tests: jede *.test.mjs in diesem Ordner, neue Dateien werden
//    automatisch gefunden. Aufruf: npm run test:backend
//========================================================================================

import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const TESTS_DIR = fileURLToPath(new URL(".", import.meta.url));

main();

function main() {
  const testFiles = findTestFiles();
  if (testFiles.length === 0) {
    console.error(`Keine Testdateien (*.test.mjs) gefunden in ${TESTS_DIR}`);
    process.exit(1);
  }

  const run = spawnSync(process.execPath, ["--test", ...testFiles], {
    stdio: "inherit",
  });
  if (run.error) console.error(run.error.message);
  process.exit(run.status ?? 1);
}

function findTestFiles() {
  return readdirSync(TESTS_DIR)
    .filter((name) => name.endsWith(".test.mjs"))
    .sort()
    .map((name) => join(TESTS_DIR, name));
}
