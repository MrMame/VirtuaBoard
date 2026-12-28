// An-, Ablegen und Verschieben von Karten. Lesen und Schreiben laufen in einer Transaktion, damit
// gleichzeitige Aufrufe die Anzahl nicht verfälschen. Slots und Kartentyp prüft checkArea, das der
// Hook in character_cards.pb.js bei jedem Speichern aufruft.

const { findAreaError } = require(`${__hooks}/lib/card-area-rules.js`);

module.exports = { attachCard, detachCard, moveCard, checkArea };

// Liefert den gespeicherten Datensatz.
function attachCard(app, body) {
  const { character, card, equipment_area, quantity } = readRequest(body, [
    "equipment_area",
  ]);
  let record;
  app.runInTransaction((txApp) => {
    requireArea(txApp, "equipment_area", equipment_area);
    record = addCards(txApp, { character, card, equipment_area }, quantity);
  });
  return record;
}

// Liefert den geänderten Datensatz oder null, wenn er gelöscht wurde.
function detachCard(app, body) {
  const { character, card, equipment_area, quantity } = readRequest(body, [
    "equipment_area",
  ]);
  let record;
  app.runInTransaction((txApp) => {
    requireArea(txApp, "equipment_area", equipment_area);
    record = requireAssignment(txApp, { character, card, equipment_area });
    record = removeCards(txApp, record, quantity);
  });
  return record;
}

// Liefert den Datensatz im Zielbereich.
function moveCard(app, body) {
  const request = readRequest(body, ["from_area", "to_area"]);
  const { character, card, from_area, to_area, quantity } = request;
  if (from_area === to_area) {
    throw new BadRequestError("„from_area“ und „to_area“ sind gleich.");
  }
  let record;
  app.runInTransaction((txApp) => {
    requireArea(txApp, "from_area", from_area);
    requireArea(txApp, "to_area", to_area);
    const source = requireAssignment(txApp, {
      character,
      card,
      equipment_area: from_area,
    });
    const available = source.getInt("quantity");
    if (quantity > available) {
      throw new BadRequestError(
        `Im Quellbereich liegen nur ${available} Exemplare dieser Karte.`,
      );
    }
    removeCards(txApp, source, quantity);
    record = addCards(
      txApp,
      { character, card, equipment_area: to_area },
      quantity,
    );
  });
  return record;
}

// Wirft einen Fehler, wenn die Zuordnung gegen die Grenzen ihres Bereichs verstößt.
function checkArea(app, record) {
  const area = app.findRecordById(
    "card_equipment_areas",
    record.getString("equipment_area"),
  );
  const card = app.findRecordById("card_catalogue", record.getString("card"));
  const next = readAssignment(record);
  const error = findAreaError({
    area: {
      name: area.getString("name"),
      slots: area.getInt("slots"),
      allowedCardType: area.getString("allowed_card_type"),
    },
    previous: record.isNew() ? null : readAssignment(record.original()),
    next,
    cardType: card.getString("card_type"),
    occupiedByOthers: countOtherCards(app, record.id, next),
  });
  if (error) {
    throw new BadRequestError(error, {
      equipment_area: new ValidationError("invalid_card_area", error),
    });
  }
}

function readRequest(body, areaFields) {
  const { quantity = 1 } = body;
  const request = { quantity };
  for (const field of ["character", "card", ...areaFields]) {
    const value = body[field];
    if (typeof value !== "string" || value === "") {
      throw new BadRequestError(`„${field}“ fehlt oder ist kein Text.`);
    }
    request[field] = value;
  }
  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    throw new BadRequestError("„quantity“ muss eine ganze Zahl ab 1 sein.");
  }
  return request;
}

function requireArea(app, field, id) {
  const found = app.findRecordsByFilter(
    "card_equipment_areas",
    "id = {:id}",
    "",
    1,
    0,
    {
      id,
    },
  );
  if (found.length === 0) {
    throw new BadRequestError(`„${field}“ ist kein bekannter Bereich.`);
  }
}

function requireAssignment(app, key) {
  const record = findAssignment(app, key);
  if (!record) {
    throw new NotFoundError(
      "Die Karte liegt bei diesem Charakter nicht in diesem Bereich.",
    );
  }
  return record;
}

function addCards(app, key, quantity) {
  const record =
    findAssignment(app, key) ??
    new Record(app.findCollectionByNameOrId("character_cards"), key);
  record.set("quantity", record.getInt("quantity") + quantity);
  app.save(record);
  return record;
}

function removeCards(app, record, quantity) {
  const remaining = record.getInt("quantity") - quantity;
  if (remaining > 0) {
    record.set("quantity", remaining);
    app.save(record);
    return record;
  }
  app.delete(record);
  return null;
}

function findAssignment(app, { character, card, equipment_area }) {
  const [record] = app.findRecordsByFilter(
    "character_cards",
    "character = {:character} && card = {:card} && equipment_area = {:equipment_area}",
    "",
    1,
    0,
    { character, card, equipment_area },
  );
  return record ?? null;
}

function countOtherCards(app, id, { character, area }) {
  return app
    .findRecordsByFilter(
      "character_cards",
      "character = {:character} && equipment_area = {:area} && id != {:id}",
      "",
      0,
      0,
      { character, area, id },
    )
    .reduce((sum, record) => sum + record.getInt("quantity"), 0);
}

function readAssignment(record) {
  return {
    character: record.getString("character"),
    card: record.getString("card"),
    area: record.getString("equipment_area"),
    quantity: record.getInt("quantity"),
  };
}
