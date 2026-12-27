# Character Catalogue: Charakter-Datenstruktur (`character_catalogue`, `character_cards`)

- **Status:** offen
- **Priorität:** hoch
- **Reihenfolge:** 3
- **Erstellt:** 2026-12-25
- **Abhängig von:** [FR-001-card-data-structure.md](done/FR-001-card-data-structure.md)
- **Quelle:** [Charakter-Interview](../interviews/charakter-datenstruktur-2026-12-25-0110.md),
  [Karten-Interview](../interviews/karten-datenstruktur-2026-12-25-0049.md)

## Ziel

Charaktere und ihre angelegten Karten werden gespeichert. Ein Charakter hat keine eigenen
Attribute, auch Rasse, Klasse und Schaden sind Karten. Zwischen Helden und Monstern wird nicht
unterschieden.

## Anforderungen

### Collection `character_catalogue`

Am 2026-12-27 gegenüber dem Interview geändert: `characters` heißt jetzt `character_catalogue`.

| Feld          | Typ         | Inhalt                                         |
| ------------- | ----------- | ---------------------------------------------- |
| `id`          | automatisch | eindeutige Kennung                             |
| `name`        | Text        | Name des Charakters (Pflicht, nicht eindeutig) |
| `picture`     | Datei       | Porträt                                        |
| `description` | Text        | Freitext, für Spieler sichtbar                 |
| `tags`        | JSON        | freie Schlagwörter, z. B. Held, Monster        |
| `is_visible`  | Ja/Nein     | Freigabe für Spieler, anfangs Nein             |
| `is_template` | Ja/Nein     | Vorlage, z. B. „Goblin“                        |

### Collection `character_cards`

| Feld        | Typ                               | Inhalt                         |
| ----------- | --------------------------------- | ------------------------------ |
| `character` | Verweis auf `character_catalogue` | Träger der Karte               |
| `card`      | Verweis auf `card_catalogue`      | angelegte Karte                |
| `quantity`  | Zahl                              | wie oft die Karte angelegt ist |
| `created`   | automatisch                       | Anlegezeitpunkt                |

### Karten anlegen und ablegen

- Pro Charakter und Karte gibt es höchstens einen Datensatz.
- Erneutes Anlegen erhöht `quantity`, `created` bleibt unverändert.
- Ablegen verringert `quantity`. Bei Anzahl 0 wird der Datensatz gelöscht.
- Schaden ist eine Karte, z. B. „Wunde“ (Leben -1). `quantity` gibt die Höhe an, Heilen verringert
  sie.
- Ein Charakter darf beliebig viele oder keine Grundkarten haben. Doppelte Rassen werden nicht
  geprüft.

### Löschen

- Mit einem Charakter werden seine Kartenzuordnungen gelöscht, die Karten im Katalog bleiben.
- Das Löschen einer Karte entfernt sie von allen Charakteren, die Charaktere bleiben.

### Sichtbarkeit

- Schreiben darf nur der Dungeonmaster. Er sieht alles. Sein Konto liegt in `users`, siehe
  [FR-001-card-data-structure.md](done/FR-001-card-data-structure.md), Abschnitt „Konto des Dungeonmasters“.
- Spieler sehen ohne Anmeldung nur Charaktere mit `is_visible = true` und `is_template = false`.
- Spieler sehen nur die Kartenzuordnungen dieser Charaktere und nur die Karten in `card_catalogue`, die an
  mindestens einem von ihnen liegen.
- Spieler dürfen alle Kartentypen in `card_types` lesen, damit sie den Typ einer sichtbaren Karte
  sehen.
- Spieler dürfen in `card_pictures` nur Bilder lesen, auf die eine für sie sichtbare Karte verweist.

## Akzeptanzkriterien

- [ ] Migrationen in `backend/pb_migrations/` legen beide Collections an und ergänzen die
      Leseregeln von `card_catalogue`, `card_types` und `card_pictures`.
- [ ] Ein zweiter Datensatz für dieselbe Kombination aus Charakter und Karte wird abgelehnt.
- [ ] Zweimaliges Anlegen ergibt einen Datensatz mit `quantity` 2 und unverändertem `created`.
- [ ] Ablegen des letzten Exemplars löscht den Datensatz.
- [ ] Beide Löschregeln sind geprüft.
- [ ] Ohne Anmeldung sind verborgene Charaktere und Vorlagen samt ihren Zuordnungen nicht abrufbar.
- [ ] Eine Karte, die nur an einer freigegebenen Vorlage und an einem verborgenen Charakter liegt,
      ist für Spieler nicht abrufbar. Beide Bedingungen müssen am selben Charakter erfüllt sein.
- [ ] Ohne Anmeldung ist der Kartentyp einer sichtbaren Karte abrufbar.
- [ ] Ohne Anmeldung sind die Bilder einer sichtbaren Karte abrufbar, Datensätze anderer Bilder nicht.
- [ ] Ohne Anmeldung ist kein Schreibzugriff möglich.
- [ ] Mit einem Konto aus `users` sind alle Datensätze lesbar und schreibbar.

## Offene Punkte

- **Live-Aktualisierung bei Freigabe:** `REQUIREMENTS.md` verlangt sofortige Aktualisierung bei
  allen Teilnehmern. Wird ein Charakter verborgen, erhalten Spieler von PocketBase voraussichtlich
  kein Ereignis, weil sie den Datensatz nicht mehr lesen dürfen. Beim Freigeben ändern sich
  Zuordnungen und Karten selbst nicht und müssen nachgeladen werden. Das Verhalten ist vor der
  Umsetzung der Spieleransicht zu prüfen.

## Nicht Teil dieses Requests

- Berechnung der Endwerte: [FR-003-attribute-calculation.md](FR-003-attribute-calculation.md)
- Kopieren von Vorlagen: [FR-004-character-templates.md](FR-004-character-templates.md)
- Oberflächen für Spieler und Dungeonmaster
- Im Interview verworfen: Grundwerte oder Schaden am Charakter, Freigabe einzelner Attribute,
  Sortierposition am Charakter, Aktiv-Schalter, Notiz und manuelle Sortierung an der angelegten
  Karte
