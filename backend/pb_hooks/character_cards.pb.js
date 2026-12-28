// Karten an einen Charakter anlegen, ablegen und verschieben, siehe backend/docs/character_cards.md.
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

routerAdd(
  "POST",
  "/api/character-cards/move",
  (e) => {
    const { moveCard } = require(`${__hooks}/lib/character-cards.js`);
    return e.json(200, moveCard(e.app, e.requestInfo().body));
  },
  $apis.requireAuth("users", "_superusers"),
);

// Prüft Slotzahl und Kartentyp bei jedem Speichern (Routen, API und Admin-Oberfläche). Zuerst
// prüft PocketBase mit e.next() die Felder, danach sind Verweise und Anzahl gültig.
onRecordValidate((e) => {
  e.next();
  const { checkArea } = require(`${__hooks}/lib/character-cards.js`);
  checkArea(e.app, e.record);
}, "character_cards");
