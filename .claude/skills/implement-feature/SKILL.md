---
name: implement-feature
description: 'Setzt einen Feature Request aus docs/feature-requests/ um (ganz oder einen einzelnen Punkt). Verwenden, wenn der Nutzer einen Feature Request durchführen, umsetzen oder implementieren lassen will, z. B. "/implement-feature FR-005" oder "/implement-feature FR-005 #2".'
argument-hint: <FR-id> [#punkt]
---

# Feature Request umsetzen

Argumente: `$ARGUMENTS` — ID (`FR-005`, auch `5`) oder Slug (`web-server`) einer Datei `docs/feature-requests/FR-<id>-<name>.md`, optional die Nummer eines Punkts. Fehlt die Angabe oder passt sie auf keine Datei: offene Requests nach `**Reihenfolge:**` auflisten und den Nutzer wählen lassen.

## Umfang eines Aufrufs

**Was ist ein Punkt?**

- Gibt es einen Abschnitt „Offene Arbeiten …“: jeder Checklisten-Eintrag darin, von oben ab 1 gezählt, erledigte mitgezählt.
- Sonst: jede `###`-Überschrift unter „Anforderungen“. Ist sie nummeriert (`### 2. …`), gilt diese Nummer, sonst wird von oben ab 1 gezählt. Gibt es keine, ist der ganze Request ein Punkt.

Nicht umgesetzt wird, was unter „Offene Punkte“ oder „Nicht Teil dieses Requests“ steht.

- **Mit `#punkt`:** Nur diesen Punkt umsetzen. Im Plan seinen Wortlaut nennen, damit eine falsche Zählung auffällt.
- **Ohne `#punkt`:** Alle offenen Punkte in der Reihenfolge der Datei; erledigte (`[x]` oder `done`) überspringen.
- **Ein Aufruf = ein Plan, eine Freigabe, ein Commit, ein Log-Eintrag.**
- Nach jedem Punkt Lint und die betroffenen Tests nach `.claude/rules/testing.md` ausführen; Punkte, die nur gemeinsam lauffähig sind, zusammen prüfen. Lässt sich ein Fehler nicht im Rahmen des Plans beheben: anhalten und melden.

Die Schritte **in dieser Reihenfolge** abarbeiten. Ist einer nicht anwendbar, das im Abschlussbericht begründen.

## Startbranch prüfen

Allererster Schritt, noch vor dem Lesen des Requests. Der Skill startet immer von `development`, auch wenn es zum Request schon einen Branch gibt.

- [ ] Mit `git branch --show-current` den aktuellen Branch prüfen.
- [ ] **Ist es nicht `development`:** den Nutzer deutlich warnen und anhalten. Den aktuellen Branch nennen, dazu nicht committete Änderungen und Commits, die in `development` fehlen (`git log development..HEAD --oneline`). Fragen, ob nach `development` gewechselt oder abgebrochen werden soll. Nie stillschweigend wechseln oder auf dem anderen Branch weitermachen.
- [ ] Bei nicht committeten Änderungen erst klären, was mit ihnen geschieht, dann wechseln.
- [ ] Im Plan-Modus nur warnen und fragen; gewechselt wird nach der Freigabe, vor der Umsetzung. Bis dahin Dateien, die von `development` abweichen, mit `git show development:<datei>` lesen.

## 1. Kontext laden

- [ ] Den Request vollständig lesen. Liegt er in `done/` oder ist ein unter `**Abhängig von:**` genannter Request nicht umgesetzt, den Nutzer fragen, bevor es weitergeht.
- [ ] `REQUIREMENTS.md` lesen. Widersprüche melden, außer der Request nennt sie selbst als beabsichtigt.
- [ ] Verlinkte Quellen lesen, soweit sie den Umfang betreffen.
- [ ] Fragen unter „Offene Punkte“, von denen die Umsetzung abhängt, vor dem Plan klären.

## 2. Ist-Zustand prüfen

Je Punkt im Code prüfen und mit Beleg (Datei:Zeile, Testausgabe) festhalten: **fehlt noch** / **teilweise umgesetzt** / **bereits umgesetzt** / **nicht prüfbar**.

- [ ] **Bereits umgesetzt:** nicht erneut umsetzen, sondern fragen, ob der Punkt als erledigt markiert werden soll.
- [ ] **Teilweise umgesetzt:** nur den fehlenden Teil in den Plan aufnehmen und das dort nennen.

## 3. Plan

- [ ] Einen Plan für alle Punkte im Umfang erstellen (Reihenfolge, Dateien, Testfälle, Verifikation) und freigeben lassen. Danach ohne Rückfragen umsetzen, außer bei Fehlern oder unerwarteten Problemen.
- [ ] Jedem Akzeptanzkriterium im Umfang eine Prüfung zuordnen: automatischer Test, durch Claude oder durch den Nutzer (z. B. zweites Gerät im Heimnetz, Linux).
- [ ] Vorbestehende Probleme außerhalb des Umfangs nicht stillschweigend beheben, sondern auflisten und fragen, ob sie in einen Feature Request sollen.

## 4. Umsetzung

- [ ] `git status` prüfen. Bei fremden, nicht committeten Änderungen den Nutzer fragen, wie damit umgegangen wird.
- [ ] Von `development` einen Branch `_dev_FR-<id>-<name>` anlegen. Gibt es ihn schon, nur weiterverwenden, wenn er noch nicht nach `development` gemergt wurde (gemergt: `Branch: <branch>` steht in einem Commit von `development`); sonst einen neuen Branch nach `.claude/rules/git-workflow.md` anlegen. Alle Änderungen nur dort.

Je nach Bereich:

- **`frontend/`:** Neue Komponenten und Services mit der Angular-CLI anlegen, im Ordner `frontend/` (`npx ng g c …`). PocketBase nur über `PocketBaseService` ansprechen.
- **`backend/pb_migrations/`:** Schemaänderungen nur als Migration mit Hin- und Rückweg. Zugriffsregeln jeder Collection ausdrücklich setzen, sie sind der eigentliche Schutz der Daten. Committete Migrationen nicht ändern, sondern eine neue anlegen.
- **`backend/pb_hooks/`:** Läuft in der JS-Engine von PocketBase, nicht in Node; keine Node-Module verwenden.

Tests für alle Bereiche nach `.claude/rules/testing.md`.

## 5. Verifikation

- [ ] `npm run lint`, `npm run format:check`, `npm run test` und `npm run build` fehlerfrei. ESLint prüft `frontend/` größtenteils nicht; Typfehler dort zeigt der Build. Tests einzeln: siehe `.claude/rules/testing.md`.
- [ ] Testabdeckung nach `.claude/rules/testing.md` prüfen.
- [ ] **Bei Migrationen, PocketBase-Hooks oder UI-Änderungen** zuerst `verifikation-sonderfaelle.md` in diesem Ordner lesen und befolgen.
- [ ] Jedes Akzeptanzkriterium im Umfang prüfen und das Ergebnis mit Beleg festhalten.

## 6. Feature Request abschließen

Nach `.claude/rules/feature-requests.md`, zusätzlich gilt:

- [ ] Umgesetzte Checklisten-Einträge und nachweislich erfüllte Akzeptanzkriterien mit `[x]` und `(done YYYY-MM-DD HH:MM)` am Ende markieren, `###`-Überschriften mit `✅ done (YYYY-MM-DD HH:MM)`. Kriterien, die nur der Nutzer prüfen kann, bleiben offen, bis er sie bestätigt.
- [ ] `**Status:**` auf `done (YYYY-MM-DD HH:MM)` setzen oder auf `teilweise umgesetzt` mit kurzer Angabe, was fehlt.
- [ ] `README.md` und `REQUIREMENTS.md` anpassen, wenn sich dort Beschriebenes geändert hat.
- [ ] **Vollständig** ist der Request erst, wenn alle Punkte und Akzeptanzkriterien erledigt sind. Beim Verschieben nach `done/` auch relative Links in der Datei anpassen (`../interviews/` → `../../interviews/`).
- [ ] Neu entdeckte offene Punkte nur nach Rückfrage ergänzen.

## 7. Abschlussbericht und Commit

- [ ] Im Chat berichten: Änderungen, Test- und Build-Ergebnis, Stand der Akzeptanzkriterien, ungetestete Stellen mit Begründung, was offen blieb und was der Nutzer selbst prüfen muss.
- [ ] Committext auf Deutsch vorbereiten: `FR-<id>: <was umgesetzt wurde>`, umgesetzte Punkte im Body.
- [ ] Eintrag für `docs/project-logs/ai-implementations-log.md` vorbereiten (Datei bei Bedarf anlegen): Datum und Uhrzeit, Request, umgesetzte Punkte, wichtige Entscheidungen, Prüfergebnis.
- [ ] Dem Nutzer beides zeigen und fragen, ob der Eintrag hinzugefügt und der Commit ausgeführt werden soll. Der Eintrag gehört in denselben Commit.
- [ ] Push und Merge nach `development` nur auf ausdrücklichen Wunsch, Merge als Squash nach `.claude/rules/git-workflow.md`.
