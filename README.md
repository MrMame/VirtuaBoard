# VirtuaBoard

Angular-Frontend (`frontend/`) mit PocketBase als Backend (`backend/`) in einem Repository.
PocketBase stellt Datenbank (SQLite), REST-API, Realtime-Updates, Login und Admin-Oberfläche
bereit; das Frontend greift über das `pocketbase`-JS-SDK direkt darauf zu.

## Voraussetzungen

- **Node.js** 22.22.3+, 24.15.0+ oder 26+ (Vorgabe von Angular 22), mit npm
- **Git**
- Internetzugang beim Setup (PocketBase wird von GitHub heruntergeladen)

Unterstützt werden Windows, Linux und macOS (x64 und arm64).

## Installation nach `git clone`

```sh
git clone https://github.com/MrMame/VirtuaBoard.git
cd VirtuaBoard
npm install          # installiert Abhängigkeiten für Projekt und Frontend (npm Workspaces)
npm run setup:pb     # lädt die PocketBase-Binary nach backend/ (einmalig pro Rechner)
npm run setup:e2e    # lädt den Browser für die Browser-Tests (einmalig pro Rechner)
npm run dev          # startet PocketBase und Angular zusammen
```

Danach laufen:

| Dienst            | Adresse                        |
| ----------------- | ------------------------------ |
| Angular-App       | http://localhost:4200          |
| PocketBase-API    | http://127.0.0.1:8090/api/     |
| PocketBase-Admin  | http://127.0.0.1:8090/\_/      |
| API-Dokumentation | http://127.0.0.1:8090/api/docs |

Die API-Dokumentation ist ein OpenAPI-Dokument für Werkzeuge wie Postman oder Swagger UI, siehe
[backend/docs/api-docs.md](backend/docs/api-docs.md).

### Erster Start: Admin-Konto anlegen

Die Datenbank (`backend/pb_data/`) ist nicht im Git. Beim ersten Start legt PocketBase sie leer
an, spielt die Migrationen aus `backend/pb_migrations/` ein und gibt im Terminal einen
Einrichtungslink für das erste Admin-Konto (Superuser) aus. Link im Browser öffnen und Konto
anlegen, oder direkt per Befehl:

```sh
# Windows
backend\pocketbase.exe superuser upsert admin@example.com <passwort>
# Linux / macOS
./backend/pocketbase superuser upsert admin@example.com <passwort>
```

### Anmeldung des Dungeonmasters testen

1. `env.example` nach `.env` kopieren und die Zugangsdaten eintragen. `.env` ist nicht im Git.
2. `npm run dev:backend` starten und in der Admin-Oberfläche in der Collection `users` ein Konto mit
   derselben E-Mail und demselben Passwort anlegen.
3. In einem zweiten Terminal `npm run test:backend:login` ausführen.

Jedes Konto in `users` hat die Rechte des Dungeonmasters. Nur ein Superuser kann solche Konten
anlegen, die Selbstregistrierung ist gesperrt.

Die Anmeldung des Superusers wird nur geprüft, wenn sein Passwort in `.env` steht.

## Spielrunde starten

```sh
npm run build        # baut das Frontend, nach jeder Änderung am Frontend wiederholen
npm start            # startet den Webserver des Frontends und PocketBase zusammen
```

Alle Geräte im Heimnetz öffnen die Adresse, die `npm start` im Terminal ausgibt, z. B.
`http://192.168.0.10:8080`. Die Verbindung zu PocketBase stellt das Frontend selbst her.

| Dienst                  | Port | Änderbar                      |
| ----------------------- | ---- | ----------------------------- |
| Webserver des Frontends | 8080 | über Umgebungsvariable `PORT` |
| PocketBase              | 8090 | nein                          |

Beide Ports müssen im Heimnetz erreichbar sein. Fragt die Firewall nach, den Zugriff auf private
Netzwerke für **Node.js und PocketBase** erlauben.

Während der Spielrunde ist auch die Admin-Oberfläche (Port 8090, Pfad `/_/`) für alle Geräte im
Heimnetz erreichbar. Ihr einziger Schutz ist das Passwort des Superusers: ein langes, nur hier
verwendetes Passwort wählen und das Konto vor der ersten Spielrunde anlegen. Die Verbindung ist
unverschlüsselt (`http`), deshalb nur in einem vertrauenswürdigen Netzwerk spielen. Bei
`npm run dev` ist PocketBase nur auf dem eigenen Rechner erreichbar.

## npm-Skripte

| Befehl                       | Zweck                                                                    |
| ---------------------------- | ------------------------------------------------------------------------ |
| `npm run setup:pb`           | PocketBase laden (`-- --force` lädt neu, z. B. nach Update)              |
| `npm run setup:e2e`          | Browser für die Browser-Tests laden (Chromium, Playwright)               |
| `npm start`                  | Webserver + PocketBase für die Spielrunde starten                        |
| `npm run start:frontend`     | nur den Webserver des Frontends starten                                  |
| `npm run dev`                | PocketBase + Angular-Dev-Server starten (127.0.0.1)                      |
| `npm run dev:backend`        | nur PocketBase starten                                                   |
| `npm run dev:frontend`       | nur Angular-Dev-Server starten                                           |
| `npm run build`              | Frontend bauen (`frontend/dist/frontend/`)                               |
| `npm run lint`               | ESLint für die `.mjs`/`.js`-Dateien                                      |
| `npm run format:check`       | Formatierung mit Prettier prüfen (`npm run format` behebt)               |
| `npm run test`               | alle Tests (Frontend, Webserver, Browser, PocketBase, Claude-Code-Hooks) |
| `npm run test:server`        | Tests des Webservers (`frontend/server/`)                                |
| `npm run test:e2e`           | Frontend bauen und im Browser testen (`frontend/e2e/`)                   |
| `npm run test:backend`       | Tests von Migrationen und PocketBase-Hooks (Wegwerf-Datenbank)           |
| `npm run test:claude:hooks`  | Tests der Claude-Code-Hooks                                              |
| `npm run test:backend:login` | Anmeldung an PocketBase mit den Daten aus `.env` prüfen                  |

## Git-Hooks

`npm install` aktiviert die Git-Hooks über [Husky](https://typicode.github.io/husky/). Schlägt eine
Prüfung fehl, bricht Git den Vorgang ab.

- **Vor jedem Commit:** Prettier-Prüfung der gestagten Dateien und `npm run lint`.
- **Vor jedem Push:** `npm run test` und `npm run build`, je Schritt höchstens 600 Sekunden
  (änderbar über die Umgebungsvariable `VIRTUABOARD_PRE_PUSH_TIMEOUT_S`).

Die Einstiegsdateien liegen in `.husky/`, die Logik in `scripts/git-hooks/`.

## Projektstruktur

```
frontend/            Angular-App
  src/app/core/      Liste der Feature-Pages, PocketBaseClient und weitere zentrale Dienste
  src/app/app-navigation/  Navigation am oberen Rand
  src/app/shared/    Seitenaufbau und gemeinsame Bedienelemente
  src/app/features/  Feature-Pages, z. B. characters/ für „Charaktere“
  src/styles.scss    Design: Farben, Knöpfe und Felder
  public/images/     Symbole der Werkzeugleisten
  src/environments/  PocketBase-Adresse für Entwicklung und Produktion
  server/            Webserver, liefert das gebaute Frontend aus (Express)
  e2e/               Browser-Tests (Playwright) mit nachgebautem PocketBase
backend/             Übersicht in backend/README.md
  docs/              Einzelheiten zu Collections und Endpunkten
  pb_migrations/     Datenbankschema als Migrationen (im Git)
  pb_hooks/          serverseitige JS-Hooks (im Git)
  tests/             Tests der Migrationen und Hooks, Anmeldetest
  pb_data/           Datenbank und Uploads (nicht im Git)
  pocketbase(.exe)   Binary aus npm run setup:pb (nicht im Git)
scripts/             Node-Skripte für Setup, Start beider Server und Git-Hooks
```

## Neue Feature-Page anlegen

1. In `frontend/` die Komponente anlegen: `npx ng g c features/<name>`.
2. Das Template mit `<app-feature-page-layout>` umschließen. Der Inhalt darin ist der Anzeigebereich.
   Seitenmenü und Werkzeugleiste sind optional und kommen in `<ng-template appSideMenu>` und
   `<ng-template appToolbar>`. Beispiel: `frontend/src/app/features/characters/characters.html`.
3. Die Seite in `frontend/src/app/core/feature-pages.ts` eintragen. Navigation und Route entstehen
   daraus. `dungeonMasterOnly: true` blendet sie ohne Anmeldung im Menü aus, schützt sie aber nicht vor
   dem direkten Aufruf.

Farben nur über die CSS-Variablen aus `frontend/src/styles.scss` verwenden.

Eigene Symbole als `.svg` nach `frontend/public/images/` legen und mit `icon="images/<name>.svg"` einbinden. Sie
dienen als Schablone und erscheinen immer in der Textfarbe.

## Datenbankschema ändern

Collections in der Admin-Oberfläche anlegen oder ändern. PocketBase schreibt jede Änderung
automatisch als Migrationsdatei nach `backend/pb_migrations/`. Diese Dateien committen; auf
anderen Rechnern werden sie beim nächsten Start von PocketBase eingespielt.

## Fehlerbehebung

- **`PocketBase fehlt: …`** beim Start: `npm run setup:pb` ausführen.
- **`Executable doesn't exist`** bei den Browser-Tests: `npm run setup:e2e` ausführen. Fehlen unter Linux
  Systembibliotheken: `npx playwright install-deps chromium`.
- **Port 8090, 8080 oder 4200 belegt:** laufende Instanz beenden (z. B. ein vorheriges `npm run dev`).
- **`Gebautes Frontend fehlt: …`** bei `npm start`: `npm run build` ausführen.
- **npm meldet blockierte `install-scripts`** (`esbuild`, `lmdb`, `msgpackr-extract`): Build und
  Dev-Server laufen trotzdem. Bei Problemen mit `npm install-scripts approve <paket>` freigeben.
