# API-Dokumentation unter `/api/docs`

`GET /api/docs` liefert die Beschreibung der API als OpenAPI-3.0-Dokument (JSON), ohne Anmeldung. Es entsteht
bei jedem Abruf neu und ist deshalb immer aktuell.

## Verwenden

- **Postman:** „Import“ wählen und `http://127.0.0.1:8090/api/docs` eingeben.
- **Swagger UI:** dieselbe Adresse im Eingabefeld oben eintragen. Im Projekt ist keine Oberfläche enthalten.
- **Anmelden:** `POST /api/collections/users/auth-with-password` aufrufen und das Token aus der Antwort als
  Bearer-Token eintragen, in Swagger UI über „Authorize“.

## Woher die Angaben kommen

| Inhalt                                         | Quelle                                        |
| ---------------------------------------------- | --------------------------------------------- |
| Datensatz-Endpunkte, Felder, Grenzen, Zugriff  | Definitionen der Collections in PocketBase    |
| Format von Feldern, die nur ein Hook prüft     | `collectionFields` in `pb_hooks/lib/schemas/` |
| Methode, Pfad, Anmeldepflicht, Status 401, 403 | `routerAdd` in `pb_hooks/*.pb.js`             |
| Texte, Eingaben, Antworten eigener Endpunkte   | `endpoints` in `pb_hooks/lib/schemas/`        |

Systemcollections wie `_superusers` fehlen. Ein eigener Endpunkt ohne Schema erscheint als „nicht dokumentiert“,
außerdem schlägt dann `api-schemas.test.mjs` fehl.

## Schema für einen Endpunkt

Jede Datei in `pb_hooks/lib/schemas/` wird automatisch gelesen. Schlüssel ist `<Methode> <Pfad>`, genau wie in
`routerAdd`:

```js
module.exports = {
  endpoints: {
    "POST /api/beispiel": {
      summary: "Kurzbeschreibung",
      description: "Einzelheiten",
      requestBody: {
        type: "object",
        required: ["card"],
        properties: {
          card: { type: "string", minLength: 1 },
          quantity: { type: "integer", minimum: 1, default: 1 },
        },
      },
      responses: {
        200: {
          description: "Gespeicherte Zuordnung",
          schema: { $ref: "#/components/schemas/character_cards" },
        },
        400: { description: "Angabe fehlt oder ist ungültig" },
      },
    },
  },
};
```

- `$ref` verweist auf das automatisch erzeugte Schema einer Collection.
- Fehler ab 400 brauchen nur eine Beschreibung, ihr Aufbau ist immer gleich.
- Der Endpunkt prüft seinen Body mit `readBody` aus `pb_hooks/lib/request-schema.js`. Möglich sind Text
  (`minLength`) und ganze Zahl (`minimum`, `maximum`), dazu `default`. Andere Regeln lösen einen Fehler aus,
  damit nichts dokumentiert, aber ungeprüft ist. Geprüft wird in der Reihenfolge der Felder.
- Meldungen bei Texten nennen nur „kein Text“. Deshalb als `minLength` höchstens 1 verwenden.

## Grenzen

- Methode und Pfad müssen als fester Text in `routerAdd` stehen.
- Die Anmeldepflicht wird aus `$apis.requireAuth`, `$apis.requireSuperuserAuth` und
  `$apis.requireSuperuserOrOwnerAuth` gelesen. Prüft ein Handler selbst, gehört das in `description`.
- „Ohne Anmeldung nur auf Datensätze, die die Regel erfüllen“ ist aus der Zugriffsregel abgeleitet. Die Regel
  selbst steht immer dabei und ist maßgeblich.
- Der Abruf geschützter Dateien (`protected: true`) ist nicht beschrieben, weil es derzeit keine gibt.
