# Charaktere aus Vorlagen erstellen

- **Status:** offen
- **Priorität:** mittel
- **Reihenfolge:** 6
- **Erstellt:** 2026-12-25
- **Abhängig von:** [FR-002-character-data-structure.md](done/FR-002-character-data-structure.md),
  [FR-007-card-areas.md](done/FR-007-card-areas.md)
- **Quelle:** [Charakter-Interview](../interviews/charakter-datenstruktur-2026-12-25-0110.md)

## Ziel

Der Dungeonmaster erstellt gleichartige Charaktere, z. B. fünf Goblins, aus einer Vorlage, statt
jeden einzeln mit Karten zu bestücken.

## Anforderungen

- Eine Vorlage ist ein Charakter mit `is_template = true`. Eine eigene Collection gibt es nicht.
- Beim Erstellen werden der Charakter und seine Kartenzuordnungen samt `quantity` und `equipment_area` kopiert.
- Die Karten selbst werden nicht kopiert, die Zuordnungen verweisen auf dieselben Katalogkarten.
- Die Kopie ist ein normaler Charakter (`is_template = false`) und zunächst verborgen
  (`is_visible = false`).
- Spätere Änderungen an der Vorlage wirken nicht auf Kopien, Änderungen an den Karten schon.
- Nur der Dungeonmaster darf Vorlagen sehen und Kopien erstellen.

## Akzeptanzkriterien

- [ ] Die Kopie übernimmt Name, Porträt, Beschreibung, Schlagwörter und alle Kartenzuordnungen.
- [ ] Jede Karte liegt an der Kopie im selben Bereich wie an der Vorlage.
- [ ] Die Kopie ist verborgen und keine Vorlage, auch wenn die Vorlage freigegeben ist.
- [ ] Vorlage und Kopie haben dieselben berechneten Attribute in derselben Reihenfolge.
- [ ] Eine Karte an der Vorlage zu ändern wirkt auf die Kopie, eine Karte an der Vorlage an- oder
      abzulegen nicht.
- [ ] Wird die Vorlage gelöscht, bleibt die Kopie samt Porträt vollständig.
- [ ] Schlägt das Kopieren fehl, bleibt kein unvollständiger Charakter zurück.

## Hinweis zur Umsetzung

`created` entscheidet über Wirkung und Anzeige und wird bei Kopien neu vergeben. Die Zuordnungen
müssen daher in der Reihenfolge der Vorlage mit unterscheidbaren Zeitpunkten entstehen.

## Offene Punkte

- **Name der Kopien:** Nicht festgelegt ist, ob Kopien nummeriert werden („Goblin 1“, „Goblin 2“).
  Ohne Entscheidung übernehmen sie den Namen der Vorlage, Namen müssen nicht eindeutig sein.
- **Mehrere auf einmal:** Nicht festgelegt ist, ob sich eine Anzahl angeben lässt oder jede Kopie
  einzeln erstellt wird.

## Nicht Teil dieses Requests

- Gestaltung der Oberfläche für den Dungeonmaster
- Im Interview verworfen: eigene Collection für Vorlagen
