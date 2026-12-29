// ========================================================================================
//  Beschreibung:
//
//  - Prüft GET /api/docs an einem echten PocketBase mit Wegwerf-Datenbank und vergleicht die Antworten der
//    eigenen Endpunkte mit ihrem Schema. Aufruf: npm run test:backend
//========================================================================================

import assert from "node:assert/strict";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import SwaggerParser from "@apidevtools/swagger-parser";
import Ajv from "ajv";
import {
  DUNGEON_MASTER,
  loginTestAccounts,
  pictureForm,
  PNG,
  request,
  sendRecord,
} from "./api-test-client.mjs";
import {
  isPocketBaseInstalled,
  startTestServer,
} from "./pocketbase-test-server.mjs";

const HOOKS_DIR = fileURLToPath(new URL("../pb_hooks", import.meta.url));
const UNKNOWN_ID = "gibtesnicht1234";
const DOCS = "/api/docs";
const ATTACH = "/api/character-cards/attach";
const DETACH = "/api/character-cards/detach";
const MOVE = "/api/character-cards/move";
const FROM_TEMPLATE = "/api/characters/create-from-template";

const skip = isPocketBaseInstalled()
  ? false
  : "PocketBase fehlt, zuerst npm run setup:pb ausführen";

describe("API-Dokumentation", { skip }, () => {
  let server;
  let hooksDir;
  let superuser;
  let dm;
  let guest;
  // Aufgelöstes Dokument, ohne $ref
  let api;
  const ajv = new Ajv({ strict: false, validateFormats: false });

  before(async () => {
    // Kopie der Hooks mit einem zusätzlichen Endpunkt ohne Schema
    hooksDir = mkdtempSync(join(tmpdir(), "virtuaboard-hooks-"));
    cpSync(HOOKS_DIR, hooksDir, { recursive: true });
    writeFileSync(
      join(hooksDir, "ohne_schema.pb.js"),
      'routerAdd("GET", "/api/ohne-schema/{id}", (e) => e.noContent(204), $apis.requireSuperuserAuth());',
    );
    server = await startTestServer({ hooksDir });
    ({ superuser, dm } = await loginTestAccounts(server.url));
    guest = await loginGuest();
    api = await SwaggerParser.dereference(await fetchDocs());
  });

  after(async () => {
    await server?.stop();
    if (hooksDir) rmSync(hooksDir, { recursive: true });
  });

  test("antwortet ohne Anmeldung mit JSON", async () => {
    const response = await fetch(`${server.url}${DOCS}`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /^application\/json/);
    const docs = await response.json();
    assert.match(docs.openapi, /^3\.0\./);
    assert.deepEqual(docs.servers, [{ url: server.url }]);
  });

  test("ist ein gültiges OpenAPI-Dokument", async () => {
    await SwaggerParser.validate(await fetchDocs());
  });

  test("enthält alle eigenen Collections und keine Systemcollections", async () => {
    const { body } = await request(
      server.url,
      "GET",
      "/api/collections?perPage=500",
      { token: superuser },
    );
    const expected = body.items
      .filter(({ system }) => !system)
      .map(({ name }) => name);
    assert.ok(expected.includes("users") && expected.includes("card_types"));
    const documented = Object.keys(api.paths)
      .map((path) => /^\/api\/collections\/(\w+)\/records$/.exec(path)?.[1])
      .filter(Boolean);
    assert.deepEqual(documented.sort(), expected.sort());
    for (const name of expected) {
      const path = `/api/collections/${name}/records`;
      assert.deepEqual(Object.keys(api.paths[path]), ["get", "post"]);
      assert.deepEqual(Object.keys(api.paths[`${path}/{id}`]), [
        "parameters",
        "get",
        "patch",
        "delete",
      ]);
    }
  });

  test("beschreibt eigene Endpunkte, Anmeldung und Dateien", () => {
    for (const [path, method] of [
      [DOCS, "get"],
      [ATTACH, "post"],
      [DETACH, "post"],
      [MOVE, "post"],
      [FROM_TEMPLATE, "post"],
      ["/api/collections/users/auth-with-password", "post"],
      ["/api/collections/users/auth-refresh", "post"],
      ["/api/files/{collection}/{recordId}/{filename}", "get"],
    ]) {
      const { summary } = api.paths[path][method];
      assert.ok(summary && summary !== "nicht dokumentiert", path);
    }
    assert.equal(api.components.securitySchemes.token.scheme, "bearer");
  });

  test("kennzeichnet einen Endpunkt ohne Schema", () => {
    const operation = api.paths["/api/ohne-schema/{id}"].get;
    assert.equal(operation.summary, "nicht dokumentiert");
    assert.match(operation.description, /_superusers/);
    assert.deepEqual(
      operation.parameters.map(({ name }) => name),
      ["id"],
    );
  });

  test("leitet den Zugriff aus den Regeln ab", () => {
    const token = { token: [] };
    const cases = [
      ["card_types", "", "get", []],
      ["character_catalogue", "", "get", [{}, token]],
      ["card_types", "", "post", [token]],
      ["users", "", "post", [token], /nur Superuser/],
      ["users", "/{id}", "get", [token], /Anmeldung nötig/],
    ];
    for (const [name, suffix, method, security, text = /Zugriff/] of cases) {
      const path = `/api/collections/${name}/records${suffix}`;
      const operation = api.paths[path][method];
      assert.deepEqual(operation.security, security, path);
      assert.match(operation.description, text);
    }
    assert.deepEqual(api.paths[ATTACH].post.security, [token]);
    assert.deepEqual(api.paths[DOCS].get.security, []);
  });

  test("zeigt ein neues Feld beim nächsten Abruf", async () => {
    const path = "/api/collections/card_types";
    const { body } = await request(server.url, "GET", path, {
      token: superuser,
    });
    const field = { type: "number", name: "neues_feld", onlyInt: true, max: 7 };
    const { status } = await request(server.url, "PATCH", path, {
      token: superuser,
      data: { fields: [...body.fields, field] },
    });
    assert.equal(status, 200);
    const { schemas } = (await fetchDocs()).components;
    assert.equal(schemas.card_types.properties.neues_feld.type, "integer");
    assert.equal(schemas["card_types.create"].properties.neues_feld.maximum, 7);
    // Die folgenden Tests vergleichen mit dem aktuellen Stand.
    api = await SwaggerParser.dereference(await fetchDocs());
  });

  test("Antworten der eigenen Endpunkte passen zum Schema", async () => {
    const character = await create("character_catalogue", {
      name: "Vorlage",
      is_template: true,
    });
    const normal = await create("character_catalogue", { name: "Normal" });
    const card = await create("card_catalogue", { name: "Karte" });
    const areas = await sendRecord(server.url, "GET", "card_equipment_areas");
    const [from, to] = ["Rucksack", "Gürtel"].map(
      (name) => areas.body.items.find((area) => area.name === name).id,
    );
    const inBag = { character, card, equipment_area: from };
    const toBelt = { character, card, from_area: from, to_area: to };

    await check("GET", DOCS, 200);
    await check("POST", ATTACH, 200, { ...inBag, quantity: 3 });
    await check("POST", ATTACH, 400, { ...inBag, card: UNKNOWN_ID });
    await check("POST", DETACH, 200, inBag);
    await check("POST", MOVE, 200, toBelt);
    await check("POST", MOVE, 400, { ...toBelt, to_area: from });
    await check("POST", FROM_TEMPLATE, 200, { template: character });
    await check("POST", FROM_TEMPLATE, 400, { template: normal });
    await check("POST", FROM_TEMPLATE, 404, { template: UNKNOWN_ID });
    await check("POST", DETACH, 204, inBag);
    await check("POST", DETACH, 400, {});
    await check("POST", DETACH, 404, inBag);
    await check("POST", MOVE, 404, toBelt);
    for (const path of [ATTACH, DETACH, MOVE, FROM_TEMPLATE]) {
      await check("POST", path, 401, {}, null);
      await check("POST", path, 403, {}, guest);
    }
    assertAllResponsesChecked();
  });

  test("Datensätze und Anmeldung passen zum Schema", async () => {
    const picture = await create(
      "character_pictures",
      pictureForm({ name: "Bild", content: PNG }),
    );
    await create("character_catalogue", { name: "Mit Bild", picture });
    await create("card_pictures", pictureForm({ name: "Bild", content: PNG }));
    await create("card_catalogue", {
      name: "Voll",
      attributes: [{ name: "Fliegen", value: true }],
      attributes_modifiers: [{ name: "Stärke", op: "add", value: 1 }],
    });
    const names = Object.keys(api.paths)
      .map((path) => /^\/api\/collections\/(\w+)\/records$/.exec(path)?.[1])
      .filter(Boolean);
    for (const name of names) {
      const path = `/api/collections/${name}/records`;
      const page = await check("GET", path, 200, undefined, superuser);
      assert.ok(page.items.length > 0, name);
    }
    const { identity, password } = DUNGEON_MASTER;
    const login = "/api/collections/users/auth-with-password";
    await check("POST", login, 200, { identity, password }, null);
    await check("POST", login, 400, {}, null);
    const refresh = "/api/collections/users/auth-refresh";
    // Mit „Bearer “, wie es Werkzeuge nach dem Sicherheitsschema senden.
    await check("POST", refresh, 200, undefined, `Bearer ${dm}`);
    await check("POST", refresh, 401, undefined, null);
    await check("POST", refresh, 403, undefined, superuser);
  });

  const checked = new Set();

  // Ruft den Endpunkt auf und vergleicht Status und Inhalt mit der Dokumentation.
  async function check(method, path, expectedStatus, data, token = dm) {
    const { status, body } = await request(server.url, method, path, {
      token,
      data,
    });
    const label = `${method} ${path} ${status}: ${JSON.stringify(body)?.slice(0, 300)}`;
    assert.equal(status, expectedStatus, label);
    const response = api.paths[path][method.toLowerCase()].responses[status];
    assert.ok(response, `nicht dokumentiert: ${label}`);
    checked.add(`${method} ${path} ${status}`);
    const schema = response.content?.["application/json"].schema;
    if (!schema) {
      assert.equal(body, null, label);
      return body;
    }
    const isValid = ajv.validate(forbidUnknownFields(schema), body);
    assert.ok(isValid, `${label}\n${ajv.errorsText()}`);
    return body;
  }

  function assertAllResponsesChecked() {
    for (const [path, operations] of Object.entries(api.paths)) {
      for (const [method, operation] of Object.entries(operations)) {
        const isOwn = operation.tags?.includes("Eigene Endpunkte");
        if (!isOwn || path.startsWith("/api/ohne-schema/")) continue;
        for (const status of Object.keys(operation.responses)) {
          const key = `${method.toUpperCase()} ${path} ${status}`;
          assert.ok(checked.has(key), `nicht geprüft: ${key}`);
        }
      }
    }
  }

  async function fetchDocs() {
    const { status, body } = await request(server.url, "GET", DOCS);
    assert.equal(status, 200, JSON.stringify(body));
    return body;
  }

  async function create(collection, data) {
    const { status, body } = await sendRecord(server.url, "POST", collection, {
      token: dm,
      data,
    });
    assert.equal(status, 200, JSON.stringify(body));
    return body.id;
  }

  // Ein Konto außerhalb von users ist angemeldet, hat aber keine Rechte (403).
  async function loginGuest() {
    const { identity: email, password } = DUNGEON_MASTER;
    const collection = await request(server.url, "POST", "/api/collections", {
      token: superuser,
      data: { name: "guests", type: "auth" },
    });
    assert.equal(collection.status, 200, JSON.stringify(collection.body));
    const account = await sendRecord(server.url, "POST", "guests", {
      token: superuser,
      data: { email, password, passwordConfirm: password },
    });
    assert.equal(account.status, 200, JSON.stringify(account.body));
    const { body } = await request(
      server.url,
      "POST",
      "/api/collections/guests/auth-with-password",
      { data: { identity: email, password } },
    );
    return body.token;
  }
});

// Felder, die im Schema fehlen, sollen auffallen. Objekte ohne properties bleiben offen.
function forbidUnknownFields(schema) {
  if (Array.isArray(schema)) return schema.map(forbidUnknownFields);
  if (schema === null || typeof schema !== "object") return schema;
  const result = Object.fromEntries(
    Object.entries(schema).map(([key, value]) => [
      key,
      key === "example" ? value : forbidUnknownFields(value),
    ]),
  );
  // Feldfehler können zusätzlich params enthalten.
  const isFieldError = schema.properties?.code && schema.properties.message;
  const isObject = schema.type === "object" && schema.properties;
  if (isObject && !isFieldError) result.additionalProperties ??= false;
  return result;
}
