// Erstellt Charaktere aus Vorlagen. Namensvergabe und Kopieren laufen in einer Transaktion, damit
// gleichzeitige Aufrufe keine Nummer doppelt vergeben und bei Fehlern nichts zurückbleibt. Slots und
// Kartentyp prüft der Hook in character_cards.pb.js beim Speichern der Zuordnungen.

const { readBody } = require(`${__hooks}/lib/request-schema.js`);
const { endpoints } = require(`${__hooks}/lib/schemas/characters.js`);
const { nextCopyName } = require(`${__hooks}/lib/template-names.js`);

module.exports = { createFromTemplate };

// Liefert den neuen Charakter.
function createFromTemplate(app, body) {
  const { template: templateId, name } = readRequest(body);
  let copy;
  app.runInTransaction((txApp) => {
    const template = requireTemplate(txApp, templateId);
    copy = copyCharacter(txApp, template, name);
    copyCards(txApp, template.id, copy.id);
  });
  return copy;
}

function readRequest(body) {
  const { requestBody } =
    endpoints["POST /api/characters/create-from-template"];
  const { error, values } = readBody(requestBody, body);
  if (error) throw new BadRequestError(error);
  return values;
}

function requireTemplate(app, id) {
  const [record] = app.findRecordsByFilter(
    "character_catalogue",
    "id = {:id}",
    "",
    1,
    0,
    { id },
  );
  if (!record) throw new NotFoundError("Die Vorlage ist unbekannt.");
  if (!record.getBool("is_template")) {
    throw new BadRequestError("Der Charakter ist keine Vorlage.");
  }
  return record;
}

function copyCharacter(app, template, name) {
  const copy = new Record(template.collection(), {
    name: name.trim() === "" ? findFreeName(app, template) : name,
    is_visible: false,
    is_template: false,
  });
  for (const field of ["picture", "description", "tags"]) {
    copy.set(field, template.get(field));
  }
  app.save(copy);
  return copy;
}

function findFreeName(app, template) {
  const names = app
    .findRecordsByFilter("character_catalogue", "")
    .map((record) => record.getString("name"));
  return nextCopyName(template.getString("name"), names);
}

function copyCards(app, templateId, copyId) {
  const collection = app.findCollectionByNameOrId("character_cards");
  const assignments = app.findRecordsByFilter(
    collection,
    "character = {:templateId}",
    "created,id",
    0,
    0,
    { templateId },
  );
  // created bestimmt die Reihenfolge der Wirkung, deshalb je Karte 1 ms Abstand. Die letzte erhält
  // die aktuelle Zeit, damit später angelegte Karten nach allen kopierten kommen.
  const firstCreated = Date.now() - assignments.length + 1;
  assignments.forEach((assignment, index) => {
    const copy = new Record(collection, {
      character: copyId,
      card: assignment.getString("card"),
      equipment_area: assignment.getString("equipment_area"),
      quantity: assignment.getInt("quantity"),
    });
    const created = new Date(firstCreated + index).toISOString();
    copy.setRaw("created", new DateTime(created));
    app.save(copy);
  });
}
