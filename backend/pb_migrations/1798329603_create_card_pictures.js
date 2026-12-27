// Jedes Kartenbild wird einmal in card_pictures gespeichert. Karten verweisen darauf, statt
// eigene Dateien zu enthalten.
const CARD_PICTURE_FIELDS = [
  "small_picture",
  "card_front_picture",
  "card_back_picture",
];
// Ohne Anmeldung über die direkte Adresse abrufbar (protected: false).
const PICTURE_FILE = {
  maxSelect: 1,
  maxSize: 10 * 1024 * 1024,
  mimeTypes: ["image/png", "image/jpeg", "image/webp", "image/gif"],
  protected: false,
};

migrate(
  (app) => {
    const dungeonMasterOnly = '@request.auth.collectionName = "users"';
    const pictures = new Collection({
      type: "base",
      name: "card_pictures",
      listRule: dungeonMasterOnly,
      viewRule: dungeonMasterOnly,
      createRule: dungeonMasterOnly,
      updateRule: dungeonMasterOnly,
      deleteRule: dungeonMasterOnly,
      fields: [
        { type: "text", name: "name", required: true, presentable: true },
        {
          ...PICTURE_FILE,
          type: "file",
          name: "picture",
          required: true,
          presentable: true,
        },
      ],
      indexes: [
        "CREATE UNIQUE INDEX `idx_card_pictures_name` ON `card_pictures` (`name`)",
      ],
    });
    app.save(pictures);

    replaceCardPictureFields(
      app,
      (name) =>
        new RelationField({
          name,
          collectionId: pictures.id,
          maxSelect: 1,
          cascadeDelete: false,
        }),
    );
  },
  (app) => {
    replaceCardPictureFields(
      app,
      (name) => new FileField({ ...PICTURE_FILE, name }),
    );
    app.delete(app.findCollectionByNameOrId("card_pictures"));
  },
);

// Zweimal speichern: Die neuen Felder heißen wie die alten, haben aber einen anderen Typ.
function replaceCardPictureFields(app, createField) {
  const cards = app.findCollectionByNameOrId("card_catalogue");
  for (const name of CARD_PICTURE_FIELDS) {
    cards.fields.removeByName(name);
  }
  app.save(cards);

  // Hinter description einfügen, damit die Reihenfolge der Felder gleich bleibt.
  const position =
    cards.fields.fieldNames().findIndex((name) => name === "description") + 1;
  CARD_PICTURE_FIELDS.forEach((name, index) => {
    cards.fields.addAt(position + index, createField(name));
  });
  app.save(cards);
}
