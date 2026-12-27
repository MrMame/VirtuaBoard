migrate(
  (app) => {
    const dungeonMasterOnly = '@request.auth.collectionName = "users"';
    const readRule = `${dungeonMasterOnly} || (character.is_visible = true && character.is_template = false)`;
    const collection = new Collection({
      type: "base",
      name: "character_cards",
      listRule: readRule,
      viewRule: readRule,
      createRule: dungeonMasterOnly,
      updateRule: dungeonMasterOnly,
      deleteRule: dungeonMasterOnly,
      fields: [
        {
          type: "relation",
          name: "character",
          collectionId: app.findCollectionByNameOrId("character_catalogue").id,
          required: true,
          maxSelect: 1,
          cascadeDelete: true,
        },
        {
          type: "relation",
          name: "card",
          collectionId: app.findCollectionByNameOrId("card_catalogue").id,
          required: true,
          maxSelect: 1,
          cascadeDelete: true,
        },
        {
          type: "number",
          name: "quantity",
          required: true,
          onlyInt: true,
          min: 1,
        },
        { type: "autodate", name: "created", onCreate: true, onUpdate: false },
      ],
      indexes: [
        "CREATE UNIQUE INDEX `idx_character_cards_character_card` ON `character_cards` (`character`, `card`)",
        "CREATE INDEX `idx_character_cards_card` ON `character_cards` (`card`)",
      ],
    });
    app.save(collection);
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId("character_cards"));
  },
);
