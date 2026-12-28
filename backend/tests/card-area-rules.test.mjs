// ========================================================================================
//  Beschreibung:
//
//  - Tests für pb_hooks/lib/card-area-rules.js. Aufruf: npm run test:backend
//========================================================================================

import assert from "node:assert/strict";
import { test } from "node:test";
import cardAreaRules from "../pb_hooks/lib/card-area-rules.js";

const { findAreaError } = cardAreaRules;
const STORED = { character: "c1", card: "k1", area: "a1", quantity: 5 };

test("erlaubt neue Karten bis zur Slotzahl", () => {
  assert.equal(check({ slots: 10, others: 9, next: { quantity: 1 } }), null);
  assert.equal(
    check({ slots: 10, others: 8, next: { quantity: 3 } }),
    "Im Bereich „Gürtel“ ist nicht genug Platz: 2 von 10 Slots frei, 3 benötigt.",
  );
});

test("begrenzt Bereiche mit 0 Slots nicht", () => {
  assert.equal(check({ slots: 0, others: 999, next: { quantity: 999 } }), null);
});

test("erlaubt in überfüllten Bereichen nur, was die Belegung nicht erhöht", () => {
  const full = { slots: 3, others: 2, previous: STORED };
  assert.equal(check({ ...full, next: { quantity: 4 } }), null);
  assert.equal(check({ ...full, next: { quantity: 5 } }), null);
  assert.match(
    check({ ...full, next: { quantity: 6 } }),
    /0 von 3 Slots frei, 1 benötigt/,
  );
});

test("zählt beim Wechsel von Bereich oder Charakter alle Exemplare", () => {
  for (const change of [{ area: "a0" }, { character: "c0" }]) {
    const previous = { ...STORED, ...change };
    assert.match(
      check({ slots: 4, previous, next: {} }),
      /4 von 4 Slots frei, 5 benötigt/,
    );
    assert.equal(check({ slots: 5, previous, next: {} }), null);
  }
});

test("prüft den Kartentyp bei neuen, gewechselten und zusätzlichen Karten", () => {
  const onlyGold = { slots: 0, allowedCardType: "gold" };
  assert.equal(check({ ...onlyGold, cardType: "gold", next: {} }), null);
  for (const cardType of ["item", ""]) {
    const wrongType = { ...onlyGold, cardType };
    const changes = [
      { previous: null, next: {} },
      { previous: { ...STORED, card: "k0" }, next: {} },
      { previous: { ...STORED, area: "a0" }, next: {} },
      { previous: STORED, next: { quantity: 6 } },
    ];
    for (const change of changes) {
      assert.match(check({ ...wrongType, ...change }), /Kartentyp nicht an/);
    }
    const decreased = { previous: STORED, next: { quantity: 4 } };
    assert.equal(check({ ...wrongType, ...decreased }), null);
  }
});

function check({
  slots,
  allowedCardType = "",
  cardType = "",
  others = 0,
  previous = null,
  next,
}) {
  return findAreaError({
    area: { name: "Gürtel", slots, allowedCardType },
    previous,
    next: { ...STORED, ...next },
    cardType,
    occupiedByOthers: others,
  });
}
