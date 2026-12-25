# Eigene Webserver für Frontend und Backend

- **Status:** teilweise umgesetzt. Grundgerüst mit einem gemeinsamen Port done (2026-12-25 01:57),
  Trennung in zwei Ports offen
- **Priorität:** hoch
- **Reihenfolge:** 1 (Grundgerüst und Trennung), Abschluss nach FR-001: Live-Aktualisierung, Bilder
  und Uploads werden mit echten Karten geprüft
- **Erstellt:** 2026-12-25
- **Abhängig von:** nichts
- **Quelle:** Entscheidungen vom 2026-12-25. `REQUIREMENTS.md` beschreibt unter „Auslieferung“ noch
  die frühere Lösung mit einer Adresse und wird mit der Umsetzung angepasst.

## Ziel

Frontend und Backend haben jeweils einen eigenen Webserver mit eigenem Port. Der Webserver des
Frontends liefert den Viewer der Spieler und das Dashboard des Dungeonmasters aus. Das Backend ist
PocketBase mit seinem eingebauten Webserver, das Frontend spricht es im Heimnetz direkt an.

```
Handy / Tablet / DM-Browser
   │                     │
   ▼ :8080               ▼ :8090
Express                PocketBase
(nur Frontend-Dateien) (API, Datenbank, Admin-Oberfläche)
```

Die Teilnehmer öffnen nur die Adresse des Frontends. Die Verbindung zu PocketBase stellt das Frontend
selbst her.

## Technische Entscheidungen

Alle vom 2026-12-25:

- **Getrennte Ports:** Frontend auf 8080, änderbar über die Umgebungsvariable `PORT`. PocketBase fest
  auf 8090.
- **PocketBase direkt im Heimnetz:** Der Einfachheit halber gibt es keinen Proxy vor PocketBase. Das
  Paket `http-proxy-middleware` entfällt.
- **Keine Superuser-Sperre:** Admin-Oberfläche und Superuser-Anmeldung sind im Heimnetz erreichbar.
  Als Schutz genügt das Passwort des Superusers.
- **Express** bleibt der Webserver des Frontends. `express.static` liefert das gebaute Frontend aus
  `frontend/dist/frontend/browser/` aus.

## Anforderungen

- `npm start` startet beide Webserver zusammen. Endet einer der beiden Prozesse, wird auch der andere
  beendet.
- Beide Webserver sind in der Spielrunde im Heimnetz erreichbar.
- Der Webserver des Frontends liefert nur Dateien aus und leitet nichts weiter. Unbekannte Pfade ohne
  Dateiendung liefern `index.html`, damit Angular-Routen nach dem Neuladen funktionieren.
- PocketBase liefert keine Frontend-Dateien aus.
- Das Frontend bildet die Adresse von PocketBase aus dem aufgerufenen Hostnamen und Port 8090. Ändert
  sich die IP-Adresse des Rechners, ist kein neuer Build nötig.
- Spieler melden sich nirgends an. Der Dungeonmaster meldet sich im Dashboard mit seinem Konto aus
  `users` an.
- Die Zugriffsregeln der Collections bleiben der eigentliche Schutz der Daten.
- In der Entwicklung (`npm run dev`) bleibt PocketBase an `127.0.0.1` gebunden.

## Offene Arbeiten für die Trennung

- [ ] `scripts/lib/processes.mjs`: Host von PocketBase als Parameter von `startPocketBase()`,
      Standard `127.0.0.1`. Port 8090 bleibt fest.
- [ ] `scripts/start.mjs`: PocketBase mit `0.0.0.0` starten. `scripts/dev.mjs` bleibt unverändert.
- [ ] `scripts/lib/web-app.mjs` und `scripts/web-server.mjs`: Weiterleitung von `/api/` samt
      Markierungs-Header entfernen.
- [ ] `package.json`: `http-proxy-middleware` deinstallieren.
- [ ] `backend/pb_hooks/superuser-login.pb.js` löschen.
- [ ] `frontend/src/environments/environment.ts`: Adresse aus `window.location.hostname` und Port 8090
      bilden.
- [ ] `frontend/src/app/pages/connection-status/connection-status.ts`: Header-Kommentar anpassen, da
      PocketBase nicht mehr über den Webserver erreicht wird.
- [ ] `scripts/lib/web-app.test.mjs`: Tests zu Weiterleitung, Markierungs-Header und Live-Daten
      entfernen, die übrigen behalten.
- [ ] `README.md`: Ports, Freigabe von Node.js und PocketBase in der Firewall sowie den Wegfall der
      Superuser-Sperre beschreiben, sicheres Superuser-Passwort empfehlen.
- [ ] `REQUIREMENTS.md`: Abschnitt „Auslieferung“ an die neue Aufteilung anpassen.

## Hinweise zur Umsetzung

- Für den Browser sind zwei Ports verschiedene Herkünfte (CORS). PocketBase erlaubt standardmäßig alle
  Herkünfte, eine eigene Konfiguration ist nicht nötig.

## Akzeptanzkriterien

Kriterien, die von der Trennung betroffen sind, werden nach der Umsetzung neu geprüft.

- [ ] Ein anderes Gerät im Heimnetz öffnet den Viewer ohne Anmeldung über Port 8080, und das Frontend
      erreicht PocketBase über Port 8090.
- [ ] Der Dungeonmaster kann sich über das Netzwerk mit einem Konto aus `users` anmelden.
- [ ] Der Webserver des Frontends leitet keine Anfragen an PocketBase weiter.
- [ ] Bei `npm run dev` ist Port 8090 von einem anderen Gerät aus nicht erreichbar.
- [ ] Eine Datenänderung erscheint ohne Neuladen auf einem verbundenen Gerät, auch nach mehreren
      Minuten ohne Aktivität.
- [x] Pfade wie `/../` geben keine Dateien außerhalb des Frontend-Ordners preis. (done 2026-12-25 01:57)
- [ ] Der Start funktioniert unter Windows und Linux.

## Offene Punkte

- **Verschlüsselung:** Über `http` werden die Passwörter des Dungeonmasters und, bei Anmeldung von
  einem anderen Gerät, des Superusers unverschlüsselt im Heimnetz übertragen. Zu klären ist, ob das
  genügt. Für einen Betrieb im Internet wäre HTTPS nötig.

## Nicht Teil dieses Requests

- Inhalt und Gestaltung von Viewer und Dashboard
- Betrieb im Internet
- Zugriff anderer Geräte auf die Entwicklungsumgebung (`npm run dev`)
