// Schema zu api_docs.pb.js. Aufbau der Schemas: backend/docs/api-docs.md.
module.exports = {
  endpoints: {
    "GET /api/docs": {
      summary: "API-Dokumentation abrufen",
      description:
        "Beschreibt die API im Format OpenAPI 3.0, bei jedem Abruf neu.",
      responses: {
        200: {
          description: "OpenAPI-Dokument",
          schema: {
            type: "object",
            required: [
              "openapi",
              "info",
              "servers",
              "tags",
              "paths",
              "components",
            ],
            properties: {
              openapi: { type: "string", example: "3.0.3" },
              info: { type: "object" },
              servers: { type: "array", items: { type: "object" } },
              tags: { type: "array", items: { type: "object" } },
              paths: { type: "object" },
              components: { type: "object" },
            },
          },
        },
      },
    },
  },
};
