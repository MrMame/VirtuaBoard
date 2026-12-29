// Beschreibt die Endpunkte, die PocketBase je Collection selbst bereitstellt: Datensätze und Anmeldung.
// Ohne PocketBase-Funktionen, damit die Datei auch in den Node-Tests läuft.

const { classifyRule } = require("./access-rules.js");
const { readSchema, writeSchema } = require("./openapi-fields.js");

const TOKEN_SECURITY = [{ token: [] }];

module.exports = { describeCollections, errorResponse, TOKEN_SECURITY };

const ACCESS = {
  public: { security: [], text: "Zugriff: offen, ohne Anmeldung." },
  restricted: {
    security: [{}, ...TOKEN_SECURITY],
    text: "Zugriff: ohne Anmeldung nur auf Datensätze, die die Regel erfüllen.",
  },
  auth: { security: TOKEN_SECURITY, text: "Zugriff: Anmeldung nötig." },
  superuser: { security: TOKEN_SECURITY, text: "Zugriff: nur Superuser." },
};

const EXPAND = queryParameter(
  "expand",
  { type: "string" },
  "Verweise auflösen, mehrere mit Komma getrennt, z. B. „feld1,feld2.unterfeld“.",
);
const FIELDS = queryParameter(
  "fields",
  { type: "string" },
  "Nur diese Felder liefern, mit Komma getrennt.",
);
const ID = {
  name: "id",
  in: "path",
  required: true,
  description: "ID des Datensatzes",
  schema: { type: "string" },
};

// Liefert { paths, schemas }. collectionFields: eigene Schemas je Collection und Feld.
function describeCollections(collections, collectionFields) {
  const names = Object.fromEntries(
    collections.map(({ id, name }) => [id, name]),
  );
  const paths = {};
  const schemas = {};
  for (const original of collections) {
    const collection = addRelatedNames(original, names);
    const fieldSchemas = collectionFields[collection.name];
    Object.assign(schemas, describeSchemas(collection, fieldSchemas));
    Object.assign(paths, describeRecords(collection));
    if (collection.type === "auth") {
      Object.assign(paths, describeLogin(collection));
    }
  }
  return { paths, schemas };
}

function errorResponse(description) {
  return jsonResponse(description, { $ref: "#/components/schemas/api.error" });
}

function addRelatedNames(collection, names) {
  return {
    ...collection,
    fields: collection.fields.map((field) =>
      field.type === "relation"
        ? { ...field, relatedCollection: names[field.collectionId] }
        : field,
    ),
  };
}

// Der Punkt in den Namen verhindert Überschneidungen: Collections dürfen keinen enthalten.
function describeSchemas(collection, fieldSchemas) {
  const { name } = collection;
  const schemas = { [name]: readSchema(collection, fieldSchemas) };
  if (collection.type === "view") return schemas;
  for (const action of ["create", "update"]) {
    for (const { isForm, suffix } of listBodyFormats(collection, action)) {
      schemas[`${name}.${action}${suffix}`] = writeSchema(
        collection,
        { isUpdate: action === "update", isForm },
        fieldSchemas,
      );
    }
  }
  return schemas;
}

function listBodyFormats(collection, action) {
  const files = collection.fields.filter((field) => field.type === "file");
  const json = { type: "application/json", isForm: false, suffix: "" };
  const form = { type: "multipart/form-data", isForm: true, suffix: ".form" };
  if (files.length === 0) return [json];
  const needsFile = action === "create" && files.some((file) => file.required);
  return needsFile ? [form] : [json, form];
}

function describeRecords(collection) {
  const path = `/api/collections/${collection.name}/records`;
  const list = { get: describeList(collection) };
  const single = { get: describeView(collection) };
  if (collection.type !== "view") {
    list.post = describeCreate(collection);
    single.patch = describeUpdate(collection);
    single.delete = describeDelete(collection);
  }
  return { [path]: list, [`${path}/{id}`]: { parameters: [ID], ...single } };
}

function describeList(collection) {
  const page = {
    type: "object",
    required: ["page", "perPage", "totalItems", "totalPages", "items"],
    properties: {
      page: { type: "integer" },
      perPage: { type: "integer" },
      totalItems: { type: "integer" },
      totalPages: { type: "integer" },
      items: { type: "array", items: recordReference(collection) },
    },
  };
  return describeOperation(collection, "list", collection.listRule, {
    summary: `${collection.name}: Datensätze auflisten`,
    note: "Nicht lesbare Datensätze fehlen in der Liste.",
    parameters: [
      queryParameter(
        "page",
        { type: "integer", minimum: 1, default: 1 },
        "Seite",
      ),
      queryParameter(
        "perPage",
        { type: "integer", minimum: 1, maximum: 1000, default: 30 },
        "Datensätze je Seite",
      ),
      queryParameter(
        "sort",
        { type: "string" },
        "Felder mit Komma getrennt, „-“ davor sortiert absteigend, z. B. „-name,id“.",
      ),
      queryParameter(
        "filter",
        { type: "string" },
        "Filter in der Schreibweise von PocketBase, z. B. „(name~'Gob')“.",
      ),
      EXPAND,
      FIELDS,
    ],
    responses: {
      200: jsonResponse("Eine Seite mit Datensätzen", page),
      400: errorResponse("Ungültiger Filter oder ungültige Sortierung"),
    },
  });
}

function describeView(collection) {
  return describeOperation(collection, "view", collection.viewRule, {
    summary: `${collection.name}: Datensatz lesen`,
    parameters: [EXPAND, FIELDS],
    responses: {
      200: jsonResponse("Der Datensatz", recordReference(collection)),
      404: errorResponse("Datensatz unbekannt oder nicht lesbar"),
    },
  });
}

function describeCreate(collection) {
  return describeOperation(collection, "create", collection.createRule, {
    summary: `${collection.name}: Datensatz anlegen`,
    parameters: [EXPAND, FIELDS],
    requestBody: describeBody(collection, "create"),
    responses: {
      200: jsonResponse("Der neue Datensatz", recordReference(collection)),
      400: errorResponse("Ungültige Angaben oder keine Berechtigung"),
    },
  });
}

function describeUpdate(collection) {
  const accountNote =
    "„email“ und „verified“ kann nur ein Superuser direkt ändern.";
  return describeOperation(collection, "update", collection.updateRule, {
    summary: `${collection.name}: Datensatz ändern`,
    note:
      "Nicht angegebene Felder bleiben unverändert." +
      (collection.type === "auth" ? ` ${accountNote}` : ""),
    parameters: [EXPAND, FIELDS],
    requestBody: describeBody(collection, "update"),
    responses: {
      200: jsonResponse("Der geänderte Datensatz", recordReference(collection)),
      400: errorResponse("Ungültige Angaben"),
      404: errorResponse("Datensatz unbekannt oder keine Berechtigung"),
    },
  });
}

function describeDelete(collection) {
  return describeOperation(collection, "delete", collection.deleteRule, {
    summary: `${collection.name}: Datensatz löschen`,
    responses: {
      204: { description: "Gelöscht" },
      400: errorResponse("Ein anderer Datensatz verweist noch darauf"),
      404: errorResponse("Datensatz unbekannt oder keine Berechtigung"),
    },
  });
}

function describeOperation(collection, action, rule, { note, ...details }) {
  const access = classifyRule(rule);
  const { security, text } = ACCESS[access];
  const ruleText = rule ? `Regel: \`${rule}\`` : "";
  const operation = {
    ...details,
    operationId: `${action}_${collection.name}`,
    tags: [collection.name],
    description: [note, text, ruleText].filter(Boolean).join("\n\n"),
    security,
  };
  if (access === "superuser") {
    operation.responses[403] = errorResponse("Nur für Superuser");
  }
  return operation;
}

function describeBody(collection, action) {
  const content = {};
  for (const { type, suffix } of listBodyFormats(collection, action)) {
    content[type] = {
      schema: {
        $ref: `#/components/schemas/${collection.name}.${action}${suffix}`,
      },
    };
  }
  return { required: true, content };
}

function describeLogin(collection) {
  const { name, passwordAuth } = collection;
  const success = jsonResponse("Token und Konto", {
    type: "object",
    required: ["token", "record"],
    properties: {
      token: { type: "string" },
      record: recordReference(collection),
    },
  });
  const paths = {
    [`/api/collections/${name}/auth-refresh`]: {
      post: {
        summary: `${name}: Token erneuern`,
        operationId: `auth_refresh_${name}`,
        tags: [name],
        description: `Zugriff: Anmeldung mit einem Konto aus „${name}“ nötig.`,
        security: TOKEN_SECURITY,
        parameters: [EXPAND, FIELDS],
        responses: {
          200: success,
          401: errorResponse("Token fehlt oder ist abgelaufen"),
          403: errorResponse("Token gehört zu einer anderen Collection"),
        },
      },
    },
  };
  if (passwordAuth?.enabled) {
    paths[`/api/collections/${name}/auth-with-password`] = {
      post: describePasswordLogin(collection, success),
    };
  }
  return paths;
}

function describePasswordLogin({ name, passwordAuth }, success) {
  const credentials = {
    type: "object",
    required: ["identity", "password"],
    properties: {
      identity: {
        type: "string",
        description: `Wert aus: ${passwordAuth.identityFields.join(", ")}`,
      },
      password: { type: "string", format: "password" },
    },
  };
  return {
    summary: `${name}: mit Passwort anmelden`,
    operationId: `auth_with_password_${name}`,
    tags: [name],
    description:
      "Das Token aus der Antwort gehört bei geschützten Aufrufen in den Header „Authorization“.",
    security: [],
    parameters: [EXPAND, FIELDS],
    requestBody: {
      required: true,
      content: { "application/json": { schema: credentials } },
    },
    responses: {
      200: success,
      400: errorResponse("Zugangsdaten fehlen oder sind falsch"),
    },
  };
}

function jsonResponse(description, schema) {
  return { description, content: { "application/json": { schema } } };
}

function recordReference({ name }) {
  return { $ref: `#/components/schemas/${name}` };
}

function queryParameter(name, schema, description) {
  return { name, in: "query", description, schema };
}
