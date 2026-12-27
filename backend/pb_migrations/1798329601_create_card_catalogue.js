migrate(
  (app) => {
    const dungeonMasterOnly = '@request.auth.collectionName = "users"';
    // Ohne Anmeldung über die direkte Adresse abrufbar (protected: false).
    const picture = {
      type: "file",
      maxSelect: 1,
      maxSize: 10 * 1024 * 1024,
      mimeTypes: ["image/png", "image/jpeg", "image/webp", "image/gif"],
      protected: false,
    };
    const collection = new Collection({
      type: "base",
      name: "card_catalogue",
      listRule: dungeonMasterOnly,
      viewRule: dungeonMasterOnly,
      createRule: dungeonMasterOnly,
      updateRule: dungeonMasterOnly,
      deleteRule: dungeonMasterOnly,
      fields: [
        { type: "text", name: "name", required: true },
        { type: "text", name: "description" },
        { ...picture, name: "small_picture" },
        { ...picture, name: "card_front_picture" },
        { ...picture, name: "card_back_picture" },
        {
          type: "relation",
          name: "card_type",
          collectionId: app.findCollectionByNameOrId("card_types").id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { type: "json", name: "tags" },
        { type: "bool", name: "sets_base_attributes" },
        { type: "json", name: "attributes_modifiers" },
        { type: "json", name: "attributes" },
      ],
    });
    app.save(collection);
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId("card_catalogue"));
  },
);
