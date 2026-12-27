# Tests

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
| `backend/`         | `node --test`                       | `backend/tests/*.test.mjs`   |
| `scripts/`         | `node --test`                       | `*.test.mjs` neben der Datei |
| `.claude/hooks/`   | `node --test`                       | `*.test.mjs` neben der Datei |

- `test:backend` startet `backend/tests/test_backend_main.mjs`, das alle `*.test.mjs` im Ordner selbst
  findet. `test:server` nennt seine Testdatei einzeln: neue Dateien dort eintragen.
  Für `scripts/` gibt es noch kein Testskript; beim ersten Test ein `test:…`-Skript anlegen und in
  `npm run test` aufnehmen.

## Tests ausführen

- Nach jeder abgeschlossenen Änderung die Tests des betroffenen Bereichs:

| Bereich            | Befehl                                      |
| ------------------ | ------------------------------------------- |
| `frontend/src/`    | `npm run test -w frontend -- --watch=false` |
| `frontend/server/` | `npm run test:server`                       |
| `backend/`         | `npm run test:backend`                      |
| `.claude/hooks/`   | `npm run test:claude:hooks`                 |

- Am Ende eines Feature Requests: `npm run test` (alle Tests) und `npm run build`. Typfehler im
  Frontend zeigt der Build.
- Der Git-Hook `pre-push` führt `npm run test` und `npm run build` aus, `pre-commit` nur Prettier und
  Lint. Die Git-Hooks nicht mit `--no-verify` umgehen.
- Migrationen und PocketBase-Hooks nie mit `backend/pb_data/` testen, nur mit einer
  Wegwerf-Datenbank.
- Übersprungene Tests melden: Ohne PocketBase-Binary überspringt `test:backend` die API-Tests
  (Abhilfe: `npm run setup:pb`).
- Fehlgeschlagene Tests nicht löschen, überspringen oder abschwächen, um sie grün zu bekommen.
