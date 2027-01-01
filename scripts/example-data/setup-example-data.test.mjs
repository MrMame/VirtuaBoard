// ========================================================================================
//  Beschreibung:
//
//  - Prüft den Ablauf von setup-pocketbase-example-data.mjs mit einem echten PocketBase und
//    Wegwerf-Datenbanken im Temp-Ordner. Aufruf: npm run test:scripts
//========================================================================================

import assert from "node:assert/strict";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { after, afterEach, before, describe, test } from "node:test";
import {
  DUNGEON_MASTER,
  loginTestAccounts,
  request,
  sendRecord,
} from "../../backend/tests/api-test-client.mjs";
import {
  isPocketBaseInstalled,
  startTestServer,
  SUPERUSER,
} from "../../backend/tests/pocketbase-test-server.mjs";
import { POCKETBASE_PATH } from "../lib/processes.mjs";
import { CARD_AREAS, CARD_TYPES } from "./content/card-areas.mjs";
import { CARDS } from "./content/cards.mjs";
import {
  CHARACTERS,
  CHARACTERS_FROM_TEMPLATES,
} from "./content/characters.mjs";
import { GAME_COLLECTIONS, setupExampleData } from "./setup-example-data.mjs";

const ENV = {
  POCKETBASE_SUPERUSER_EMAIL: SUPERUSER.identity,
  POCKETBASE_SUPERUSER_PASSWORD: SUPERUSER.password,
};
const NEW_DM = { DM_EMAIL: "neu@example.com", DM_PASSWORD: "neues-passwort-1" };
const EXPECTED_COUNTS = {
  character_cards: countPlacedCards(),
  character_catalogue: 11,
  character_pictures: 9,
  card_catalogue: 41,
  card_pictures: 88,
  card_equipment_areas: 9,
  card_types: 6,
};

const skip = isPocketBaseInstalled()
  ? false
  : "PocketBase fehlt, zuerst npm run setup:pb ausführen";

describe("Beispieldaten anlegen", { skip }, () => {
  let tempDir;
  let emptyDataDir;
  let server;
  let tokens;

  // Vorlage für alle Tests: Migrationen, Superuser, Konto des Dungeonmasters und eigene Daten.
  before(async () => {
    tempDir = mkdtempSync(join(tmpdir(), "virtuaboard-example-"));
    emptyDataDir = join(tempDir, "template");
    const template = await startTestServer({ dataDir: emptyDataDir });
    const { dm } = await loginTestAccounts(template.url);
    for (const collection of ["card_types", "card_catalogue"]) {
      const { status } = await sendRecord(template.url, "POST", collection, {
        token: dm,
        data: { name: "Eigener Eintrag" },
      });
      assert.equal(status, 200);
    }
    await template.stop();
  });

  afterEach(async () => {
    await server?.stop();
    server = undefined;
  });

  after(() =>
    rmSync(tempDir, { recursive: true, maxRetries: 10, retryDelay: 200 }),
  );

  test("ersetzt die Spieldaten in einem laufenden PocketBase, auch zweimal", async () => {
    const dataDir = await startServer();
    const first = await run({ dataDir, answer: "ja\n", env: NEW_DM });
    assert.equal(first.result, true);
    assert.match(first.output, /card_types: 7\n/);
    assert.deepEqual(await countAll(), EXPECTED_COUNTS);
    const firstContent = await readContent();

    const second = await run({ dataDir, answer: "J\n" });
    assert.equal(second.result, true);
    assert.deepEqual(await countAll(), EXPECTED_COUNTS);
    assert.deepEqual(await readContent(), firstContent);

    const backups = await request(server.url, "GET", "/api/backups", {
      token: tokens.superuser,
    });
    for (const { output } of [first, second]) {
      const [, name] = output.match(/Sicherung angelegt: (\S+)/);
      assert.ok(backups.body.some(({ key }) => key === name));
    }

    await checkContent();
    await checkPlayerView();
    // Das alte Konto bleibt, das neue ist dazugekommen.
    await loginDungeonMaster(DUNGEON_MASTER.identity, DUNGEON_MASTER.password);
    await loginDungeonMaster(NEW_DM.DM_EMAIL, NEW_DM.DM_PASSWORD);
  });

  test("startet ein gestopptes PocketBase und beendet es wieder", async () => {
    const dataDir = copyDataDir();
    const port = await findFreePort();
    const { result } = await run({ dataDir, port, answer: "ja\n" });
    assert.equal(result, true);
    await assert.rejects(fetch(`http://127.0.0.1:${port}/api/health`));

    await startServer(dataDir);
    assert.deepEqual(await countAll(), EXPECTED_COUNTS);
  });

  test("ändert ohne Zustimmung nichts", async () => {
    const dataDir = await startServer();
    const before = await readContent();
    for (const answer of ["nein\n", "\n", "", "jaja\n"]) {
      const { result } = await run({ dataDir, answer, env: NEW_DM });
      assert.equal(result, false, JSON.stringify(answer));
    }
    assert.deepEqual(await readContent(), before);
    assert.equal(await count("users"), 1);
  });

  test("ändert das Passwort eines vorhandenen Dungeonmasters nicht", async () => {
    const dataDir = await startServer();
    const env = {
      DM_EMAIL: DUNGEON_MASTER.identity,
      DM_PASSWORD: "anderes-passwort-1",
    };
    const { output } = await run({ dataDir, answer: "ja\n", env });
    assert.match(output, /bleibt unverändert/);
    await loginDungeonMaster(DUNGEON_MASTER.identity, DUNGEON_MASTER.password);
  });

  test("weist auf fehlende Angaben für den Dungeonmaster hin", async () => {
    const dataDir = await startServer();
    const { result, output } = await run({ dataDir, answer: "ja\n" });
    assert.equal(result, true);
    assert.match(output, /DM_EMAIL oder DM_PASSWORD fehlt/);
    assert.equal(await count("users"), 1);
  });

  test("löscht nichts, wenn das Konto des Dungeonmasters ungültig ist", async () => {
    const dataDir = await startServer();
    const before = await readContent();
    const env = { ...NEW_DM, DM_PASSWORD: "kurz" };
    await assert.rejects(
      run({ dataDir, answer: "ja\n", env }),
      /es wurde nichts gelöscht/,
    );
    assert.deepEqual(await readContent(), before);
  });

  test("löscht nichts, wenn die Sicherung fehlschlägt", async () => {
    const dataDir = copyDataDir();
    // Eine Datei an der Stelle des Ordners verhindert das Speichern.
    writeFileSync(join(dataDir, "backups"), "");
    await startServer(dataDir);
    const before = await readContent();
    await assert.rejects(
      run({ dataDir, answer: "ja\n", env: NEW_DM }),
      /Sicherung ist fehlgeschlagen, es wurde nichts gelöscht/,
    );
    assert.deepEqual(await readContent(), before);
    assert.equal(await count("users"), 1);
  });

  test("nennt die Sicherung, wenn das Anlegen scheitert", async () => {
    const dataDir = await startServer();
    await changeFields("card_types", (fields) => [
      ...fields,
      { type: "text", name: "extra", required: true },
    ]);
    await assert.rejects(
      run({ dataDir, answer: "ja\n" }),
      /unvollständig.*Sicherung vor-beispieldaten-\d{17}\.zip/s,
    );
  });

  test("bricht ohne SVG-Freigabe vor der Rückfrage ab", async () => {
    const dataDir = await startServer();
    await changeFields("character_pictures", (fields) =>
      fields.map((field) =>
        field.name === "picture"
          ? { ...field, mimeTypes: ["image/png"] }
          : field,
      ),
    );
    await rejectsBeforeQuestion({ dataDir }, /PocketBase neu starten/);
  });

  test("bricht bei fehlenden oder falschen Zugangsdaten vor der Rückfrage ab", async () => {
    const dataDir = await startServer();
    for (const name of Object.keys(ENV)) {
      await rejectsBeforeQuestion(
        { dataDir, env: { [name]: "" } },
        new RegExp(`Nicht gesetzt: ${name}`),
      );
    }
    await rejectsBeforeQuestion(
      { dataDir, env: { POCKETBASE_SUPERUSER_PASSWORD: "falsch-12345" } },
      /Anmeldung als Superuser fehlgeschlagen/,
    );
  });

  test("beendet ein selbst gestartetes PocketBase auch bei Fehlern", async () => {
    const port = await findFreePort();
    const env = { POCKETBASE_SUPERUSER_PASSWORD: "falsch-12345" };
    await rejectsBeforeQuestion(
      { dataDir: copyDataDir(), port, env },
      /Anmeldung als Superuser fehlgeschlagen/,
    );
    await assert.rejects(fetch(`http://127.0.0.1:${port}/api/health`));
  });

  test("bricht ohne PocketBase oder Datenbank ab", async () => {
    const port = await findFreePort();
    const missing = join(tempDir, "gibt-es-nicht");
    await rejectsBeforeQuestion(
      { dataDir: emptyDataDir, port, binaryPath: missing },
      /PocketBase fehlt: .*npm run setup:pb/s,
    );
    await rejectsBeforeQuestion(
      { dataDir: missing, port },
      /Noch keine Datenbank vorhanden/,
    );
    assert.equal(existsSync(missing), false);
  });

  test("bricht ab, wenn ein anderes Programm den Port belegt", async () => {
    const other = createServer((_, response) => response.end("{}"));
    other.listen(0, "127.0.0.1");
    await once(other, "listening");
    try {
      const { port } = other.address();
      await rejectsBeforeQuestion(
        { dataDir: emptyDataDir, port },
        /antwortet kein PocketBase/,
      );
    } finally {
      other.close();
    }
  });

  async function rejectsBeforeQuestion(options, message) {
    const output = [];
    await assert.rejects(run({ ...options, answer: "ja\n", output }), message);
    assert.deepEqual(output, []);
  }

  async function run({
    dataDir,
    port = server && new URL(server.url).port,
    binaryPath = POCKETBASE_PATH,
    answer,
    env = {},
    output = [],
  }) {
    const input = new PassThrough();
    input.end(answer);
    const terminal = new PassThrough();
    terminal.on("data", (chunk) => output.push(chunk));
    const result = await setupExampleData({
      port,
      dataDir,
      binaryPath,
      env: { ...ENV, ...env },
      input,
      output: terminal,
    });
    return { result, output: String(Buffer.concat(output)) };
  }

  function copyDataDir() {
    const dataDir = mkdtempSync(join(tempDir, "data-"));
    cpSync(emptyDataDir, dataDir, { recursive: true });
    return dataDir;
  }

  async function startServer(dataDir = copyDataDir()) {
    server = await startTestServer({ dataDir });
    tokens = { superuser: await login("_superusers", SUPERUSER) };
    return dataDir;
  }

  async function loginDungeonMaster(identity, password) {
    assert.ok(await login("users", { identity, password }));
  }

  async function login(collection, credentials) {
    const path = `/api/collections/${collection}/auth-with-password`;
    const { body } = await request(server.url, "POST", path, {
      data: credentials,
    });
    return body.token;
  }

  async function changeFields(name, change) {
    const path = `/api/collections/${name}`;
    const token = tokens.superuser;
    const { body } = await request(server.url, "GET", path, { token });
    const { status } = await request(server.url, "PATCH", path, {
      token,
      data: { fields: change(body.fields) },
    });
    assert.equal(status, 200);
  }

  async function list(collection, query = "", token = tokens.superuser) {
    const { status, body } = await sendRecord(server.url, "GET", collection, {
      token,
      query: `?perPage=500${query}`,
    });
    assert.equal(status, 200);
    return body.items;
  }

  async function count(collection) {
    return (await list(collection)).length;
  }

  async function listNames(collection) {
    return (await list(collection)).map(({ name }) => name).sort();
  }

  async function countAll() {
    const counts = {};
    for (const name of GAME_COLLECTIONS) counts[name] = await count(name);
    return counts;
  }

  // Inhalt ohne IDs, Zeitpunkte und zufällige Dateinamen
  async function readContent() {
    const cards = await list("character_cards", `&expand=${CARD_EXPAND}`);
    return {
      cards: await listNames("card_catalogue"),
      types: await listNames("card_types"),
      areas: await listNames("card_equipment_areas"),
      cardPictures: await listNames("card_pictures"),
      characters: await listNames("character_catalogue"),
      placed: cards
        .map(
          ({ expand, quantity }) =>
            `${expand.character.name}/${expand.equipment_area.name}/${expand.card.name}/${quantity}`,
        )
        .sort(),
    };
  }

  async function checkContent() {
    const types = await list("card_types");
    assert.deepEqual(types.map(({ name }) => name).sort(), [
      ...CARD_TYPES.toSorted(),
    ]);
    const areas = await list(
      "card_equipment_areas",
      "&sort=sort_order&expand=allowed_card_type",
    );
    assert.deepEqual(
      areas.map(({ name, slots, cards_take_effect, expand }) => ({
        name,
        slots,
        cards_take_effect,
        allowed: expand?.allowed_card_type?.name,
      })),
      CARD_AREAS.map(({ allowed_card_type, ...area }) => ({
        ...area,
        allowed: allowed_card_type,
      })),
    );

    const cards = await list("card_catalogue");
    assert.equal(cards.length, CARDS.length);
    for (const card of cards) {
      for (const field of ["small_picture", "card_front_picture"]) {
        const users = cards.filter((other) => other[field] === card[field]);
        assert.equal(users.length, 1, `${card.name}: ${field}`);
      }
      const sameBack = cards.filter(
        (other) => other.card_back_picture === card.card_back_picture,
      );
      const sameType = cards.filter(
        (other) => other.card_type === card.card_type,
      );
      assert.deepEqual(sameBack, sameType);
    }

    // Jedes Feld kommt in mindestens einem Datensatz mit einem Wert vor.
    for (const name of GAME_COLLECTIONS) {
      const records = await list(name);
      for (const field of Object.keys(records[0])) {
        assert.ok(
          records.some((record) => isFilled(record[field])),
          `${name}.${field}`,
        );
      }
    }
  }

  // Ohne Anmeldung, wie die Seite „Charaktere“ lädt.
  async function checkPlayerView() {
    const characters = await list(
      "character_catalogue",
      "&expand=picture",
      null,
    );
    assert.deepEqual(characters.map(({ name }) => name).sort(), [
      "Alva Sonnwald",
      "Borin Eisenfaust",
      "Finn Flinkfinger",
      "Goblin 1",
      "Lirael Mondschein",
      "Ork-Häuptling",
    ]);
    for (const { expand } of characters) {
      const { id, picture } = expand.picture;
      const response = await fetch(
        `${server.url}/api/files/character_pictures/${id}/${picture}`,
      );
      assert.equal(response.headers.get("content-type"), "image/svg+xml");
      assert.match(await response.text(), /^<svg /);
    }
  }
});

const CARD_EXPAND = "character,card,equipment_area";

// Kopien erhalten die Karten ihrer Vorlage und eigene dazu.
function countPlacedCards() {
  const copies = CHARACTERS_FROM_TEMPLATES.flatMap(({ template, cards }) => [
    ...CHARACTERS.find(({ name }) => name === template).cards,
    ...cards,
  ]);
  return CHARACTERS.flatMap(({ cards }) => cards).length + copies.length;
}

function isFilled(value) {
  return Array.isArray(value) ? value.length > 0 : Boolean(value);
}

async function findFreePort() {
  const probe = createServer().listen(0, "127.0.0.1");
  await once(probe, "listening");
  const { port } = probe.address();
  probe.close();
  await once(probe, "close");
  return port;
}
