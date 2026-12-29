# Collection `card_catalogue`

Katalog aller Karten. Jeder Datensatz ist eine wiederverwendbare Vorlage. Welche Karten ein Charakter
angelegt hat, steht in `character_cards`.

Die vollständige Feldliste und die Zugriffsregeln stehen in [FR-001](../../docs/feature-requests/done/FR-001-card-data-structure.md),
die Leserechte der Spieler in [character_cards.md](character_cards.md).

Diese Datei beschreibt, was PocketBase nicht selbst festhält: die Bedeutung einzelner Felder und den
Aufbau der JSON-Felder.

## Bedeutung der Felder

- `attributes` setzt Attribute eines Charakters oder legt sie neu an. Ein vorhandener Wert wird
  vollständig ersetzt, auch bei Listen.
- `attributes_modifiers` verändert vorhandene Attribute. Fehlt das Attribut oder ist es keine Zahl,
  wird der Eintrag ignoriert.
- `card_type` verweist auf einen Eintrag in `card_types`, z. B. Item, Klasse oder Fähigkeit. Das Feld
  dient nur der Einordnung und beeinflusst die Berechnung nicht.
- `small_picture`, `card_front_picture` und `card_back_picture` verweisen auf ein Bild in
  `card_pictures`. Mehrere Karten können dasselbe Bild verwenden. Erlaubt sind PNG, JPEG, WebP, GIF und
  SVG bis 10 MB.
- `sets_base_attributes` kennzeichnet Grundkarten wie Rasse oder Klasse. Ihre `attributes` wirken vor
  denen aller anderen Karten. Auf `attributes_modifiers` hat das Feld keinen Einfluss.

Die Reihenfolge der Wirkung und die Berechnung der Endwerte beschreibt
[FR-003](../../docs/feature-requests/done/FR-003-attribute-calculation.md).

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

Eine Liste in `value` darf Zahlen, Texte und Ja/Nein enthalten, auch gemischt. Verschachtelte Listen,
Objekte und `null` sind nicht erlaubt.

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

PocketBase prüft den Aufbau der JSON-Felder nicht von selbst. Das übernimmt der Hook
`backend/pb_hooks/card_catalogue.pb.js` beim Anlegen und Ändern einer Karte. Fehlerhafte Karten werden
nicht gespeichert, die Meldung nennt das Feld und den Eintrag.

- Leere Felder und leere Listen sind erlaubt.
- Unbekannte Schlüssel in einem Eintrag sind erlaubt und werden nicht gemeldet.
- `tags` wird nicht geprüft.

Für `/api/docs` steht dasselbe Format als Schema in `backend/pb_hooks/lib/schemas/card-catalogue.js`. Beide
zusammen ändern, siehe [api-docs.md](api-docs.md).
