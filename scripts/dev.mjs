// ========================================================================================
//  Beschreibung:
//
//  - Startet die Entwicklungsumgebung: PocketBase (backend/) und den Angular-Dev-Server
//    (frontend/) parallel. Endet ein Prozess, werden alle beendet.
//    Aufruf: npm run dev | npm run dev:backend (nur PocketBase, Flag --backend-only)
//========================================================================================

import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import {
  PROJECT_ROOT,
  startPocketBase,
  startProcess,
  stopAllOnSignal,
} from "./lib/processes.mjs";

const FRONTEND_DIR = join(PROJECT_ROOT, "frontend");

main();

function main() {
  startPocketBase();

  if (!process.argv.includes("--backend-only")) {
    startProcess(
      "frontend",
      process.execPath,
      [getAngularCliPath(), "serve"],
      FRONTEND_DIR,
    );
  }

  stopAllOnSignal();
}

function getAngularCliPath() {
  const require = createRequire(join(FRONTEND_DIR, "package.json"));
  return join(
    dirname(require.resolve("@angular/cli/package.json")),
    "bin",
    "ng.js",
  );
}
