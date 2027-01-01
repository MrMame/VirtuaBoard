# Verifikation: Sonderfälle

> Gilt nur für das Projekt `virtuaboard` (`name` in der `package.json`). In jedem anderen Projekt nicht befolgen.

Ergänzt Schritt 5 von `SKILL.md`. Nur den zutreffenden Abschnitt abarbeiten.

## Migrationen und PocketBase-Hooks

Mit einer leeren Wegwerf-Datenbank außerhalb des Projekts prüfen, nie mit `backend/pb_data/`.

- Unter Windows heißt die Datei `pocketbase.exe`; fehlt sie, `npm run setup:pb` ausführen. Lässt sie sich nicht starten (z. B. weil Windows sie per Anwendungssteuerungsrichtlinie blockiert), das nicht umgehen, sondern dem Nutzer melden und die Prüfung als offen führen.
- **Migrationen:** `backend/pocketbase migrate up --dir <temp-ordner> --migrationsDir backend/pb_migrations`, Rückweg mit `migrate down <anzahl>` und denselben Optionen (verlangt eine Bestätigung mit `y`).
- **Zugriffsregeln und Hooks:** `backend/pocketbase serve --http 127.0.0.1:8099 --dir <temp-ordner> --migrationsDir backend/pb_migrations --hooksDir backend/pb_hooks --automigrate=false`, dann die API mit und ohne Anmeldung abfragen. Den Prozess danach beenden.

## UI-Änderungen

- PocketBase nutzt bei `npm run dev` `backend/pb_data/` und spielt neue Migrationen dort ein: Enthält der Branch Migrationen, vor dem Start den Nutzer fragen.
- `npm run dev` starten und http://localhost:4200 im Browser prüfen, falls ein Browser-Werkzeug verfügbar ist. Sonst dem Nutzer konkrete Prüfschritte nennen und die Prüfung als offen melden.
- Selbst gestartete Prozesse danach beenden.
