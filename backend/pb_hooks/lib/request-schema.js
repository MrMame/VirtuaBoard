// Prüft den Body eigener Endpunkte anhand ihres Schemas aus lib/schemas/. Ohne PocketBase-Funktionen,
// damit die Datei auch in den Node-Tests läuft.

module.exports = { readBody };

const DOCUMENTATION = ["type", "description", "example", "default"];
// Regeln, die hier geprüft werden. Andere lösen einen Fehler aus, damit keine Regel dokumentiert, aber
// ungeprüft ist.
const RULES = {
  string: ["minLength"],
  integer: ["minimum", "maximum"],
};

// Liefert { values } mit Standardwerten oder { error } mit der ersten Fehlermeldung. Unbekannte Felder im
// Body werden ignoriert.
function readBody(schema, body) {
  const required = schema.required ?? [];
  const values = {};
  for (const [name, property] of Object.entries(schema.properties)) {
    checkRules(name, property);
    const value = body[name] === undefined ? property.default : body[name];
    const isRequired = required.includes(name);
    if (value === undefined && !isRequired) continue;
    const error = findError(property, value, isRequired);
    if (error) return { error: `„${name}“ ${error}` };
    values[name] = value;
  }
  return { values };
}

function checkRules(name, property) {
  const rules = RULES[property.type];
  if (!rules) throw new Error(`Schema von „${name}“: Typ nicht unterstützt.`);
  for (const rule of Object.keys(property)) {
    if (!DOCUMENTATION.includes(rule) && !rules.includes(rule)) {
      throw new Error(`Schema von „${name}“: „${rule}“ nicht unterstützt.`);
    }
  }
}

function findError(property, value, isRequired) {
  return property.type === "string"
    ? findTextError(property, value, isRequired)
    : findIntegerError(property, value);
}

function findTextError({ minLength = 0 }, value, isRequired) {
  if (typeof value === "string" && value.length >= minLength) return null;
  return isRequired ? "fehlt oder ist kein Text." : "ist kein Text.";
}

function findIntegerError({ minimum = -Infinity, maximum = Infinity }, value) {
  if (Number.isSafeInteger(value) && value >= minimum && value <= maximum) {
    return null;
  }
  return minimum === -Infinity
    ? "muss eine ganze Zahl sein."
    : `muss eine ganze Zahl ab ${minimum} sein.`;
}
