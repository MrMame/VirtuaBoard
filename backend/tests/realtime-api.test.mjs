// ========================================================================================
//  Beschreibung:
//
//  - Prüft, welche Live-Ereignisse ein Client ohne Anmeldung erhält. Die Seite „Charaktere“
//    im Frontend verlässt sich darauf.
//  - Prüft, dass Spieler das Verbergen eines Charakters als Löschen gemeldet bekommen und der
//    Dungeonmaster nicht.
//========================================================================================

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import {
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

const COLLECTIONS = [
  "card_catalogue",
  "card_equipment_areas",
  "card_pictures",
  "card_types",
  "character_cards",
  "character_catalogue",
  "character_pictures",
];
const EVENT_TIMEOUT_MS = 5000;

describe(
  "Live-Ereignisse ohne Anmeldung",
  { skip: !isPocketBaseInstalled() && "PocketBase fehlt: npm run setup:pb" },
  () => {
    const events = [];
    const dmEvents = [];
    const connection = new AbortController();
    let server;
    let dm;
    let ids;

    before(async () => {
      server = await startTestServer();
      ({ dm } = await loginTestAccounts(server.url));
      ids = await createVisibleCharacter();
      await subscribe(server.url, connection.signal, events);
      await subscribe(server.url, connection.signal, dmEvents, dm);
    });

    after(async () => {
      connection.abort();
      await server?.stop();
    });

    it("meldet Anlegen, Ändern und Ablegen einer Karte", async () => {
      const data = {
        character: ids.character_catalogue,
        card: ids.card_catalogue,
        equipment_area: ids.card_equipment_areas,
      };
      for (const [action, event] of [
        ["attach", "create"],
        ["attach", "update"],
        ["detach", "update"],
        ["detach", "delete"],
        ["attach", "create"],
      ]) {
        await expectEvent(`character_cards/${event}`, () =>
          request(server.url, "POST", `/api/character-cards/${action}`, {
            token: dm,
            data,
          }),
        );
      }
    });

    it("meldet Änderungen an allem, was der Charakter verwendet", async () => {
      const changes = {
        card_catalogue: { description: "neu" },
        card_equipment_areas: { slots: 7 },
        card_pictures: pictureForm({ content: GIF }),
        card_types: { name: "Neuer Typ" },
        character_catalogue: { description: "neu" },
        character_pictures: pictureForm({ content: GIF }),
      };
      for (const [collection, data] of Object.entries(changes)) {
        await expectEvent(`${collection}/update`, () =>
          sendRecord(server.url, "PATCH", collection, {
            id: ids[collection],
            token: dm,
            data,
          }),
        );
      }
    });

    for (const [field, hidden] of [
      ["is_visible", false],
      ["is_template", true],
    ]) {
      it(`meldet Verbergen und Freigeben über ${field}`, async () => {
        const id = ids.character_catalogue;
        assert.deepEqual(await readAsPlayer(), { characters: 1, cards: 1 });

        await collectCharacterEvents({ [field]: hidden });
        // Nur die ID: Spieler dürfen den Charakter nicht mehr lesen.
        assert.deepEqual(events, [
          { name: "character_catalogue/delete", record: { id } },
        ]);
        assert.deepEqual(listNames(dmEvents), ["character_catalogue/update"]);
        assert.deepEqual(await readAsPlayer(), { characters: 0, cards: 0 });

        await collectCharacterEvents({ description: "im Verborgenen" });
        assert.deepEqual(events, []);

        await collectCharacterEvents({ [field]: !hidden });
        assert.deepEqual(listNames(events), ["character_catalogue/update"]);
        assert.deepEqual(await readAsPlayer(), { characters: 1, cards: 1 });
      });
    }

    it("meldet gelöschte Karten und Charaktere", async () => {
      for (const collection of ["card_catalogue", "character_catalogue"]) {
        await expectEvent(`${collection}/delete`, () =>
          sendRecord(server.url, "DELETE", collection, {
            id: ids[collection],
            token: dm,
          }),
        );
      }
    });

    // Ändert den Charakter und sammelt alle Ereignisse dazu. Die Änderung am Bereich danach ist die
    // Marke: Ist sie angekommen, folgt nichts mehr.
    async function collectCharacterEvents(data) {
      events.length = 0;
      dmEvents.length = 0;
      await update("character_catalogue", data);
      await update("card_equipment_areas", { slots: 8 });
      for (const list of [events, dmEvents]) {
        await waitForEvent(list, "card_equipment_areas/update");
        list.splice(listNames(list).indexOf("card_equipment_areas/update"), 1);
      }
    }

    async function update(collection, data) {
      const { status, body } = await sendRecord(
        server.url,
        "PATCH",
        collection,
        { id: ids[collection], token: dm, data },
      );
      assert.equal(status, 200, JSON.stringify(body));
    }

    // Zählt, was Spieler lesen können. Eine lesbare Karte muss samt Typ und Bild vollständig sein.
    async function readAsPlayer() {
      const { body: characters } = await sendRecord(
        server.url,
        "GET",
        "character_catalogue",
        { query: "?expand=picture" },
      );
      const { body: cards } = await sendRecord(
        server.url,
        "GET",
        "character_cards",
        { query: "?expand=card.card_type,card.small_picture" },
      );
      for (const character of characters.items) {
        assert.equal(character.expand.picture.id, ids.character_pictures);
      }
      for (const { expand } of cards.items) {
        assert.equal(expand.card.expand.card_type.id, ids.card_types);
        assert.equal(expand.card.expand.small_picture.id, ids.card_pictures);
      }
      return { characters: characters.totalItems, cards: cards.totalItems };
    }

    async function createVisibleCharacter() {
      const { body: areas } = await sendRecord(
        server.url,
        "GET",
        "card_equipment_areas",
      );
      const cardType = await create("card_types", { name: "Testtyp" });
      const cardPicture = await create(
        "card_pictures",
        pictureForm({ name: "Karte", content: PNG }),
      );
      const portrait = await create(
        "character_pictures",
        pictureForm({ name: "Porträt", content: PNG }),
      );
      return {
        card_equipment_areas: areas.items[0].id,
        card_pictures: cardPicture,
        card_types: cardType,
        character_pictures: portrait,
        card_catalogue: await create("card_catalogue", {
          name: "Wunde",
          card_type: cardType,
          small_picture: cardPicture,
        }),
        character_catalogue: await create("character_catalogue", {
          name: "Zwerg",
          is_visible: true,
          picture: portrait,
        }),
      };
    }

    async function create(collection, data) {
      const { status, body } = await sendRecord(
        server.url,
        "POST",
        collection,
        { token: dm, data },
      );
      assert.equal(status, 200, JSON.stringify(body));
      return body.id;
    }

    async function expectEvent(expected, change) {
      events.length = 0;
      const { status, body } = await change();
      assert.ok(status < 300, JSON.stringify(body));
      await waitForEvent(events, expected);
    }
  },
);

async function waitForEvent(events, expected) {
  const deadline = Date.now() + EVENT_TIMEOUT_MS;
  while (!listNames(events).includes(expected) && Date.now() < deadline) {
    await sleep(20);
  }
  const names = listNames(events);
  assert.ok(names.includes(expected), `${expected} fehlt: ${names}`);
}

function listNames(events) {
  return events.map(({ name }) => name);
}

// Sammelt Ereignisse mit name „<collection>/<action>“ und record in events. Kehrt zurück, sobald alles
// abonniert ist. Ohne token gilt die Verbindung als Spieler.
async function subscribe(url, signal, events, token) {
  const stream = await fetch(`${url}/api/realtime`, { signal });
  const messages = readMessages(stream.body);
  const { value: connect } = await messages.next();
  const { status } = await request(url, "POST", "/api/realtime", {
    token,
    data: {
      clientId: connect.data.clientId,
      subscriptions: COLLECTIONS.map((name) => `${name}/*`),
    },
  });
  assert.equal(status, 204);
  collectEvents(messages, events).catch((error) => {
    if (!signal.aborted) throw error;
  });
}

async function collectEvents(messages, events) {
  for await (const { event, data } of messages) {
    events.push({
      name: event.replace("*", data.action),
      record: data.record,
    });
  }
}

async function* readMessages(body) {
  let buffer = "";
  for await (const chunk of body.pipeThrough(new TextDecoderStream())) {
    buffer += chunk;
    const parts = buffer.split("\n\n");
    buffer = parts.pop();
    for (const part of parts) {
      yield {
        event: part.match(/^event:(.*)$/m)[1].trim(),
        data: JSON.parse(part.match(/^data:(.*)$/m)[1]),
      };
    }
  }
}
