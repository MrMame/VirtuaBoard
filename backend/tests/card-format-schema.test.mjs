// ========================================================================================
//  Beschreibung:
//
//  - Prüft dieselben Beispiele gegen den Hook (card-format.js) und das Schema der API-Dokumentation
//    (schemas/card-catalogue.js). Aufruf: npm run test:backend
//========================================================================================

import assert from "node:assert/strict";
import { test } from "node:test";
import Ajv from "ajv";
import cardFormat from "../pb_hooks/lib/card-format.js";
import cardSchemas from "../pb_hooks/lib/schemas/card-catalogue.js";
import { ATTRIBUTES, MODIFIERS } from "./card-format-examples.mjs";

const ajv = new Ajv({ strict: false });
const { attributes, attributes_modifiers } =
  cardSchemas.collectionFields.card_catalogue;

test("Hook und Schema beurteilen attributes gleich", () => {
  checkExamples(ATTRIBUTES, cardFormat.findAttributesError, attributes);
});

test("Hook und Schema beurteilen attributes_modifiers gleich", () => {
  checkExamples(MODIFIERS, cardFormat.findModifiersError, attributes_modifiers);
});

function checkExamples({ valid, invalid }, findError, schema) {
  const matchesSchema = ajv.compile(schema);
  for (const [examples, expected] of [
    [valid, true],
    [invalid, false],
  ]) {
    for (const example of examples) {
      const json = JSON.stringify(example);
      assert.equal(findError(json) === null, expected, `Hook: ${json}`);
      assert.equal(matchesSchema(example), expected, `Schema: ${json}`);
    }
  }
}
