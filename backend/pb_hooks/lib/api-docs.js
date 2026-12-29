// Sammelt bei jedem Abruf die Grundlagen der API-Dokumentation: Collections aus PocketBase, Routen aus
// den Hook-Dateien und die Schemas aus lib/schemas/. Das Dokument daraus baut openapi-document.js.

const { buildDocument } = require(`${__hooks}/lib/openapi-document.js`);
const { findRoutes } = require(`${__hooks}/lib/route-scanner.js`);

module.exports = { createDocument };

function createDocument(app, serverUrl) {
  return buildDocument({
    serverUrl,
    collections: readCollections(app),
    routes: readRoutes(),
    ...readSchemas(),
  });
}

function readCollections(app) {
  // Der Umweg über JSON macht aus den Go-Objekten einfache JavaScript-Objekte.
  return JSON.parse(JSON.stringify(app.findAllCollections()))
    .filter((collection) => !collection.system)
    .sort((a, b) => (a.name < b.name ? -1 : 1));
}

function readRoutes() {
  return listFiles(__hooks, ".pb.js").flatMap((path) =>
    findRoutes(toString($os.readFile(path))),
  );
}

function readSchemas() {
  const endpoints = {};
  const collectionFields = {};
  for (const path of listFiles(`${__hooks}/lib/schemas`, ".js")) {
    const schemas = require(path);
    Object.assign(endpoints, schemas.endpoints);
    Object.assign(collectionFields, schemas.collectionFields);
  }
  return { endpoints, collectionFields };
}

function listFiles(directory, ending) {
  return $os
    .readDir(directory)
    .map((entry) => entry.name())
    .filter((name) => name.endsWith(ending))
    .map((name) => `${directory}/${name}`);
}
