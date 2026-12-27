// Jedes Konto in users hat die Rechte des Dungeonmasters. Deshalb darf nur ein Superuser
// Konten anlegen (createRule null).
migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");
    users.createRule = null;
    app.save(users);
  },
  (app) => {
    const users = app.findCollectionByNameOrId("users");
    users.createRule = "";
    app.save(users);
  },
);
