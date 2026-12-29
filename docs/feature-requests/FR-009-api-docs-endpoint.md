# API-Dokumentation unter `/api/docs`

- **Status:** offen
- **Priorität:** mittel
- **Reihenfolge:** 8
- **Erstellt:** 2026-12-29
- **Abhängig von:** nichts
- **Quelle:** Interview vom 2026-12-29

## Problem

Wer das Frontend entwickelt, muss Parameter, Formate und Rückgabewerte der API im Code nachlesen.
Werkzeuge wie Postman, Code-Generatoren und KI-Assistenten können die API nicht einlesen.

## Ziel

`GET /api/docs` liefert eine immer aktuelle Beschreibung der API im OpenAPI-Format (Swagger). Sie eignet
sich zum Nachschlagen, zum Ausprobieren in Swagger UI oder Postman, zum Erzeugen von Code und für
KI-Assistenten.

## Anforderungen

### 1. Endpunkt

- `GET /api/docs` liefert ein OpenAPI-3.0-Dokument als JSON, ohne Anmeldung.
- Der Endpunkt hat eine eigene Hook-Datei in `backend/pb_hooks/`, die Logik liegt in
  `backend/pb_hooks/lib/`.
- Das Dokument entsteht bei jedem Abruf neu.

### 2. Collections

- Beschrieben sind die Datensatz-Endpunkte (auflisten, lesen, anlegen, ändern, löschen) aller eigenen
  Collections und von `users`, automatisch aus den Definitionen in PocketBase.
- Enthalten sind Feldtypen, Pflichtfelder, Grenzen, Auswahlwerte, Verweise, Parameter (`filter`, `sort`,
  `expand`, `page`, `perPage`, `fields`) und Fehlerantworten.
- Aus den Zugriffsregeln geht hervor, ob ein Endpunkt offen ist, eine Anmeldung braucht oder nur
  Superusern offensteht.
- Formate, die nur ein Hook prüft (`attributes` und `attributes_modifiers` in `card_catalogue`), werden
  durch ein Schema ergänzt. Der Hook behält seine eigene Prüfung in `lib/card-format.js`; ein Test prüft
  dieselben Beispiele gegen Hook und Schema.

### 3. Schema je eigenem Endpunkt

- Jeder eigene Endpunkt hat ein Schema mit Kurzbeschreibung, Eingaben, Rückgabewerten und Fehlern.
- Der Endpunkt prüft seine Eingaben mit diesem Schema, `/api/docs` liest dasselbe Schema. So können
  Prüfung und Dokumentation nicht auseinanderlaufen.
- Die Schemas liegen in `backend/pb_hooks/lib/schemas/`, mit Methode und Pfad als Schlüssel (z. B.
  `POST /api/character-cards/attach`). Die Route steht damit im Hook und im Schema; maßgeblich ist
  `routerAdd`.
- Eine eigene kleine Funktion prüft die Eingaben anhand des Schemas, ohne zusätzliche Bibliothek. Sie wird
  wie die übrige Logik per `require` im Handler geladen. Fachliche Regeln, die die Datenbank brauchen
  (z. B. „Bereich voll“), bleiben im Code.
- Umzustellen sind `POST /api/character-cards/attach`, `/detach` und `/move` sowie
  `POST /api/characters/create-from-template`. Verhalten und Fehlermeldungen bleiben gleich.
- `/api/docs` beschreibt sich auch selbst.

### 4. Eigene Endpunkte automatisch finden

- Methode, Pfad und Anmeldepflicht werden bei jedem Abruf aus den `routerAdd(…)`-Aufrufen der
  Hook-Dateien ermittelt.
- Ein Endpunkt ohne Schema erscheint mit dem Hinweis „nicht dokumentiert“.

### 5. Anmeldung und Dateien

- Beschrieben sind die Anmeldung und Token-Erneuerung für `users` sowie der Abruf von Dateien.
- Das Token im `Authorization`-Header ist als Sicherheitsschema beschrieben, damit geschützte Aufrufe aus
  Werkzeugen gelingen.

### 6. Regel zur Pflege der Dokumentation

- Neue Regeldatei `.claude/rules/coding-styles/code-style-pocketbase-hook.project.md`. Sie gilt für
  alle Dateien im Backend (`paths`: `backend/**`).
- Inhalt: Bei jeder Änderung im Backend prüfen, ob sie sich auf die API-Dokumentation auswirkt. Falls
  ja, in derselben Aufgabe die Schemas, die Texte in `backend/docs/` und die API-Tests anpassen.
- Das Ergebnis der Prüfung steht immer im Abschlussbericht, auch wenn nichts anzupassen war.
- Die Regel nennt den Ablageort der Schemas und wird deshalb nach den Punkten 1 bis 5 angelegt.
- Die Datei in die Tabelle der `*.project.md` in `.claude/README.md` (Schritt 7) aufnehmen.

### 7. Übersicht in `backend/README.md`

- Neue Datei `backend/README.md`. Sie beschreibt kurz und übersichtlich, was im Backend aktuell umgesetzt
  ist, und verweist für Einzelheiten auf `backend/docs/`.
- Sie enthält immer eine Übersicht der Projektstruktur des Backends mit einer kurzen Erklärung je Datei,
  auch für Migrationen und Tests. Nicht versionierte Dateien (z. B. `pb_data/`) werden nur als Ordner
  oder Programm genannt.
- Die Regeldatei aus Punkt 6 verlangt: Bei jeder relevanten Änderung im Backend die README in derselben
  Aufgabe anpassen. Relevant sind neue, umbenannte, gelöschte oder in ihrer Aufgabe geänderte Dateien
  sowie geändertes Verhalten.
- Die README beschreibt den aktuellen Stand und führt keine Änderungshistorie; die steht in Git und in
  `docs/project-logs/ai-implementations-log.md`.

## Akzeptanzkriterien

- [ ] `GET /api/docs` antwortet ohne Anmeldung mit Status 200 und JSON.
- [ ] Ein OpenAPI-Validator meldet für das Dokument keine Fehler.
- [ ] Alle eigenen Collections und alle eigenen Endpunkte sind enthalten.
- [ ] Ein neues Feld einer Collection erscheint beim nächsten Abruf ohne Codeänderung und Neustart.
- [ ] Ein Test schlägt fehl, wenn ein `routerAdd` kein Schema oder ein Schema kein `routerAdd` hat.
- [ ] Ein Test prüft dieselben Beispiele für `attributes` und `attributes_modifiers` gegen Hook und
      Schema.
- [ ] Ein Endpunkt ohne Schema erscheint als „nicht dokumentiert“.
- [ ] API-Tests vergleichen die echten Antworten der eigenen Endpunkte mit ihrem Schema.
- [ ] Die vorhandenen API-Tests der vier Endpunkte bestehen unverändert.
- [ ] In Swagger UI oder Postman gelingen die Anmeldung und danach ein geschützter Aufruf.
- [ ] Die Regeldatei gilt für alle Dateien unter `backend/` und nennt Schemas, `backend/docs/`, API-Tests
      und den Hinweis im Abschlussbericht.
- [ ] `.claude/README.md` führt die Regeldatei auf.
- [ ] `backend/README.md` beschreibt die aktuelle Umsetzung und erklärt jede versionierte Datei im Backend
      (außer `.gitkeep`).
- [ ] Die Regeldatei verlangt, `backend/README.md` bei relevanten Änderungen mitzupflegen.

## Annahmen

- Eigene Endpunkte werden mit festem Text für Methode und Pfad registriert, sonst findet das Skript sie
  nicht.
- Beschreibungstexte und fachliche Fehler (z. B. „Bereich voll“) werden im Schema von Hand gepflegt.
- Beschreibungen sind auf Deutsch.
- Die Anmeldung als Superuser wird nicht beschrieben, da sie zur Wartung gehört.
- Datensatz-Endpunkte der Collections brauchen meist keine Anpassung von Hand, weil `/api/docs` sie
  automatisch ausliest. Ausnahme sind Formate, die nur ein Hook prüft.
- „Relevante Änderungen dokumentieren“ heißt, den in `backend/README.md` beschriebenen Stand zu
  aktualisieren, nicht ein Änderungsprotokoll zu führen.

## Offene Punkte

Keine.

## Nicht Teil dieses Requests

- Swagger-Oberfläche im Projekt
- Erzeugen von TypeScript-Typen für das Frontend (eigener Request)
- Verwaltungs-Endpunkte von PocketBase (Einstellungen, Backups, Logs, Collection-Verwaltung)
- Live-Aktualisierung (`/api/realtime`), da OpenAPI Ereignisströme kaum abbildet
- Im Interview verworfen: reine Code-Analyse, weil Parameter und Rückgabewerte so nicht zuverlässig
  erkennbar sind
- Im Interview verworfen: Kommentar über `routerAdd`, weil er unbemerkt veralten kann
- Im Interview verworfen: von Hand gepflegte OpenAPI-Datei, weil sie bei jeder Änderung nachgezogen werden
  muss
- Im Interview verworfen: Abruf nur mit Anmeldung, weil das im Heimnetz unnötig und für Werkzeuge
  umständlich ist
- Im Interview verworfen: OpenAPI 3.1 und Swagger 2.0, weil 3.0 am breitesten unterstützt wird
- Im Interview verworfen: Pflegeregel nur für Hooks und Migrationen, weil jede Änderung im Backend die
  Prüfung auslösen soll
- Im Interview verworfen: Regeldatei vorab anlegen, weil es die Schemas noch nicht gibt
- Verworfen: Route nur im Schema angeben, weil sie dann im Hook nicht direkt zu sehen ist und die Suche
  nach `routerAdd` sie nicht findet
- Verworfen: Bibliothek für die Schema-Prüfung (z. B. Ajv), weil wenige Regeln genügen und die
  Fehlermeldungen gleich bleiben müssen
