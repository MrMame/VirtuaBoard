migrate(
  (app) => {
    const dungeonMasterOnly = '@request.auth.collectionName = "users"';
    const collection = new Collection({
      type: "base",
      name: "card_types",
      listRule: dungeonMasterOnly,
      viewRule: dungeonMasterOnly,
      createRule: dungeonMasterOnly,
      updateRule: dungeonMasterOnly,
      deleteRule: dungeonMasterOnly,
      fields: [{ type: "text", name: "name", required: true }],
      indexes: [
        "CREATE UNIQUE INDEX `idx_card_types_name` ON `card_types` (`name`)",
      ],
    });
    app.save(collection);

    for (const name of ["Item", "Klasse", "Rasse", "Fähigkeit", "Zustand"]) {
      const record = new Record(collection);
      record.set("name", name);
      app.save(record);
    }
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId("card_types"));
  },
);
