// Karten an einen Charakter anlegen und wieder ablegen, siehe backend/docs/character_cards.md.
// PocketBase führt die Handler isoliert aus, deshalb steht require darin.
routerAdd(
  "POST",
  "/api/character-cards/attach",
  (e) => {
    const { attachCard } = require(`${__hooks}/lib/character-cards.js`);
    return e.json(200, attachCard(e.app, e.requestInfo().body));
  },
  $apis.requireAuth("users", "_superusers"),
);

routerAdd(
  "POST",
  "/api/character-cards/detach",
  (e) => {
    const { detachCard } = require(`${__hooks}/lib/character-cards.js`);
    const remaining = detachCard(e.app, e.requestInfo().body);
    return remaining ? e.json(200, remaining) : e.noContent(204);
  },
  $apis.requireAuth("users", "_superusers"),
);
