// Jede Zuordnung liegt in einem Bereich. Dieselbe Karte darf in mehreren Bereichen liegen.
const UNIQUE_CARD =
  "CREATE UNIQUE INDEX `idx_character_cards_character_card` ON `character_cards` (`character`, `card`)";
const UNIQUE_CARD_PER_AREA =
  "CREATE UNIQUE INDEX `idx_character_cards_character_card_area` ON `character_cards` (`character`, `card`, `area`)";
const AREA =
  "CREATE INDEX `idx_character_cards_area` ON `character_cards` (`area`)";
const CARD =
  "CREATE INDEX `idx_character_cards_card` ON `character_cards` (`card`)";

migrate(
  (app) => {
    const areas = app.findCollectionByNameOrId("card_areas");
    const collection = app.findCollectionByNameOrId("character_cards");
    const position = collection.fields.fieldNames().indexOf("card") + 1;
    collection.fields.addAt(
      position,
      new RelationField({
        name: "area",
        collectionId: areas.id,
        required: true,
        maxSelect: 1,
        // Verhindert zusammen mit required, dass ein Bereich mit Karten gelöscht wird.
        cascadeDelete: false,
      }),
    );
    collection.indexes = [UNIQUE_CARD_PER_AREA, CARD, AREA];
    app.save(collection);

    // Bisher wirkten alle Karten. In „Eigenschaften“ wirken sie weiter.
    const area = app.findFirstRecordByData(areas, "name", "Eigenschaften");
    app
      .db()
      .newQuery("UPDATE character_cards SET area = {:area}")
      .bind({ area: area.id })
      .execute();
  },
  (app) => {
    mergeAreas(app);
    const collection = app.findCollectionByNameOrId("character_cards");
    collection.indexes = [UNIQUE_CARD, CARD];
    collection.fields.removeByName("area");
    app.save(collection);
  },
);

// Ohne Bereich ist je Charakter und Karte nur ein Datensatz erlaubt: Der älteste bleibt und erhält
// die Summe der Anzahlen. SQL statt app.save, damit die Slotprüfung der Hooks nicht greift.
function mergeAreas(app) {
  const kept = {};
  const records = app.findRecordsByFilter("character_cards", "", "created,id");
  for (const record of records) {
    const key = `${record.getString("character")}/${record.getString("card")}`;
    if (!kept[key]) {
      kept[key] = record.id;
      continue;
    }
    app
      .db()
      .newQuery(
        "UPDATE character_cards SET quantity = quantity + {:quantity} WHERE id = {:id}",
      )
      .bind({ quantity: record.getInt("quantity"), id: kept[key] })
      .execute();
    app
      .db()
      .newQuery("DELETE FROM character_cards WHERE id = {:id}")
      .bind({ id: record.id })
      .execute();
  }
}
