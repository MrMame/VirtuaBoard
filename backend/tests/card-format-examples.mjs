// ========================================================================================
//  Beschreibung:
//
//  - Gültige und ungültige Beispiele für die JSON-Felder von card_catalogue, siehe card-format-schema.test.mjs.
//========================================================================================

const INVALID_LISTS = [{}, "Text", 5, 0, true, false];
const INVALID_ENTRIES = [
  null,
  "Stärke",
  [],
  { op: "add", value: 1 },
  { name: "", op: "add", value: 1 },
  { name: "  ", op: "add", value: 1 },
  { name: "\n\t\u00a0", op: "add", value: 1 },
  { name: 5, op: "add", value: 1 },
];

export const ATTRIBUTES = {
  valid: [
    null,
    "",
    [],
    ...listsWith([5, 0, -1.5, "", "Text", true, false, [], ["a", 1, true]], {}),
    [{ name: " Stärke ", value: 1, notiz: "x" }],
    [
      { name: "Leben", value: 1 },
      { name: "Fliegen", value: true },
    ],
  ],
  invalid: [
    ...INVALID_LISTS,
    ...INVALID_ENTRIES.map((entry) => [entry]),
    [{ name: "Stärke" }],
    ...listsWith([null, {}, { a: 1 }, [null], [["a"]], ["a", {}]], {}),
    [{ name: "Leben", value: 1 }, { name: "Stärke" }],
  ],
};

export const MODIFIERS = {
  valid: [
    null,
    "",
    [],
    ...listsWith([3, 0, -2, 0.5], { op: "add" }),
    [{ name: "Stärke", op: "add", value: 1, notiz: "x" }],
  ],
  invalid: [
    ...INVALID_LISTS,
    ...INVALID_ENTRIES.map((entry) => [entry]),
    [{ name: "Stärke", value: 1 }],
    [{ name: "Stärke", op: "add" }],
    ...[null, "", "ADD", "multiply"].flatMap((op) => listsWith([1], { op })),
    ...listsWith([null, "3", true, [1], {}], { op: "add" }),
  ],
};

function listsWith(values, entry) {
  return values.map((value) => [{ name: "Stärke", ...entry, value }]);
}
