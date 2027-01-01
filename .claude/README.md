# Übersicht

Der Agent (`.claude`-Ordner) kann in ein neues Projekt kopiert werden. Danach die Checkliste unter
„Installationsanleitung“ von Hand abarbeiten; die nötigen Konfigurationsdateien liegen als Vorlagen
in `templates/`.

## Features

### HOOK:Log-Activity

Loggt die Aktivität der Claude-Sitzung in ~/.claude/logs/<Projektordner>/activity.log.
Das Log liegt bewusst außerhalb des Projekts, damit es nie in ein Repo gelangt.

### HOOK:Linter

PostToolUse-Hook für Edit/Write (`hooks/linter/lint-file.mjs`): lintet jede geänderte
JS/TS-Datei mit dem ESLint aus `node_modules`. Fehler gehen an Claude zurück, das sie korrigiert.
Fehlt ESLint, passt die Hauptversion nicht zu `package.json`, fehlt `eslint.config.*` oder (bei
`.ts`) `typescript-eslint`, wird nicht gelintet, sondern einmal pro Sitzung ein Hinweis angezeigt.

### HOOK:Prettier

PostToolUse-Hook für Edit/Write (`hooks/prettier/format-file.mjs`): formatiert jede geänderte
Datei mit dem Prettier aus `node_modules`. Dateitypen, die Prettier nicht kennt, werden still
übersprungen; `.prettierignore` und `.gitignore` gelten. Hat Prettier umformatiert, erfährt Claude
das als Kontext. Fehlt Prettier, passt die Hauptversion nicht zu `package.json` oder fehlt eine
Prettier-Konfiguration, wird nicht formatiert, sondern einmal pro Sitzung ein Hinweis angezeigt.
Gemeinsame Helfer beider Hooks liegen in `hooks/lib/`.

### SKILL:Create-Component-Map

`/create-component-map <feature>` oder `/create-component-map app` erstellt oder aktualisiert eine
grafische Landkarte der Komponenten unter `docs/architecture/`. **Keine Einrichtung nötig:** Der Ordner
`skills/create-component-map/` funktioniert auch einzeln kopiert, ohne npm-Pakete und ohne Eintrag in
`package.json`. Der Skill findet Angular-Projekte über `angular.json` und vergleicht die Karte per
Skript mit dem Code. In Projekten ohne Angular entfällt nur dieser automatische Vergleich.

### Vorlagen

`templates/` enthält die Konfigurationsdateien, die Hooks und Prüfbefehle im Zielprojekt erwarten:
`eslint.config.mjs`, `.prettierrc.json`, `.prettierignore` und `.gitattributes`. Dazu kommen neutrale
Fassungen der projektspezifischen Dateien (`<name>.template.md`, siehe Schritt 7) und die Vorlage für
Feature Requests.

## Namensschema

| Name                 | Bedeutung                                                                  |
| -------------------- | -------------------------------------------------------------------------- |
| `<name>.project.md`  | Projektspezifisch: im neuen Projekt ersetzen, anpassen oder löschen        |
| `<name>.template.md` | Neutrale Vorlage in `templates/`, meist für die gleichnamige `.project.md` |
| alle anderen         | Projektneutral: unverändert übernehmen                                     |

Ausnahmen: Diese Dateien enthalten einzelne projektabhängige Angaben, behalten aber ihren Namen.
`CLAUDE.md`, `settings.json` und `SKILL.md` erwartet Claude Code genau so; `rules/git-workflow.md`
ermittelt den Zielbranch selbst, legt aber die Namen der Dev-Branches fest. Was dort anzupassen ist, steht in Schritt 8 der
Installationsanleitung.

# Installationsanleitung - .claude in ein neues Projekt übernehmen

Der Ordner `.claude` enthält nur relative Pfade (Hooks über `$CLAUDE_PROJECT_DIR`) und kann
komplett kopiert werden. Voraussetzung ist Node.js ab Version 20. Die Hooks suchen `package.json`,
ESLint und Prettier nur im Projektverzeichnis, nicht in Unterordnern.

**Sofort nach Schritt 1 nutzbar:** alle Skills. Sie ermitteln Zielbranch, Befehle und Aufbau selbst und
ignorieren `.project.md`-Dateien eines anderen Projekts. Die weiteren Schritte sind empfohlen: Sie schalten
Lint, Formatierung und Tests ein und geben Claude die Vorgaben des neuen Projekts.

**Ablauf:**

1. `.claude` ins Zielprojekt kopieren (ohne `settings.local.json`).
2. Falls noch keine `package.json` existiert: `npm init -y`.
3. **Scripts in `package.json`** ergänzen (von `CLAUDE.md` und
   `rules/testing.project.md` als Prüfbefehle verlangt):

   ```json
   "scripts": {
     "lint": "eslint .",
     "lint:fix": "eslint . --fix",
     "test:claude:hooks": "node --test .claude/hooks",
     "test:claude:skills": "node --test .claude/skills",
     "format": "prettier --write .",
     "format:check": "prettier --check ."
   }
   ```

   Der Skill `implement-feature` ruft außerdem `npm run test` (alle Tests, einschließlich
   `test:claude:hooks` und `test:claude:skills`) und `npm run build` auf. Beide passend zum Projekt
   anlegen. Fehlende Befehle lässt der Skill aus und nennt sie im Abschlussbericht.

4. **ESLint und Prettier installieren**, sonst melden die Hooks „… ist im Projekt nicht
   eingerichtet“:

   ```sh
   npm install --save-dev eslint @eslint/js globals prettier
   ```

   Für TypeScript zusätzlich `typescript` und `typescript-eslint`, eingetragen in
   `eslint.config.mjs`.

5. **Vorlagen ins Projektverzeichnis kopieren**, sofern dort noch keine eigene Konfiguration liegt:
   - `templates/eslint.config.mjs` → enthält die Regeln, die
     `rules/coding-styles/code-style-javascript.md` verlangt (`func-style`,
     `no-inner-declarations`). Bei eigener Konfiguration diese beiden Regeln übernehmen.
   - `templates/.prettierrc.json` (leer = Prettier-Standardstil) und `templates/.prettierignore`.
   - `templates/.gitattributes` → LF-Zeilenenden auch unter Windows, sonst kann `format:check` an CRLF
     scheitern.

6. **`.gitignore`-Einträge**, damit lokale Einstellungen und Logs nicht ins Repo kommen:

   ```gitignore
   # Claude Code
   .claude/settings.local.json
   .claude/logs/
   ```

7. **Alle `*.project.md` bearbeiten.** Mit Vorlage: Datei durch die Vorlage ersetzen (Name bleibt
   `.project.md`) und `<…>` ausfüllen. Ohne Vorlage: anpassen oder löschen. In jeder Datei oben den
   Projektnamen eintragen; solange dort ein anderer steht, befolgt Claude sie nicht.

   | Datei                                                           | Vorgehen                                          |
   | --------------------------------------------------------------- | ------------------------------------------------- |
   | `rules/testing.project.md`                                      | Vorlage `testing.template.md`                     |
   | `skills/implement-feature/bereiche.project.md`                  | Vorlage `bereiche.template.md`                    |
   | `skills/implement-feature/verifikation-sonderfaelle.project.md` | Vorlage `verifikation-sonderfaelle.template.md`   |
   | `rules/coding-styles/code-style-angular.project.md`             | Pfad unter `paths` anpassen; ohne Angular löschen |
   | `rules/coding-styles/code-style-comments.project.md`            | Genannte Ordner anpassen                          |
   | `rules/coding-styles/code-style-pocketbase-hook.project.md`     | Ohne PocketBase löschen                           |

8. **Weitere Dateien anpassen:**
   - `settings.json` → `permissions.allow`: `npx ng *` und `ng *` sind nur für
     Angular-Projekte sinnvoll.
   - `CLAUDE.md` erlaubt Hilfsskripte nur in Node.js (`.mjs`). In Projekten mit anderer Sprache den
     Abschnitt „Skripte“ anpassen.
   - `rules/git-workflow.md`: Der Zielbranch ist `development`, sonst der Standardbranch. Soll es ein
     anderer sein, dort anpassen. Dev-Branches heißen `_dev_FR-<id>-<name>` (auch in
     `skills/implement-feature/SKILL.md`).

9. **Git-Hooks (optional):** `pre-commit` und `pre-push` liegen außerhalb von `.claude`. Dafür
   `.husky/pre-commit`, `.husky/pre-push` und `scripts/git-hooks/` mitkopieren,
   `npm install --save-dev husky` ausführen und das Script `"prepare": "husky"` ergänzen. Ohne
   Git-Hooks den Punkt dazu in `rules/testing.project.md` streichen.

Kontrolle: `npm run test:claude:hooks`, `npm run test:claude:skills`, `npm run lint` und `npm run format:check` müssen fehlerfrei
durchlaufen.
