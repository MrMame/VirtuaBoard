// ========================================================================================
//  Beschreibung:
//
//  - Tests für pb_hooks/lib/access-rules.js. Aufruf: npm run test:backend
//========================================================================================

import assert from "node:assert/strict";
import { test } from "node:test";
import accessRules from "../pb_hooks/lib/access-rules.js";

const { classifyRule } = accessRules;

const DUNGEON_MASTER = '@request.auth.collectionName = "users"';

const EXAMPLES = {
  superuser: [null],
  public: ["", "  "],
  auth: [
    DUNGEON_MASTER,
    "id = @request.auth.id",
    "id=@request.auth.id",
    `(${DUNGEON_MASTER} || @request.auth.id != "") && is_visible = true`,
    `is_visible = true && (a = 1 && ${DUNGEON_MASTER})`,
  ],
  restricted: [
    "is_visible = true",
    `${DUNGEON_MASTER} || (is_visible = true && is_template = false)`,
    `${DUNGEON_MASTER} || (a_via_b.c.is_visible ?= true && a_via_b.c.is_template ?= false)`,
    `is_visible = true && (${DUNGEON_MASTER} || is_template = false)`,
    `name = "@request.auth.id && (" || ${DUNGEON_MASTER}`,
    `geoDistance(a.lon, a.lat, 1, (2)) < 25 || ${DUNGEON_MASTER}`,
  ],
};

for (const [access, rules] of Object.entries(EXAMPLES)) {
  test(`erkennt „${access}“`, () => {
    for (const rule of rules) {
      assert.equal(classifyRule(rule), access, String(rule));
    }
  });
}
