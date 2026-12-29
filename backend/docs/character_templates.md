# Charaktere aus Vorlagen

Eine Vorlage ist ein Charakter in `character_catalogue` mit `is_template = true`. Spieler sehen Vorlagen nie,
auch nicht mit `is_visible = true`.

## Kopie erstellen

`POST /api/characters/create-from-template` erstellt genau eine Kopie. Zugriff hat nur der Dungeonmaster
(Konto in `users`) oder ein Superuser. Die Route erwartet JSON:

```json
{ "template": "<id>", "name": "Goblin-Häuptling" }
```

| Antwort   | Bedeutung                                                                                                                                           |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 200       | `{ "id": "<id des neuen Charakters>" }`                                                                                                             |
| 400       | `template` fehlt oder ist kein Text, `name` ist kein Text, der Charakter ist keine Vorlage oder eine Karte verstößt gegen die Regeln ihres Bereichs |
| 401 / 403 | nicht angemeldet / keine Berechtigung                                                                                                               |
| 404       | Vorlage unbekannt                                                                                                                                   |

Schlägt das Kopieren fehl, bleibt nichts zurück. Die Eingaben prüft das Schema in
`backend/pb_hooks/lib/schemas/characters.js`, siehe [api-docs.md](api-docs.md).

## Name

`name` ist optional und darf schon vergeben sein. Fehlt er, ist er leer oder besteht er nur aus Leerzeichen,
heißt die Kopie `<Vorlagenname> <Nummer>`, z. B. „Goblin 1“. Die Nummer ist um 1 höher als die höchste, die
schon ein Charakter mit diesem Namensmuster trägt. Groß- und Kleinschreibung zählt, Zahlen mit mehr als neun
Ziffern werden ignoriert.

## Was kopiert wird

- Porträt, Beschreibung und Schlagwörter. Das Porträt ist ein Verweis auf dasselbe Bild.
- Alle Zuordnungen aus `character_cards` mit `card`, `equipment_area` und `quantity`. Die Karten selbst werden
  nicht kopiert: Eine geänderte Karte wirkt auch auf die Kopien.

Die Kopie ist verborgen und keine Vorlage. Spätere Änderungen an der Vorlage und ihren Zuordnungen wirken nicht
auf sie.

`created` wird für jede Zuordnung neu vergeben, die Reihenfolge der Vorlage bleibt erhalten. Haben zwei
Zuordnungen der Vorlage denselben Zeitpunkt, entscheidet ihre `id`.

Slotzahl und Kartentyp werden wie bei jedem Speichern geprüft, siehe [character_cards.md](character_cards.md).
Verstößt die Vorlage inzwischen dagegen, muss sie zuerst angepasst werden. Die Meldung nennt den Bereich.
