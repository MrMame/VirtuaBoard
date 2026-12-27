# Collection `character_cards`

Verbindet Charaktere aus `character_catalogue` mit Karten aus `card_catalogue`. Pro Charakter und Karte
gibt es höchstens einen Datensatz.

Die vollständigen Feldlisten stehen in
[FR-002](../../docs/feature-requests/done/FR-002-character-data-structure.md).

## Bedeutung der Felder

- `quantity` gibt an, wie oft die Karte angelegt ist. Bei Schadenskarten wie „Wunde“ ist das die Höhe
  des Schadens. Erlaubt sind ganze Zahlen ab 1.
- `created` ist der Zeitpunkt des ersten Anlegens. Erneutes Anlegen ändert ihn nicht.

## Karten an- und ablegen

Zum An- und Ablegen diese Routen verwenden, statt den Datensatz selbst zu lesen und zu ändern. Sie
zählen auch bei gleichzeitigen Aufrufen richtig. Zugriff hat nur der Dungeonmaster (Konto in `users`)
oder ein Superuser, sonst antworten sie mit 401 oder 403.

| Route                              | Wirkung                                                        |
| ---------------------------------- | -------------------------------------------------------------- |
| `POST /api/character-cards/attach` | legt den Datensatz an oder erhöht `quantity`                   |
| `POST /api/character-cards/detach` | verringert `quantity`, löscht den Datensatz bei 0 oder weniger |

Beide erwarten JSON:

```json
{ "character": "<id>", "card": "<id>", "quantity": 5 }
```

`quantity` ist optional, ohne Angabe gilt 1.

| Antwort | Bedeutung                                                                         |
| ------- | --------------------------------------------------------------------------------- |
| 200     | gespeicherter Datensatz aus `character_cards`                                     |
| 204     | nur `detach`: Der Datensatz wurde gelöscht                                        |
| 400     | Angabe fehlt oder ist ungültig, bei `attach` auch: Charakter oder Karte unbekannt |
| 404     | nur `detach`: Die Karte ist an diesem Charakter nicht angelegt                    |

## Leserechte der Spieler

Spieler lesen ohne Anmeldung nur, was zu einem Charakter mit `is_visible = true` und
`is_template = false` gehört: den Charakter, sein Porträt, seine Zuordnungen, deren Karten und die Bilder
dieser Karten. Kartentypen sind für alle lesbar.

Beide Bedingungen müssen am selben Charakter erfüllt sein. Deshalb verwenden die Regeln `?=` statt `=`,
wenn sie über mehrere Zuordnungen prüfen.
