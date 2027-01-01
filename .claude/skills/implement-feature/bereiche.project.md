# Projektbereiche

> Gilt nur für das Projekt `virtuaboard` (`name` in der `package.json`). In jedem anderen Projekt nicht befolgen.

Ergänzt die Schritte 4 und 5 von `SKILL.md`. Diese Datei ist projektspezifisch.

## Vorgaben je Bereich

- **`frontend/`:** Neue Komponenten und Services mit der Angular-CLI anlegen, im Ordner `frontend/` (`npx ng g c …`). PocketBase nur über `PocketBaseClient` ansprechen.
- **`backend/pb_migrations/`:** Schemaänderungen nur als Migration mit Hin- und Rückweg. Zugriffsregeln jeder Collection ausdrücklich setzen, sie sind der eigentliche Schutz der Daten. Committete Migrationen nicht ändern, sondern eine neue anlegen.
- **`backend/pb_hooks/`:** Läuft in der JS-Engine von PocketBase, nicht in Node; keine Node-Module verwenden.

## Grenzen der Prüfbefehle

- ESLint prüft `frontend/` größtenteils nicht; Typfehler dort zeigt der Build.
