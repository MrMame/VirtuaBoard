# Collection `card_catalogue`

Katalog aller Karten. Jeder Datensatz ist eine wiederverwendbare Vorlage. Welche Karten ein Charakter
angelegt hat, steht in `character_cards`.

**Stand:** Die Collection ist noch nicht umgesetzt. Die vollständige Feldliste und die Zugriffsregeln
stehen in [FR-001](../../docs/feature-requests/FR-001-card-data-structure.md).

Diese Datei beschreibt, was PocketBase nicht selbst festhält: die Bedeutung einzelner Felder und den
Aufbau der JSON-Felder.

## Bedeutung der Felder

- `attributes` setzt Attribute eines Charakters oder legt sie neu an. Ein vorhandener Wert wird
  vollständig ersetzt, auch bei Listen.
- `attributes_modifiers` verändert vorhandene Attribute. Fehlt das Attribut oder ist es keine Zahl,
  wird der Eintrag ignoriert.
- `card_type` verweist auf einen Eintrag in `card_types`, z. B. Item, Klasse oder Fähigkeit. Das Feld
  dient nur der Einordnung und beeinflusst die Berechnung nicht.
- `sets_base_attributes` kennzeichnet Grundkarten wie Rasse oder Klasse. Ihre `attributes` wirken vor
  denen aller anderen Karten. Auf `attributes_modifiers` hat das Feld keinen Einfluss.

Die Reihenfolge der Wirkung und die Berechnung der Endwerte beschreibt
[FR-003](../../docs/feature-requests/FR-003-attribute-calculation.md).

## Format von `attributes`

Liste von Objekten:

| Schlüssel | Typ                        | Inhalt             |
| --------- | -------------------------- | ------------------ |
| `name`    | Text                       | Name des Attributs |
| `value`   | Zahl, Text, Ja/Nein, Liste | gesetzter Wert     |

```json
[
  { "name": "Stärke", "value": 5 },
  { "name": "Fliegen", "value": true },
  { "name": "Resistenzen", "value": ["Feuer", "Gift"] }
]
```

## Format von `attributes_modifiers`

Liste von Objekten:

| Schlüssel | Typ  | Inhalt                                        |
| --------- | ---- | --------------------------------------------- |
| `name`    | Text | Name des Attributs                            |
| `op`      | Text | Rechenart, vorerst nur `add`                  |
| `value`   | Zahl | Änderung, negative Zahlen verringern den Wert |

```json
[
  { "name": "Stärke", "op": "add", "value": 3 },
  { "name": "Geschwindigkeit", "op": "add", "value": -2 }
]
```

Das Feld `op` hält die Struktur für weitere Rechenarten offen.

## Attributnamen

- Attributnamen sind freier Text, es gibt keine zentrale Attributliste.
- Beim Vergleich werden Groß-/Kleinschreibung und Leerzeichen am Rand ignoriert: `" stärke "` und
  `"Stärke"` sind dasselbe Attribut.

## Prüfung

PocketBase prüft den Aufbau der JSON-Felder nicht von selbst. Laut FR-001 soll ein Hook in
`backend/pb_hooks/` Karten mit fehlerhaften Einträgen beim Speichern ablehnen. Leere Felder und leere
Listen sind erlaubt.
