// Schema zu character_templates.pb.js. Aufbau der Schemas: backend/docs/api-docs.md.
// lib/character-templates.js prüft damit die Eingaben.
module.exports = {
  endpoints: {
    "POST /api/characters/create-from-template": {
      summary: "Charakter aus einer Vorlage erstellen",
      description:
        "Erstellt genau eine Kopie mit allen Karten. Die Kopie ist verborgen und keine Vorlage.",
      requestBody: {
        type: "object",
        required: ["template"],
        properties: {
          template: {
            type: "string",
            minLength: 1,
            description:
              "ID aus „character_catalogue“, der Charakter muss eine Vorlage sein",
          },
          name: {
            type: "string",
            default: "",
            description:
              "Name der Kopie. Ist er leer, heißt sie „<Vorlagenname> <Nummer>“.",
          },
        },
      },
      responses: {
        200: {
          description: "Die Kopie",
          schema: {
            type: "object",
            required: ["id"],
            properties: {
              id: { type: "string", description: "ID des neuen Charakters" },
            },
          },
        },
        400: {
          description:
            "Angabe fehlt oder ist ungültig, der Charakter ist keine Vorlage oder eine Karte verstößt " +
            "gegen die Regeln ihres Bereichs",
        },
        404: { description: "Vorlage unbekannt" },
      },
    },
  },
};
