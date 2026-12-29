// ========================================================================================
//  Beschreibung:
//
//  - Stellt eine Ja/Nein-Frage im Terminal. Nur „j“ und „ja“ gelten als Zustimmung, auch eine
//    fehlende Eingabe gilt als Nein.
//========================================================================================

import { createInterface } from "node:readline/promises";

export async function confirm(question, { input, output }) {
  const terminal = createInterface({ input, output });
  try {
    const answer = await Promise.race([
      terminal.question(question),
      // Ohne Eingabe (Dateiende, Strg+C) würde question nie antworten.
      new Promise((resolve) => terminal.once("close", () => resolve(""))),
    ]);
    return ["j", "ja"].includes(answer.trim().toLowerCase());
  } finally {
    terminal.close();
  }
}
