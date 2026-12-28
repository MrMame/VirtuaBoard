# Live-Aktualisierung beim Freigeben und Verbergen von Charakteren

- **Status:** offen
- **Priorität:** mittel
- **Reihenfolge:** 7
- **Erstellt:** 2026-12-27
- **Abhängig von:** [FR-002-character-data-structure.md](done/FR-002-character-data-structure.md)
- **Quelle:** offener Punkt aus
  [FR-002-character-data-structure.md](done/FR-002-character-data-structure.md), Entscheidung vom 2026-12-27

## Problem

`REQUIREMENTS.md` verlangt, dass Änderungen sofort bei allen betroffenen Teilnehmern erscheinen. Beim
Ändern von `is_visible` oder `is_template` reicht die Live-Aktualisierung von PocketBase voraussichtlich
nicht aus:

- **Verbergen:** Spieler erhalten vermutlich kein Ereignis, weil sie den Datensatz nicht mehr lesen
  dürfen. Der Charakter bliebe bei ihnen stehen.
- **Freigeben:** Nur der Charakter ändert sich. Für seine Zuordnungen, Karten und Bilder gibt es kein
  Ereignis, obwohl Spieler sie jetzt lesen dürfen.

## Ziel

Gibt der Dungeonmaster einen Charakter frei oder verbirgt ihn, erscheint oder verschwindet er bei allen
Spielern sofort, ohne die Seite neu zu laden.

## Anforderungen

### 1. Verhalten von PocketBase prüfen

- Vor der Umsetzung mit einem Test festhalten, welche Ereignisse ein Client ohne Anmeldung beim
  Freigeben und Verbergen erhält.

### 2. Verbergen

- Der Charakter, sein Porträt und seine Karten verschwinden bei allen Spielern.
- Das gilt auch, wenn der Charakter zur Vorlage wird.

### 3. Freigeben

- Der Charakter erscheint bei allen Spielern vollständig, mit Porträt, angelegten Karten,
  Kartentypen und Kartenbildern.

## Akzeptanzkriterien

- [ ] Ein Test belegt, welche Ereignisse ein Client ohne Anmeldung beim Freigeben und Verbergen erhält.
- [ ] Ein verborgener Charakter verschwindet ohne Neuladen auf einem verbundenen Gerät.
- [ ] Ein freigegebener Charakter erscheint ohne Neuladen mit allen Karten auf einem verbundenen Gerät.
- [ ] Wird `is_template` geändert, verhält sich die Anzeige genauso.

## Annahmen

- keine

## Offene Punkte

- **Technischer Weg:** Wie Spieler vom Verbergen erfahren, wird nach der Prüfung aus Punkt 1
  entschieden.
- **Spieleransicht:** Punkte 2 und 3 brauchen eine Ansicht der Charaktere für Spieler. Dafür gibt es noch
  keinen Feature Request.

## Nicht Teil dieses Requests

- Aufbau und Gestaltung der Spieleransicht
