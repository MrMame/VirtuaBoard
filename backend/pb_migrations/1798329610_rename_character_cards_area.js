migrate(
  (app) => renameAreaField(app, "area", "equipment_area"),
  (app) => renameAreaField(app, "equipment_area", "area"),
);

function renameAreaField(app, from, to) {
  const collection = app.findCollectionByNameOrId("character_cards");
  collection.fields.getByName(from).name = to;
  collection.indexes = [
    `CREATE UNIQUE INDEX \`idx_character_cards_character_card_${to}\` ON \`character_cards\` (\`character\`, \`card\`, \`${to}\`)`,
    "CREATE INDEX `idx_character_cards_card` ON `character_cards` (`card`)",
    `CREATE INDEX \`idx_character_cards_${to}\` ON \`character_cards\` (\`${to}\`)`,
  ];
  app.save(collection);
}
