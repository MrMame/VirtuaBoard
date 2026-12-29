// ========================================================================================
//  Beschreibung:
//
//  - Legt die Beispieldaten aus content/ und images/ in einer Datenbank ohne Spieldaten an.
//    Verweise stehen in content/ als Namen und werden hier durch IDs ersetzt.
//========================================================================================

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { drawCardBack, drawCardFront } from "./card-pictures.mjs";
import { CARD_AREAS, CARD_TYPES } from "./content/card-areas.mjs";
import { CARDS } from "./content/cards.mjs";
import {
  CHARACTERS,
  CHARACTERS_FROM_TEMPLATES,
} from "./content/characters.mjs";

export async function importExampleData(api) {
  const typeIds = await createCardTypes(api);
  const areaIds = await createCardAreas(api, typeIds);
  const cardIds = await createCards(api, typeIds);
  const characterIds = await createCharacters(api, { areaIds, cardIds });
  await createFromTemplates(api, { areaIds, cardIds, characterIds });
  return {
    cards: CARDS.length,
    characters: CHARACTERS.length + CHARACTERS_FROM_TEMPLATES.length,
  };
}

async function createCardTypes(api) {
  const ids = {};
  for (const name of CARD_TYPES) {
    ids[name] = (await api.create("card_types", { name })).id;
  }
  return ids;
}

async function createCardAreas(api, typeIds) {
  const ids = {};
  for (const [index, area] of CARD_AREAS.entries()) {
    const { id } = await api.create("card_equipment_areas", {
      ...area,
      allowed_card_type: typeIds[area.allowed_card_type] ?? "",
      sort_order: index + 1,
    });
    ids[area.name] = id;
  }
  return ids;
}

async function createCards(api, typeIds) {
  const backIds = {};
  for (const type of CARD_TYPES) {
    const picture = { name: `Rückseite ${type}`, svg: drawCardBack(type) };
    backIds[type] = await createPicture(api, "card_pictures", picture);
  }

  const ids = {};
  for (const { symbol, card_type, ...card } of CARDS) {
    const svg = readImage(`symbols/${symbol}.svg`);
    const front = drawCardFront({ name: card.name, type: card_type, svg });
    const { id } = await api.create("card_catalogue", {
      ...card,
      card_type: typeIds[card_type],
      small_picture: await createPicture(api, "card_pictures", {
        name: `Symbol ${card.name}`,
        svg,
      }),
      card_front_picture: await createPicture(api, "card_pictures", {
        name: `Vorderseite ${card.name}`,
        svg: front,
      }),
      card_back_picture: backIds[card_type],
    });
    ids[card.name] = id;
  }
  return ids;
}

async function createCharacters(api, { areaIds, cardIds }) {
  const ids = {};
  for (const { portrait, cards, ...character } of CHARACTERS) {
    const picture = await createPicture(api, "character_pictures", {
      name: character.name,
      svg: readImage(`portraits/${portrait}.svg`),
    });
    const { id } = await api.create("character_catalogue", {
      ...character,
      picture,
    });
    ids[character.name] = id;
    await attachCards(api, id, cards, { areaIds, cardIds });
  }
  return ids;
}

async function createFromTemplates(api, { areaIds, cardIds, characterIds }) {
  for (const { template, name, cards } of CHARACTERS_FROM_TEMPLATES) {
    const { id } = await api.send(
      "POST",
      "/api/characters/create-from-template",
      { template: characterIds[template], name },
    );
    await attachCards(api, id, cards, { areaIds, cardIds });
    // Kopien sind zunächst verborgen.
    const path = `/api/collections/character_catalogue/records/${id}`;
    await api.send("PATCH", path, { is_visible: true });
  }
}

// Nacheinander, weil der Anlegezeitpunkt die Reihenfolge der Wirkung bestimmt.
async function attachCards(api, character, cards, { areaIds, cardIds }) {
  for (const { area, card, quantity } of cards) {
    await api.send("POST", "/api/character-cards/attach", {
      character,
      card: cardIds[card],
      equipment_area: areaIds[area],
      quantity,
    });
  }
}

async function createPicture(api, collection, { name, svg }) {
  const form = new FormData();
  form.set("name", name);
  form.set("picture", new Blob([svg], { type: "image/svg+xml" }), "bild.svg");
  return (await api.create(collection, form)).id;
}

function readImage(path) {
  const url = new URL(`images/${path}`, import.meta.url);
  return readFileSync(fileURLToPath(url), "utf8");
}
