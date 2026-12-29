// ========================================================================================
//  Beschreibung:
//
//  - Prüft, dass card_pictures und character_pictures SVG annehmen, andere Dateien weiter
//    ablehnen und der Rückweg der Migration SVG wieder sperrt. Aufruf: npm run test:backend
//========================================================================================

import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import {
  GIF,
  loginTestAccounts,
  pictureForm,
  PNG,
  sendRecord,
} from "./api-test-client.mjs";
import {
  isPocketBaseInstalled,
  migrateDown,
  MIGRATIONS_DIR,
  startTestServer,
} from "./pocketbase-test-server.mjs";

const SVG_MIGRATION = "1798329611";
const COLLECTIONS = ["card_pictures", "character_pictures"];
const SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path d="M0 0h1v1z"/></svg>';

const skip = isPocketBaseInstalled()
  ? false
  : "PocketBase fehlt, zuerst npm run setup:pb ausführen";

describe("SVG-Bilder", { skip }, () => {
  let tempDir;
  let dataDir;
  let server;
  let dm;

  before(async () => {
    tempDir = mkdtempSync(join(tmpdir(), "virtuaboard-svg-"));
    dataDir = join(tempDir, "pb_data");
    server = await startTestServer({ dataDir });
    ({ dm } = await loginTestAccounts(server.url));
  });

  after(async () => {
    await server?.stop();
    rmSync(tempDir, { recursive: true, maxRetries: 10, retryDelay: 200 });
  });

  test("werden angenommen und ohne ausführbare Skripte ausgeliefert", async () => {
    for (const collection of COLLECTIONS) {
      const { status, body } = await upload(collection, "SVG", SVG);
      assert.equal(status, 200, JSON.stringify(body));
      const response = await fetch(
        `${server.url}/api/files/${collection}/${body.id}/${body.picture}`,
      );
      assert.equal(response.headers.get("content-type"), "image/svg+xml");
      const policy = response.headers.get("content-security-policy");
      assert.match(policy, /default-src 'none'/);
      assert.match(policy, /sandbox/);
      assert.equal(await response.text(), SVG);
    }
  });

  test("ändern nichts an den übrigen Formaten", async () => {
    for (const collection of COLLECTIONS) {
      assert.equal((await upload(collection, "PNG", PNG)).status, 200);
      assert.equal((await upload(collection, "GIF", GIF)).status, 200);
      for (const content of ["kein Bild", "<html><body></body></html>"]) {
        const { status, body } = await upload(collection, "Fremd", content);
        assert.equal(status, 400);
        assert.ok(body.data.picture);
      }
    }
  });

  test("sind nach dem Rückweg der Migration wieder gesperrt", async () => {
    await server.stop();
    const migrations = readdirSync(MIGRATIONS_DIR).filter((name) =>
      name.endsWith(".js"),
    );
    migrateDown(
      dataDir,
      migrations.filter((name) => name >= SVG_MIGRATION).length,
    );
    const migrationsDir = mkdtempSync(join(tempDir, "migrations-"));
    for (const name of migrations.filter((file) => file < SVG_MIGRATION)) {
      copyFileSync(join(MIGRATIONS_DIR, name), join(migrationsDir, name));
    }
    server = await startTestServer({ dataDir, migrationsDir });
    for (const collection of COLLECTIONS) {
      assert.equal((await upload(collection, "SVG 2", SVG)).status, 400);
      assert.equal((await upload(collection, "PNG 2", PNG)).status, 200);
    }
  });

  function upload(collection, name, content) {
    return sendRecord(server.url, "POST", collection, {
      token: dm,
      data: pictureForm({ name, content }),
    });
  }
});
