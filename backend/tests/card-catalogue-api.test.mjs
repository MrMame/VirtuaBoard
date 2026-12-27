// ========================================================================================
//  Beschreibung:
//
//  - Prüft Migrationen, Zugriffsregeln und Hooks von card_catalogue, card_types,
//    card_pictures und users über die API eines echten PocketBase mit Wegwerf-Datenbank.
//    Aufruf: npm run test:backend
//========================================================================================

import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import {
  isPocketBaseInstalled,
  startTestServer,
  SUPERUSER,
} from "./pocketbase-test-server.mjs";

const CARDS = "card_catalogue";
const TYPES = "card_types";
const PICTURES = "card_pictures";
const PICTURE_FIELDS = [
  "small_picture",
  "card_front_picture",
  "card_back_picture",
];
const DUNGEON_MASTER = {
  identity: "dm@example.com",
  password: "test-dungeonmaster-123",
};
// Je 1x1 Pixel
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

const GIF = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64",
);

const skip = isPocketBaseInstalled()
  ? false
  : "PocketBase fehlt, zuerst npm run setup:pb ausführen";

describe("Kartenkatalog über die API", { skip }, () => {
  let server;
  let superuser;
  let dm;

  before(async () => {
    server = await startTestServer();
    superuser = await login("_superusers", SUPERUSER);
    const { status } = await createUser(superuser, DUNGEON_MASTER.identity);
    assert.equal(status, 200);
    dm = await login("users", DUNGEON_MASTER);
  });

  after(() => server?.stop());

  test("legt genau die fünf Kartentypen an", async () => {
    const { body } = await send("GET", TYPES, { token: dm });
    assert.deepEqual(body.items.map((type) => type.name).sort(), [
      "Fähigkeit",
      "Item",
      "Klasse",
      "Rasse",
      "Zustand",
    ]);
  });

  test("speichert Karten nur mit Namen, auch doppelt", async () => {
    const card = { name: "Schwert" };
    const first = await send("POST", CARDS, { token: dm, data: card });
    const second = await send("POST", CARDS, { token: dm, data: card });
    assert.equal(first.status, 200);
    assert.equal(second.status, 200);
    assert.notEqual(first.body.id, second.body.id);

    const nameless = await send("POST", CARDS, {
      token: dm,
      data: { description: "ohne Namen" },
    });
    assert.equal(nameless.status, 400);
    assert.ok(nameless.body.data.name);
  });

  test("speichert alle Felder einer gültigen Karte", async () => {
    const types = await send("GET", TYPES, { token: dm });
    const card = {
      name: "Drachenrüstung",
      description: "Schwer",
      card_type: types.body.items[0].id,
      tags: ["Rüstung"],
      sets_base_attributes: true,
      attributes: [
        { name: "Stärke", value: 5 },
        { name: "Fliegen", value: true },
        { name: "Resistenzen", value: ["Feuer", "Gift"] },
      ],
      attributes_modifiers: [{ name: "Tempo", op: "add", value: -2 }],
    };
    const { id } = await createCard(card);
    const { body } = await send("GET", CARDS, { token: dm, id });
    for (const [field, value] of Object.entries(card)) {
      assert.deepEqual(body[field], value, field);
    }
  });

  test("erlaubt leere JSON-Felder", async () => {
    for (const value of [null, "", []]) {
      await createCard({
        name: "Leer",
        attributes: value,
        attributes_modifiers: value,
      });
    }
  });

  test("lehnt fehlerhafte JSON-Felder beim Anlegen und Ändern ab", async () => {
    const invalid = [
      ["attributes", { name: "Stärke", value: 5 }],
      ["attributes", [{ value: 5 }]],
      ["attributes", [{ name: "Stärke" }]],
      ["attributes", [{ name: "Stärke", value: { a: 1 } }]],
      ["attributes_modifiers", "Text"],
      ["attributes_modifiers", [{ op: "add", value: 5 }]],
      ["attributes_modifiers", [{ name: "Stärke", op: "add" }]],
      ["attributes_modifiers", [{ name: "Stärke", op: "add", value: "5" }]],
      ["attributes_modifiers", [{ name: "Stärke", value: 5 }]],
      ["attributes_modifiers", [{ name: "Stärke", op: "mul", value: 5 }]],
    ];
    const { id } = await createCard({ name: "Unverändert" });

    // Die Admin-Oberfläche speichert über dieselbe API mit einem Superuser.
    for (const token of [dm, superuser]) {
      for (const [field, value] of invalid) {
        const data = { name: "Fehlerhaft", [field]: value };
        const created = await send("POST", CARDS, { token, data });
        const updated = await send("PATCH", CARDS, { token, id, data });
        for (const { status, body } of [created, updated]) {
          const info = `${JSON.stringify(data)} → ${JSON.stringify(body)}`;
          assert.equal(status, 400, info);
          assert.ok(body.message.startsWith(`„${field}“`), info);
          assert.ok(body.data[field].message.startsWith(`„${field}“`), info);
        }
      }
    }

    const { body } = await send("GET", CARDS, { token: dm, id });
    assert.equal(body.name, "Unverändert");
    const stored = await send("GET", CARDS, {
      token: dm,
      query: "?filter=(name='Fehlerhaft')",
    });
    assert.equal(stored.body.totalItems, 0);
  });

  test("lehnt Kartentypen ohne Namen oder mit vergebenem Namen ab", async () => {
    for (const data of [{}, { name: "" }, { name: "Item" }]) {
      const { status, body } = await send("POST", TYPES, { token: dm, data });
      assert.equal(status, 400);
      assert.ok(body.data.name);
    }
  });

  test("behält Karten, wenn ihr Kartentyp gelöscht wird", async () => {
    const type = await send("POST", TYPES, {
      token: dm,
      data: { name: "Kurzlebig" },
    });
    const { id } = await createCard({
      name: "Bleibt",
      card_type: type.body.id,
      attributes: [{ name: "Stärke", value: 5 }],
    });
    const deleted = await send("DELETE", TYPES, {
      token: dm,
      id: type.body.id,
    });
    assert.equal(deleted.status, 204);

    const { status, body } = await send("GET", CARDS, { token: dm, id });
    assert.equal(status, 200);
    assert.equal(body.card_type, "");
  });

  test("erlaubt dem Dungeonmaster das Ändern und Löschen", async () => {
    for (const collection of [CARDS, TYPES, PICTURES]) {
      const created = await send("POST", collection, {
        token: dm,
        data: createData(collection, "Vorher"),
      });
      const { id } = created.body;
      const updated = await send("PATCH", collection, {
        token: dm,
        id,
        data: { name: "Nachher" },
      });
      assert.equal(updated.body.name, "Nachher");
      const deleted = await send("DELETE", collection, { token: dm, id });
      assert.equal(deleted.status, 204);
      const missing = await send("GET", collection, { token: dm, id });
      assert.equal(missing.status, 404);
    }
  });

  test("sperrt Karten, Kartentypen und Bilder ohne Anmeldung", async () => {
    for (const collection of [CARDS, TYPES, PICTURES]) {
      const name = `Geschützt ${collection}`;
      const { body } = await send("POST", collection, {
        token: dm,
        data: createData(collection, name),
      });
      const { id } = body;
      const hacked = createData(collection, "Fremd");

      // Listen beantwortet PocketBase bei fehlenden Rechten mit 200 und ohne Einträge.
      const list = await send("GET", collection);
      assert.deepEqual(list.body.items, []);
      assert.equal((await send("GET", collection, { id })).status, 404);
      const create = await send("POST", collection, { data: hacked });
      assert.equal(create.status, 400);
      const update = await send("PATCH", collection, { id, data: hacked });
      assert.equal(update.status, 404);
      assert.equal((await send("DELETE", collection, { id })).status, 404);

      const names = await listNames(collection);
      assert.ok(names.includes(name));
      assert.ok(!names.includes("Fremd"));
    }
  });

  test("erlaubt nur Superusern das Anlegen von Konten", async () => {
    for (const token of [undefined, dm]) {
      const { status } = await createUser(token, "fremd@example.com");
      assert.equal(status, 403);
    }
    const { body } = await send("GET", "users", { token: superuser });
    assert.equal(body.totalItems, 1);
  });

  test("teilt ein Bild zwischen Karten und liefert es ohne Anmeldung", async () => {
    const picture = await createPicture("Geteilt");
    const references = Object.fromEntries(
      PICTURE_FIELDS.map((field) => [field, picture.id]),
    );
    const cards = [
      await createCard({ name: "Karte A", ...references }),
      await createCard({ name: "Karte B", ...references }),
    ];
    for (const { id } of cards) {
      const { expand } = await getCardWithPictures(id);
      for (const field of PICTURE_FIELDS) {
        assert.equal(expand[field].picture, picture.picture);
      }
    }
    assert.deepEqual(await downloadPicture(picture), PNG);

    const replaced = await send("PATCH", PICTURES, {
      token: dm,
      id: picture.id,
      data: pictureForm({ content: GIF }),
    });
    assert.equal(replaced.status, 200);
    for (const { id } of cards) {
      const { expand } = await getCardWithPictures(id);
      for (const field of PICTURE_FIELDS) {
        assert.deepEqual(await downloadPicture(expand[field]), GIF);
      }
    }
  });

  test("behält Karten, wenn ihr Bild gelöscht wird", async () => {
    const picture = await createPicture("Kurzlebig");
    const { id } = await createCard({
      name: "Ohne Bild",
      small_picture: picture.id,
      card_back_picture: picture.id,
    });
    const deleted = await send("DELETE", PICTURES, {
      token: dm,
      id: picture.id,
    });
    assert.equal(deleted.status, 204);

    const { status, body } = await send("GET", CARDS, { token: dm, id });
    assert.equal(status, 200);
    assert.equal(body.small_picture, "");
    assert.equal(body.card_back_picture, "");
  });

  test("lehnt ungültige Bilder und unbekannte Verweise ab", async () => {
    await createPicture("Vergeben");
    const invalid = [
      ["name", pictureForm({ content: PNG })],
      ["name", pictureForm({ name: "Vergeben", content: PNG })],
      ["picture", pictureForm({ name: "Ohne Datei" })],
      ["picture", pictureForm({ name: "Text", content: "kein Bild" })],
    ];
    for (const [field, data] of invalid) {
      const { status, body } = await send("POST", PICTURES, {
        token: dm,
        data,
      });
      assert.equal(status, 400);
      assert.ok(body.data[field], JSON.stringify(body));
    }

    for (const field of PICTURE_FIELDS) {
      const { status, body } = await send("POST", CARDS, {
        token: dm,
        data: { name: "Falscher Verweis", [field]: "gibtesnicht1234" },
      });
      assert.equal(status, 400);
      assert.ok(body.data[field]);
    }
  });

  async function createPicture(name) {
    const { status, body } = await send("POST", PICTURES, {
      token: dm,
      data: pictureForm({ name, content: PNG }),
    });
    assert.equal(status, 200, JSON.stringify(body));
    return body;
  }

  async function getCardWithPictures(id) {
    const { body } = await send("GET", CARDS, {
      token: dm,
      id,
      query: `?expand=${PICTURE_FIELDS.join(",")}`,
    });
    return body;
  }

  async function downloadPicture({ id, picture }) {
    const response = await fetch(
      `${server.url}/api/files/${PICTURES}/${id}/${picture}`,
    );
    assert.equal(response.status, 200);
    return Buffer.from(await response.arrayBuffer());
  }

  async function createCard(data) {
    const { status, body } = await send("POST", CARDS, { token: dm, data });
    assert.equal(status, 200, JSON.stringify(body));
    return body;
  }

  function createUser(token, email) {
    const { password } = DUNGEON_MASTER;
    return send("POST", "users", {
      token,
      data: { email, password, passwordConfirm: password },
    });
  }

  async function listNames(collection) {
    const { body } = await send("GET", collection, {
      token: superuser,
      query: "?perPage=500",
    });
    return body.items.map((item) => item.name);
  }

  async function login(collection, credentials) {
    const response = await fetch(
      `${server.url}/api/collections/${collection}/auth-with-password`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      },
    );
    const { token } = await response.json();
    assert.ok(token, `Anmeldung an ${collection} fehlgeschlagen`);
    return token;
  }

  async function send(
    method,
    collection,
    { token, id, data, query = "" } = {},
  ) {
    const path = id ? `records/${id}${query}` : `records${query}`;
    const headers = token ? { Authorization: token } : {};
    const isForm = data instanceof FormData;
    if (data && !isForm) headers["Content-Type"] = "application/json";
    const response = await fetch(
      `${server.url}/api/collections/${collection}/${path}`,
      { method, headers, body: isForm ? data : data && JSON.stringify(data) },
    );
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  }
});

// Bilder brauchen beim Anlegen zusätzlich eine Datei.
function createData(collection, name) {
  return collection === PICTURES
    ? pictureForm({ name, content: PNG })
    : { name };
}

function pictureForm({ name, content }) {
  const form = new FormData();
  if (name) form.set("name", name);
  if (content) form.set("picture", new Blob([content]), "bild.png");
  return form;
}
