// ========================================================================================
//  Beschreibung:
//
//  - Prüft ohne PocketBase, dass die Beispieldaten alles zeigen, was FR-012 verlangt, und dass
//    Verweise und Bilder stimmen. Aufruf: npm run test:scripts
//========================================================================================

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { drawCardBack, drawCardFront } from "../card-pictures.mjs";
import { CARD_AREAS, CARD_TYPES } from "./card-areas.mjs";
import { CARDS } from "./cards.mjs";
import { CHARACTERS, CHARACTERS_FROM_TEMPLATES } from "./characters.mjs";

const PLACED = [...CHARACTERS, ...CHARACTERS_FROM_TEMPLATES].flatMap(
  ({ cards }) => cards,
);
const cardsByName = new Map(CARDS.map((card) => [card.name, card]));

describe("Beispieldaten", () => {
  test("enthalten Helden, verborgene Charaktere, Gegner und Vorlagen", () => {
    const templates = CHARACTERS.filter((entry) => entry.is_template);
    const others = CHARACTERS.filter((entry) => !entry.is_template);
    assert.deepEqual(
      templates.map(({ name }) => name),
      ["Goblin", "Skelett", "Wolf", "Ork"],
    );
    assert.equal(others.filter((entry) => entry.is_visible).length, 4);
    assert.equal(others.filter((entry) => !entry.is_visible).length, 1);
    assert.equal(CHARACTERS_FROM_TEMPLATES.length, 2);
  });

  test("haben eindeutige Kartennamen und nur bekannte Verweise", () => {
    assert.equal(cardsByName.size, CARDS.length);
    const areas = CARD_AREAS.map(({ name }) => name);
    for (const { area, card } of PLACED) {
      assert.ok(areas.includes(area), area);
      assert.ok(cardsByName.has(card), card);
    }
    const names = CHARACTERS.map(({ name }) => name);
    for (const { template } of CHARACTERS_FROM_TEMPLATES) {
      assert.ok(names.includes(template), template);
    }
  });

  test("nutzen jeden Kartentyp und jeden Bereich", () => {
    assert.deepEqual(
      [...new Set(CARDS.map((card) => card.card_type))].sort(),
      [...CARD_TYPES].sort(),
    );
    assert.deepEqual(
      [...new Set(PLACED.map(({ area }) => area))].sort(),
      CARD_AREAS.map(({ name }) => name).sort(),
    );
  });

  test("nutzen alle Arten von Werten und Modifikatoren", () => {
    const values = CARDS.flatMap((card) => card.attributes ?? []).map(
      ({ value }) => (Array.isArray(value) ? "list" : typeof value),
    );
    assert.deepEqual([...new Set(values)].sort(), [
      "boolean",
      "list",
      "number",
      "string",
    ]);
    const changes = CARDS.flatMap((card) => card.attributes_modifiers ?? []);
    assert.ok(changes.some(({ value }) => value > 0));
    assert.ok(changes.some(({ value }) => value < 0));
  });

  test("enthalten Anzahlen über 1, einen vollen Gürtel und eine Karte in zwei Bereichen", () => {
    assert.ok(PLACED.some(({ quantity }) => quantity > 1));

    const beltSlots = CARD_AREAS.find(({ name }) => name === "Gürtel").slots;
    assert.ok(
      CHARACTERS.some(
        ({ cards }) => countInArea(cards, "Gürtel") === beltSlots,
      ),
    );
    assert.ok(
      CHARACTERS.some(({ cards }) =>
        cards.some((a) =>
          cards.some((b) => a.card === b.card && a.area !== b.area),
        ),
      ),
    );
  });

  test("enthalten eine Karte, die eine Grundkarte überschreibt", () => {
    const effective = CARD_AREAS.filter((area) => area.cards_take_effect).map(
      ({ name }) => name,
    );
    const overrides = CHARACTERS.some((character) => {
      const cards = character.cards
        .filter(({ area }) => effective.includes(area))
        .map(({ card }) => cardsByName.get(card));
      const base = attributeNames(
        cards.filter((card) => card.sets_base_attributes),
      );
      const other = attributeNames(
        cards.filter((card) => !card.sets_base_attributes),
      );
      return other.some((name) => base.includes(name));
    });
    assert.ok(overrides);
  });

  test("enthalten eine Karte ohne Träger", () => {
    const used = new Set(PLACED.map(({ card }) => card));
    assert.ok(CARDS.some(({ name }) => !used.has(name)));
  });
});

describe("Bilder der Beispieldaten", () => {
  test("gibt es genau einmal je Karte und Charakter", () => {
    assert.deepEqual(
      listImages("symbols"),
      CARDS.map(({ symbol }) => `${symbol}.svg`).sort(),
    );
    assert.deepEqual(
      listImages("portraits"),
      CHARACTERS.map(({ portrait }) => `${portrait}.svg`).sort(),
    );
  });

  test("sind quadratisch und unterscheiden sich", () => {
    for (const folder of ["symbols", "portraits"]) {
      const images = listImages(folder).map((name) => readImage(folder, name));
      for (const svg of images) {
        const [, width, height] = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
        assert.equal(width, height);
      }
      assert.equal(new Set(images).size, images.length);
    }
  });

  test("enthalten keine Skripte und laden nichts nach", () => {
    const symbols = CARDS.map(({ symbol }) =>
      readImage("symbols", `${symbol}.svg`),
    );
    const fronts = CARDS.map(({ name, card_type }, index) =>
      drawCardFront({ name, type: card_type, svg: symbols[index] }),
    );
    const portraits = listImages("portraits").map((name) =>
      readImage("portraits", name),
    );
    const backs = CARD_TYPES.map(drawCardBack);
    for (const svg of [...symbols, ...fronts, ...portraits, ...backs]) {
      assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" /);
      assert.doesNotMatch(svg, /<script|\son\w+=|href|url\(|@import|<image/i);
    }
  });

  test("zeigen auf der Vorderseite Symbol und Namen der Karte", () => {
    const front = drawCardFront({
      name: "Schild & <Schwert>",
      type: "Item",
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><path d="M1 2"/></svg>',
    });
    assert.ok(front.includes("Schild &amp; &lt;Schwert&gt;"));
    assert.ok(front.includes('<path d="M1 2"/>'));
  });
});

function countInArea(cards, area) {
  return cards
    .filter((entry) => entry.area === area)
    .reduce((sum, { quantity }) => sum + quantity, 0);
}

function attributeNames(cards) {
  return cards.flatMap((card) => card.attributes ?? []).map(({ name }) => name);
}

function listImages(folder) {
  return readdirSync(imagePath(folder)).sort();
}

function readImage(folder, name) {
  return readFileSync(imagePath(`${folder}/${name}`), "utf8");
}

function imagePath(path) {
  return fileURLToPath(new URL(`../images/${path}`, import.meta.url));
}
