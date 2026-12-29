// ========================================================================================
//  Beschreibung:
//
//  - Tests für pb_hooks/lib/openapi-fields.js. Aufruf: npm run test:backend
//========================================================================================

import assert from "node:assert/strict";
import { test } from "node:test";
import Ajv from "ajv";
import openApiFields from "../pb_hooks/lib/openapi-fields.js";

const { readSchema, writeSchema } = openApiFields;

const ajv = new Ajv({ strict: false, validateFormats: false });

// Je Fall: Feld, erlaubte Werte, abgelehnte Werte beim Schreiben
const CASES = [
  [{ type: "text" }, ["", "a", "a".repeat(5000)], [5, "a".repeat(5001)]],
  [{ type: "text", required: true }, ["a"], [""]],
  [{ type: "text", min: 3, max: 4, pattern: "^a+$" }, ["", "aaa"], ["aa", "b"]],
  [{ type: "text", required: true, min: 3 }, ["aaa"], ["", "aa"]],
  [{ type: "editor" }, ["", "<p>"], [1]],
  [{ type: "editor", required: true }, ["<p>"], [""]],
  [{ type: "number" }, [0, -1.5], ["1"]],
  [{ type: "number", onlyInt: true, min: 0 }, [0, 3], [-1, 1.5]],
  [{ type: "number", min: 5, max: 9 }, [0, 5, 9], [3, 10]],
  [{ type: "number", min: 1, required: true }, [1], [0]],
  [{ type: "bool" }, [true, false], ["ja"]],
  [{ type: "bool", required: true }, [true], [false]],
  [{ type: "email" }, ["", "a@example.com"], [1]],
  [{ type: "url" }, ["", "http://example.com"], [1]],
  [{ type: "date" }, ["", "2026-01-31 12:00:00.000Z"], [1]],
  [{ type: "select", values: ["a", "b"], maxSelect: 1 }, ["a", ""], ["c"]],
  [
    { type: "select", values: ["a"], maxSelect: 1, required: true },
    ["a"],
    [""],
  ],
  [
    { type: "select", values: ["a", "b"], maxSelect: 2, required: true },
    [["a"], ["a", "b"]],
    [[], ["c"], "a"],
  ],
  [{ type: "relation", maxSelect: 1 }, ["", "id"], [["id"]]],
  [{ type: "relation", maxSelect: 1, required: true }, ["id"], [""]],
  [
    { type: "relation", maxSelect: 3, minSelect: 2, required: true },
    [["a", "b"]],
    [["a"], ["a", "b", "c", "d"]],
  ],
  [{ type: "json" }, [null, "", [], { a: 1 }], []],
  [
    { type: "geoPoint" },
    [{ lon: 1, lat: 2 }],
    [{ lon: 1 }, { lon: 1, lat: 91 }],
  ],
  [{ type: "password", min: 8 }, ["12345678"], ["1234567", "1".repeat(72)]],
  [{ type: "unbekannt" }, [1, "a"], []],
];

test("bildet die Prüfung von PocketBase je Feldtyp nach", () => {
  for (const [field, valid, invalid] of CASES) {
    const schema = write([field]).properties.x;
    for (const value of valid) assertValue(schema, value, true, field);
    for (const value of invalid) assertValue(schema, value, false, field);
  }
});

test("liest leere Werte optionaler Felder, wie PocketBase sie liefert", () => {
  const empty = [
    [{ type: "text", min: 3 }, ""],
    [{ type: "number", min: 5 }, 0],
    [{ type: "select", values: ["a"], maxSelect: 1 }, ""],
    [{ type: "select", values: ["a"], maxSelect: 2 }, []],
    [{ type: "relation", maxSelect: 1 }, ""],
    [{ type: "file", maxSelect: 2 }, []],
    [{ type: "autodate" }, "2026-01-31 12:00:00.000Z"],
    [{ type: "json" }, null],
  ];
  for (const [field, value] of empty) {
    assertValue(read([field]).properties.x, value, true, field);
  }
});

test("lässt versteckte Felder, Passwörter und automatische Felder weg", () => {
  const fields = [
    { type: "text", name: "secret", hidden: true, required: true },
    { type: "password", name: "password", hidden: true, required: true },
    { type: "autodate", name: "created" },
  ];
  assert.deepEqual(Object.keys(read(fields).properties), [
    "collectionId",
    "collectionName",
    "created",
    "expand",
  ]);
  const create = write(fields);
  assert.deepEqual(create.required, ["password", "passwordConfirm"]);
  assert.deepEqual(Object.keys(create.properties), create.required);
});

test("verlangt beim Ändern nichts und lässt die ID nicht ändern", () => {
  const id = {
    type: "text",
    name: "id",
    primaryKey: true,
    required: true,
    autogeneratePattern: "[a-z]{15}",
  };
  const fields = [id, { type: "text", name: "name", required: true }];
  assert.deepEqual(write(fields).required, ["name"]);
  assert.ok(write(fields).properties.id);
  const update = write(fields, { isUpdate: true });
  assert.equal(update.required, undefined);
  assert.deepEqual(Object.keys(update.properties), ["name"]);
});

test("nimmt Dateien nur im Formular an und nennt die Grenzen", () => {
  const file = { type: "file", maxSelect: 1, mimeTypes: ["image/png"] };
  assert.equal(write([file]).properties.x, undefined);
  const { x } = write([file], { isForm: true }).properties;
  assert.equal(x.format, "binary");
  assert.equal(x.description, "Höchstens 5 MB. Erlaubt: image/png.");
});

test("verlangt bei Konten zum Ändern des Passworts das bisherige", () => {
  const collection = { ...toCollection([]), type: "auth" };
  assert.ok(writeSchema(collection, { isUpdate: true }).properties.oldPassword);
  const email = { type: "email", name: "email", required: true };
  const account = { ...toCollection([email]), type: "auth" };
  assert.ok(!readSchema(account).required.includes("email"));
});

test("beschreibt, was sich nicht als Regel ausdrücken lässt", () => {
  const texts = [
    [{ type: "number", required: true }, "Darf nicht 0 sein."],
    [{ type: "json", required: true }, "Darf nicht leer sein."],
    [{ type: "text", pattern: "(?i)a" }, "Muster (Go): (?i)a"],
    [{ type: "relation", relatedCollection: "cards" }, "ID aus „cards“."],
    [
      { type: "date", min: "2026", max: "2027" },
      "Frühestens 2026. Spätestens 2027.",
    ],
    [{ type: "bool", help: "Hilfe" }, "Hilfe"],
  ];
  for (const [field, text] of texts) {
    assert.equal(write([field]).properties.x.description, text);
  }
});

test("ersetzt einzelne Felder durch eigene Schemas", () => {
  const collection = toCollection([{ type: "json" }]);
  const own = { x: { type: "array", description: "Eigenes" } };
  assert.deepEqual(readSchema(collection, own).properties.x, own.x);
  assert.deepEqual(writeSchema(collection, {}, own).properties.x, own.x);
});

function assertValue(schema, value, expected, field) {
  const message = `${JSON.stringify(field)}: ${JSON.stringify(value)?.slice(0, 40)}`;
  assert.equal(ajv.validate(schema, value), expected, message);
}

function read(fields) {
  return readSchema(toCollection(fields));
}

function write(fields, options = {}) {
  return writeSchema(toCollection(fields), options);
}

function toCollection(fields) {
  return {
    name: "probe",
    type: "base",
    fields: fields.map((field) => ({ name: "x", ...field })),
  };
}
