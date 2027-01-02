# Collections `character_cards` und `card_equipment_areas`

`character_cards` verbindet Charaktere aus `character_catalogue` mit Karten aus `card_catalogue`. Jede
Zuordnung liegt in einem Bereich aus `card_equipment_areas`, z. B. Gürtel oder Rucksack. Pro Charakter, Karte und
Bereich gibt es höchstens einen Datensatz, dieselbe Karte darf also in mehreren Bereichen liegen.

Die vollständigen Feldlisten stehen in
[FR-002](../../docs/feature-requests/done/FR-002-character-data-structure.md) und
[FR-007](../../docs/feature-requests/done/FR-007-card-areas.md).

## Felder von `character_cards`

- `quantity` gibt an, wie oft die Karte angelegt ist. Bei Schadenskarten wie „Wunde“ ist das die Höhe
  des Schadens. Erlaubt sind ganze Zahlen ab 1.
- `equipment_area` ist der Bereich, in dem die Karte liegt (Pflicht).
- `created` ist der Zeitpunkt des ersten Anlegens in diesem Bereich. Erneutes Anlegen ändert ihn nicht.

## Felder von `card_equipment_areas`

Die Bereiche gelten für alle Charaktere und Vorlagen gleich. Lesen dürfen alle, schreiben nur der
Dungeonmaster.

- `slots` ist die Anzahl der Slots, 0 bedeutet unbegrenzt. Jedes Exemplar belegt einen Slot, die Belegung
  ist also die Summe von `quantity` im Bereich. Feste Plätze gibt es nicht.
- `cards_take_effect` legt fest, ob Karten in diesem Bereich wirken. Im Rucksack wirken sie nicht.
- `allowed_card_type` ist der einzige erlaubte Kartentyp, leer bedeutet alle. Wird der Kartentyp gelöscht,
  leert PocketBase das Feld und der Bereich nimmt alle Karten an.
- `sort_order` ist die Reihenfolge der Anzeige.

Ein Bereich lässt sich erst löschen, wenn keine Karten mehr darin liegen.

## Prüfung von Slots und Kartentyp

Reichen die freien Slots nicht oder passt der Kartentyp nicht, wird das Speichern mit 400 abgelehnt. Die
Meldung nennt den Bereich und bei Platzmangel die Zahl der freien Slots. Es wird nichts teilweise angelegt
und keine Karte verdrängt: Der Dungeonmaster macht zuerst selbst Platz.

Die Regeln stehen nur in `backend/pb_hooks/lib/card-area-rules.js`. Ein Hook wendet sie bei jedem Speichern
an, also bei den Routen, der PocketBase-API und der Admin-Oberfläche.

Karten, die schon liegen, bleiben auch dann, wenn später die Slotzahl sinkt oder sich ein Kartentyp ändert.
Abgelehnt wird nur, was die Belegung erhöht oder eine andere Karte in den Bereich bringt.

## Karten anlegen, ablegen und verschieben

Zum Anlegen, Ablegen und Verschieben diese Routen verwenden, statt den Datensatz selbst zu lesen und zu ändern. Sie
zählen auch bei gleichzeitigen Aufrufen richtig. Zugriff hat nur der Dungeonmaster (Konto in `users`)
oder ein Superuser, sonst antworten sie mit 401 oder 403.

| Route                              | Wirkung                                                        |
| ---------------------------------- | -------------------------------------------------------------- |
| `POST /api/character-cards/attach` | legt den Datensatz an oder erhöht `quantity`                   |
| `POST /api/character-cards/detach` | verringert `quantity`, löscht den Datensatz bei 0 oder weniger |
| `POST /api/character-cards/move`   | verschiebt Exemplare in einen anderen Bereich                  |

`attach` und `detach` erwarten JSON:

```json
{ "character": "<id>", "card": "<id>", "equipment_area": "<id>", "quantity": 5 }
```

`move` erwartet statt `equipment_area` Quelle und Ziel:

```json
{
  "character": "<id>",
  "card": "<id>",
  "from_area": "<id>",
  "to_area": "<id>",
  "quantity": 1
}
```

`quantity` ist optional, ohne Angabe gilt 1. Die Eingaben prüft das Schema in
`backend/pb_hooks/lib/schemas/character-cards.js`, siehe [api-docs.md](api-docs.md).

Verschieben gilt als neues Anlegen: Am Ziel entsteht ein Datensatz mit neuem `created`. Liegt die Karte dort
schon, steigt `quantity` und `created` bleibt. Wird das Verschieben abgelehnt, ändert sich nichts.

| Antwort | Bedeutung                                                                                                                                                                                                           |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 200     | gespeicherter Datensatz aus `character_cards`, bei `move` der am Ziel                                                                                                                                               |
| 204     | nur `detach`: Der Datensatz wurde gelöscht                                                                                                                                                                          |
| 400     | Angabe fehlt oder ist ungültig, Bereich unbekannt, kein Platz oder falscher Kartentyp; bei `attach` auch: Charakter oder Karte unbekannt; bei `move` auch: Quelle und Ziel gleich oder mehr Exemplare als vorhanden |
| 404     | nur `detach` und `move`: Die Karte liegt nicht im angegebenen Bereich                                                                                                                                               |

## Leserechte der Spieler

Spieler lesen ohne Anmeldung nur, was zu einem Charakter mit `is_visible = true` und
`is_template = false` gehört: den Charakter, sein Porträt, seine Zuordnungen, deren Karten und die Bilder
dieser Karten. Kartentypen und Bereiche sind für alle lesbar.

Beide Bedingungen müssen am selben Charakter erfüllt sein. Deshalb verwenden die Regeln `?=` statt `=`,
wenn sie über mehrere Zuordnungen prüfen.

### Live-Ereignisse beim Freigeben und Verbergen

Beides betrifft `is_visible` und `is_template`. Spieler erhalten zum Topic `character_catalogue/*`:

| Änderung  | Ereignis | Quelle                                    |
| --------- | -------- | ----------------------------------------- |
| Freigeben | `update` | PocketBase                                |
| Verbergen | `delete` | Hook `character_visibility.pb.js`, nur ID |

PocketBase selbst meldet das Verbergen nicht, weil Spieler den Charakter dann nicht mehr lesen dürfen.
Angemeldete erhalten in beiden Fällen `update`. Für Porträt, Zuordnungen, Karten und Bilder gibt es kein
eigenes Ereignis, ein Client muss sie nach einem Ereignis zum Charakter selbst neu laden.
