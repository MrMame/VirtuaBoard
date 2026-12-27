// Spieler (ohne Anmeldung) lesen nur Karten, die an einem freigegebenen Charakter liegen, der keine
// Vorlage ist, und nur die Bilder dieser Karten.
const DUNGEON_MASTER_ONLY = '@request.auth.collectionName = "users"';

migrate(
  (app) => {
    const visibleCard = visibleCardRule("");
    const visiblePicture = [
      "small_picture",
      "card_front_picture",
      "card_back_picture",
    ]
      .map((field) => visibleCardRule(`card_catalogue_via_${field}.`))
      .join(" || ");

    setReadRule(
      app,
      "card_catalogue",
      `${DUNGEON_MASTER_ONLY} || ${visibleCard}`,
    );
    setReadRule(
      app,
      "card_pictures",
      `${DUNGEON_MASTER_ONLY} || ${visiblePicture}`,
    );
    setReadRule(app, "card_types", "");
  },
  (app) => {
    for (const name of ["card_catalogue", "card_pictures", "card_types"]) {
      setReadRule(app, name, DUNGEON_MASTER_ONLY);
    }
  },
);

// ?= prüft beide Bedingungen am selben Charakter. Mit = müssten alle Charaktere mit dieser Karte
// sie erfüllen.
function visibleCardRule(pathToCard) {
  const character = `${pathToCard}character_cards_via_card.character`;
  return `(${character}.is_visible ?= true && ${character}.is_template ?= false)`;
}

function setReadRule(app, name, rule) {
  const collection = app.findCollectionByNameOrId(name);
  collection.listRule = rule;
  collection.viewRule = rule;
  app.save(collection);
}
