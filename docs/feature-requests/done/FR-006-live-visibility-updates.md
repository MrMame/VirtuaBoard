# Live-Aktualisierung beim Freigeben und Verbergen von Charakteren

- **Status:** done (2027-01-02 01:06)
- **Priorität:** mittel
- **Reihenfolge:** 10
- **Erstellt:** 2026-12-27
- **Abhängig von:** [FR-002-character-data-structure.md](FR-002-character-data-structure.md),
  [FR-010-character-page.md](FR-010-character-page.md)
- **Quelle:** offener Punkt aus
  [FR-002-character-data-structure.md](FR-002-character-data-structure.md), Entscheidung vom 2026-12-27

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

### 1. Verhalten von PocketBase prüfen ✅ done (2027-01-02 01:06)

- Vor der Umsetzung mit einem Test festhalten, welche Ereignisse ein Client ohne Anmeldung beim
  Freigeben und Verbergen erhält.

### 2. Verbergen ✅ done (2027-01-02 01:06)

- Der Charakter, sein Porträt und seine Karten verschwinden bei allen Spielern.
- Das gilt auch, wenn der Charakter zur Vorlage wird.

### 3. Freigeben ✅ done (2027-01-02 01:06)

- Der Charakter erscheint bei allen Spielern vollständig, mit Porträt, angelegten Karten,
  Kartentypen und Kartenbildern.

## Akzeptanzkriterien

- [x] Ein Test belegt, welche Ereignisse ein Client ohne Anmeldung beim Freigeben und Verbergen erhält. (done 2027-01-02 01:06)
- [x] Ein verborgener Charakter verschwindet ohne Neuladen auf einem verbundenen Gerät. (done 2027-01-02 01:06)
- [x] Ein freigegebener Charakter erscheint ohne Neuladen mit allen Karten auf einem verbundenen Gerät. (done 2027-01-02 01:06)
- [x] Wird `is_template` geändert, verhält sich die Anzeige genauso. (done 2027-01-02 01:06)

## Annahmen

- keine

## Ergebnis der Prüfung

Geprüft mit PocketBase 0.40.6, belegt in `backend/tests/realtime-api.test.mjs`:

- **Verbergen:** PocketBase prüft die Leseregel gegen den neuen Stand. Spieler erhalten kein Ereignis.
- **Freigeben:** Spieler erhalten `character_catalogue/update`, aber kein Ereignis zu Karten und Bildern. Das
  genügt, weil das Frontend bei jedem Ereignis alle Daten der Seite neu lädt.

## Entscheidungen

- **Technischer Weg:** Der Hook `character_visibility.pb.js` schickt Verbindungen ohne Anmeldung beim Verbergen
  `character_catalogue/delete`, nur mit der ID. Für Spieler ist der Charakter gelöscht, das Frontend braucht
  deshalb kein neues Abonnement.
- **Hervorhebung:** Ein wieder freigegebener Charakter erscheint, ohne dass alle seine Karten aufleuchten.

## Nicht Teil dieses Requests

- Aufbau und Gestaltung der Spieleransicht: [FR-010-character-page.md](FR-010-character-page.md)
