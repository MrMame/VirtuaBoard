// ========================================================================================
//  Beschreibung:
//
//  - Tests für pb_hooks/lib/card-format.js. Aufruf: npm run test:backend
//========================================================================================

import assert from "node:assert/strict";
import { test } from "node:test";
import cardFormat from "../pb_hooks/lib/card-format.js";

const { findAttributesError, findModifiersError } = cardFormat;

test("erlaubt leere Felder und leere Listen", () => {
  for (const json of ["", "null", '""', "[]"]) {
    assert.equal(findAttributesError(json), null, json);
    assert.equal(findModifiersError(json), null, json);
  }
});

test("lehnt alles ab, was keine Liste ist", () => {
  for (const json of ["{}", '"Text"', "5", "0", "true", "false"]) {
    assert.equal(
      findAttributesError(json),
      "„attributes“ muss eine Liste sein.",
    );
    assert.equal(
      findModifiersError(json),
      "„attributes_modifiers“ muss eine Liste sein.",
    );
  }
});

test("lehnt Einträge ohne gültigen Namen ab", () => {
  const entries = [
    null,
    "Stärke",
    [],
    { op: "add", value: 1 },
    { name: "", op: "add", value: 1 },
    { name: "  ", op: "add", value: 1 },
    { name: 5, op: "add", value: 1 },
  ];
  for (const entry of entries) {
    const json = JSON.stringify([entry]);
    assert.match(findAttributesError(json), /^„attributes“, Eintrag 1: /, json);
    assert.match(
      findModifiersError(json),
      /^„attributes_modifiers“, Eintrag 1: /,
      json,
    );
  }
});

test("erlaubt in attributes Zahl, Text, Ja/Nein und Listen daraus", () => {
  for (const value of [
    5,
    0,
    -1.5,
    "",
    "Text",
    true,
    false,
    [],
    ["a", 1, true],
  ]) {
    assert.equal(attributeError({ value }), null, JSON.stringify(value));
  }
});

test("lehnt in attributes fehlende und nicht erlaubte Werte ab", () => {
  assert.match(attributeError({}), /„value“ fehlt/);
  for (const value of [null, {}, { a: 1 }]) {
    assert.match(attributeError({ value }), /muss Zahl, Text/);
  }
  for (const value of [[null], [["a"]], ["a", {}]]) {
    assert.match(attributeError({ value }), /Die Liste in „value“/);
  }
});

test("erlaubt in attributes_modifiers nur add mit einer Zahl", () => {
  for (const value of [3, 0, -2, 0.5]) {
    assert.equal(modifierError({ op: "add", value }), null);
  }
  for (const op of [undefined, null, "", "ADD", "multiply"]) {
    assert.match(modifierError({ op, value: 1 }), /„op“ muss „add“ sein/);
  }
  assert.match(modifierError({ op: "add" }), /„value“ fehlt/);
  for (const value of [null, "3", true, [1], {}]) {
    assert.match(modifierError({ op: "add", value }), /muss eine Zahl sein/);
  }
});

test("erlaubt unbekannte Schlüssel", () => {
  assert.equal(attributeError({ value: 1, op: "add", notiz: "x" }), null);
  assert.equal(modifierError({ op: "add", value: 1, notiz: "x" }), null);
});

test("nennt Position und Namen des fehlerhaften Eintrags", () => {
  const json = JSON.stringify([
    { name: "Leben", op: "add", value: 1 },
    { name: " Stärke ", value: 1 },
  ]);
  assert.equal(
    findModifiersError(json),
    "„attributes_modifiers“, Eintrag 2 („Stärke“): „op“ muss „add“ sein.",
  );
});

function attributeError(entry) {
  return findAttributesError(JSON.stringify([{ name: "Stärke", ...entry }]));
}

function modifierError(entry) {
  return findModifiersError(JSON.stringify([{ name: "Stärke", ...entry }]));
}
