---
paths:
  - "backend/**"
---

# PocketBase-Backend

> Gilt nur für das Projekt `virtuaboard` (`name` in der `package.json`). In jedem anderen Projekt nicht befolgen.

## API-Dokumentation pflegen

- Bei **jeder** Änderung im Backend prüfen, ob sie sich auf die API-Dokumentation (`GET /api/docs`)
  auswirkt: Endpunkte, Eingaben, Rückgabewerte, Fehler, Zugriff, Feldformate.
- Falls ja, in derselben Aufgabe anpassen:
  - die Schemas in `backend/pb_hooks/lib/schemas/`
  - die Texte in `backend/docs/`
  - die API-Tests in `backend/tests/`
- Das Ergebnis der Prüfung steht **immer** im Abschlussbericht, auch wenn nichts anzupassen war.

## Eigene Endpunkte

- Methode und Pfad in `routerAdd` als festen Text schreiben, sonst findet `/api/docs` die Route nicht.
- Jeder Endpunkt hat ein Schema, Schlüssel ist `<Methode> <Pfad>`, z. B.
  `POST /api/character-cards/attach`. Aufbau: siehe `backend/docs/api-docs.md`.
- Den Body mit `readBody` aus `lib/request-schema.js` anhand des Schemas prüfen, nicht mit eigenem Code.
  Nur Regeln, die die Datenbank brauchen, stehen im Code.
- Jeden dokumentierten Status in `backend/tests/api-docs-api.test.mjs` aufrufen.

## Collections

- Datensatz-Endpunkte liest `/api/docs` selbst aus. Prüft ein Hook das Format eines Felds, gehört ein Schema
  unter `collectionFields` dazu, und ein Test prüft dieselben Beispiele gegen Hook und Schema.

## `backend/README.md` pflegen

- Bei jeder relevanten Änderung in derselben Aufgabe anpassen. Relevant sind neue, umbenannte, gelöschte
  oder in ihrer Aufgabe geänderte Dateien sowie geändertes Verhalten.
- Sie beschreibt nur den aktuellen Stand, keine Änderungshistorie, und erklärt jede versionierte Datei
  (außer `.gitkeep`).
