// ========================================================================================
//  Beschreibung:
//
//  - Tests für pb_hooks/lib/route-scanner.js. Aufruf: npm run test:backend
//========================================================================================

import assert from "node:assert/strict";
import { test } from "node:test";
import routeScanner from "../pb_hooks/lib/route-scanner.js";

const { findRoutes } = routeScanner;

test("findet Methode, Pfad und Anmeldepflicht", () => {
  const source = `
    routerAdd("GET", "/api/open", (e) => e.json(200, {}));
    routerAdd(
      'post',
      \`/api/any/{id}\`,
      (e) => e.noContent(204),
      $apis.requireAuth(),
    );
    routerAdd("PUT", "/api/users", handler, $apis.requireAuth("users", "_superusers"));
    routerAdd("PATCH", "/api/admin", handler, $apis.requireSuperuserAuth());
    routerAdd("DELETE", "/api/own/{id}", handler, $apis.requireSuperuserOrOwnerAuth("id"));
  `;
  assert.deepEqual(findRoutes(source), [
    { method: "GET", path: "/api/open", auth: null },
    { method: "POST", path: "/api/any/{id}", auth: { accounts: [] } },
    {
      method: "PUT",
      path: "/api/users",
      auth: { accounts: ["users", "_superusers"] },
    },
    {
      method: "PATCH",
      path: "/api/admin",
      auth: { accounts: ["_superusers"] },
    },
    {
      method: "DELETE",
      path: "/api/own/{id}",
      auth: { accounts: ["_superusers", "Eigentümer des Datensatzes"] },
    },
  ]);
});

test("ignoriert Kommentare und Texte", () => {
  const source = `
    // routerAdd("GET", "/api/a", handler);
    /* routerAdd("GET", "/api/b", handler); */
    const text = 'routerAdd("GET", "/api/c", handler)';
    other.routerAdd("GET", "/api/d", handler);
    routerAdd("GET", /* Pfad */ "/api/e", (e) => {
      // $apis.requireAuth()
      return e.string(200, "$apis.requireAuth()");
    });
  `;
  assert.deepEqual(findRoutes(source), [
    { method: "GET", path: "/api/e", auth: null },
  ]);
});

test("ordnet die Anmeldung trotz Klammern in Texten der richtigen Route zu", () => {
  const source = `
    routerAdd("GET", "/api/a", (e) => e.string(200, "Größe :) \\" ("));
    routerAdd("GET", "/api/b", (e) => e.string(200, \`((\${1}\`), $apis.requireAuth());
  `;
  assert.deepEqual(
    findRoutes(source).map(({ path, auth }) => [path, auth]),
    [
      ["/api/a", null],
      ["/api/b", { accounts: [] }],
    ],
  );
});

test("überspringt Routen ohne festen Text", () => {
  assert.deepEqual(findRoutes('routerAdd("GET", PATH, handler);'), []);
  assert.deepEqual(findRoutes("routerAdd('GET', `/api/${x}`, handler);"), []);
});
