// ========================================================================================
//  Beschreibung:
//
//  - Produktionskonfiguration. PocketBase läuft auf demselben Rechner wie der Webserver des
//    Frontends (frontend/server/), aber auf Port 8090. Der Hostname kommt aus der
//    aufgerufenen Adresse, damit eine neue IP-Adresse keinen neuen Build erfordert.
//========================================================================================

export const environment = {
  pocketbaseUrl: `http://${window.location.hostname}:8090`,
};
