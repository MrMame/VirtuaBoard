// Bereiche, in denen ein Charakter Karten trägt, siehe backend/docs/character_cards.md.
migrate(
  (app) => {
    const cardTypes = app.findCollectionByNameOrId("card_types");
    const gold = findOrCreateCardType(app, cardTypes, "Gold");

    const dungeonMasterOnly = '@request.auth.collectionName = "users"';
    const collection = new Collection({
      type: "base",
      name: "card_areas",
      listRule: "",
      viewRule: "",
      createRule: dungeonMasterOnly,
      updateRule: dungeonMasterOnly,
      deleteRule: dungeonMasterOnly,
      fields: [
        { type: "text", name: "name", required: true, presentable: true },
        // 0 = unbegrenzt. Nicht required, weil PocketBase sonst 0 ablehnt.
        { type: "number", name: "slots", onlyInt: true, min: 0 },
        { type: "bool", name: "cards_take_effect" },
        {
          type: "relation",
          name: "allowed_card_type",
          collectionId: cardTypes.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { type: "number", name: "sort_order" },
      ],
      indexes: [
        "CREATE UNIQUE INDEX `idx_card_areas_name` ON `card_areas` (`name`)",
      ],
    });
    app.save(collection);

    const areas = [
      { name: "Eigenschaften", slots: 0, cards_take_effect: true },
      { name: "Kopf", slots: 1, cards_take_effect: true },
      { name: "Rechte Hand", slots: 1, cards_take_effect: true },
      { name: "Linke Hand", slots: 1, cards_take_effect: true },
      { name: "Kleidung", slots: 1, cards_take_effect: true },
      { name: "Schuhe", slots: 1, cards_take_effect: true },
      { name: "Gürtel", slots: 10, cards_take_effect: true },
      {
        name: "Geldbeutel",
        slots: 0,
        cards_take_effect: true,
        allowed_card_type: gold.id,
      },
      { name: "Rucksack", slots: 0, cards_take_effect: false },
    ];
    areas.forEach((area, index) => {
      app.save(new Record(collection, { ...area, sort_order: index + 1 }));
    });
  },
  // Der Kartentyp „Gold“ bleibt: Ihn zu löschen würde den Typ an vorhandenen Karten leeren.
  (app) => {
    app.delete(app.findCollectionByNameOrId("card_areas"));
  },
);

function findOrCreateCardType(app, cardTypes, name) {
  const [existing] = app.findRecordsByFilter(
    cardTypes,
    "name = {:name}",
    "",
    1,
    0,
    { name },
  );
  if (existing) return existing;
  const record = new Record(cardTypes, { name });
  app.save(record);
  return record;
}
