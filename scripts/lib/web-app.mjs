// ========================================================================================
//  Beschreibung:
//
//  - Erstellt die Express-App des Webservers: liefert das gebaute Frontend aus und leitet
//    ausschließlich /api/ an PocketBase weiter.
//========================================================================================

import { extname } from "node:path";
import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";

// Markiert Anfragen aus dem Netzwerk. backend/pb_hooks/superuser-login.pb.js lehnt für sie die
// Superuser-Anmeldung ab. Kleingeschrieben, damit ein vom Client gesendeter Wert ersetzt wird.
const PROXY_HEADERS = { "x-virtuaboard-proxy": "1" };

export function createWebApp({ frontendDir, pocketbaseUrl }) {
  const app = express();
  app.disable("x-powered-by");

  // Vor dem Proxy keinen Body-Parser und keine Komprimierung einsetzen: Uploads und
  // Live-Aktualisierungen (/api/realtime) müssen unverändert durchlaufen.
  app.use(
    createProxyMiddleware({
      target: pocketbaseUrl,
      pathFilter: isApiPath,
      headers: PROXY_HEADERS,
    }),
  );

  app.use(express.static(frontendDir));
  app.get("/{*path}", (request, response, next) => {
    if (extname(request.path) !== "" || isApiPath(request.path)) {
      next();
      return;
    }
    response.sendFile("index.html", { root: frontendDir });
  });

  return app;
}

function isApiPath(path) {
  return path.startsWith("/api/");
}
