// Verweise auf die Collection bleiben gültig, weil PocketBase sie über die ID speichert.
migrate(
  (app) => renameCollection(app, "card_areas", "card_equipment_areas"),
  (app) => renameCollection(app, "card_equipment_areas", "card_areas"),
);

function renameCollection(app, from, to) {
  const collection = app.findCollectionByNameOrId(from);
  collection.name = to;
  collection.indexes = [
    `CREATE UNIQUE INDEX \`idx_${to}_name\` ON \`${to}\` (\`name\`)`,
  ];
  app.save(collection);
}
