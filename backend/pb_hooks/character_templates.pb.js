// Charaktere aus Vorlagen erstellen, siehe backend/docs/character_templates.md.
// PocketBase führt den Handler isoliert aus, deshalb steht require darin.
routerAdd(
  "POST",
  "/api/characters/create-from-template",
  (e) => {
    const { createFromTemplate } = require(
      `${__hooks}/lib/character-templates.js`,
    );
    const { id } = createFromTemplate(e.app, e.requestInfo().body);
    return e.json(200, { id });
  },
  $apis.requireAuth("users", "_superusers"),
);
