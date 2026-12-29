// ========================================================================================
//  Beschreibung:
//
//  - Prüft, dass jeder eigene Endpunkt ein Schema hat und umgekehrt. Aufruf: npm run test:backend
//========================================================================================

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import requestSchema from "../pb_hooks/lib/request-schema.js";
import routeScanner from "../pb_hooks/lib/route-scanner.js";

const HOOKS_DIR = fileURLToPath(new URL("../pb_hooks", import.meta.url));
const SCHEMAS_DIR = join(HOOKS_DIR, "lib", "schemas");

const require = createRequire(import.meta.url);
const sources = listFiles(HOOKS_DIR, ".pb.js").map((path) =>
  readFileSync(path, "utf8"),
);
const schemaFiles = listFiles(SCHEMAS_DIR, ".js").map((path) => require(path));
const endpoints = schemaFiles.flatMap((file) =>
  Object.entries(file.endpoints ?? {}),
);

test("jedes routerAdd hat ein Schema und jedes Schema ein routerAdd", () => {
  const routes = sources
    .flatMap((source) => routeScanner.findRoutes(source))
    .map(({ method, path }) => `${method} ${path}`);
  assert.ok(routes.length > 0);
  assert.deepEqual(routes.sort(), endpoints.map(([key]) => key).sort());
});

test("die Suche übersieht kein routerAdd", () => {
  for (const source of sources) {
    const calls = source.match(/^[ \t]*routerAdd\(/gm) ?? [];
    assert.equal(routeScanner.findRoutes(source).length, calls.length);
  }
});

test("die Eingabeprüfung unterstützt alle Regeln in den Schemas", () => {
  for (const [key, { requestBody }] of endpoints) {
    if (!requestBody) continue;
    for (const [name, property] of Object.entries(requestBody.properties)) {
      const schema = { properties: { [name]: property } };
      assert.doesNotThrow(() => requestSchema.readBody(schema, {}), key);
    }
  }
});

test("Schemas enthalten nur bekannte Abschnitte", () => {
  for (const file of schemaFiles) {
    for (const section of Object.keys(file)) {
      assert.ok(["endpoints", "collectionFields"].includes(section), section);
    }
  }
});

function listFiles(directory, ending) {
  return readdirSync(directory)
    .filter((name) => name.endsWith(ending))
    .map((name) => join(directory, name));
}
