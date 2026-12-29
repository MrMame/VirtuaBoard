// Beschreibung der API im OpenAPI-Format, siehe backend/docs/api-docs.md.
// PocketBase führt den Handler isoliert aus, deshalb steht require darin.
routerAdd("GET", "/api/docs", (e) => {
  const { createDocument } = require(`${__hooks}/lib/api-docs.js`);
  const serverUrl = `${e.isTLS() ? "https" : "http"}://${e.request.host}`;
  // Nicht e.json: Es würde die Reihenfolge der Einträge ändern.
  const json = JSON.stringify(createDocument(e.app, serverUrl));
  return e.blob(200, "application/json", json);
});
