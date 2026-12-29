// Übersetzt die Felder einer Collection in OpenAPI-Schemas. Ohne PocketBase-Funktionen, damit die Datei
// auch in den Node-Tests läuft.

module.exports = { readSchema, writeSchema };

// Vorgaben von PocketBase, wenn die Grenze im Feld 0 ist.
const DEFAULT_MAX_TEXT = 5000;
const DEFAULT_MAX_PASSWORD = 71;
const DEFAULT_MAX_FILE_SIZE = 5 * 1024 * 1024;

const DATE_EXAMPLE = "2026-01-31 12:00:00.000Z";

// Datensatz, wie ihn die API liefert. fieldSchemas ersetzt die Schemas einzelner Felder.
function readSchema(collection, fieldSchemas = {}) {
  const properties = {
    collectionId: { type: "string" },
    collectionName: { type: "string", enum: [collection.name] },
  };
  for (const field of collection.fields) {
    if (field.hidden || field.type === "password") continue;
    properties[field.name] = describe(
      fieldSchemas[field.name] ?? readValue(field),
      [field.help, describeReadValue(field, collection)],
    );
  }
  const required = Object.keys(properties).filter(
    (name) => !(collection.type === "auth" && name === "email"),
  );
  properties.expand = {
    type: "object",
    description: "Aufgelöste Verweise, nur mit dem Parameter „expand“.",
  };
  return { type: "object", required, properties };
}

// Eingaben beim Anlegen oder Ändern. isForm: multipart/form-data, nur damit lassen sich Dateien
// hochladen. In JSON fehlen die Dateifelder.
function writeSchema(collection, { isUpdate, isForm }, fieldSchemas = {}) {
  const properties = {};
  const required = [];
  for (const field of collection.fields) {
    if (!isWritable(field, { isUpdate, isForm })) continue;
    properties[field.name] = describe(
      fieldSchemas[field.name] ?? writeValue(field),
      [field.help, describeWriteValue(field)],
    );
    if (field.required && !field.autogeneratePattern) required.push(field.name);
    if (field.type === "password") {
      properties.passwordConfirm = {
        type: "string",
        format: "password",
        description: "Wiederholung von „password“.",
      };
      required.push("passwordConfirm");
    }
  }
  if (isUpdate && collection.type === "auth") {
    properties.oldPassword = {
      type: "string",
      format: "password",
      description: "Bisheriges Passwort, nötig zum Ändern von „password“.",
    };
  }
  const schema = { type: "object", properties };
  // OpenAPI 3.0 erlaubt keine leere Liste in required.
  if (!isUpdate && required.length > 0) schema.required = required;
  return schema;
}

function isWritable(field, { isUpdate, isForm }) {
  if (field.type === "password") return true;
  if (field.hidden || field.type === "autodate") return false;
  if (field.type === "file" && !isForm) return false;
  return !(field.primaryKey && isUpdate);
}

function readValue(field) {
  switch (field.type) {
    case "text":
    case "editor":
    case "email":
    case "url":
      return { type: "string" };
    case "date":
    case "autodate":
      return { type: "string", example: DATE_EXAMPLE };
    case "number":
      return { type: field.onlyInt ? "integer" : "number" };
    case "bool":
      return { type: "boolean" };
    case "select":
      return isMultiple(field)
        ? { type: "array", items: { type: "string", enum: field.values } }
        : { type: "string", enum: withEmpty(field.values, field) };
    case "relation":
    case "file":
      return isMultiple(field)
        ? { type: "array", items: { type: "string" } }
        : { type: "string" };
    case "geoPoint":
      return geoPoint();
    default:
      // json und unbekannte Feldtypen: beliebiger Inhalt
      return {};
  }
}

function writeValue(field) {
  switch (field.type) {
    case "text":
      return writeText(field);
    case "password":
      return {
        type: "string",
        format: "password",
        minLength: field.min || 1,
        maxLength: field.max || DEFAULT_MAX_PASSWORD,
      };
    case "email":
      return orEmpty({ type: "string", format: "email" }, field);
    case "url":
      return orEmpty({ type: "string", format: "uri" }, field);
    case "editor":
      return field.required
        ? { type: "string", minLength: 1 }
        : { type: "string" };
    case "number":
      return writeNumber(field);
    case "bool":
      return field.required
        ? { type: "boolean", enum: [true] }
        : { type: "boolean" };
    case "select":
      return isMultiple(field)
        ? list({ type: "string", enum: field.values }, field)
        : { type: "string", enum: withEmpty(field.values, field) };
    case "relation":
      return listOrSingle({ type: "string" }, field);
    case "file":
      return listOrSingle({ type: "string", format: "binary" }, field);
    default:
      return readValue(field);
  }
}

function writeText(field) {
  const schema = {
    type: "string",
    maxLength: field.max || DEFAULT_MAX_TEXT,
  };
  const minLength = field.min || (field.required ? 1 : 0);
  if (minLength > 0) schema.minLength = minLength;
  // „(?“ kennen Go und JavaScript in unterschiedlichen Formen, siehe describeWriteValue.
  if (isPortablePattern(field.pattern)) schema.pattern = field.pattern;
  return schema.minLength || schema.pattern ? orEmpty(schema, field) : schema;
}

function writeNumber(field) {
  const schema = readValue(field);
  if (isNumber(field.min)) schema.minimum = field.min;
  if (isNumber(field.max)) schema.maximum = field.max;
  // Bei optionalen Feldern gilt 0 als leer und ist auch außerhalb der Grenzen erlaubt.
  const allowsZero = !(field.min > 0) && !(field.max < 0);
  return field.required || allowsZero
    ? schema
    : { anyOf: [schema, { type: schema.type, enum: [0] }] };
}

function listOrSingle(items, field) {
  if (isMultiple(field)) return list(items, field);
  return field.required && items.format !== "binary"
    ? { ...items, minLength: 1 }
    : items;
}

function list(items, field) {
  const schema = { type: "array", items, maxItems: field.maxSelect };
  const minItems = field.required ? Math.max(1, field.minSelect ?? 0) : 0;
  if (minItems > 0) schema.minItems = minItems;
  return schema;
}

// Optionale Felder nimmt PocketBase leer an, auch wenn sonst Mindestlänge oder Format gelten.
function orEmpty(schema, field) {
  return field.required
    ? schema
    : { anyOf: [schema, { type: "string", enum: [""] }] };
}

function withEmpty(values, field) {
  return field.required ? values : [...values, ""];
}

function geoPoint() {
  return {
    type: "object",
    required: ["lon", "lat"],
    properties: {
      lon: { type: "number", minimum: -180, maximum: 180 },
      lat: { type: "number", minimum: -90, maximum: 90 },
    },
  };
}

function describeReadValue(field, collection) {
  switch (field.type) {
    case "relation":
      return describeRelation(field);
    case "file":
      return "Dateiname, Abruf über /api/files/.";
    case "email":
      return collection.type === "auth" && field.name === "email"
        ? "Fehlt, wenn „emailVisibility“ aus ist und das Konto einem anderen gehört."
        : "";
    default:
      return "";
  }
}

function describeWriteValue(field) {
  switch (field.type) {
    case "text":
      if (field.primaryKey) return "Ohne Angabe vergibt PocketBase die ID.";
      return field.pattern && !isPortablePattern(field.pattern)
        ? `Muster (Go): ${field.pattern}`
        : "";
    case "number":
      return field.required && !(field.min > 0) && !(field.max < 0)
        ? "Darf nicht 0 sein."
        : "";
    case "date":
      return describeDateLimits(field);
    case "json":
      return field.required ? "Darf nicht leer sein." : "";
    case "relation":
      return describeRelation(field);
    case "file":
      return describeFile(field);
    default:
      return "";
  }
}

function describeRelation({ relatedCollection }) {
  return relatedCollection ? `ID aus „${relatedCollection}“.` : "";
}

function describeDateLimits({ min, max }) {
  return [min && `Frühestens ${min}.`, max && `Spätestens ${max}.`]
    .filter(Boolean)
    .join(" ");
}

function describeFile({ maxSize, mimeTypes }) {
  const megabytes = (maxSize || DEFAULT_MAX_FILE_SIZE) / (1024 * 1024);
  const size = `Höchstens ${Number(megabytes.toFixed(2))} MB.`;
  return mimeTypes?.length > 0
    ? `${size} Erlaubt: ${mimeTypes.join(", ")}.`
    : size;
}

function describe(schema, texts) {
  const description = [schema.description, ...texts].filter(Boolean).join(" ");
  return description ? { ...schema, description } : schema;
}

function isMultiple(field) {
  return field.maxSelect > 1;
}

function isNumber(value) {
  return typeof value === "number";
}

function isPortablePattern(pattern) {
  return Boolean(pattern) && !pattern.includes("(?");
}
