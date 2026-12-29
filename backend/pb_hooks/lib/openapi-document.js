// Baut das OpenAPI-Dokument aus Collections, gefundenen Routen und Schemas. Ohne PocketBase-Funktionen,
// damit die Datei auch in den Node-Tests läuft.

const {
  describeCollections,
  errorResponse,
  TOKEN_SECURITY,
} = require("./openapi-collections.js");

module.exports = { buildDocument };

const CUSTOM_TAG = "Eigene Endpunkte";
const FILES_TAG = "Dateien";
const UNDOCUMENTED = "nicht dokumentiert";

const API_ERROR = {
  type: "object",
  required: ["status", "message", "data"],
  properties: {
    status: { type: "integer", description: "HTTP-Status" },
    message: { type: "string" },
    data: {
      type: "object",
      description: "Fehler je Feld, sonst leer",
      additionalProperties: {
        type: "object",
        required: ["code", "message"],
        properties: {
          code: { type: "string" },
          message: { type: "string" },
        },
      },
    },
  },
};

// routes: Ergebnis von route-scanner.js
// endpoints: Schemas der eigenen Endpunkte, Schlüssel „<Methode> <Pfad>“
// collectionFields: Schemas einzelner Felder je Collection
function buildDocument({
  serverUrl,
  collections,
  routes,
  endpoints,
  collectionFields,
}) {
  const { paths, schemas } = describeCollections(collections, collectionFields);
  Object.assign(paths, describeFiles(collections));
  for (const route of routes) {
    const path = toOpenApiPath(route.path);
    paths[path] = {
      ...paths[path],
      [route.method.toLowerCase()]: describeEndpoint(
        route,
        endpoints[`${route.method} ${route.path}`],
      ),
    };
  }
  return {
    openapi: "3.0.3",
    info: {
      title: "VirtuaBoard API",
      version: "1.0.0",
      description:
        "Wird bei jedem Abruf aus den Collections und Hooks erzeugt. Anmelden über " +
        "`POST /api/collections/users/auth-with-password`, danach das Token im Header " +
        "`Authorization` senden.",
    },
    servers: [{ url: serverUrl }],
    tags: [CUSTOM_TAG, ...collections.map(({ name }) => name), FILES_TAG].map(
      (name) => ({ name }),
    ),
    paths,
    components: {
      securitySchemes: {
        token: {
          type: "http",
          scheme: "bearer",
          description: "Token aus der Anmeldung",
        },
      },
      schemas: { ...schemas, "api.error": API_ERROR },
    },
  };
}

function describeEndpoint(route, schema) {
  const operation = {
    summary: schema?.summary ?? UNDOCUMENTED,
    operationId: toOperationId(route),
    tags: [CUSTOM_TAG],
    description: [schema?.description, describeAccess(route.auth)]
      .filter(Boolean)
      .join("\n\n"),
    security: route.auth ? TOKEN_SECURITY : [],
    responses: describeResponses(route, schema),
  };
  const parameters = listPathParameters(route.path);
  if (parameters.length > 0) operation.parameters = parameters;
  if (schema?.requestBody) {
    operation.requestBody = {
      required: true,
      content: { "application/json": { schema: schema.requestBody } },
    };
  }
  return operation;
}

// 401 und 403 ergeben sich aus der Anmeldepflicht der Route und stehen deshalb nicht im Schema.
function describeResponses(route, schema) {
  const responses = {};
  for (const [status, response] of Object.entries(schema?.responses ?? {})) {
    if (Number(status) >= 400) {
      responses[status] = errorResponse(response.description);
    } else {
      responses[status] = describeSuccess(response);
    }
  }
  if (route.auth) {
    responses[401] = errorResponse("Nicht angemeldet");
    responses[403] = errorResponse("Keine Berechtigung");
  }
  if (!schema) responses.default = { description: UNDOCUMENTED };
  return responses;
}

function describeSuccess({ description, schema }) {
  return schema
    ? { description, content: { "application/json": { schema } } }
    : { description };
}

function describeAccess(auth) {
  if (!auth) return "Zugriff: offen, ohne Anmeldung.";
  return auth.accounts.length > 0
    ? `Zugriff: Anmeldung nötig (${auth.accounts.join(" oder ")}).`
    : "Zugriff: Anmeldung nötig.";
}

function describeFiles(collections) {
  const names = collections
    .filter(({ fields }) => fields.some((field) => field.type === "file"))
    .map(({ name }) => name);
  if (names.length === 0) return {};
  return {
    "/api/files/{collection}/{recordId}/{filename}": {
      get: {
        summary: "Datei abrufen",
        operationId: "get_file",
        tags: [FILES_TAG],
        description:
          "Der Dateiname steht im Dateifeld des Datensatzes.\n\nZugriff: offen, ohne Anmeldung.",
        security: [],
        parameters: [
          pathParameter("collection", { type: "string", enum: names }),
          pathParameter("recordId"),
          pathParameter("filename"),
          {
            name: "thumb",
            in: "query",
            description:
              "Vorschaubild, z. B. „100x100“. Unbekannte Größen liefern das Original.",
            schema: { type: "string" },
          },
          {
            name: "download",
            in: "query",
            description: "Mit „1“ als Download senden",
            schema: { type: "string" },
          },
        ],
        responses: {
          200: {
            description: "Inhalt der Datei",
            content: {
              "*/*": { schema: { type: "string", format: "binary" } },
            },
          },
          404: errorResponse("Datei unbekannt"),
        },
      },
    },
  };
}

// PocketBase erlaubt „{pfad...}“ und „{$}“ am Ende, OpenAPI nur „{pfad}“.
function toOpenApiPath(path) {
  return path.replace("{$}", "").replace("...}", "}");
}

function listPathParameters(path) {
  return [...toOpenApiPath(path).matchAll(/\{([^}]+)\}/g)].map((match) =>
    pathParameter(match[1]),
  );
}

function pathParameter(name, schema = { type: "string" }) {
  return { name, in: "path", required: true, schema };
}

function toOperationId({ method, path }) {
  const name = path.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "");
  return `${method.toLowerCase()}_${name}`;
}
