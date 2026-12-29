// ========================================================================================
//  Beschreibung:
//
//  - Tests für pb_hooks/lib/request-schema.js. Aufruf: npm run test:backend
//========================================================================================

import assert from "node:assert/strict";
import { test } from "node:test";
import requestSchema from "../pb_hooks/lib/request-schema.js";

const { readBody } = requestSchema;

const SCHEMA = {
  type: "object",
  required: ["card"],
  properties: {
    card: { type: "string", minLength: 1 },
    name: { type: "string", default: "" },
    note: { type: "string" },
    quantity: { type: "integer", minimum: 1, maximum: 10, default: 1 },
  },
};

test("setzt Standardwerte und lässt optionale Felder ohne Standard weg", () => {
  assert.deepEqual(readBody(SCHEMA, { card: "a" }), {
    values: { card: "a", name: "", quantity: 1 },
  });
});

test("übernimmt Werte und ignoriert unbekannte Felder", () => {
  const values = { card: "a", name: "b", note: "", quantity: 10 };
  assert.deepEqual(readBody(SCHEMA, { ...values, extra: 1 }), { values });
});

test("lehnt fehlende und falsche Pflichttexte ab", () => {
  for (const card of [undefined, null, "", 5, ["a"]]) {
    assert.equal(errorOf({ card }), "„card“ fehlt oder ist kein Text.");
  }
});

test("lehnt falsche optionale Texte ab, auch null", () => {
  for (const name of [null, 5, {}]) {
    assert.equal(errorOf({ card: "a", name }), "„name“ ist kein Text.");
  }
});

test("lehnt alles ab, was keine ganze Zahl in den Grenzen ist", () => {
  for (const quantity of [null, 0, -1, 1.5, "1", 11, 2 ** 53, [1]]) {
    assert.equal(
      errorOf({ card: "a", quantity }),
      "„quantity“ muss eine ganze Zahl ab 1 sein.",
    );
  }
  const unlimited = { properties: { level: { type: "integer" } } };
  assert.deepEqual(readBody(unlimited, { level: -3 }), {
    values: { level: -3 },
  });
  assert.equal(
    readBody(unlimited, { level: "x" }).error,
    "„level“ muss eine ganze Zahl sein.",
  );
});

test("meldet den ersten Fehler in der Reihenfolge des Schemas", () => {
  assert.match(errorOf({ quantity: 0, name: 5 }), /^„card“/);
});

test("lehnt Schemas mit Regeln ab, die nicht geprüft werden", () => {
  for (const property of [
    { type: "string", pattern: "a" },
    { type: "integer", minLength: 1 },
    { type: "boolean" },
  ]) {
    assert.throws(
      () => readBody({ properties: { x: property } }, {}),
      /nicht unterstützt/,
    );
  }
});

function errorOf(body) {
  return readBody(SCHEMA, body).error;
}
