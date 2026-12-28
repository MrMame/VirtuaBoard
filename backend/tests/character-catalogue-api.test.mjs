// ========================================================================================
//  Beschreibung:
//
//  - Prüft Migrationen, Zugriffsregeln und Routen von character_catalogue,
//    character_pictures und character_cards sowie die Leserechte der Spieler an Karten über
//    die API eines echten PocketBase mit Wegwerf-Datenbank.
//    Aufruf: npm run test:backend
//========================================================================================

import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import {
  downloadPicture,
  GIF,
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

const CHARACTERS = "character_catalogue";
const PORTRAITS = "character_pictures";
const ASSIGNMENTS = "character_cards";
const CARDS = "card_catalogue";
const TYPES = "card_types";
const PICTURES = "card_pictures";
const PICTURE_FIELDS = [
  "small_picture",
  "card_front_picture",
  "card_back_picture",
];
const VISIBLE = { is_visible: true, is_template: false };
const HIDDEN_STATES = [
  { is_visible: false, is_template: false },
  { is_visible: true, is_template: true },
  { is_visible: false, is_template: true },
];
const UNKNOWN_ID = "gibtesnicht1234";

const skip = isPocketBaseInstalled()
  ? false
  : "PocketBase fehlt, zuerst npm run setup:pb ausführen";

describe("Charaktere über die API", { skip }, () => {
  let server;
  let superuser;
  let dm;
  let equipment_area;
  let pictureCount = 0;

  before(async () => {
    server = await startTestServer();
    ({ superuser, dm } = await loginTestAccounts(server.url));
    const { body } = await send("GET", "card_equipment_areas", {
      query: "?filter=(name='Eigenschaften')",
    });
    equipment_area = body.items[0].id;
  });

  after(() => server?.stop());

  test("speichert alle Felder, neue Charaktere sind verborgen", async () => {
    const portrait = await createPicture(PORTRAITS);
    const data = {
      name: "Thorin",
      picture: portrait.id,
      description: "Ein Zwerg",
      tags: ["Held"],
    };
    const { id } = await create(CHARACTERS, data);
    const { body } = await send("GET", CHARACTERS, { token: dm, id });
    for (const [field, value] of Object.entries(data)) {
      assert.deepEqual(body[field], value, field);
    }
    assert.equal(body.is_visible, false);
    assert.equal(body.is_template, false);
  });

  test("verlangt einen Namen, der doppelt vorkommen darf", async () => {
    const first = await create(CHARACTERS, { name: "Goblin" });
    const second = await create(CHARACTERS, { name: "Goblin" });
    assert.notEqual(first.id, second.id);
    const { status, body } = await send("POST", CHARACTERS, {
      token: dm,
      data: { description: "ohne Namen" },
    });
    assert.equal(status, 400);
    assert.ok(body.data.name);
  });

  test("teilt ein Porträt zwischen Charakteren", async () => {
    const portrait = await createPicture(PORTRAITS);
    const data = { name: "Zwilling", picture: portrait.id };
    const twins = [
      await create(CHARACTERS, data),
      await create(CHARACTERS, data),
    ];
    assert.deepEqual(
      await downloadPicture(server.url, PORTRAITS, portrait),
      PNG,
    );

    const replaced = await send("PATCH", PORTRAITS, {
      token: dm,
      id: portrait.id,
      data: pictureForm({ content: GIF }),
    });
    assert.equal(replaced.status, 200);
    for (const { id } of twins) {
      const { body } = await send("GET", CHARACTERS, {
        token: dm,
        id,
        query: "?expand=picture",
      });
      const file = await downloadPicture(
        server.url,
        PORTRAITS,
        body.expand.picture,
      );
      assert.deepEqual(file, GIF);
    }
  });

  test("behält Charaktere, wenn ihr Porträt gelöscht wird", async () => {
    const portrait = await createPicture(PORTRAITS);
    const { id } = await create(CHARACTERS, {
      name: "Gesichtslos",
      picture: portrait.id,
    });
    await remove(PORTRAITS, portrait.id);
    const { status, body } = await send("GET", CHARACTERS, { token: dm, id });
    assert.equal(status, 200);
    assert.equal(body.picture, "");
  });

  test("lehnt ungültige Porträts und unbekannte Verweise ab", async () => {
    const { name } = await createPicture(PORTRAITS);
    const invalid = [
      ["name", pictureForm({ content: PNG })],
      ["name", pictureForm({ name, content: PNG })],
      ["picture", pictureForm({ name: "Ohne Datei" })],
      ["picture", pictureForm({ name: "Text", content: "kein Bild" })],
    ];
    for (const [field, data] of invalid) {
      const { status, body } = await send("POST", PORTRAITS, {
        token: dm,
        data,
      });
      assert.equal(status, 400);
      assert.ok(body.data[field], JSON.stringify(body));
    }
    const { status, body } = await send("POST", CHARACTERS, {
      token: dm,
      data: { name: "Falscher Verweis", picture: UNKNOWN_ID },
    });
    assert.equal(status, 400);
    assert.ok(body.data.picture);
  });

  test("lehnt doppelte und ungültige Zuordnungen ab", async () => {
    const pair = await createPair();
    await create(ASSIGNMENTS, { ...pair, quantity: 1 });
    const other = await createPair();
    const invalid = [
      { ...pair, quantity: 1 },
      { ...other, quantity: 0 },
      { ...other, quantity: -1 },
      { ...other, quantity: 1.5 },
      { ...other },
      { card: other.card, equipment_area, quantity: 1 },
      { character: other.character, equipment_area, quantity: 1 },
      { ...other, card: UNKNOWN_ID, quantity: 1 },
    ];
    for (const data of invalid) {
      const { status } = await send("POST", ASSIGNMENTS, { token: dm, data });
      assert.equal(status, 400, JSON.stringify(data));
    }
    assert.equal((await listAssignments(pair.character)).length, 1);
    assert.equal((await listAssignments(other.character)).length, 0);
  });

  test("erhöht beim erneuten Anlegen die Anzahl, created bleibt", async () => {
    const pair = await createPair();
    const first = await attach(pair);
    assert.equal(first.status, 200);
    assert.equal(first.body.quantity, 1);
    assert.ok(first.body.created);

    const second = await attach(pair);
    assert.equal(second.status, 200);
    const stored = await listAssignments(pair.character);
    assert.equal(stored.length, 1);
    assert.equal(stored[0].id, first.body.id);
    assert.equal(stored[0].quantity, 2);
    assert.equal(stored[0].created, first.body.created);

    assert.equal((await attach({ ...pair, quantity: 5 })).body.quantity, 7);
    assert.equal((await attach(pair, superuser)).body.quantity, 8);
  });

  test("zählt gleichzeitiges An- und Ablegen richtig", async () => {
    const pair = await createPair();
    const attached = await Promise.all(
      Array.from({ length: 10 }, () => attach(pair)),
    );
    assert.ok(attached.every(({ status }) => status === 200));
    const detached = await Promise.all(
      Array.from({ length: 4 }, () => detach(pair)),
    );
    assert.ok(detached.every(({ status }) => status === 200));
    const stored = await listAssignments(pair.character);
    assert.deepEqual(
      stored.map(({ quantity }) => quantity),
      [6],
    );
  });

  test("löscht die Zuordnung beim Ablegen des letzten Exemplars", async () => {
    const pair = await createPair();
    await attach({ ...pair, quantity: 3 });
    const reduced = await detach({ ...pair, quantity: 2 });
    assert.equal(reduced.status, 200);
    assert.equal(reduced.body.quantity, 1);
    assert.equal((await detach(pair)).status, 204);
    assert.deepEqual(await listAssignments(pair.character), []);
    assert.equal((await detach(pair)).status, 404);

    await attach({ ...pair, quantity: 2 });
    assert.equal((await detach({ ...pair, quantity: 5 })).status, 204);
    assert.deepEqual(await listAssignments(pair.character), []);
  });

  test("lehnt ungültige Angaben beim An- und Ablegen ab", async () => {
    const pair = await createPair();
    await attach(pair);
    const invalid = [
      ...[0, -1, 1.5, "2", null].map((quantity) => ({ ...pair, quantity })),
      { card: pair.card, equipment_area },
      { character: pair.character, equipment_area },
      { ...pair, card: [pair.card] },
    ];
    for (const data of invalid) {
      for (const change of [attach, detach]) {
        const { status } = await change(data);
        assert.equal(status, 400, `${change.name} ${JSON.stringify(data)}`);
      }
    }
    const unknown = { ...pair, card: UNKNOWN_ID };
    assert.equal((await attach(unknown)).status, 400);
    assert.equal((await detach(unknown)).status, 404);
    const [stored] = await listAssignments(pair.character);
    assert.equal(stored.quantity, 1);
  });

  test("löscht mit einem Charakter nur seine Zuordnungen", async () => {
    const pair = await createPair();
    const other = await create(CHARACTERS, { name: "Bleibt" });
    await attach(pair);
    await attach({ character: other.id, card: pair.card, equipment_area });
    await remove(CHARACTERS, pair.character);
    assert.deepEqual(await listAssignments(pair.character), []);
    assert.equal((await listAssignments(other.id)).length, 1);
    assert.equal(await viewStatus(CARDS, pair.card, dm), 200);
  });

  test("entfernt eine gelöschte Karte von allen Charakteren", async () => {
    const pair = await createPair();
    const other = await create(CHARACTERS, { name: "Zweiter" });
    const kept = await create(CARDS, { name: "Bleibt" });
    await attach(pair);
    await attach({ character: pair.character, card: kept.id, equipment_area });
    await attach({ character: other.id, card: pair.card, equipment_area });
    await remove(CARDS, pair.card);
    const remaining = await listAssignments(pair.character);
    assert.deepEqual(
      remaining.map(({ card }) => card),
      [kept.id],
    );
    assert.deepEqual(await listAssignments(other.id), []);
    for (const id of [pair.character, other.id]) {
      assert.equal(await viewStatus(CHARACTERS, id, dm), 200);
    }
  });

  test("zeigt Spielern nur freigegebene Charaktere ohne Vorlagen", async () => {
    const visible = await createScene([VISIBLE]);
    await assertReadable(visible, true);
    for (const state of HIDDEN_STATES) {
      await assertReadable(await createScene([state]), false);
    }
  });

  test("prüft Freigabe und Vorlage am selben Charakter", async () => {
    // Karte und Porträt liegen an einer freigegebenen Vorlage und an einem verborgenen Charakter.
    const mixed = await createScene([HIDDEN_STATES[1], HIDDEN_STATES[0]]);
    await assertReadable(mixed, false);

    // Ein sichtbarer Charakter genügt, die verborgenen bleiben gesperrt.
    const { character } = await addCharacter(mixed, VISIBLE);
    assert.equal(await viewStatus(CHARACTERS, character), 200);
    assert.equal(await viewStatus(CARDS, mixed.card), 200);
    assert.equal(await viewStatus(PORTRAITS, mixed.portrait), 200);
    for (const { character: id, assignment } of mixed.characters) {
      assert.equal(await viewStatus(CHARACTERS, id), 404);
      assert.equal(await viewStatus(ASSIGNMENTS, assignment), 404);
    }
  });

  test("sperrt alles wieder, wenn die Freigabe zurückgenommen wird", async () => {
    const scene = await createScene([VISIBLE]);
    await assertReadable(scene, true);
    const { status } = await send("PATCH", CHARACTERS, {
      token: dm,
      id: scene.characters[0].character,
      data: { is_visible: false },
    });
    assert.equal(status, 200);
    await assertReadable(scene, false);
  });

  test("liefert Spielern Karte, Kartentyp und Bilder per expand", async () => {
    const scene = await createScene([VISIBLE]);
    const { status, body } = await send("GET", ASSIGNMENTS, {
      id: scene.characters[0].assignment,
      query: `?expand=${["card.card_type", ...PICTURE_FIELDS.map((field) => `card.${field}`)].join(",")}`,
    });
    assert.equal(status, 200);
    const { card } = body.expand;
    assert.equal(card.id, scene.card);
    assert.equal(card.expand.card_type.id, scene.type);
    PICTURE_FIELDS.forEach((field, index) => {
      assert.equal(card.expand[field].id, scene.pictures[index]);
    });
    assert.equal(await viewStatus(TYPES, scene.type), 200);
  });

  test("sperrt das Schreiben ohne Anmeldung", async () => {
    const scene = await createScene([VISIBLE]);
    const { character, assignment } = scene.characters[0];
    const free = await createPair();
    const targets = [
      [CHARACTERS, character, { name: "Fremd" }],
      [PORTRAITS, scene.portrait, pictureForm({ name: "Fremd", content: PNG })],
      [ASSIGNMENTS, assignment, { ...free, quantity: 9 }],
      [CARDS, scene.card, { name: "Fremd" }],
      [TYPES, scene.type, { name: "Fremd" }],
      [
        PICTURES,
        scene.pictures[0],
        pictureForm({ name: "Fremd", content: PNG }),
      ],
    ];
    for (const [collection, id, data] of targets) {
      const before = await send("GET", collection, { token: dm, id });
      const created = await send("POST", collection, { data });
      assert.equal(created.status, 400, collection);
      const updated = await send("PATCH", collection, { id, data });
      assert.equal(updated.status, 404, collection);
      const deleted = await send("DELETE", collection, { id });
      assert.equal(deleted.status, 404, collection);
      const after = await send("GET", collection, { token: dm, id });
      assert.deepEqual(after.body, before.body);
    }
    const pair = { character, card: scene.card, equipment_area };
    assert.equal((await attach(pair, null)).status, 401);
    assert.equal((await detach(pair, null)).status, 401);
    assert.equal((await listAssignments(character))[0].quantity, 1);
    assert.deepEqual(await listAssignments(free.character), []);
  });

  test("erlaubt dem Dungeonmaster Lesen, Ändern und Löschen", async () => {
    const scene = await createScene([HIDDEN_STATES[2]]);
    const { character, assignment } = scene.characters[0];
    const targets = [
      [ASSIGNMENTS, assignment, "quantity", 4],
      [CHARACTERS, character, "name", "Geändert"],
      [PORTRAITS, scene.portrait, "name", "Geändert"],
    ];
    for (const [collection, id, field, value] of targets) {
      assert.ok((await listIds(collection, dm)).includes(id));
      const { body } = await send("PATCH", collection, {
        token: dm,
        id,
        data: { [field]: value },
      });
      assert.equal(body[field], value);
      await remove(collection, id);
      assert.equal(await viewStatus(collection, id, dm), 404);
    }
  });

  // Karte mit Typ und drei Bildern, angelegt an je einen Charakter pro Zustand.
  async function createScene(states) {
    pictureCount++;
    const type = await create(TYPES, { name: `Typ ${pictureCount}` });
    const pictures = [];
    for (let index = 0; index < PICTURE_FIELDS.length; index++) {
      pictures.push((await createPicture(PICTURES)).id);
    }
    const card = await create(CARDS, {
      name: "Karte",
      card_type: type.id,
      ...Object.fromEntries(
        PICTURE_FIELDS.map((field, index) => [field, pictures[index]]),
      ),
    });
    const portrait = await createPicture(PORTRAITS);
    const scene = {
      type: type.id,
      card: card.id,
      portrait: portrait.id,
      pictures,
      characters: [],
    };
    for (const state of states) {
      scene.characters.push(await addCharacter(scene, state));
    }
    return scene;
  }

  async function addCharacter({ card, portrait }, state) {
    const { id } = await create(CHARACTERS, {
      name: "Figur",
      picture: portrait,
      ...state,
    });
    const { status, body } = await attach({
      character: id,
      card,
      equipment_area,
    });
    assert.equal(status, 200);
    return { character: id, assignment: body.id };
  }

  async function assertReadable(scene, expected) {
    const targets = [
      [CARDS, scene.card],
      [PORTRAITS, scene.portrait],
      ...scene.pictures.map((id) => [PICTURES, id]),
      ...scene.characters.flatMap(({ character, assignment }) => [
        [CHARACTERS, character],
        [ASSIGNMENTS, assignment],
      ]),
    ];
    for (const [collection, id] of targets) {
      const status = await viewStatus(collection, id);
      assert.equal(status, expected ? 200 : 404, collection);
      const ids = await listIds(collection);
      assert.equal(ids.includes(id), expected, collection);
    }
  }

  async function createPair() {
    const character = await create(CHARACTERS, { name: "Figur" });
    const card = await create(CARDS, { name: "Wunde" });
    return { character: character.id, card: card.id, equipment_area };
  }

  function createPicture(collection) {
    pictureCount++;
    return create(
      collection,
      pictureForm({ name: `Bild ${pictureCount}`, content: PNG }),
    );
  }

  async function create(collection, data) {
    const { status, body } = await send("POST", collection, {
      token: dm,
      data,
    });
    assert.equal(status, 200, JSON.stringify(body));
    return body;
  }

  async function remove(collection, id) {
    const { status } = await send("DELETE", collection, { token: dm, id });
    assert.equal(status, 204);
  }

  async function viewStatus(collection, id, token) {
    return (await send("GET", collection, { token, id })).status;
  }

  async function listIds(collection, token) {
    const { body } = await send("GET", collection, {
      token,
      query: "?perPage=500",
    });
    return body.items.map(({ id }) => id);
  }

  async function listAssignments(character) {
    const { body } = await send("GET", ASSIGNMENTS, {
      token: dm,
      query: `?filter=(character='${character}')`,
    });
    return body.items;
  }

  function attach(data, token = dm) {
    return request(server.url, "POST", "/api/character-cards/attach", {
      token,
      data,
    });
  }

  function detach(data, token = dm) {
    return request(server.url, "POST", "/api/character-cards/detach", {
      token,
      data,
    });
  }

  function send(method, collection, options) {
    return sendRecord(server.url, method, collection, options);
  }
});
