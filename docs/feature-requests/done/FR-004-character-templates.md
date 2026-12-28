# Charaktere aus Vorlagen erstellen

- **Status:** done (2026-12-28 20:36)
- **Priorität:** mittel
- **Reihenfolge:** 6
- **Erstellt:** 2026-12-25
- **Abhängig von:** [FR-002-character-data-structure.md](FR-002-character-data-structure.md),
  [FR-007-card-areas.md](FR-007-card-areas.md)
- **Quelle:** [Charakter-Interview](../../interviews/charakter-datenstruktur-2026-12-25-0110.md)

## Ziel

Der Dungeonmaster erstellt gleichartige Charaktere, z. B. fünf Goblins, aus einer Vorlage, statt
jeden einzeln mit Karten zu bestücken. Ausgelöst wird das über eine Route im Backend, die die ID des
neuen Charakters zurückgibt.

## Anforderungen ✅ done (2026-12-28 20:36)

1. Eine Vorlage ist ein Charakter mit `is_template = true`. Eine eigene Collection gibt es nicht.
2. Beim Erstellen werden der Charakter und seine Kartenzuordnungen samt `quantity` und
   `equipment_area` kopiert.
3. Die Karten selbst werden nicht kopiert, die Zuordnungen verweisen auf dieselben Katalogkarten.
4. Die Kopie ist ein normaler Charakter (`is_template = false`) und zunächst verborgen
   (`is_visible = false`).
5. Spätere Änderungen an der Vorlage wirken nicht auf Kopien, Änderungen an den Karten schon.
6. Nur der Dungeonmaster darf Vorlagen sehen und Kopien erstellen.
7. **Route:** `POST /api/characters/create-from-template` erstellt genau eine Kopie, siehe
   [Route](#route).
8. **Name:** `name` ist optional und darf schon vergeben sein. Fehlt er oder ist er leer, heißt die
   Kopie `<Vorlagenname> <Nummer>`, z. B. „Goblin 1“. Die Nummer ist um 1 höher als die höchste, die
   ein Charakter mit genau diesem Namensmuster trägt. Gibt es keinen, ist sie 1.
9. **Alles oder nichts:** Namensvergabe und Kopieren laufen in einer Transaktion.
10. **Bereichsregeln:** Slotzahl und Kartentyp werden auch beim Kopieren geprüft. Verstößt die Vorlage
    inzwischen dagegen, wird das Kopieren abgelehnt. Die Meldung nennt den Bereich.

### Route

Zugriff haben nur der Dungeonmaster (Konto in `users`) und Superuser. Die Route erwartet JSON:

```json
{ "template": "<id>", "name": "Goblin-Häuptling" }
```

| Antwort   | Bedeutung                                                                                                                                           |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 200       | `{ "id": "<id des neuen Charakters>" }`                                                                                                             |
| 400       | `template` fehlt oder ist kein Text, `name` ist kein Text, der Charakter ist keine Vorlage oder eine Karte verstößt gegen die Regeln ihres Bereichs |
| 401 / 403 | nicht angemeldet / keine Berechtigung                                                                                                               |
| 404       | Vorlage unbekannt                                                                                                                                   |

## Akzeptanzkriterien

- [x] Die Antwort enthält die ID, unter der der neue Charakter abrufbar ist. (done 2026-12-28 20:36)
- [x] Die Kopie übernimmt Porträt, Beschreibung, Schlagwörter und alle Kartenzuordnungen. (done 2026-12-28 20:36)
- [x] Ein mitgegebener Name wird übernommen, auch wenn er schon vergeben ist. (done 2026-12-28 20:36)
- [x] Ohne Namen entstehen aus „Goblin“ nacheinander „Goblin 1“, „Goblin 2“ und „Goblin 3“. Wird
      „Goblin 2“ gelöscht, folgt „Goblin 4“. (done 2026-12-28 20:36)
- [x] Gleichzeitige Aufrufe ohne Namen vergeben keine Nummer doppelt. (done 2026-12-28 20:36)
- [x] Jede Karte liegt an der Kopie im selben Bereich wie an der Vorlage. (done 2026-12-28 20:36)
- [x] Die Kopie ist verborgen und keine Vorlage, auch wenn die Vorlage freigegeben ist. (done 2026-12-28 20:36)
- [x] Vorlage und Kopie haben dieselben berechneten Attribute in derselben Reihenfolge. (done 2026-12-28 20:36)
- [x] Eine Karte an der Vorlage zu ändern wirkt auf die Kopie, eine Karte an der Vorlage an- oder
      abzulegen nicht. (done 2026-12-28 20:36)
- [x] Wird die Vorlage gelöscht, bleibt die Kopie samt Porträt vollständig. (done 2026-12-28 20:36)
- [x] Schlägt das Kopieren fehl, bleibt kein unvollständiger Charakter zurück. (done 2026-12-28 20:36)
- [x] Eine Vorlage, die gegen Slotzahl oder Kartentyp verstößt, wird mit 400 abgelehnt, und es
      entsteht kein Charakter. (done 2026-12-28 20:36)
- [x] Ein Charakter mit `is_template = false` wird mit 400 abgelehnt, eine unbekannte ID mit 404. (done 2026-12-28 20:36)
- [x] Ohne Anmeldung antwortet die Route mit 401. (done 2026-12-28 20:36)

## Hinweise zur Umsetzung

- Aufbau wie bei `backend/pb_hooks/character_cards.pb.js` und `lib/character-cards.js`: Route in einer
  eigenen `.pb.js`-Datei, Logik in `lib/`, Schreiben mit `app.runInTransaction`.
- Der vorhandene Hook `onRecordValidate` auf `character_cards` prüft die Bereichsregeln beim Speichern
  der Kopien mit. Eine zweite Prüfung ist nicht nötig.
- `created` entscheidet über Wirkung und Anzeige und wird bei Kopien neu vergeben. Die Zuordnungen
  müssen daher in der Reihenfolge der Vorlage mit unterscheidbaren Zeitpunkten entstehen. `created`
  ist ein Autodate-Feld und lässt sich voraussichtlich mit `record.setRaw("created", …)` setzen. Das
  ist noch nicht ausprobiert und muss ein API-Test belegen.
- Die Route in `backend/docs/` dokumentieren, API-Tests nach `backend/tests/`.

## Nicht Teil dieses Requests

- Gestaltung der Oberfläche für den Dungeonmaster
- Mehrere Kopien mit einem Aufruf
- Im Interview verworfen: eigene Collection für Vorlagen
