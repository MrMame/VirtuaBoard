// ========================================================================================
//  Beschreibung:
//
//  - Git pre-push (husky): vollständige Prüfung vor dem Push – alle Tests (Frontend,
//    Webserver, Browser, PocketBase, Claude-Hooks) und Production-Build. Bei Fehlern oder Timeout wird der
//    Push abgebrochen (Exit 1). Timeout je Schritt in Sekunden über die Umgebungsvariable
//    VIRTUABOARD_PRE_PUSH_TIMEOUT_S (Standard: 600).
//========================================================================================

import { lastLines, runCommand } from "./run-with-timeout.mjs";

const TIMEOUT_S = Number(process.env.VIRTUABOARD_PRE_PUSH_TIMEOUT_S) || 600;

const STEPS = [
  { name: "Tests", command: "npm run test" },
  { name: "Build", command: "npm run build" },
];

await main();

async function main() {
  for (const step of STEPS) {
    await runStep(step);
  }
  console.log("pre-push: alle Prüfungen bestanden.");
}

async function runStep({ name, command }) {
  console.log(`pre-push: ${name} …`);
  const run = await runCommand(command, { timeoutS: TIMEOUT_S });
  if (run.timedOut) {
    console.error(
      `Push blockiert – ${name} nach ${TIMEOUT_S} s abgebrochen.\n${lastLines(run.output, 30)}`,
    );
    process.exit(1);
  }
  if (run.status !== 0) {
    console.error(
      `Push blockiert – ${name} schlägt fehl:\n${lastLines(run.output, 80)}`,
    );
    process.exit(1);
  }
}
