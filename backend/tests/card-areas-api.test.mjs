// ========================================================================================
//  Beschreibung:
//
//  - Prüft card_equipment_areas, das Anlegen, Ablegen und Verschieben von Karten zwischen Bereichen und
//    die Prüfung beim Speichern über die API eines echten PocketBase mit Wegwerf-Datenbank.
//    Aufruf: npm run test:backend
//========================================================================================

import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { loginTestAccounts, request, sendRecord } from "./api-test-client.mjs";
import {
  isPocketBaseInstalled,
  startTestServer,
} from "./pocketbase-test-server.mjs";

const AREAS = "card_equipment_areas";
const ASSIGNMENTS = "character_cards";
const CARDS = "card_catalogue";
const UNKNOWN_ID = "gibtesnicht1234";

const skip = isPocketBaseInstalled()
  ? false
  : "PocketBase fehlt, zuerst npm run setup:pb ausführen";

describe("Kartenbereiche über die API", { skip }, () => {
  let server;
  let superuser;
  let dm;
  let types;
  // Startbereiche: Name -> ID
  let areas;

  before(async () => {
    server = await startTestServer();
    ({ superuser, dm } = await loginTestAccounts(server.url));
    types = toIds(await list("card_types"));
    areas = toIds(await list(AREAS));
  });

  after(() => server?.stop());

  test("enthält die neun Startbereiche und den Kartentyp Gold", async () => {
    assert.ok(types.Gold);
    const stored = await list(AREAS, "?sort=sort_order");
    assert.deepEqual(
      stored.map((area) => [
        area.name,
        area.slots,
        area.cards_take_effect,
        area.allowed_card_type,
      ]),
      [
        ["Eigenschaften", 0, true, ""],
        ["Kopf", 1, true, ""],
        ["Rechte Hand", 1, true, ""],
        ["Linke Hand", 1, true, ""],
        ["Kleidung", 1, true, ""],
        ["Schuhe", 1, true, ""],
        ["Gürtel", 10, true, ""],
        ["Geldbeutel", 0, true, types.Gold],
        ["Rucksack", 0, false, ""],
      ],
    );
  });

  test("lässt alle lesen, aber nur den Dungeonmaster schreiben", async () => {
    const id = areas.Kopf;
    const data = { name: "Fremd", slots: 5 };
    assert.equal((await send("GET", AREAS, { token: null, id })).status, 200);
    assert.equal((await list(AREAS, "", null)).length, 9);
    const before = await send("GET", AREAS, { id });
    for (const [method, options, expected] of [
      ["POST", { data }, 400],
      ["PATCH", { id, data }, 404],
      ["DELETE", { id }, 404],
    ]) {
      const { status } = await send(method, AREAS, { ...options, token: null });
      assert.equal(status, expected, method);
    }
    assert.deepEqual(await send("GET", AREAS, { id }), before);

    const own = await createArea(2);
    await setSlots(own, 3);
    assert.equal((await send("DELETE", AREAS, { id: own })).status, 204);
  });

  test("lehnt ungültige Bereiche ab", async () => {
    const invalid = [
      ["name", { slots: 1 }],
      ["name", { name: "Kopf", slots: 1 }],
      ["slots", { name: "Negativ", slots: -1 }],
      ["slots", { name: "Bruch", slots: 1.5 }],
      ["allowed_card_type", { name: "Typ", allowed_card_type: UNKNOWN_ID }],
    ];
    for (const [field, data] of invalid) {
      const { status, body } = await send("POST", AREAS, { data });
      assert.equal(status, 400);
      assert.ok(body.data[field], JSON.stringify(body));
    }
  });

  test("legt dieselbe Karte in beide Hände und den Rucksack", async () => {
    const pair = await createPair();
    const names = ["Rechte Hand", "Linke Hand", "Rucksack"];
    for (const name of names) {
      await attachOk({ ...pair, equipment_area: areas[name] });
    }
    assert.deepEqual(await contents(pair.character), {
      "Rechte Hand": { [pair.card]: 1 },
      "Linke Hand": { [pair.card]: 1 },
      Rucksack: { [pair.card]: 1 },
    });
  });

  test("zählt jedes Exemplar am Gürtel und lehnt das elfte ab", async () => {
    const belt = { ...(await createPair()), equipment_area: areas.Gürtel };
    const other = { ...belt, card: await createCard() };
    await attachOk({ ...belt, quantity: 3 });
    const tooMany = await attach({ ...other, quantity: 8 });
    assertRejected(tooMany, /„Gürtel“.*7 von 10 Slots frei, 8 benötigt/);
    await attachOk({ ...other, quantity: 7 });
    for (const data of [belt, other]) {
      assertRejected(await attach(data), /„Gürtel“.*0 von 10 Slots frei/);
    }
    // Die Slots gelten je Charakter.
    await attachOk({ ...(await createPair()), equipment_area: areas.Gürtel });
    assert.deepEqual(await contents(belt.character), {
      Gürtel: { [belt.card]: 3, [other.card]: 7 },
    });
  });

  test("lehnt neue Karten in einer belegten Hand ab", async () => {
    const pair = await createPair();
    const hand = { ...pair, equipment_area: areas["Rechte Hand"] };
    assertRejected(await attach({ ...hand, quantity: 2 }), /1 von 1 Slots/);
    assert.deepEqual(await contents(pair.character), {});

    await attachOk(hand);
    const card = await createCard();
    for (const data of [
      hand,
      { ...hand, card },
      { ...hand, card, quantity: 2 },
    ]) {
      assertRejected(await attach(data), /„Rechte Hand“.*0 von 1 Slots frei/);
    }
    assert.deepEqual(await contents(pair.character), {
      "Rechte Hand": { [pair.card]: 1 },
    });
  });

  test("überschreitet die Slotzahl bei gleichzeitigen Aufrufen nicht", async () => {
    const belt = { ...(await createPair()), equipment_area: areas.Gürtel };
    const results = await Promise.all(
      Array.from({ length: 15 }, () => attach(belt)),
    );
    const accepted = results.filter(({ status }) => status === 200);
    assert.equal(accepted.length, 10);
    assert.deepEqual(await contents(belt.character), {
      Gürtel: { [belt.card]: 10 },
    });
  });

  test("nimmt im Geldbeutel nur Gold an", async () => {
    const { character, card } = await createPair();
    const gold = await createCard(types.Gold);
    const item = await createCard(types.Item);
    const purse = { character, equipment_area: areas.Geldbeutel };
    for (const other of [card, item]) {
      const rejected = await attach({ ...purse, card: other });
      assertRejected(rejected, /„Geldbeutel“ nimmt diesen Kartentyp nicht an/);
    }
    await attachOk({ ...purse, card: gold, quantity: 50 });
    await attachOk({ character, card: gold, equipment_area: areas.Rucksack });

    await attachOk({ character, card: item, equipment_area: areas.Rucksack });
    const moved = await move({
      character,
      card: item,
      from_area: areas.Rucksack,
      to_area: areas.Geldbeutel,
    });
    assertRejected(moved, /Kartentyp nicht an/);
    assert.deepEqual(await contents(character), {
      Geldbeutel: { [gold]: 50 },
      Rucksack: { [gold]: 1, [item]: 1 },
    });
  });

  test("lässt Karten liegen, deren Typ später nicht mehr passt", async () => {
    const { character } = await createPair();
    const card = await createCard(types.Gold);
    const purse = { character, card, equipment_area: areas.Geldbeutel };
    await attachOk({ ...purse, quantity: 3 });
    const changed = await send("PATCH", CARDS, {
      id: card,
      data: { card_type: types.Item },
    });
    assert.equal(changed.status, 200);
    assertRejected(await attach(purse), /Kartentyp nicht an/);
    assert.equal((await detach(purse)).body.quantity, 2);
    assert.deepEqual(await contents(character), { Geldbeutel: { [card]: 2 } });
  });

  test("verlangt einen bekannten Bereich", async () => {
    const pair = await createPair();
    await attachOk({ ...pair, equipment_area: areas.Rucksack });
    for (const area of [undefined, "", null, 5, UNKNOWN_ID]) {
      const label = String(area);
      assert.equal(
        (await attach({ ...pair, equipment_area: area })).status,
        400,
        label,
      );
      assert.equal(
        (await detach({ ...pair, equipment_area: area })).status,
        400,
        label,
      );
      const { status } = await send("POST", ASSIGNMENTS, {
        data: { ...pair, equipment_area: area, quantity: 1 },
      });
      assert.equal(status, 400, label);
    }
    assert.deepEqual(await contents(pair.character), {
      Rucksack: { [pair.card]: 1 },
    });
  });

  test("legt nur im angegebenen Bereich ab", async () => {
    const pair = await createPair();
    await attachOk({ ...pair, equipment_area: areas.Rucksack });
    await attachOk({ ...pair, equipment_area: areas.Kopf });
    assert.equal(
      (await detach({ ...pair, equipment_area: areas.Kopf })).status,
      204,
    );
    assert.equal(
      (await detach({ ...pair, equipment_area: areas.Kopf })).status,
      404,
    );
    assert.deepEqual(await contents(pair.character), {
      Rucksack: { [pair.card]: 1 },
    });
  });

  test("verschiebt Karten, ohne Angabe ein Exemplar", async () => {
    const pair = await createPair();
    const route = {
      ...pair,
      from_area: areas.Rucksack,
      to_area: areas.Gürtel,
    };
    const { body: source } = await attachOk({
      ...pair,
      equipment_area: areas.Rucksack,
      quantity: 5,
    });
    const first = await move(route);
    assert.equal(first.status, 200);
    assert.equal(first.body.equipment_area, areas.Gürtel);
    assert.equal(first.body.quantity, 1);
    assert.notEqual(first.body.id, source.id);
    assert.ok(first.body.created > source.created);

    // Am Ziel liegt die Karte schon: created bleibt.
    const second = await move({ ...route, quantity: 2 });
    assert.equal(second.body.quantity, 3);
    assert.equal(second.body.id, first.body.id);
    assert.equal(second.body.created, first.body.created);

    assert.equal((await move({ ...route, quantity: 2 })).status, 200);
    assert.deepEqual(await contents(pair.character), {
      Gürtel: { [pair.card]: 5 },
    });
    assert.equal((await move(route)).status, 404);
  });

  test("lehnt Verschieben in eine belegte Hand ab", async () => {
    const { character, card: sword } = await createPair();
    const shield = await createCard();
    const potion = await createCard();
    await attachOk({
      character,
      card: sword,
      equipment_area: areas["Rechte Hand"],
    });
    await attachOk({
      character,
      card: shield,
      equipment_area: areas["Linke Hand"],
    });
    await attachOk({ character, card: potion, equipment_area: areas.Gürtel });
    const before = await listAssignments(character);
    for (const [card, from] of [
      [sword, "Rechte Hand"],
      [potion, "Gürtel"],
    ]) {
      const rejected = await move({
        character,
        card,
        from_area: areas[from],
        to_area: areas["Linke Hand"],
      });
      assertRejected(rejected, /„Linke Hand“.*0 von 1 Slots frei/);
    }
    assert.deepEqual(await listAssignments(character), before);
  });

  test("lehnt ungültiges Verschieben ab und ändert nichts", async () => {
    const pair = await createPair();
    await attachOk({ ...pair, equipment_area: areas.Rucksack, quantity: 2 });
    const before = await listAssignments(pair.character);
    const valid = {
      ...pair,
      from_area: areas.Rucksack,
      to_area: areas.Gürtel,
    };
    const invalid = [
      { quantity: 3 },
      { quantity: 0 },
      { quantity: "1" },
      { quantity: 2, to_area: areas.Kopf },
      { to_area: areas.Rucksack },
      { to_area: undefined },
      { from_area: undefined },
      { to_area: UNKNOWN_ID },
      { from_area: UNKNOWN_ID },
      { card: undefined },
      { character: undefined },
    ];
    for (const change of invalid) {
      const { status } = await move({ ...valid, ...change });
      assert.equal(status, 400, JSON.stringify(change));
    }
    assert.equal((await move({ ...valid, card: UNKNOWN_ID })).status, 404);
    assert.equal((await move(valid, null)).status, 401);
    assert.deepEqual(await listAssignments(pair.character), before);
    assert.equal((await move(valid, superuser)).status, 200);
  });

  test("übernimmt geänderte Slots sofort, Überzähliges bleibt", async () => {
    const pair = await createPair();
    const area = await createArea(5);
    const { body: stored } = await attachOk({
      ...pair,
      equipment_area: area,
      quantity: 5,
    });
    await setSlots(area, 2);
    assert.equal((await listAssignments(pair.character))[0].quantity, 5);
    assertRejected(
      await attach({ ...pair, equipment_area: area }),
      /0 von 2 Slots frei/,
    );

    for (const token of [dm, superuser]) {
      const increased = await patchAssignment(stored.id, 6, token);
      assertRejected(increased, /0 von 2 Slots frei/);
    }
    assert.equal((await patchAssignment(stored.id, 4)).status, 200);
    assert.equal(
      (await detach({ ...pair, equipment_area: area })).body.quantity,
      3,
    );

    await setSlots(area, 4);
    assert.equal(
      (await attachOk({ ...pair, equipment_area: area })).body.quantity,
      4,
    );
  });

  test("prüft auch direktes Schreiben, auch für Superuser", async () => {
    const { character, card } = await createPair();
    const other = await createCard(types.Item);
    const inHand = { character, equipment_area: areas["Rechte Hand"] };
    const direct = await send("POST", ASSIGNMENTS, {
      data: { ...inHand, card, quantity: 1 },
    });
    assert.equal(direct.status, 200);
    const { body: loose } = await attachOk({
      character,
      card: other,
      equipment_area: areas.Rucksack,
    });
    const before = await listAssignments(character);

    for (const token of [dm, superuser]) {
      const attempts = [
        ["POST", { data: { ...inHand, card: other, quantity: 1 } }, /0 von 1/],
        ["PATCH", { id: direct.body.id, data: { quantity: 2 } }, /0 von 1/],
        [
          "PATCH",
          { id: loose.id, data: { equipment_area: inHand.equipment_area } },
          /0 von 1/,
        ],
        [
          "POST",
          {
            data: {
              character,
              card: other,
              equipment_area: areas.Geldbeutel,
              quantity: 1,
            },
          },
          /Kartentyp/,
        ],
        [
          "PATCH",
          { id: loose.id, data: { equipment_area: areas.Geldbeutel } },
          /Kartentyp/,
        ],
      ];
      for (const [method, options, message] of attempts) {
        const result = await send(method, ASSIGNMENTS, { ...options, token });
        assertRejected(result, message);
        assert.ok(result.body.data.equipment_area);
      }
    }
    assert.deepEqual(await listAssignments(character), before);
  });

  test("löscht nur leere Bereiche", async () => {
    const pair = await createPair();
    const area = await createArea(0);
    await attachOk({ ...pair, equipment_area: area });
    for (const token of [dm, superuser]) {
      const { status } = await send("DELETE", AREAS, { token, id: area });
      assert.equal(status, 400);
    }
    assert.equal(
      (await listAssignments(pair.character))[0].equipment_area,
      area,
    );
    assert.equal((await detach({ ...pair, equipment_area: area })).status, 204);
    assert.equal((await send("DELETE", AREAS, { id: area })).status, 204);
  });

  async function createPair() {
    const character = await create("character_catalogue", { name: "Figur" });
    return { character, card: await createCard() };
  }

  function createCard(cardType = "") {
    return create(CARDS, { name: "Karte", card_type: cardType });
  }

  function createArea(slots) {
    return create(AREAS, { name: `Testbereich ${crypto.randomUUID()}`, slots });
  }

  async function setSlots(id, slots) {
    const { status } = await send("PATCH", AREAS, { id, data: { slots } });
    assert.equal(status, 200);
  }

  function patchAssignment(id, quantity, token = dm) {
    return send("PATCH", ASSIGNMENTS, { token, id, data: { quantity } });
  }

  async function create(collection, data) {
    const { status, body } = await send("POST", collection, { data });
    assert.equal(status, 200, JSON.stringify(body));
    return body.id;
  }

  async function list(collection, query = "", token = dm) {
    const { body } = await send("GET", collection, { token, query });
    return body.items;
  }

  function listAssignments(character) {
    return list(ASSIGNMENTS, `?sort=id&filter=(character='${character}')`);
  }

  // Inhalt je Bereich: { Bereichsname: { Karten-ID: Anzahl } }
  async function contents(character) {
    const result = {};
    for (const {
      equipment_area: area,
      card,
      quantity,
    } of await listAssignments(character)) {
      const name = Object.keys(areas).find((key) => areas[key] === area);
      result[name] = { ...result[name], [card]: quantity };
    }
    return result;
  }

  async function attachOk(data) {
    const result = await attach(data);
    assert.equal(result.status, 200, JSON.stringify(result.body));
    return result;
  }

  function attach(data, token = dm) {
    return callRoute("attach", data, token);
  }

  function detach(data, token = dm) {
    return callRoute("detach", data, token);
  }

  function move(data, token = dm) {
    return callRoute("move", data, token);
  }

  function callRoute(name, data, token) {
    const path = `/api/character-cards/${name}`;
    return request(server.url, "POST", path, { token, data });
  }

  function send(method, collection, options) {
    return sendRecord(server.url, method, collection, {
      token: dm,
      ...options,
    });
  }
});

function assertRejected({ status, body }, message) {
  assert.equal(status, 400, JSON.stringify(body));
  assert.match(body.message, message);
}

function toIds(records) {
  return Object.fromEntries(records.map(({ id, name }) => [name, id]));
}
