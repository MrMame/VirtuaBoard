## Hooks

### Log-Activity

Loggt die Aktivität der Claude-Sitzung in ~/.claude/logs/<Projektordner>/activity.log.
Das Log liegt bewusst außerhalb des Projekts, damit es nie in ein Repo gelangt.

### Linter

PostToolUse-Hook für Edit/Write (`hooks/linter/lint-file.mjs`): lintet jede geänderte
JS/TS-Datei mit dem ESLint aus `node_modules`. Fehler gehen an Claude zurück, das sie korrigiert.
Fehlt ESLint, passt die Hauptversion nicht zu `package.json`, fehlt `eslint.config.*` oder (bei
`.ts`) `typescript-eslint`, wird nicht gelintet, sondern einmal pro Sitzung ein Hinweis angezeigt.

## In ein neues Projekt übernehmen

Der Ordner `.claude` enthält nur relative Pfade (Hooks über `$CLAUDE_PROJECT_DIR`) und kann
komplett kopiert werden. Voraussetzung ist Node.js. Außerhalb von `.claude` braucht das
Zielprojekt zusätzlich:

1. **`package.json` mit diesen Scripts** (von `CLAUDE.md` als Prüfbefehle verlangt):

   ```json
   "scripts": {
     "lint": "eslint .",
     "lint:fix": "eslint . --fix",
     "test:hooks": "node --test .claude/hooks"
   }
   ```

2. **ESLint installieren**, sonst meldet der Lint-Hook „ESLint ist im Projekt nicht eingerichtet“:

   ```sh
   npm install --save-dev eslint @eslint/js globals
   ```

   Für TypeScript zusätzlich `typescript` und `typescript-eslint`, eingetragen in
   `eslint.config.mjs`.

3. **`eslint.config.mjs`** mit den Regeln, die `rules/coding-styles/code-style-javascript.md`
   verlangt:

   ```js
   rules: {
     'func-style': ['error', 'declaration', { allowArrowFunctions: false }],
     'no-inner-declarations': ['error', 'both'],
   },
   ```

4. **`.gitignore`-Einträge**, damit lokale Einstellungen und Logs nicht ins Repo kommen:

   ```gitignore
   .claude/settings.local.json
   .claude/logs/
   ```

Danach prüfen und anpassen:

- `settings.json` → `permissions.allow`: `npx ng *` und `ng *` sind nur für Angular-Projekte
  sinnvoll.
- `rules/coding-styles/code-style-comments.md` nennt die Ordner `src/` und `scripts/`. Bei
  anderer Ordnerstruktur anpassen.
- Kontrolle: `npm run test:hooks` und `npm run lint` müssen fehlerfrei durchlaufen.
