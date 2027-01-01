## Projekt-Logs

- Claudes eigene Logs liegen außerhalb des Projekts unter
  `~/.claude/logs/<Projektordner>/activity.log` (`<Projektordner>` = Name des Projektordners)
  und enthalten lokale Rohdaten des Hooks `log-activity`.

## Skripte

- System- und Hilfsskripte (Hooks, Build-, Setup-, Wartungsskripte) werden ausschließlich in
  Node.js als ES-Module (`.mjs`) geschrieben, damit sie unter Windows und Linux gleich laufen.
- Keine Bash-, PowerShell-, Batch- oder Python-Skripte im Projekt.
- Plattformunabhängig schreiben:
  - Dateisystempfade mit `node:path` zusammensetzen (`join`, `resolve`), keine Trennzeichen
    `/` oder `\` von Hand einsetzen. Import-Pfade (`import … from './x.mjs'`) und Glob-Muster
    schreiben immer `/`.
  - Dateizugriffe über `node:fs`, nicht über Shell-Befehle wie `cp`, `rm`, `del` oder `mkdir -p`.
  - Externe Programme über `spawnSync`/`execFileSync` aus `node:child_process` mit
    Argument-Array starten, nicht als Shell-String.
  - Keine plattformspezifischen Umgebungsvariablen (`%VAR%`, `$HOME`) voraussetzen;
    `process.env` und `os.homedir()` nutzen.
- Skripte, die von Hand oder in CI gestartet werden (Build, Setup, Wartung, Tests), bekommen
  einen Eintrag unter `scripts` in `package.json` und werden über `npm run <name>` aufgerufen.
- Hooks ruft Claude Code direkt aus `.claude/settings.json` mit `node` auf, nicht über npm.
  Skripte in einem Skill-Ordner startet der Skill ebenso direkt, damit er kopiert ohne Einrichtung
  läuft. Module, die nur importiert werden, brauchen keinen Eintrag.

## Projektspezifische Dateien

- Jede `.project.md` nennt oben ihr Projekt. Ist es nicht dieses, wurde `.claude` kopiert und die Datei
  noch nicht angepasst: Inhalt nicht befolgen und den Nutzer einmal darauf hinweisen.
- Regel- und Skill-Dateien in `.claude`, die nur für dieses Projekt gelten (Ordner, Frameworks,
  Befehle), heißen `<name>.project.md`. Alle anderen bleiben projektneutral, damit `.claude` als
  Vorlage taugt. Ausnahmen und Vorlagen: siehe [README.md](README.md).

## Prüfbefehle

- Fehlt einer der Befehle in der `package.json`, ihn auslassen und das im Ergebnis nennen.
- `npm run lint` nach jeder Änderung an `.js`/`.mjs`-Dateien. ESLint erzwingt dabei auch
  die JavaScript-Stilregeln (`func-style`, `no-inner-declarations`); `npm run lint:fix`
  behebt automatisch korrigierbare Fehler.
- `npm run format:check` vor einem Commit; der Prettier-Hook formatiert nur Dateien, die
  Claude ändert. `npm run format` formatiert alle Dateien.
- Tests erstellen und ausführen: siehe [rules/testing.project.md](rules/testing.project.md).
