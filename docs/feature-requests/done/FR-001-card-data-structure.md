# Card Catalogue: Karten-Datenstruktur (`card_catalogue`, `card_types`, `card_pictures`)

- **Status:** done (2026-12-27 12:08)
- **Priorität:** hoch
- **Reihenfolge:** 2
- **Erstellt:** 2026-12-25
- **Abhängig von:** nichts
- **Quelle:** [Karten-Interview](../../interviews/karten-datenstruktur-2026-12-25-0049.md)

## Ziel

Karten sind das Kernelement des Spiels: Alle Werte eines Charakters stammen aus angelegten Karten.
Dafür braucht die Datenbank einen Katalog (Card Catalogue), in dem jede Karte eine wiederverwendbare
Vorlage ist.

## Anforderungen

### Collection `card_catalogue` ✅ done (2026-12-27 11:37)

Am 2026-12-27 gegenüber dem Interview geändert: `cards` heißt jetzt `card_catalogue`, `big_picture`
heißt `card_front_picture`, `is_base` heißt `sets_base_attributes`, `modifiers` heißt
`attributes_modifiers`. Neu sind `card_back_picture` und `card_type`. Die drei Bildfelder sind seitdem
Verweise auf `card_pictures` statt eigener Dateien, damit dasselbe Bild nur einmal hochgeladen wird.

| Feld                   | Typ                         | Inhalt                                                            |
| ---------------------- | --------------------------- | ----------------------------------------------------------------- |
| `id`                   | automatisch                 | eindeutige Kennung                                                |
| `name`                 | Text                        | Name der Karte (Pflicht, nicht eindeutig)                         |
| `description`          | Text                        | lesbare Beschreibung                                              |
| `small_picture`        | Verweis auf `card_pictures` | kleines Symbol der Karte                                          |
| `card_front_picture`   | Verweis auf `card_pictures` | Vorderseite, Bild bedeckt die gesamte Karte                       |
| `card_back_picture`    | Verweis auf `card_pictures` | Rückseite, Bild bedeckt die gesamte Karte                         |
| `card_type`            | Verweis auf `card_types`    | Art der Karte, höchstens eine, z. B. Item (optional)              |
| `tags`                 | JSON                        | freie Schlagwörter                                                |
| `sets_base_attributes` | Ja/Nein                     | Grundkarte wie Rasse oder Klasse, ihre `attributes` wirken zuerst |
| `attributes_modifiers` | JSON                        | Liste, verändert vorhandene Attribute                             |
| `attributes`           | JSON                        | Liste, setzt Attribute oder legt sie neu an                       |

Den Aufbau von `attributes` und `attributes_modifiers`, die erlaubten Werttypen und Rechenarten sowie
die Regeln für Attributnamen beschreibt
[card_catalogue.md](../../../backend/docs/card_catalogue.md).

### Collection `card_types` ✅ done (2026-12-27 11:37)

Liste der verfügbaren Kartentypen. Die Migration legt als Anfangsbestand Item, Klasse, Rasse,
Fähigkeit und Zustand (z. B. „Wunde“) an. Der Dungeonmaster kann die Liste danach frei ändern.

| Feld   | Typ         | Inhalt                                   |
| ------ | ----------- | ---------------------------------------- |
| `id`   | automatisch | eindeutige Kennung                       |
| `name` | Text        | Name des Kartentyps (Pflicht, eindeutig) |

### Collection `card_pictures` ✅ done (2026-12-27 12:00)

Gemeinsame Bilderliste. Jedes Bild wird einmal hochgeladen und kann an beliebig vielen Karten und in
allen drei Bildfeldern verwendet werden.

| Feld      | Typ         | Inhalt                                                           |
| --------- | ----------- | ---------------------------------------------------------------- |
| `id`      | automatisch | eindeutige Kennung                                               |
| `name`    | Text        | Name des Bildes, z. B. „Rückseite Standard“ (Pflicht, eindeutig) |
| `picture` | Datei       | PNG, JPEG, WebP oder GIF, höchstens 10 MB (Pflicht)              |

### Regeln ✅ done (2026-12-27 11:37)

- Nur der Dungeonmaster darf Karten anlegen, ändern und löschen, und nur er sieht den ganzen Katalog.
- Für `card_types` und `card_pictures` gelten dieselben Zugriffsrechte wie für `card_catalogue`.
- `card_type` dient nur der Einordnung und beeinflusst die Berechnung nicht. Ob eine Karte
  Grundwerte setzt, bestimmt allein `sets_base_attributes`.
- Wird ein Kartentyp gelöscht, bleiben seine Karten erhalten und haben danach keinen Typ.
- Alle drei Bildfelder einer Karte sind optional.
- Wird die Datei eines Bildes ausgetauscht, zeigen alle Karten mit diesem Bild die neue Datei.
- Wird ein Bild gelöscht, bleiben seine Karten erhalten, das Bildfeld ist danach leer.
- Bilder sind über ihre direkte Adresse ohne Anmeldung abrufbar.

### Prüfung der JSON-Felder ✅ done (2026-12-27 11:37)

PocketBase prüft den Aufbau von `attributes` und `attributes_modifiers` nicht von selbst. Das
übernimmt ein PocketBase-Hook in `backend/pb_hooks/`, beim Anlegen und beim Ändern einer Karte. Er
greift bei Änderungen über das Frontend, die API und die Admin-Oberfläche.

- Maßgeblich ist das Format in [card_catalogue.md](../../../backend/docs/card_catalogue.md).
- Leere Felder und leere Listen sind erlaubt.
- Bei einem Fehler wird die Karte nicht gespeichert. Die Meldung nennt das Feld und den fehlerhaften
  Eintrag.

### Konto des Dungeonmasters ✅ done (2026-12-27 11:37)

Entschieden am 2026-12-25:

- Der Dungeonmaster meldet sich über ein Konto in der Collection `users` an, nicht als Superuser.
  So braucht das Frontend keinen Vollzugriff auf die Datenbank.
- Die Selbstregistrierung ist gesperrt: Nur ein Superuser kann Konten in `users` anlegen, z. B. in
  der Admin-Oberfläche.
- Jedes Konto in `users` hat die Rechte des Dungeonmasters. Spieler erhalten kein Konto.

Die Leserechte der Spieler hängen von den Charakteren ab und folgen in
[FR-002-character-data-structure.md](../FR-002-character-data-structure.md). Bis dahin haben Spieler keinen Zugriff.

## Akzeptanzkriterien

- [x] Eine Migration in `backend/pb_migrations/` legt `card_catalogue`, `card_types` und `card_pictures` in
      einer leeren Datenbank an. (done 2026-12-27 11:37)
- [x] Nach der Migration enthält `card_types` genau die Typen Item, Klasse, Rasse, Fähigkeit und Zustand. (done 2026-12-27 11:37)
- [x] Eine Karte nur mit `name` lässt sich speichern, eine ohne `name` wird abgelehnt. (done 2026-12-27 11:37)
- [x] Eine Karte mit gültigen Einträgen in `attributes` und `attributes_modifiers` lässt sich speichern. (done 2026-12-27 11:37)
- [x] Abgelehnt wird eine Karte, wenn eines der beiden Felder keine Liste ist, ein Eintrag keinen
      `name` oder keinen `value` hat oder `value` einen nicht erlaubten Typ hat. (done 2026-12-27 11:37)
- [x] Abgelehnt wird ein Eintrag in `attributes_modifiers`, wenn `op` fehlt oder nicht `add` ist. (done 2026-12-27 11:37)
- [x] Die Prüfung greift beim Anlegen und beim Ändern, auch in der Admin-Oberfläche. (done 2026-12-27 12:08)
- [x] Zwei Karten dürfen denselben Namen haben. (done 2026-12-27 11:37)
- [x] Ein Kartentyp ohne `name` oder mit einem bereits vergebenen Namen wird abgelehnt. (done 2026-12-27 11:37)
- [x] Nach dem Löschen eines Kartentyps sind seine Karten noch vorhanden, `card_type` ist leer. (done 2026-12-27 11:37)
- [x] Ohne Anmeldung lassen sich Karten, Kartentypen und Bilder über die API weder lesen noch schreiben. (done 2026-12-27 11:37)
- [x] Eine Migration sperrt die Selbstregistrierung: Ohne Superuser-Anmeldung lässt sich über die
      API kein Konto in `users` anlegen. (done 2026-12-27 11:37)
- [x] Mit einem Konto aus `users` lassen sich Karten, Kartentypen und Bilder lesen, anlegen, ändern und löschen. (done 2026-12-27 11:37)
- [x] Ein Kartenbild lässt sich ohne Anmeldung über seine direkte Adresse abrufen. (done 2026-12-27 11:37)
- [x] Zwei Karten können in allen drei Bildfeldern auf dasselbe Bild verweisen. Nach dem Austauschen der Datei liefern beide das neue Bild. (done 2026-12-27 12:00)
- [x] Nach dem Löschen eines Bildes sind seine Karten noch vorhanden, das Bildfeld ist leer. (done 2026-12-27 12:00)
- [x] Abgelehnt werden ein Bild ohne Namen, mit vergebenem Namen, ohne Datei oder mit einer Datei, die kein Bild ist, und eine Karte mit unbekanntem Bildverweis. (done 2026-12-27 12:00)

## Offene Punkte

- keine

## Nicht Teil dieses Requests

- Oberfläche zum Verwalten der Karten
- Im Interview verworfen: zentrale Collection für Attributnamen, eigene Collection für
  Karteneffekte, Feld für DM-Notiz. Das dort ebenfalls verworfene Feld für die Kategorie kommt
  seit 2026-12-27 als `card_type` doch.
