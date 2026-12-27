// Jedes Porträt wird einmal in character_pictures gespeichert. Charaktere verweisen darauf,
// damit dasselbe Bild nicht mehrfach hochgeladen wird.
migrate(
  (app) => {
    const dungeonMasterOnly = '@request.auth.collectionName = "users"';
    const writeRules = {
      createRule: dungeonMasterOnly,
      updateRule: dungeonMasterOnly,
      deleteRule: dungeonMasterOnly,
    };
    const pictures = new Collection({
      ...writeRules,
      type: "base",
      name: "character_pictures",
      listRule: dungeonMasterOnly,
      viewRule: dungeonMasterOnly,
      fields: [
        { type: "text", name: "name", required: true, presentable: true },
        {
          type: "file",
          name: "picture",
          required: true,
          presentable: true,
          maxSelect: 1,
          maxSize: 10 * 1024 * 1024,
          mimeTypes: ["image/png", "image/jpeg", "image/webp", "image/gif"],
          // Ohne Anmeldung über die direkte Adresse abrufbar.
          protected: false,
        },
      ],
      indexes: [
        "CREATE UNIQUE INDEX `idx_character_pictures_name` ON `character_pictures` (`name`)",
      ],
    });
    app.save(pictures);

    const readCharacters = `${dungeonMasterOnly} || (is_visible = true && is_template = false)`;
    const characters = new Collection({
      ...writeRules,
      type: "base",
      name: "character_catalogue",
      listRule: readCharacters,
      viewRule: readCharacters,
      fields: [
        { type: "text", name: "name", required: true, presentable: true },
        {
          type: "relation",
          name: "picture",
          collectionId: pictures.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { type: "text", name: "description" },
        { type: "json", name: "tags" },
        { type: "bool", name: "is_visible" },
        { type: "bool", name: "is_template" },
      ],
    });
    app.save(characters);

    // Erst jetzt möglich: Die Regel braucht den Verweis aus character_catalogue. ?= prüft beide
    // Bedingungen am selben Charakter.
    const readPictures =
      `${dungeonMasterOnly} || (character_catalogue_via_picture.is_visible ?= true` +
      " && character_catalogue_via_picture.is_template ?= false)";
    pictures.listRule = readPictures;
    pictures.viewRule = readPictures;
    app.save(pictures);
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId("character_catalogue"));
    app.delete(app.findCollectionByNameOrId("character_pictures"));
  },
);
