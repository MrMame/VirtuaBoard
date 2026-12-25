// ========================================================================================
//  Beschreibung:
//
//  - Produktionskonfiguration. Der Webserver (scripts/web-server.mjs) liefert das
//    Frontend aus und leitet /api/ an PocketBase weiter, deshalb dieselbe Adresse.
//========================================================================================

export const environment = {
  pocketbaseUrl: '/',
};
