// ========================================================================================
//  Beschreibung:
//
//  - Startet die Spielrunde: PocketBase und den Webserver für alle Geräte im Heimnetz. Endet
//    einer der beiden Prozesse, wird auch der andere beendet.
//    Aufruf: npm start (vorher npm run build). Port über die Umgebungsvariable PORT änderbar.
//========================================================================================

import { join } from "node:path";
import {
  PROJECT_ROOT,
  startPocketBase,
  startProcess,
  stopAllOnSignal,
} from "./lib/processes.mjs";

main();

function main() {
  startPocketBase();
  startProcess("webserver", process.execPath, [
    join(PROJECT_ROOT, "scripts", "web-server.mjs"),
  ]);
  stopAllOnSignal();
}
