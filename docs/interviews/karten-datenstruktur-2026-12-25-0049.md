# Interview: Karten-Datenstruktur in der Datenbank

- **Datum:** 2026-12-25
- **Status:** vom Nutzer bestätigt
- **Grundlage:** `docs/game_descriptions/`, `REQUIREMENTS.md`
- **Angepasst:** 2026-12-25 nach dem [Charakter-Interview](charakter-datenstruktur-2026-12-25-0110.md): Felder `is_base` und
  `quantity`, Regeln zu Berechnung, Reihenfolge, Mehrfachanlegen und Sichtbarkeit

## Ergebnis

### Collection `cards` (Katalog, jede Karte ist eine Vorlage)

| Feld            | Typ         | Inhalt                                         |
| --------------- | ----------- | ---------------------------------------------- |
| `id`            | automatisch | eindeutige Kennung                             |
| `name`          | Text        | Name der Karte (Pflicht)                       |
| `description`   | Text        | lesbare Beschreibung                           |
| `small_picture` | Datei       | kleines Symbol der Karte                       |
| `big_picture`   | Datei       | Bild, das die gesamte Karte bedeckt            |
| `tags`          | JSON        | freie Schlagwörter                             |
| `is_base`       | Ja/Nein     | Grundkarte wie Rasse oder Klasse, wirkt zuerst |
| `modifiers`     | JSON        | Liste, verändert vorhandene Attribute          |
| `attributes`    | JSON        | Liste, setzt Attribute oder legt sie neu an    |

Beispiel für `modifiers`:

```json
[
  { "name": "Stärke", "op": "add", "value": 3 },
  { "name": "Geschwindigkeit", "op": "add", "value": -2 }
]
```

Beispiel für `attributes`:

```json
[
  { "name": "Fliegen", "value": true },
  { "name": "Resistenzen", "value": ["Feuer", "Gift"] }
]
```

### Collection `character_cards` (angelegte Karten)

| Feld        | Typ                       | Inhalt                         |
| ----------- | ------------------------- | ------------------------------ |
| `character` | Verweis auf den Charakter | Träger der Karte               |
| `card`      | Verweis auf `cards`       | angelegte Karte                |
| `quantity`  | Zahl                      | wie oft die Karte angelegt ist |
| `created`   | automatisch               | Anlegezeitpunkt                |

Dieselbe Karte darf an mehreren Charakteren und mehrfach an einem Charakter liegen. Pro Charakter
und Karte gibt es einen Datensatz; erneutes Anlegen erhöht `quantity`, der Anlegezeitpunkt bleibt.
Bei Anzahl 0 wird die Zuordnung gelöscht.

## Regeln

1. **Namen:** Attributnamen sind freier Text, es gibt keine zentrale Attributliste.
   Groß-/Kleinschreibung und Leerzeichen am Rand werden beim Vergleich ignoriert.
2. **Werttypen:** Zahl, Text, Ja/Nein und Liste.
3. **Rechenarten:** Vorerst nur `add` (plus/minus). Das Feld `op` hält die Struktur erweiterbar.
4. **Berechnung:** Das Frontend berechnet die Endwerte allein aus den angelegten Karten. Der
   Charakter hat keine eigenen Grundwerte, sie kommen aus Grundkarten. Ablegen macht die Wirkung
   einer Karte rückgängig.
5. **Reihenfolge:** Erst wirken die `attributes` der Grundkarten, dann die `attributes` der übrigen
   Karten, zuletzt alle `modifiers` mal Anzahl. Setzen zwei Karten derselben Stufe dasselbe
   Attribut, gilt die zuletzt angelegte. Beispiel: Grundkarte setzt Stärke 5, Karte A setzt 10,
   Karte B gibt +3, Ergebnis immer 13.
6. **Fehlendes Attribut:** Ein Modifikator auf ein nicht vorhandenes Attribut wird ignoriert.
7. **Ändern und Löschen:** Änderungen an einer Karte wirken sofort bei allen Trägern. Löschen
   entfernt sie von allen Charakteren.
8. **Sichtbarkeit:** Spieler sehen nur Karten, die an einem freigegebenen Charakter liegen, der
   keine Vorlage ist. Der Dungeonmaster sieht alle und darf
   als Einziger schreiben.

## Bestätigte Annahmen

- Ein Modifikator wirkt auch auf ein Attribut, das erst eine andere Karte hinzufügt.
- Modifikatoren mehrfach angelegter Karten addieren sich (zweimal +3 ergibt +6).
- Ein Modifikator auf Text, Ja/Nein oder Liste wird ignoriert.
- Eine gesetzte Liste ersetzt die alte vollständig.
- Nur `name` ist Pflicht und muss nicht eindeutig sein.
- Bilder sind über ihre direkte Adresse ohne Anmeldung abrufbar, auch bei nicht angelegten
  Karten. Die Adresse enthält zufällige Teile und ist praktisch nicht zu erraten.

## Verworfene Alternativen

- Zentrale Collection `attribute_definitions` für Attributnamen (stattdessen freier Text)
- Eigene Collection für Karteneffekte (stattdessen JSON-Felder an der Karte)
- Zusatzfelder Kategorie und DM-Notiz an der Karte
- Aktiv/inaktiv, Notiz und manuelle Sortierung an der angelegten Karte
