# Tests

> Gilt nur für das Projekt `virtuaboard` (`name` in der `package.json`). In jedem anderen Projekt nicht befolgen.

## Tests erstellen

- Jede neue Logik hat Tests. Sie entstehen in derselben Aufgabe wie der Code und gehören in
  denselben Commit.
- Eine Coverage-Messung gibt es nicht: neue und geänderte Dateien selbst durchgehen und ungetestete
  Stellen im Abschlussbericht begründen.
- Test-Werkzeug und Ablage je Bereich:

| Bereich            | Werkzeug                            | Ablage                       |
| ------------------ | ----------------------------------- | ---------------------------- |
| `frontend/src/`    | Vitest (`vi.fn()`, nicht `jasmine`) | `*.spec.ts` neben der Datei  |
| `frontend/server/` | `node --test`                       | `*.test.mjs` neben der Datei |
| Layout und Design  | Playwright                          | `frontend/e2e/*.e2e.mjs`     |
| `backend/`         | `node --test`                       | `backend/tests/*.test.mjs`   |
| `scripts/`         | `node --test`                       | `*.test.mjs` neben der Datei |
| `.claude/hooks/`   | `node --test`                       | `*.test.mjs` neben der Datei |
| `.claude/skills/`  | `node --test`                       | `*.test.mjs` neben der Datei |

- `test:backend` startet `backend/tests/test_backend_main.mjs`, das alle `*.test.mjs` im Ordner selbst
  findet. `test:server` nennt seine Testdatei einzeln: neue Dateien dort eintragen.
  `test:scripts` findet alle `*.test.mjs` unter `scripts/` selbst.

- Vitest läuft in jsdom und berechnet kein Layout: Anordnung, Scrollen, Bildschirmbreiten und Farben mit
  Playwright testen. Die Browser-Tests laufen gegen das gebaute Frontend ohne PocketBase.

## Tests ausführen

- Nach jeder abgeschlossenen Änderung die Tests des betroffenen Bereichs:

| Bereich            | Befehl                                      |
| ------------------ | ------------------------------------------- |
| `frontend/src/`    | `npm run test -w frontend -- --watch=false` |
| `frontend/server/` | `npm run test:server`                       |
| Layout und Design  | `npm run test:e2e`                          |
| `backend/`         | `npm run test:backend`                      |
| `scripts/`         | `npm run test:scripts`                      |
| `.claude/hooks/`   | `npm run test:claude:hooks`                 |
| `.claude/skills/`  | `npm run test:claude:skills`                |

- Am Ende eines Feature Requests: `npm run test` (alle Tests) und `npm run build`. Typfehler im
  Frontend zeigt der Build.
- Der Git-Hook `pre-push` führt `npm run test` und `npm run build` aus, `pre-commit` nur Prettier und
  Lint. Die Git-Hooks nicht mit `--no-verify` umgehen.
- Migrationen und PocketBase-Hooks nie mit `backend/pb_data/` testen, nur mit einer
  Wegwerf-Datenbank.
- Übersprungene Tests melden: Ohne PocketBase-Binary überspringen `test:backend` und `test:scripts` die API-Tests
  (Abhilfe: `npm run setup:pb`).
- Fehlt der Browser für `test:e2e`, schlagen die Browser-Tests fehl (Abhilfe: `npm run setup:e2e`).
- Fehlgeschlagene Tests nicht löschen, überspringen oder abschwächen, um sie grün zu bekommen.
