# Character Catalogue: Charakter-Datenstruktur (`character_catalogue`, `character_cards`)

- **Status:** done (2026-12-27 13:09)
- **Priorität:** hoch
- **Reihenfolge:** 3
- **Erstellt:** 2026-12-25
- **Abhängig von:** [FR-001-card-data-structure.md](FR-001-card-data-structure.md)
- **Quelle:** [Charakter-Interview](../../interviews/charakter-datenstruktur-2026-12-25-0110.md),
  [Karten-Interview](../../interviews/karten-datenstruktur-2026-12-25-0049.md)

## Ziel

Charaktere und ihre angelegten Karten werden gespeichert. Ein Charakter hat keine eigenen
Attribute, auch Rasse, Klasse und Schaden sind Karten. Zwischen Helden und Monstern wird nicht
unterschieden.

## Anforderungen

### Collection `character_catalogue` ✅ done (2026-12-27 13:09)

Am 2026-12-27 gegenüber dem Interview geändert: `characters` heißt jetzt `character_catalogue`.
`picture` ist seitdem ein Verweis auf `character_pictures` statt einer eigenen Datei, damit dasselbe Bild
nur einmal hochgeladen wird.

| Feld          | Typ                              | Inhalt                                         |
| ------------- | -------------------------------- | ---------------------------------------------- |
| `id`          | automatisch                      | eindeutige Kennung                             |
| `name`        | Text                             | Name des Charakters (Pflicht, nicht eindeutig) |
| `picture`     | Verweis auf `character_pictures` | Porträt (optional)                             |
| `description` | Text                             | Freitext, für Spieler sichtbar                 |
| `tags`        | JSON                             | freie Schlagwörter, z. B. Held, Monster        |
| `is_visible`  | Ja/Nein                          | Freigabe für Spieler, anfangs Nein             |
| `is_template` | Ja/Nein                          | Vorlage, z. B. „Goblin“                        |

### Collection `character_pictures` ✅ done (2026-12-27 13:09)

Am 2026-12-27 ergänzt. Gemeinsame Bilderliste der Porträts, aufgebaut wie `card_pictures`. Ein Bild kann
an beliebig vielen Charakteren verwendet werden.

| Feld      | Typ         | Inhalt                                              |
| --------- | ----------- | --------------------------------------------------- |
| `id`      | automatisch | eindeutige Kennung                                  |
| `name`    | Text        | Name des Bildes (Pflicht, eindeutig)                |
| `picture` | Datei       | PNG, JPEG, WebP oder GIF, höchstens 10 MB (Pflicht) |

- Wird die Datei ausgetauscht, zeigen alle Charaktere mit diesem Bild die neue Datei.
- Wird ein Bild gelöscht, bleiben seine Charaktere erhalten, `picture` ist danach leer.
- Bilder sind über ihre direkte Adresse ohne Anmeldung abrufbar.

### Collection `character_cards` ✅ done (2026-12-27 13:09)

| Feld        | Typ                               | Inhalt                         |
| ----------- | --------------------------------- | ------------------------------ |
| `character` | Verweis auf `character_catalogue` | Träger der Karte               |
| `card`      | Verweis auf `card_catalogue`      | angelegte Karte                |
| `quantity`  | Zahl                              | wie oft die Karte angelegt ist |
| `created`   | automatisch                       | Anlegezeitpunkt                |

### Karten anlegen und ablegen ✅ done (2026-12-27 13:09)

- Entschieden am 2026-12-27: An- und Ablegen läuft über eigene Routen im Backend, siehe
  [character_cards.md](../../../backend/docs/character_cards.md). Eine Anzahl lässt sich angeben, ohne
  Angabe gilt 1.
- Pro Charakter und Karte gibt es höchstens einen Datensatz.
- Erneutes Anlegen erhöht `quantity`, `created` bleibt unverändert.
- Ablegen verringert `quantity`. Bei Anzahl 0 wird der Datensatz gelöscht.
- Schaden ist eine Karte, z. B. „Wunde“ (Leben -1). `quantity` gibt die Höhe an, Heilen verringert
  sie.
- Ein Charakter darf beliebig viele oder keine Grundkarten haben. Doppelte Rassen werden nicht
  geprüft.

### Löschen ✅ done (2026-12-27 13:09)

- Mit einem Charakter werden seine Kartenzuordnungen gelöscht, die Karten im Katalog bleiben.
- Das Löschen einer Karte entfernt sie von allen Charakteren, die Charaktere bleiben.

### Sichtbarkeit ✅ done (2026-12-27 13:09)

- Schreiben darf nur der Dungeonmaster. Er sieht alles. Sein Konto liegt in `users`, siehe
  [FR-001-card-data-structure.md](FR-001-card-data-structure.md), Abschnitt „Konto des Dungeonmasters“.
- Spieler sehen ohne Anmeldung nur Charaktere mit `is_visible = true` und `is_template = false`.
- Spieler sehen nur die Kartenzuordnungen dieser Charaktere und nur die Karten in `card_catalogue`, die an
  mindestens einem von ihnen liegen.
- Spieler dürfen alle Kartentypen in `card_types` lesen, damit sie den Typ einer sichtbaren Karte
  sehen.
- Spieler dürfen in `card_pictures` nur Bilder lesen, auf die eine für sie sichtbare Karte verweist.
- Spieler dürfen in `character_pictures` nur Porträts von Charakteren lesen, die sie sehen dürfen.

## Akzeptanzkriterien

- [x] Migrationen in `backend/pb_migrations/` legen die drei Collections an und ergänzen die
      Leseregeln von `card_catalogue`, `card_types` und `card_pictures`. (done 2026-12-27 13:09)
- [x] Ein zweiter Datensatz für dieselbe Kombination aus Charakter und Karte wird abgelehnt. (done 2026-12-27 13:09)
- [x] Zweimaliges Anlegen ergibt einen Datensatz mit `quantity` 2 und unverändertem `created`. (done 2026-12-27 13:09)
- [x] Ablegen des letzten Exemplars löscht den Datensatz. (done 2026-12-27 13:09)
- [x] Beide Löschregeln sind geprüft. (done 2026-12-27 13:09)
- [x] Ohne Anmeldung sind verborgene Charaktere und Vorlagen samt ihren Zuordnungen nicht abrufbar. (done 2026-12-27 13:09)
- [x] Eine Karte, die nur an einer freigegebenen Vorlage und an einem verborgenen Charakter liegt,
      ist für Spieler nicht abrufbar. Beide Bedingungen müssen am selben Charakter erfüllt sein. (done 2026-12-27 13:09)
- [x] Ohne Anmeldung ist der Kartentyp einer sichtbaren Karte abrufbar. (done 2026-12-27 13:09)
- [x] Ohne Anmeldung sind die Bilder einer sichtbaren Karte abrufbar, Datensätze anderer Bilder nicht. (done 2026-12-27 13:09)
- [x] Ohne Anmeldung ist kein Schreibzugriff möglich. (done 2026-12-27 13:09)
- [x] Mit einem Konto aus `users` sind alle Datensätze lesbar und schreibbar. (done 2026-12-27 13:09)
- [x] Zwei Charaktere können auf dasselbe Porträt verweisen. Nach dem Austauschen der Datei liefern beide das neue Bild. (done 2026-12-27 13:09)
- [x] Nach dem Löschen eines Porträts sind seine Charaktere noch vorhanden, `picture` ist leer. (done 2026-12-27 13:09)
- [x] Ohne Anmeldung sind nur Porträts sichtbarer Charaktere abrufbar, Datensätze anderer Porträts nicht. (done 2026-12-27 13:09)

## Offene Punkte

- **Live-Aktualisierung bei Freigabe:** seit 2026-12-27 ein eigener Request, siehe
  [FR-006-live-visibility-updates.md](../FR-006-live-visibility-updates.md).

## Nicht Teil dieses Requests

- Berechnung der Endwerte: [FR-003-attribute-calculation.md](../FR-003-attribute-calculation.md)
- Kopieren von Vorlagen: [FR-004-character-templates.md](../FR-004-character-templates.md)
- Oberflächen für Spieler und Dungeonmaster
- Im Interview verworfen: Grundwerte oder Schaden am Charakter, Freigabe einzelner Attribute,
  Sortierposition am Charakter, Aktiv-Schalter, Notiz und manuelle Sortierung an der angelegten
  Karte
