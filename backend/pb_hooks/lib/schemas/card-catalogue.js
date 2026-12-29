// Schemas der JSON-Felder von card_catalogue. PocketBase kennt ihren Aufbau nicht, geprüft wird er in
// lib/card-format.js. Beide müssen dieselben Werte erlauben, das prüft card-format-schema.test.mjs.

// Mindestens ein Zeichen, das kein Leerzeichen ist.
const NAME = {
  type: "string",
  pattern: "\\S",
  description: "Name des Attributs",
};
const SIMPLE_VALUES = [
  { type: "number" },
  { type: "string" },
  { type: "boolean" },
];

module.exports = {
  collectionFields: {
    card_catalogue: {
      attributes: listOrEmpty("Setzt Attribute oder legt sie neu an.", {
        type: "object",
        required: ["name", "value"],
        properties: {
          name: NAME,
          value: {
            anyOf: [
              ...SIMPLE_VALUES,
              { type: "array", items: { anyOf: SIMPLE_VALUES } },
            ],
          },
        },
        example: { name: "Stärke", value: 5 },
      }),
      attributes_modifiers: listOrEmpty("Verändert vorhandene Attribute.", {
        type: "object",
        required: ["name", "op", "value"],
        properties: {
          name: NAME,
          op: { type: "string", enum: ["add"], description: "Rechenart" },
          value: {
            type: "number",
            description: "Änderung, negative Zahlen verringern den Wert",
          },
        },
        example: { name: "Stärke", op: "add", value: 3 },
      }),
    },
  },
};

function listOrEmpty(description, items) {
  return {
    description,
    anyOf: [
      { type: "array", nullable: true, items },
      { type: "string", enum: [""] },
    ],
  };
}
