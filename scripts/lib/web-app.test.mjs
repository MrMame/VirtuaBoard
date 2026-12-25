// ========================================================================================
//  Beschreibung:
//
//  - Tests für web-app.mjs mit einem nachgebauten Backend. Aufruf: npm run test:server
//========================================================================================

import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer, request as httpRequest } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { createWebApp } from "./web-app.mjs";

const INDEX_HTML = "<title>Test-Frontend</title>";

let tempDir;
let backend;
let webServer;
let port;
let streamClosed;

before(async () => {
  tempDir = mkdtempSync(join(tmpdir(), "virtuaboard-"));
  const frontendDir = join(tempDir, "browser");
  mkdirSync(frontendDir);
  writeFileSync(join(frontendDir, "index.html"), INDEX_HTML);
  writeFileSync(join(tempDir, "geheim.txt"), "geheim");

  backend = createServer(handleBackendRequest);
  await listen(backend);
  const app = createWebApp({
    frontendDir,
    pocketbaseUrl: `http://127.0.0.1:${backend.address().port}`,
  });
  webServer = createServer(app);
  await listen(webServer);
  port = webServer.address().port;
});

after(() => {
  for (const server of [webServer, backend]) {
    server.close();
    server.closeAllConnections();
  }
  rmSync(tempDir, { recursive: true });
});

test("liefert index.html für Angular-Routen, aber nicht für fehlende Dateien", async () => {
  assert.equal((await send("/")).body, INDEX_HTML);
  assert.equal((await send("/dashboard/karten")).body, INDEX_HTML);
  assert.equal((await send("/fehlt.js")).status, 404);
});

test("leitet Pfad und Body unverändert weiter", async () => {
  const response = await send("/api/test?a=1", {
    method: "POST",
    body: '{"x": 1}',
  });
  const received = JSON.parse(response.body);
  assert.equal(received.url, "/api/test?a=1");
  assert.equal(received.body, '{"x": 1}');
});

test("überschreibt den Markierungs-Header des Clients", async () => {
  const response = await send("/api/test", {
    headers: { "X-VirtuaBoard-Proxy": "" },
  });
  assert.equal(JSON.parse(response.body).marker, "1");
});

test("leitet die Admin-Oberfläche nicht weiter", async () => {
  for (const path of ["/_/", "/%5f/", "/apix", "/API/test"]) {
    assert.equal((await send(path)).body, INDEX_HTML, path);
  }
});

test("gibt keine Dateien außerhalb des Frontend-Ordners preis", async () => {
  for (const path of [
    "/../geheim.txt",
    "/%2e%2e/geheim.txt",
    "/..%5cgeheim.txt",
  ]) {
    assert.notEqual((await send(path)).body, "geheim", path);
  }
});

test("reicht Live-Daten sofort durch und schließt die Verbindung zum Backend", async () => {
  const closed = new Promise((resolve) => (streamClosed = resolve));
  const request = httpRequest({ port, path: "/api/realtime" }).end();
  request.on("error", () => {});
  const [response] = await once(request, "response");
  const [chunk] = await once(response, "data");
  assert.equal(chunk.toString(), "data: 1\n\n");

  response.on("error", () => {});
  request.destroy();
  await closed;
});

async function handleBackendRequest(request, response) {
  if (request.url === "/api/realtime") {
    response.on("close", () => streamClosed());
    response.writeHead(200, { "Content-Type": "text/event-stream" });
    response.write("data: 1\n\n");
    return;
  }
  const body = Buffer.concat(await request.toArray()).toString();
  response.end(
    JSON.stringify({
      url: request.url,
      body,
      marker: request.headers["x-virtuaboard-proxy"],
    }),
  );
}

async function listen(server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
}

// node:http statt fetch, weil fetch Pfade wie /../ vor dem Senden bereinigt.
async function send(path, { method = "GET", headers, body } = {}) {
  const request = httpRequest({ port, path, method, headers }).end(body);
  const [response] = await once(request, "response");
  const content = Buffer.concat(await response.toArray()).toString();
  return { status: response.statusCode, body: content };
}
