// ========================================================================================
//  Beschreibung:
//
//  - Erstellt die Express-App des Webservers: liefert nur das gebaute Frontend aus und
//    leitet nichts weiter. PocketBase spricht das Frontend direkt an.
//========================================================================================

import { extname } from 'node:path';
import express from 'express';

export function createWebApp({ frontendDir }) {
  const app = express();
  app.disable('x-powered-by');

  app.use(express.static(frontendDir));
  // Angular-Routen gibt es nur im Browser: beim Neuladen index.html liefern.
  app.get('/{*path}', (request, response, next) => {
    if (extname(request.path) !== '') {
      next();
      return;
    }
    response.sendFile('index.html', { root: frontendDir });
  });

  return app;
}
