// ========================================================================================
//  Beschreibung:
//
//  - Prüft Hin- und Rückweg der Migrationen für card_equipment_areas mit vorhandenen Zuordnungen in
//    einer Wegwerf-Datenbank. Aufruf: npm run test:backend
//========================================================================================

import assert from "node:assert/strict";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { loginTestAccounts, request, sendRecord } from "./api-test-client.mjs";
import {
  isPocketBaseInstalled,
  migrateDown,
  MIGRATIONS_DIR,
  startTestServer,
} from "./pocketbase-test-server.mjs";

const FIRST_AREA_MIGRATION = "1798329607";
const ASSIGNMENTS = "character_cards";

const skip = isPocketBaseInstalled()
  ? false
  : "PocketBase fehlt, zuerst npm run setup:pb ausführen";

describe("Migrationen der Kartenbereiche", { skip }, () => {
  let tempDir;
  let dataDir;
  let previousVersion;
  let server;
  let dm;

  before(() => {
    tempDir = mkdtempSync(join(tmpdir(), "virtuaboard-migration-"));
    dataDir = join(tempDir, "pb_data");
    // Stand vor den Bereichen: ältere Migrationen und keine Hooks, die das neue Feld brauchen.
    previousVersion = {
      migrationsDir: join(tempDir, "pb_migrations"),
      hooksDir: join(tempDir, "pb_hooks"),
    };
    Object.values(previousVersion).forEach((dir) => mkdirSync(dir));
    for (const name of readdirSync(MIGRATIONS_DIR)) {
      if (name.endsWith(".js") && name < FIRST_AREA_MIGRATION) {
        copyFileSync(
          join(MIGRATIONS_DIR, name),
          join(previousVersion.migrationsDir, name),
        );
      }
    }
  });

  after(async () => {
    await server?.stop();
    rmSync(tempDir, { recursive: true, maxRetries: 10, retryDelay: 200 });
  });

  test("übernimmt Zuordnungen und führt sie beim Rückweg zusammen", async () => {
    server = await startTestServer({ dataDir, ...previousVersion });
    ({ dm } = await loginTestAccounts(server.url));
    const character = await create("character_catalogue", { name: "Thorin" });
    const wound = await create("card_catalogue", { name: "Wunde" });
    const sword = await create("card_catalogue", { name: "Schwert" });
    await create(ASSIGNMENTS, { character, card: wound, quantity: 3 });
    await create(ASSIGNMENTS, { character, card: sword, quantity: 1 });
    const original = await list(ASSIGNMENTS);
    assert.equal(original.length, 2);

    await restart();
    const areas = await list("card_equipment_areas");
    const properties = findByName(areas, "Eigenschaften").id;
    const backpack = findByName(areas, "Rucksack").id;
    assert.equal(areas.length, 9);
    assert.deepEqual(
      await list(ASSIGNMENTS),
      original.map((record) => ({ ...record, equipment_area: properties })),
    );

    const attached = await request(
      server.url,
      "POST",
      "/api/character-cards/attach",
      { token: dm, data: { character, card: wound, equipment_area: backpack } },
    );
    assert.equal(attached.status, 200);
    await server.stop();

    const newMigrations = readdirSync(MIGRATIONS_DIR).filter(
      (name) => name.endsWith(".js") && name >= FIRST_AREA_MIGRATION,
    );
    migrateDown(dataDir, newMigrations.length);
    server = await startTestServer({ dataDir, ...previousVersion });
    assert.deepEqual(
      await list(ASSIGNMENTS),
      original.map((record) =>
        record.card === wound ? { ...record, quantity: 4 } : record,
      ),
    );
    const duplicate = await send("POST", ASSIGNMENTS, {
      data: { character, card: wound, quantity: 1 },
    });
    assert.equal(duplicate.status, 400);
    assert.equal((await send("GET", "card_equipment_areas")).status, 404);

    // „Gold“ ist noch da und darf nicht doppelt entstehen.
    await restart();
    const types = await list("card_types");
    assert.equal(types.filter(({ name }) => name === "Gold").length, 1);
    const gold = findByName(types, "Gold").id;
    const purse = findByName(await list("card_equipment_areas"), "Geldbeutel");
    assert.equal(purse.allowed_card_type, gold);
  });

  async function restart() {
    await server.stop();
    server = await startTestServer({ dataDir });
  }

  async function create(collection, data) {
    const { status, body } = await send("POST", collection, { data });
    assert.equal(status, 200, JSON.stringify(body));
    return body.id;
  }

  async function list(collection) {
    const { status, body } = await send("GET", collection, {
      query: "?sort=id",
    });
    assert.equal(status, 200, JSON.stringify(body));
    return body.items;
  }

  function send(method, collection, options) {
    return sendRecord(server.url, method, collection, {
      token: dm,
      ...options,
    });
  }
});

function findByName(records, name) {
  return records.find((record) => record.name === name);
}
