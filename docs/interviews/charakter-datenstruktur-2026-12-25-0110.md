# Interview: Charakter-Datenstruktur in der Datenbank

- **Datum:** 2026-12-25
- **Status:** vom Nutzer bestätigt
- **Grundlage:** `docs/game_descriptions/`, `REQUIREMENTS.md`,
  [Karten-Interview](karten-datenstruktur-2026-12-25-0049.md)

## Ergebnis

**Grundprinzip:** Ein Charakter hat keine eigenen Attribute. Alle Werte stammen aus angelegten
Karten, auch Rasse, Klasse und Schaden. Zwischen Helden und Monstern wird nicht unterschieden.

### Collection `characters`

| Feld          | Typ         | Inhalt                                  |
| ------------- | ----------- | --------------------------------------- |
| `id`          | automatisch | eindeutige Kennung                      |
| `name`        | Text        | Name des Charakters (Pflicht)           |
| `picture`     | Datei       | Porträt                                 |
| `description` | Text        | Freitext, für Spieler sichtbar          |
| `tags`        | JSON        | freie Schlagwörter, z. B. Held, Monster |
| `is_visible`  | Ja/Nein     | Freigabe für Spieler                    |
| `is_template` | Ja/Nein     | Vorlage, z. B. „Goblin“                 |

### Ergänzungen zur Kartenstruktur

- `cards.is_base` (Ja/Nein) kennzeichnet Grundkarten wie Rasse oder Klasse.
- `character_cards.quantity` (Zahl) gibt an, wie oft die Karte angelegt ist.

Die vollständigen Collections `cards` und `character_cards` stehen im Karten-Interview.

### Beispiel Thorin

| Karte              | Wirkung               | Stärke | Leben | Leben max |
| ------------------ | --------------------- | ------ | ----- | --------- |
| Zwerg (Grundkarte) | setzt alle drei Werte | 5      | 10    | 10        |
| Schwert            | setzt Stärke = 10     | 10     | 10    | 10        |
| Wunde ×3           | Leben -1              | 10     | 7     | 10        |

## Regeln

1. **Berechnung (im Frontend):** Erst wirken die `attributes` der Grundkarten, dann die
   `attributes` der übrigen Karten, zuletzt alle `modifiers` mal Anzahl. Innerhalb einer Stufe
   gilt die zuletzt angelegte Karte.
2. **Schaden:** Schaden ist eine Karte, z. B. „Wunde“ (Leben -1). Die Höhe steht in `quantity`;
   Heilen verringert sie.
3. **Lebenspunkte:** „Leben“ und „Leben max“ sind zwei normale Attribute. Die App kennt keinen
   Zusammenhang und begrenzt nichts.
4. **Vorlagen:** Beim Erstellen aus einer Vorlage werden Charakter und angelegte Karten kopiert.
   Spätere Änderungen an der Vorlage wirken nicht auf die Kopien, Änderungen an den Karten selbst
   schon.
5. **Sichtbarkeit:** Spieler sehen nur freigegebene Charaktere, die keine Vorlagen sind, und nur
   deren Karten. Schreiben darf nur der Dungeonmaster.
6. **Anzeige:** Attribute der Grundkarten stehen zuerst, in der Reihenfolge ihrer Liste an der
   Karte. Danach folgen neue Attribute der übrigen Karten nach Anlegezeitpunkt.

## Bestätigte Annahmen

- Pro Charakter und Karte gibt es einen Datensatz in `character_cards`. Erneutes Anlegen erhöht
  `quantity`, der Anlegezeitpunkt bleibt. Bei Anzahl 0 wird die Zuordnung gelöscht.
- Neue Charaktere und Kopien sind zunächst verborgen.
- Ein Charakter darf beliebig viele oder keine Grundkarten haben. Die App prüft nicht auf doppelte
  Rassen.
- Mit einem Charakter werden seine Kartenzuordnungen gelöscht, die Karten im Katalog bleiben.
- Nur `name` ist Pflicht und muss nicht eindeutig sein.

## Verworfene Alternativen

- Eigene Grundwerte am Charakter, als JSON-Feld oder eigene Collection (stattdessen Grundkarten)
- Anpassungsliste oder aktueller Wert am Charakter für Schaden (stattdessen Schaden als Karte)
- Attribut mit eingebautem Maximum
- Rangzahl pro Karte (stattdessen `is_base`)
- Eigene Collection für Vorlagen (stattdessen `is_template`)
- Freigabe einzelner Attribute
- Sortierposition am Charakter
