// Prüft den Aufbau der JSON-Felder einer Karte. Das Format beschreibt
// backend/docs/card_catalogue.md. Ohne PocketBase-Funktionen, damit die Datei auch in den
// Node-Tests läuft.

module.exports = { findAttributesError, findModifiersError };

// Beide Funktionen liefern eine Fehlermeldung oder null, wenn das Feld gültig ist.
function findAttributesError(json) {
  return findListError("attributes", json, findAttributeValueError);
}

function findModifiersError(json) {
  return findListError("attributes_modifiers", json, findModifierError);
}

function findListError(field, json, findEntryError) {
  const list = json ? JSON.parse(json) : null;
  if (list === null || list === "") return null;
  if (!Array.isArray(list)) return `„${field}“ muss eine Liste sein.`;

  for (let index = 0; index < list.length; index++) {
    const entry = list[index];
    const error = findNameError(entry) ?? findEntryError(entry);
    if (error) return `„${field}“, ${describeEntry(entry, index)}: ${error}`;
  }
  return null;
}

function findNameError(entry) {
  if (entry === null || typeof entry !== "object" || Array.isArray(entry)) {
    return "Der Eintrag muss ein Objekt sein.";
  }
  if (!hasName(entry)) return "„name“ fehlt oder ist kein Text.";
  return null;
}

function findAttributeValueError({ value }) {
  if (value === undefined) return "„value“ fehlt.";
  if (isSimpleValue(value)) return null;
  if (!Array.isArray(value)) {
    return "„value“ muss Zahl, Text, Ja/Nein oder Liste sein.";
  }
  return value.every(isSimpleValue)
    ? null
    : "Die Liste in „value“ darf nur Zahlen, Texte und Ja/Nein enthalten.";
}

function findModifierError({ op, value }) {
  if (op !== "add") return "„op“ muss „add“ sein.";
  if (value === undefined) return "„value“ fehlt.";
  return typeof value === "number" ? null : "„value“ muss eine Zahl sein.";
}

function isSimpleValue(value) {
  return ["number", "string", "boolean"].includes(typeof value);
}

function hasName(entry) {
  return typeof entry?.name === "string" && entry.name.trim() !== "";
}

function describeEntry(entry, index) {
  const position = `Eintrag ${index + 1}`;
  return hasName(entry) ? `${position} („${entry.name.trim()}“)` : position;
}
