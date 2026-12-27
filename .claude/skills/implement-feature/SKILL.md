---
name: implement-feature
description: 'Setzt einen Feature Request aus docs/feature-requests/ um (ganz oder einen einzelnen Punkt). Verwenden, wenn der Nutzer einen Feature Request durchführen, umsetzen oder implementieren lassen will, z. B. "/implement-feature FR-005" oder "/implement-feature FR-005 #2".'
argument-hint: <FR-id> [#punkt]
---

# Feature Request umsetzen

Argumente: `$ARGUMENTS` — ID (`FR-005`, auch `5`) oder Slug (`web-server`) einer Datei `docs/feature-requests/FR-<id>-<name>.md` und optional die Nummer eines Punkts. Fehlt die Angabe oder passt sie auf keine Datei: offene Requests nach `**Reihenfolge:**` auflisten und den Nutzer wählen lassen.

## Umfang eines Aufrufs

**Was ist ein Punkt?**

- Gibt es einen Abschnitt „Offene Arbeiten …“: jeder Checklisten-Eintrag darin, von oben ab 1 gezählt, erledigte mitgezählt.
- Sonst: jede `###`-Überschrift unter „Anforderungen“. Ist sie nummeriert (`### 2. …`), gilt diese Nummer, sonst wird von oben ab 1 gezählt. Gibt es keine, ist der ganze Request ein Punkt.

Nicht umgesetzt wird, was unter „Offene Punkte“ (ungeklärte Fragen) oder „Nicht Teil dieses Requests“ steht.

- **Mit `#punkt`:** Nur dieser Punkt wird umgesetzt. Im Plan seinen Wortlaut nennen, damit eine falsche Zählung auffällt.
- **Ohne `#punkt`:** Alle offenen Punkte in der Reihenfolge der Datei. Erledigte (`[x]` oder `done`) werden übersprungen.
- **Ein Aufruf = ein Plan, eine Freigabe, ein Commit, ein Log-Eintrag.**
- Nach jedem Punkt Lint und die betroffenen Tests ausführen, am Ende die vollständige Verifikation (Schritt 5). Lässt sich ein Fehler nicht im Rahmen des Plans beheben: anhalten und melden. Punkte, die nur gemeinsam lauffähig sind (z. B. Verschieben und Anpassen der Importe), zusammen prüfen.

Die Schritte **in dieser Reihenfolge** abarbeiten. Ist ein Schritt nicht anwendbar, das im Abschlussbericht begründen.

## 1. Kontext laden

- [ ] Den Feature Request vollständig lesen. Liegt er in `done/`, den Nutzer fragen, bevor weitergearbeitet wird.
- [ ] `REQUIREMENTS.md` lesen. Widersprüche zum Request melden, außer der Request nennt sie selbst als beabsichtigt.
- [ ] `**Abhängig von:**` prüfen: Ist ein genannter Request nicht umgesetzt, den Nutzer fragen, bevor es weitergeht.
- [ ] Verlinkte Quellen (`docs/interviews/`, `docs/game_descriptions/`) lesen, soweit sie den Umfang betreffen.
- [ ] „Offene Punkte“ prüfen: Fragen, von denen die Umsetzung abhängt, vor dem Plan klären.

## 2. Ist-Zustand prüfen

- [ ] Je Punkt im Code prüfen und mit Beleg (Datei:Zeile, Testausgabe) festhalten: **fehlt noch** / **teilweise umgesetzt** / **bereits umgesetzt** / **nicht prüfbar**.
- [ ] **Bereits umgesetzt:** nicht erneut umsetzen, sondern fragen, ob der Punkt als erledigt markiert werden soll.
- [ ] **Teilweise umgesetzt:** nur den fehlenden Teil in den Plan aufnehmen und das dort nennen.

## 3. Plan

- [ ] Einen Plan für alle Punkte im Umfang erstellen (Reihenfolge, betroffene Dateien, Testfälle, Verifikation) und freigeben lassen. Danach ohne Rückfragen umsetzen, außer bei Fehlern oder unerwarteten Problemen.
- [ ] Den Akzeptanzkriterien im Umfang jeweils eine Prüfung zuordnen: automatischer Test, Prüfung durch Claude oder Prüfung durch den Nutzer (z. B. zweites Gerät im Heimnetz, Linux).
- [ ] Vorbestehende Probleme außerhalb des Umfangs nicht stillschweigend beheben, sondern auflisten und fragen, ob sie in einen Feature Request sollen.

## 4. Umsetzung

- [ ] `git status` prüfen. Gibt es fremde, nicht committete Änderungen, den Nutzer fragen, wie damit umgegangen wird.
- [ ] Von `development` einen Branch `_dev_FR-<id>-<name>` anlegen; existiert er schon, dort weiterarbeiten. Alle Änderungen nur in diesem Branch.
- [ ] Die Regeln unter `.claude/rules/coding-styles/` und in `.claude/CLAUDE.md` einhalten.

Je nach Bereich:

- **Frontend (`frontend/`):** Neue Komponenten und Services mit der Angular-CLI anlegen, im Ordner `frontend/` (`npx ng g c …`). PocketBase nur über `PocketBaseService` ansprechen.
- **Datenbank (`backend/pb_migrations/`):** Schemaänderungen nur als Migration mit Hin- und Rückweg. Zugriffsregeln jeder Collection ausdrücklich setzen, sie sind der eigentliche Schutz der Daten. Bereits committete Migrationen nicht ändern, sondern eine neue anlegen.
- **PocketBase-Hooks (`backend/pb_hooks/`):** Laufen in der JS-Engine von PocketBase, nicht in Node; keine Node-Module verwenden.
- **Skripte (`scripts/`):** Neue Logik mit `node --test` testen (`*.test.mjs` neben der Datei). Neue Testdateien in ein `test:…`-Skript aufnehmen, das `npm run test` aufruft.

## 5. Verifikation

- [ ] `npm run lint` und `npm run format:check` fehlerfrei. ESLint prüft `frontend/` größtenteils nicht; Typfehler dort zeigt der Build.
- [ ] `npm run test` grün (Frontend, Webserver, Claude-Hooks). Einzeln: `npm run test -w frontend -- --watch=false`, `npm run test:server`, `npm run test:hooks`.
- [ ] `npm run build` fehlerfrei.
- [ ] Jede neue Logik hat Tests. Eine Coverage-Messung gibt es nicht: neue und geänderte Dateien selbst durchgehen und ungetestete Stellen begründen.
- [ ] **Bei Migrationen oder PocketBase-Hooks:** mit einer leeren Wegwerf-Datenbank außerhalb des Projekts prüfen, nie mit `backend/pb_data/`. Unter Windows heißt die Datei `pocketbase.exe`; fehlt sie, `npm run setup:pb` ausführen. Lässt sie sich nicht starten (z. B. weil Windows sie per Anwendungssteuerungsrichtlinie blockiert), das nicht umgehen, sondern dem Nutzer melden und die Prüfung als offen führen.
  - Migrationen: `backend/pocketbase migrate up --dir <temp-ordner> --migrationsDir backend/pb_migrations`, Rückweg mit `migrate down <anzahl>` und denselben Optionen (verlangt eine Bestätigung mit `y`).
  - Zugriffsregeln und Hooks: `backend/pocketbase serve --http 127.0.0.1:8099 --dir <temp-ordner> --migrationsDir backend/pb_migrations --hooksDir backend/pb_hooks --automigrate=false`, dann die API mit und ohne Anmeldung abfragen. Den Prozess danach beenden.
- [ ] **Bei UI-Änderungen:** `npm run dev` starten und http://localhost:4200 im Browser prüfen, falls ein Browser-Werkzeug verfügbar ist. Sonst dem Nutzer konkrete Prüfschritte nennen und die Prüfung als offen melden. PocketBase nutzt dabei `backend/pb_data/` und spielt neue Migrationen dort ein: vorher den Nutzer fragen, wenn der Branch Migrationen enthält. Selbst gestartete Prozesse danach beenden.
- [ ] Jedes Akzeptanzkriterium im Umfang prüfen und das Ergebnis mit Beleg festhalten.

Prettier-Formatierung und Lint beim Bearbeiten übernehmen die Claude-Hooks in `.claude/settings.json`. Prettier-Check + Lint vor jedem Commit sowie Tests + Build vor jedem Push erzwingen die Git-Hooks (husky, `scripts/git-hooks/`). Nicht mit `--no-verify` umgehen.

## 6. Feature Request abschließen

Gemäß `.claude/rules/feature-requests.md`, Zeitstempel immer `YYYY-MM-DD HH:MM`:

- [ ] Umgesetzte Punkte markieren: Checklisten-Einträge mit `[x]` und `(done YYYY-MM-DD HH:MM)` am Ende, `###`-Überschriften mit `✅ done (YYYY-MM-DD HH:MM)`.
- [ ] Nachweislich erfüllte Akzeptanzkriterien mit `[x]` und `(done YYYY-MM-DD HH:MM)` markieren. Kriterien, die nur der Nutzer prüfen kann, bleiben offen, bis er sie bestätigt.
- [ ] `**Status:**` aktualisieren: `teilweise umgesetzt` mit kurzer Angabe, was fehlt, oder `done (YYYY-MM-DD HH:MM)`.
- [ ] `README.md` und `REQUIREMENTS.md` anpassen, wenn sich dort Beschriebenes geändert hat.
- [ ] **Vollständig** umgesetzt ist der Request erst, wenn alle Punkte und Akzeptanzkriterien erledigt sind. Dann nach `docs/feature-requests/done/` verschieben (Ordner bei Bedarf anlegen, `git mv`) und Verweise anpassen: volle Pfade in offenen Requests und relative Links in der verschobenen Datei (`../interviews/` → `../../interviews/`).
- [ ] Neu entdeckte offene Punkte nur nach Rückfrage ergänzen.

## 7. Abschlussbericht und Commit

- [ ] Im Chat berichten: was geändert wurde (mit Dateilinks), Test- und Build-Ergebnis, Stand der Akzeptanzkriterien, ungetestete Stellen mit Begründung, was offen blieb und was der Nutzer selbst prüfen muss.
- [ ] Einen Committext auf Deutsch vorbereiten: `FR-<id>: <was umgesetzt wurde>`, umgesetzte Punkte im Body.
- [ ] Einen Eintrag für `docs/project-logs/ai-implementations-log.md` vorbereiten: Datum und Uhrzeit, Request, umgesetzte Punkte, wichtige Entscheidungen, Prüfergebnis. Fehlt die Datei, wird sie mit dem ersten Eintrag angelegt.
- [ ] Dem Nutzer beides zeigen und fragen, ob der Eintrag hinzugefügt und der Commit ausgeführt werden soll. Der Eintrag gehört in denselben Commit.
- [ ] Push und Merge nach `development` nur auf ausdrücklichen Wunsch.
