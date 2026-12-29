// Schemas zu character_cards.pb.js. Aufbau der Schemas: backend/docs/api-docs.md.
// lib/character-cards.js prüft damit die Eingaben, in der Reihenfolge der Felder.

const CHARACTER = {
  type: "string",
  minLength: 1,
  description: "ID aus „character_catalogue“",
};
const CARD = {
  type: "string",
  minLength: 1,
  description: "ID aus „card_catalogue“",
};
const AREA = {
  type: "string",
  minLength: 1,
  description: "ID aus „card_equipment_areas“",
};
const QUANTITY = {
  type: "integer",
  minimum: 1,
  maximum: Number.MAX_SAFE_INTEGER,
  default: 1,
  description: "Anzahl der Exemplare",
};
const ASSIGNMENT = { $ref: "#/components/schemas/character_cards" };

const CARD_IN_AREA = {
  type: "object",
  required: ["character", "card", "equipment_area"],
  properties: {
    character: CHARACTER,
    card: CARD,
    equipment_area: AREA,
    quantity: QUANTITY,
  },
};

module.exports = {
  endpoints: {
    "POST /api/character-cards/attach": {
      summary: "Karte anlegen",
      description:
        "Legt die Zuordnung an oder erhöht „quantity“. Zählt auch bei gleichzeitigen Aufrufen richtig.",
      requestBody: CARD_IN_AREA,
      responses: {
        200: { description: "Gespeicherte Zuordnung", schema: ASSIGNMENT },
        400: {
          description:
            "Angabe fehlt oder ist ungültig, Charakter, Karte oder Bereich unbekannt, kein Platz im " +
            "Bereich oder falscher Kartentyp",
        },
      },
    },
    "POST /api/character-cards/detach": {
      summary: "Karte ablegen",
      description:
        "Verringert „quantity“ und löscht die Zuordnung bei 0 oder weniger.",
      requestBody: CARD_IN_AREA,
      responses: {
        200: { description: "Geänderte Zuordnung", schema: ASSIGNMENT },
        204: { description: "Die Zuordnung wurde gelöscht" },
        400: {
          description: "Angabe fehlt oder ist ungültig oder Bereich unbekannt",
        },
        404: { description: "Die Karte liegt nicht im angegebenen Bereich" },
      },
    },
    "POST /api/character-cards/move": {
      summary: "Karte in einen anderen Bereich verschieben",
      description:
        "Gilt am Ziel als neues Anlegen. Wird das Verschieben abgelehnt, ändert sich nichts.",
      requestBody: {
        type: "object",
        required: ["character", "card", "from_area", "to_area"],
        properties: {
          character: CHARACTER,
          card: CARD,
          from_area: AREA,
          to_area: AREA,
          quantity: QUANTITY,
        },
      },
      responses: {
        200: { description: "Zuordnung im Zielbereich", schema: ASSIGNMENT },
        400: {
          description:
            "Angabe fehlt oder ist ungültig, Bereich unbekannt, Quelle und Ziel gleich, mehr Exemplare " +
            "als vorhanden, kein Platz im Zielbereich oder falscher Kartentyp",
        },
        404: { description: "Die Karte liegt nicht im Quellbereich" },
      },
    },
  },
};
