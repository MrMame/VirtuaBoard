// ========================================================================================
//  Beschreibung:
//
//  - Tests für pb_hooks/lib/template-names.js. Aufruf: npm run test:backend
//========================================================================================

import assert from "node:assert/strict";
import { test } from "node:test";
import templateNames from "../pb_hooks/lib/template-names.js";

const { nextCopyName } = templateNames;

test("beginnt bei 1", () => {
  assert.equal(nextCopyName("Goblin", []), "Goblin 1");
  assert.equal(nextCopyName("Goblin", ["Goblin", "Ork 4"]), "Goblin 1");
});

test("zählt ab der höchsten Nummer weiter und füllt keine Lücken", () => {
  const names = ["Goblin 10", "Goblin 1", "Goblin 9"];
  assert.equal(nextCopyName("Goblin", names), "Goblin 11");
});

test("beachtet nur Namen mit genau diesem Muster", () => {
  const names = [
    "Goblin Boss 7",
    "goblin 3",
    "Goblin 2b",
    "Goblin  4",
    "Goblin 5 ",
    "Goblin -6",
    "Goblin 1.5",
    "Goblin8",
    "Alter Goblin 9",
    "Goblin 99999999999999999999",
  ];
  assert.equal(nextCopyName("Goblin", names), "Goblin 1");
});

test("behandelt Sonderzeichen im Vorlagennamen als Text", () => {
  const names = ["100% (Ork).* 2", "100x Ork 8"];
  assert.equal(nextCopyName("100% (Ork).*", names), "100% (Ork).* 3");
});
