// ========================================================================================
//  Beschreibung:
//
//  - Tests für web-app.mjs. Aufruf: npm run test:server
//========================================================================================

import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, request as httpRequest } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { createWebApp } from './web-app.mjs';

const INDEX_HTML = '<title>Test-Frontend</title>';

let tempDir;
let webServer;
let port;

before(async () => {
  tempDir = mkdtempSync(join(tmpdir(), 'virtuaboard-'));
  const frontendDir = join(tempDir, 'browser');
  mkdirSync(frontendDir);
  writeFileSync(join(frontendDir, 'index.html'), INDEX_HTML);
  writeFileSync(join(tempDir, 'geheim.txt'), 'geheim');

  webServer = createServer(createWebApp({ frontendDir }));
  webServer.listen(0, '127.0.0.1');
  await once(webServer, 'listening');
  port = webServer.address().port;
});

after(() => {
  webServer.close();
  webServer.closeAllConnections();
  rmSync(tempDir, { recursive: true });
});

test('liefert index.html für Angular-Routen, aber nicht für fehlende Dateien', async () => {
  assert.equal((await send('/')).body, INDEX_HTML);
  assert.equal((await send('/dashboard/karten')).body, INDEX_HTML);
  assert.equal((await send('/fehlt.js')).status, 404);
});

test('behandelt Pfade von PocketBase wie jeden unbekannten Pfad', async () => {
  for (const path of ['/_/', '/%5f/', '/apix', '/API/test', '/api/health']) {
    assert.equal((await send(path)).body, INDEX_HTML, path);
  }
});

test('gibt keine Dateien außerhalb des Frontend-Ordners preis', async () => {
  for (const path of ['/../geheim.txt', '/%2e%2e/geheim.txt', '/..%5cgeheim.txt']) {
    assert.notEqual((await send(path)).body, 'geheim', path);
  }
});

// node:http statt fetch, weil fetch Pfade wie /../ vor dem Senden bereinigt.
async function send(path) {
  const request = httpRequest({ port, path }).end();
  const [response] = await once(request, 'response');
  const content = Buffer.concat(await response.toArray()).toString();
  return { status: response.statusCode, body: content };
}
