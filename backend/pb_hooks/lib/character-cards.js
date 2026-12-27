// An- und Ablegen von Karten. Lesen und Schreiben laufen in einer Transaktion, damit
// gleichzeitige Aufrufe die Anzahl nicht verfälschen.

module.exports = { attachCard, detachCard };

// Liefert den gespeicherten Datensatz.
function attachCard(app, body) {
  const { character, card, quantity } = readRequest(body);
  let record;
  app.runInTransaction((txApp) => {
    record = findAssignment(txApp, character, card);
    if (!record) {
      record = new Record(txApp.findCollectionByNameOrId("character_cards"));
      record.set("character", character);
      record.set("card", card);
    }
    record.set("quantity", record.getInt("quantity") + quantity);
    txApp.save(record);
  });
  return record;
}

// Liefert den geänderten Datensatz oder null, wenn er gelöscht wurde.
function detachCard(app, body) {
  const { character, card, quantity } = readRequest(body);
  let record;
  app.runInTransaction((txApp) => {
    record = findAssignment(txApp, character, card);
    if (!record) {
      throw new NotFoundError(
        "Die Karte ist an diesem Charakter nicht angelegt.",
      );
    }
    const remaining = record.getInt("quantity") - quantity;
    if (remaining > 0) {
      record.set("quantity", remaining);
      txApp.save(record);
    } else {
      txApp.delete(record);
      record = null;
    }
  });
  return record;
}

function readRequest({ character, card, quantity = 1 }) {
  for (const [field, value] of Object.entries({ character, card })) {
    if (typeof value !== "string" || value === "") {
      throw new BadRequestError(`„${field}“ fehlt oder ist kein Text.`);
    }
  }
  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    throw new BadRequestError("„quantity“ muss eine ganze Zahl ab 1 sein.");
  }
  return { character, card, quantity };
}

function findAssignment(app, character, card) {
  const [record] = app.findRecordsByFilter(
    "character_cards",
    "character = {:character} && card = {:card}",
    "",
    1,
    0,
    { character, card },
  );
  return record ?? null;
}
