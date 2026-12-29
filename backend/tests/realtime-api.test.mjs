// ========================================================================================
//  Beschreibung:
//
//  - Prüft, welche Live-Ereignisse ein Client ohne Anmeldung erhält. Die Seite „Charaktere“
//    im Frontend verlässt sich darauf.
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
    const connection = new AbortController();
    let server;
    let dm;
    let ids;

    before(async () => {
      server = await startTestServer();
      ({ dm } = await loginTestAccounts(server.url));
      ids = await createVisibleCharacter();
      await subscribe(server.url, connection.signal, events);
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
      const deadline = Date.now() + EVENT_TIMEOUT_MS;
      while (!events.includes(expected) && Date.now() < deadline) {
        await sleep(20);
      }
      assert.ok(events.includes(expected), `${expected} fehlt: ${events}`);
    }
  },
);

// Sammelt Ereignisse als „<collection>/<action>“ in events. Kehrt zurück, sobald alles abonniert ist.
async function subscribe(url, signal, events) {
  const stream = await fetch(`${url}/api/realtime`, { signal });
  const messages = readMessages(stream.body);
  const { value: connect } = await messages.next();
  const { status } = await request(url, "POST", "/api/realtime", {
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
    events.push(event.replace("*", data.action));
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
