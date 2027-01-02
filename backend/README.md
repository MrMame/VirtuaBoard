# Backend

PocketBase (SQLite, REST-API, Live-Aktualisierung, Anmeldung, Admin-Oberfläche) mit eigenem Datenbankschema
und serverseitigen Hooks. Installation und Start beschreibt die [README im Hauptordner](../README.md).

## Was umgesetzt ist

- **Kartenkatalog:** Karten mit Typ, Bildern, Attributen und Attributänderungen. Ein Hook lehnt fehlerhafte
  Attribute ab. Siehe [docs/card_catalogue.md](docs/card_catalogue.md).
- **Charaktere:** Name, Porträt, Beschreibung und Schlagwörter. Spieler sehen nur freigegebene Charaktere.
  Verbirgt der Dungeonmaster einen, meldet ein Hook ihnen das live als Löschen.
- **Karten am Charakter:** Karten liegen in Bereichen mit begrenzten Slots und lassen sich über eigene
  Endpunkte anlegen, ablegen und verschieben. Siehe [docs/character_cards.md](docs/character_cards.md).
- **Vorlagen:** Aus einem Charakter entstehen Kopien mit allen Karten. Siehe
  [docs/character_templates.md](docs/character_templates.md).
- **API-Dokumentation:** `GET /api/docs` beschreibt die ganze API im OpenAPI-Format. Siehe
  [docs/api-docs.md](docs/api-docs.md).
- **Rechte:** Jedes Konto in `users` hat die Rechte des Dungeonmasters, nur ein Superuser legt Konten an.
  Spieler lesen ohne Anmeldung.

| Eigener Endpunkt                            | Zweck                                   |
| ------------------------------------------- | --------------------------------------- |
| `GET /api/docs`                             | API-Dokumentation abrufen               |
| `POST /api/character-cards/attach`          | Karte anlegen                           |
| `POST /api/character-cards/detach`          | Karte ablegen                           |
| `POST /api/character-cards/move`            | Karte in einen anderen Bereich schieben |
| `POST /api/characters/create-from-template` | Charakter aus einer Vorlage erstellen   |

| Collection             | Inhalt                                                |
| ---------------------- | ----------------------------------------------------- |
| `card_catalogue`       | Karten                                                |
| `card_types`           | Kartentypen, z. B. Item oder Rasse                    |
| `card_pictures`        | Kartenbilder                                          |
| `character_catalogue`  | Charaktere und Vorlagen                               |
| `character_pictures`   | Porträts                                              |
| `character_cards`      | welche Karte bei welchem Charakter in welchem Bereich |
| `card_equipment_areas` | Bereiche, z. B. Gürtel oder Rucksack                  |
| `users`                | Konten des Dungeonmasters                             |

## Projektstruktur

```
backend/
  README.md                     diese Übersicht
  docs/                         Einzelheiten je Thema
    api-docs.md                 /api/docs verwenden, Schemas schreiben
    card_catalogue.md           Felder und Attributformate der Karten
    character_cards.md          Bereiche, Slots, Anlegen, Ablegen, Verschieben, Leserechte
    character_templates.md      Kopien aus Vorlagen
  pb_hooks/                     serverseitiger Code, läuft in der JS-Engine von PocketBase
    api_docs.pb.js              Endpunkt /api/docs
    card_catalogue.pb.js        prüft Karten beim Speichern
    character_cards.pb.js       Endpunkte für Karten am Charakter, prüft Bereiche beim Speichern
    character_templates.pb.js   Endpunkt zum Kopieren von Vorlagen
    character_visibility.pb.js  meldet Spielern live, wenn ein Charakter verborgen wird
    lib/                        Logik der Hooks
      access-rules.js           ordnet Zugriffsregeln ein (offen, Anmeldung, Superuser)
      api-docs.js               sammelt Collections, Routen und Schemas für /api/docs
      card-area-rules.js        Regeln für Slots und Kartentyp eines Bereichs
      card-format.js            prüft attributes und attributes_modifiers
      character-cards.js        Karten anlegen, ablegen, verschieben
      character-templates.js    Charaktere aus Vorlagen erstellen
      character-visibility.js   schickt das Ereignis an alle Verbindungen ohne Anmeldung
      openapi-collections.js    beschreibt Datensatz-Endpunkte und Anmeldung
      openapi-document.js       baut das OpenAPI-Dokument zusammen
      openapi-fields.js         übersetzt Felder in OpenAPI-Schemas
      request-schema.js         prüft Eingaben anhand eines Schemas
      route-scanner.js          findet routerAdd-Aufrufe in den Hook-Dateien
      template-names.js         nummeriert Namen von Kopien
      schemas/                  Schemas für Eingabeprüfung und /api/docs
        api-docs.js             GET /api/docs
        card-catalogue.js       Format von attributes und attributes_modifiers
        character-cards.js      attach, detach, move
        characters.js           create-from-template
  pb_migrations/                Datenbankschema, wird beim Start eingespielt
    1798329600_create_card_types.js              Kartentypen mit Startwerten
    1798329601_create_card_catalogue.js          Kartenkatalog
    1798329602_lock_users_registration.js        sperrt die Selbstregistrierung
    1798329603_create_card_pictures.js           Kartenbilder als eigene Collection
    1798329604_create_character_catalogue.js     Charaktere und Porträts
    1798329605_create_character_cards.js         Karten am Charakter
    1798329606_allow_players_to_read_cards.js    Leserechte der Spieler für Karten
    1798329607_create_card_areas.js              Bereiche mit Startwerten, Kartentyp „Gold“
    1798329608_add_area_to_character_cards.js    Bereich je Zuordnung
    1798329609_rename_card_areas.js              benennt card_areas in card_equipment_areas um
    1798329610_rename_character_cards_area.js    benennt area in equipment_area um
    1798329611_allow_svg_pictures.js             erlaubt SVG bei Kartenbildern und Porträts
  tests/                        Tests, laufen mit einer Wegwerf-Datenbank
    test_backend_main.mjs       startet alle *.test.mjs (npm run test:backend)
    test-pocketbase-login.mjs   prüft die Anmeldung mit .env (npm run test:backend:login)
    pocketbase-test-server.mjs  startet PocketBase für Tests
    api-test-client.mjs         Anfragen, Anmeldung und Testbilder
    card-format-examples.mjs    Beispiele für attributes und attributes_modifiers
    access-rules.test.mjs       Einordnung der Zugriffsregeln
    api-docs-api.test.mjs       /api/docs, Antworten passen zu den Schemas
    api-schemas.test.mjs        jeder eigene Endpunkt hat ein Schema und umgekehrt
    card-area-rules.test.mjs    Regeln für Slots und Kartentyp
    card-areas-api.test.mjs     Bereiche, Anlegen, Ablegen, Verschieben über die API
    card-areas-migration.test.mjs  Hin- und Rückweg der Migrationen der Bereiche
    card-catalogue-api.test.mjs    Kartenkatalog, Kartentypen und Bilder über die API
    card-format.test.mjs        Meldungen der Attributprüfung
    card-format-schema.test.mjs Hook und Schema beurteilen Attribute gleich
    character-catalogue-api.test.mjs    Charaktere, Porträts und Leserechte über die API
    character-templates-api.test.mjs    Kopien aus Vorlagen über die API
    openapi-fields.test.mjs     Übersetzung der Feldtypen
    realtime-api.test.mjs       Live-Ereignisse für Spieler, auch beim Verbergen und Freigeben
    request-schema.test.mjs     Prüfung der Eingaben
    route-scanner.test.mjs      Suche nach routerAdd
    svg-pictures-api.test.mjs   SVG-Bilder über die API, Rückweg der Migration
    template-names.test.mjs     Nummerierung der Kopien
  pb_data/                      Datenbank und Uploads (nicht im Git)
  pocketbase(.exe)              Programm aus npm run setup:pb (nicht im Git)
```
