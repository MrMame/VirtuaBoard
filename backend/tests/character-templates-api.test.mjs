// ========================================================================================
//  Beschreibung:
//
//  - Prüft das Erstellen von Charakteren aus Vorlagen über die API eines echten PocketBase mit
//    Wegwerf-Datenbank. Aufruf: npm run test:backend
//========================================================================================

import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import {
  downloadPicture,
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

const AREAS = "card_equipment_areas";
const ASSIGNMENTS = "character_cards";
const CARDS = "card_catalogue";
const CHARACTERS = "character_catalogue";
const PORTRAITS = "character_pictures";
const UNKNOWN_ID = "gibtesnicht1234";

const skip = isPocketBaseInstalled()
  ? false
  : "PocketBase fehlt, zuerst npm run setup:pb ausführen";

describe("Charaktere aus Vorlagen über die API", { skip }, () => {
  let server;
  let superuser;
  let dm;
  // Startbereiche: Name -> ID
  let areas;

  before(async () => {
    server = await startTestServer();
    ({ superuser, dm } = await loginTestAccounts(server.url));
    areas = Object.fromEntries(
      (await list(AREAS)).map(({ id, name }) => [name, id]),
    );
  });

  after(() => server?.stop());

  test("kopiert Porträt, Beschreibung und Schlagwörter, Kopie ist verborgen", async () => {
    const portrait = await create(
      PORTRAITS,
      pictureForm({ name: "Kopiervorlage", content: PNG }),
    );
    const data = {
      picture: portrait.id,
      description: "Klein und grün",
      tags: ["Monster", "Höhle"],
    };
    const template = await createTemplate("Voll", {
      ...data,
      is_visible: true,
    });
    const id = await copyOk({ template });
    assert.notEqual(id, template);
    const copy = await view(CHARACTERS, id);
    for (const [field, value] of Object.entries(data)) {
      assert.deepEqual(copy[field], value, field);
    }
    assert.equal(copy.is_visible, false);
    assert.equal(copy.is_template, false);
    assert.equal((await view(CHARACTERS, template)).is_visible, true);
  });

  test("kopiert Karten mit Bereich, Anzahl und Reihenfolge", async () => {
    const template = await createTemplate("Träger");
    const [first, second] = [await createCard(), await createCard()];
    // Reihenfolge weicht von Bereichen und Karten ab.
    await attach(template, second, "Rucksack", 3);
    await attach(template, first, "Linke Hand");
    await attach(template, second, "Rechte Hand");
    await attach(template, first, "Gürtel", 4);
    for (let count = 0; count < 10; count++) {
      await attach(template, await createCard(), "Eigenschaften", count + 1);
    }
    const expected = await contents(template);
    assert.equal(expected.length, 14);

    const id = await copyOk({ template });
    assert.deepEqual(await contents(id), expected);
    const created = (await listAssignments(id)).map((entry) =>
      Date.parse(entry.created),
    );
    // Genau 1 ms Abstand belegt, dass PocketBase die gesetzten Zeitpunkte übernimmt.
    assert.deepEqual(
      created,
      created.map((_, index) => created[0] + index),
    );
    assert.ok(created.at(-1) <= Date.now());

    // Eine später angelegte Karte kommt nach allen kopierten.
    const late = await createCard();
    await attach(id, late, "Eigenschaften");
    assert.equal((await listAssignments(id)).at(-1).card, late);
  });

  test("übernimmt einen Namen, auch wenn er vergeben ist", async () => {
    const template = await createTemplate("Räuber");
    for (let count = 0; count < 2; count++) {
      const id = await copyOk({ template, name: "Hauptmann" });
      assert.equal((await view(CHARACTERS, id)).name, "Hauptmann");
    }
  });

  test("nummeriert Kopien ohne Namen und füllt keine Lücken", async () => {
    const template = await createTemplate("Goblin");
    const ids = [];
    for (const [index, name] of [undefined, "", "  "].entries()) {
      const id = await copyOk({ template, name });
      assert.equal((await view(CHARACTERS, id)).name, `Goblin ${index + 1}`);
      ids.push(id);
    }
    await remove(CHARACTERS, ids[1]);
    const id = await copyOk({ template });
    assert.equal((await view(CHARACTERS, id)).name, "Goblin 4");
  });

  test("vergibt bei gleichzeitigen Aufrufen keine Nummer doppelt", async () => {
    const template = await createTemplate("Ratte");
    const ids = await Promise.all(
      Array.from({ length: 10 }, () => copyOk({ template })),
    );
    const names = await Promise.all(
      ids.map(async (id) => (await view(CHARACTERS, id)).name),
    );
    assert.deepEqual(
      names.sort(),
      Array.from({ length: 10 }, (_, index) => `Ratte ${index + 1}`).sort(),
    );
  });

  test("teilt Karten mit der Vorlage, aber nicht die Zuordnungen", async () => {
    const template = await createTemplate("Wolf");
    const card = await createCard();
    await attach(template, card, "Kopf");
    const id = await copyOk({ template });
    const before = await contents(id);

    await patch(CARDS, card, { name: "Geändert" });
    const { items } = await sendOk("GET", ASSIGNMENTS, {
      query: `?filter=(character='${id}')&expand=card`,
    });
    assert.equal(items[0].expand.card.name, "Geändert");

    await attach(template, await createCard(), "Gürtel");
    const { status } = await callRoute("character-cards/detach", {
      character: template,
      card,
      equipment_area: areas.Kopf,
    });
    assert.equal(status, 204);
    assert.deepEqual(await contents(id), before);
  });

  test("behält Kopie, Karten und Porträt, wenn die Vorlage gelöscht wird", async () => {
    const portrait = await create(
      PORTRAITS,
      pictureForm({ name: "Bleibt", content: PNG }),
    );
    const template = await createTemplate("Bär", { picture: portrait.id });
    await attach(template, await createCard(), "Kopf");
    const id = await copyOk({ template });
    const before = [await view(CHARACTERS, id), await contents(id)];
    await remove(CHARACTERS, template);
    assert.deepEqual([await view(CHARACTERS, id), await contents(id)], before);
    assert.equal(before[0].picture, portrait.id);
    assert.equal(before[1].length, 1);
    assert.deepEqual(
      await downloadPicture(server.url, PORTRAITS, portrait),
      PNG,
    );
  });

  test("lehnt Vorlagen ab, die gegen Slotzahl oder Kartentyp verstoßen", async () => {
    const type = await create("card_types", { name: "Nur hier" });
    const changes = [
      ["Zu klein", { slots: 1 }, /„Zu klein“ ist nicht genug Platz/],
      [
        "Falscher Typ",
        { allowed_card_type: type.id },
        /„Falscher Typ“ nimmt diesen Kartentyp nicht an/,
      ],
    ];
    for (const [name, change, message] of changes) {
      const area = await create(AREAS, { name, slots: 2 });
      areas[name] = area.id;
      const template = await createTemplate(name);
      // Diese Karte ist erlaubt und wird vor der fehlerhaften kopiert.
      await attach(template, await createCard(), "Kopf");
      await attach(template, await createCard(), name, 2);
      await patch(AREAS, area.id, change);

      const before = await countAll();
      const { status, body } = await copy({ template });
      assert.equal(status, 400);
      assert.match(body.message, message);
      assert.deepEqual(await countAll(), before);
    }
  });

  test("lehnt ungültige Angaben ab", async () => {
    const template = await createTemplate("Fehler");
    const { id: normal } = await create(CHARACTERS, { name: "Normal" });
    const before = await countAll();
    const invalid = [
      [400, {}],
      [400, { template: "" }],
      [400, { template: 5 }],
      [400, { template: [template] }],
      [400, { template, name: 5 }],
      [400, { template, name: null }],
      [400, { template: normal }],
      [404, { template: UNKNOWN_ID }],
    ];
    for (const [expected, data] of invalid) {
      const { status } = await copy(data);
      assert.equal(status, expected, JSON.stringify(data));
    }
    assert.deepEqual(await countAll(), before);
  });

  test("verlangt eine Anmeldung, Superuser dürfen auch", async () => {
    const template = await createTemplate("Geschützt");
    const before = await countAll();
    assert.equal((await copy({ template }, null)).status, 401);
    assert.deepEqual(await countAll(), before);
    assert.equal((await copy({ template }, superuser)).status, 200);
  });

  async function createTemplate(name, data = {}) {
    const { id } = await create(CHARACTERS, {
      name,
      is_template: true,
      ...data,
    });
    return id;
  }

  async function createCard() {
    return (await create(CARDS, { name: "Karte" })).id;
  }

  async function attach(character, card, areaName, quantity = 1) {
    const { status, body } = await callRoute("character-cards/attach", {
      character,
      card,
      equipment_area: areas[areaName],
      quantity,
    });
    assert.equal(status, 200, JSON.stringify(body));
  }

  async function copyOk(data) {
    const { status, body } = await copy(data);
    assert.equal(status, 200, JSON.stringify(body));
    assert.deepEqual(Object.keys(body), ["id"]);
    return body.id;
  }

  function copy(data, token = dm) {
    return callRoute("characters/create-from-template", data, token);
  }

  // Zuordnungen in der Reihenfolge ihrer Wirkung.
  function listAssignments(character) {
    return list(
      ASSIGNMENTS,
      `?perPage=500&sort=created,id&filter=(character='${character}')`,
    );
  }

  async function contents(character) {
    return (await listAssignments(character)).map(
      ({ card, equipment_area, quantity }) => ({
        card,
        equipment_area,
        quantity,
      }),
    );
  }

  async function countAll() {
    const counts = [];
    for (const collection of [CHARACTERS, ASSIGNMENTS]) {
      counts.push((await sendOk("GET", collection)).totalItems);
    }
    return counts;
  }

  async function list(collection, query = "?perPage=500") {
    return (await sendOk("GET", collection, { query })).items;
  }

  function view(collection, id) {
    return sendOk("GET", collection, { id });
  }

  function create(collection, data) {
    return sendOk("POST", collection, { data });
  }

  function patch(collection, id, data) {
    return sendOk("PATCH", collection, { id, data });
  }

  async function remove(collection, id) {
    const { status } = await sendRecord(server.url, "DELETE", collection, {
      token: dm,
      id,
    });
    assert.equal(status, 204);
  }

  async function sendOk(method, collection, options) {
    const { status, body } = await sendRecord(server.url, method, collection, {
      token: dm,
      ...options,
    });
    assert.equal(status, 200, JSON.stringify(body));
    return body;
  }

  function callRoute(path, data, token = dm) {
    return request(server.url, "POST", `/api/${path}`, { token, data });
  }
});
