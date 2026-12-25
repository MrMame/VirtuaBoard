// ========================================================================================
//  Beschreibung:
//
//  - Sperrt die Superuser-Anmeldung für Anfragen, die der Webserver aus dem Netzwerk
//    weiterleitet (Header X-VirtuaBoard-Proxy, gesetzt in scripts/lib/web-app.mjs). Direkt
//    über 127.0.0.1:8090 bleibt sie möglich.
//========================================================================================

// Greift vor der Passwortprüfung, damit die Antwort nicht verrät, ob das Passwort stimmt.
onRecordAuthWithPasswordRequest((e) => {
  if (e.requestEvent.request.header.get("X-VirtuaBoard-Proxy")) {
    throw new ForbiddenError("Superuser-Anmeldung ist hier gesperrt.");
  }
  e.next();
}, "_superusers");

// Alle übrigen Wege zu einem Token, z. B. Einmalpasswort oder Token-Erneuerung.
onRecordAuthRequest((e) => {
  if (e.requestEvent.request.header.get("X-VirtuaBoard-Proxy")) {
    throw new ForbiddenError("Superuser-Anmeldung ist hier gesperrt.");
  }
  e.next();
}, "_superusers");
