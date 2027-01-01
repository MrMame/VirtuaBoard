# Tests

> Gilt nur für das Projekt `<projektname>` (`name` in der `package.json`). In jedem anderen Projekt nicht befolgen.

## Tests erstellen

- Jede neue Logik hat Tests. Sie entstehen in derselben Aufgabe wie der Code und gehören in
  denselben Commit.
- Eine Coverage-Messung gibt es nicht: neue und geänderte Dateien selbst durchgehen und ungetestete
  Stellen im Abschlussbericht begründen.
- Test-Werkzeug und Ablage je Bereich:

| Bereich           | Werkzeug      | Ablage                       |
| ----------------- | ------------- | ---------------------------- |
| `<ordner>/`       | <Werkzeug>    | <Dateimuster und Ort>        |
| `.claude/hooks/`  | `node --test` | `*.test.mjs` neben der Datei |
| `.claude/skills/` | `node --test` | `*.test.mjs` neben der Datei |

## Tests ausführen

- Nach jeder abgeschlossenen Änderung die Tests des betroffenen Bereichs:

| Bereich           | Befehl                       |
| ----------------- | ---------------------------- |
| `<ordner>/`       | `<Befehl>`                   |
| `.claude/hooks/`  | `npm run test:claude:hooks`  |
| `.claude/skills/` | `npm run test:claude:skills` |

- Am Ende eines Feature Requests: `npm run test` (alle Tests) und `npm run build`.
- Der Git-Hook `pre-push` führt `npm run test` und `npm run build` aus, `pre-commit` nur Prettier und
  Lint. Die Git-Hooks nicht mit `--no-verify` umgehen.
- Nie mit echten Daten testen, nur mit Wegwerf-Daten.
- Übersprungene Tests melden.
- Fehlgeschlagene Tests nicht löschen, überspringen oder abschwächen, um sie grün zu bekommen.
