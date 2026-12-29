// Erlaubt SVG zusätzlich zu den bisherigen Bildformaten. PocketBase liefert SVG mit einer
// Content-Security-Policy aus, die Skripte darin sperrt.
const SVG = "image/svg+xml";

migrate(
  (app) => changeMimeTypes(app, (types) => [...types, SVG]),
  // Schon gespeicherte SVGs bleiben erhalten, nur neue werden wieder abgelehnt.
  (app) =>
    changeMimeTypes(app, (types) => types.filter((type) => type !== SVG)),
);

function changeMimeTypes(app, change) {
  for (const name of ["card_pictures", "character_pictures"]) {
    const collection = app.findCollectionByNameOrId(name);
    const picture = collection.fields.getByName("picture");
    picture.mimeTypes = change([...picture.mimeTypes]);
    app.save(collection);
  }
}
