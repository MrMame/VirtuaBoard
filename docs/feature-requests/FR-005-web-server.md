# Eigene Webserver für Frontend und Backend

- **Status:** teilweise umgesetzt. Grundgerüst done (2026-12-25 01:57), Trennung in zwei Ports und
  Umzug nach `frontend/server/` done (2026-12-27 01:27). Offen: Prüfung mit einem zweiten Gerät und
  unter Linux, Live-Aktualisierung nach FR-001
- **Priorität:** hoch
- **Reihenfolge:** 1 (Grundgerüst, Trennung und Umzug), Abschluss nach FR-001: Live-Aktualisierung,
  Bilder und Uploads werden mit echten Karten geprüft
- **Erstellt:** 2026-12-25
- **Abhängig von:** nichts
- **Quelle:** Entscheidungen vom 2026-12-25. `REQUIREMENTS.md` ist unter „Auslieferung“
  angepasst.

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
- **Webserver im Frontend-Ordner:** Startskript, Express-Konfiguration und Test liegen in
  `frontend/server/`, `express` steht in `frontend/package.json`. So ist sichtbar, dass der Webserver
  nur das Frontend ausliefert. `scripts/start.mjs` und `scripts/lib/processes.mjs` bleiben in
  `scripts/`, weil sie beide Server betreffen.

## Anforderungen

- `npm start` startet beide Webserver zusammen. Endet einer der beiden Prozesse, wird auch der andere
  beendet.
- `npm run start:frontend` startet nur den Webserver des Frontends (Skript `serve` in
  `frontend/package.json`). `start` in `frontend/` bleibt der Angular-Dev-Server.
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

## Offene Arbeiten für die Trennung und den Umzug

- [x] `scripts/web-server.mjs`, `scripts/lib/web-app.mjs` und `scripts/lib/web-app.test.mjs` per
      `git mv` nach `frontend/server/` verschieben. `web-server.mjs` ermittelt den Build-Ordner
      relativ zur eigenen Datei und importiert nichts mehr aus `scripts/`. (done 2026-12-27 01:27)
- [x] `scripts/lib/processes.mjs`: Host von PocketBase als Parameter von `startPocketBase()`,
      Standard `127.0.0.1`. Port 8090 bleibt fest. (done 2026-12-27 01:27)
- [x] `scripts/start.mjs`: PocketBase mit `0.0.0.0` starten und den neuen Pfad des Webservers
      verwenden. `scripts/dev.mjs` bleibt unverändert. (done 2026-12-27 01:27)
- [x] `frontend/server/web-app.mjs` und `frontend/server/web-server.mjs`: Weiterleitung von `/api/`
      samt Markierungs-Header entfernen. (done 2026-12-27 01:27)
- [x] `package.json`: `http-proxy-middleware` deinstallieren und `express` nach
      `frontend/package.json` verschieben. (done 2026-12-27 01:27)
- [x] Skripte: `serve` und `test:server` in `frontend/package.json` anlegen. Im Hauptordner
      `start:frontend` ergänzen; `start:frontend` und `test:server` rufen sie per `-w frontend` auf. (done 2026-12-27 01:27)
- [x] `eslint.config.mjs`: `frontend/server/` prüfen, der Rest von `frontend/` bleibt ausgenommen
      (`frontend/*` und `!frontend/server/` statt `frontend/`). (done 2026-12-27 01:27)
- [x] `.claude/rules/coding-styles/code-style-comments.md`: `frontend/server/` bei den Verzeichnissen
      mit Header-Kommentar ergänzen. (done 2026-12-27 01:27)
- [x] `backend/pb_hooks/superuser-login.pb.js` löschen. (done 2026-12-27 01:27)
- [x] `frontend/src/environments/environment.ts`: Adresse aus `window.location.hostname` und Port 8090
      bilden, Header-Kommentar anpassen (verweist noch auf `scripts/web-server.mjs`). (done 2026-12-27 01:27)
- [x] `frontend/src/app/pages/connection-status/connection-status.ts`: Header-Kommentar anpassen, da
      PocketBase nicht mehr über den Webserver erreicht wird. (done 2026-12-27 01:27)
- [x] `frontend/server/web-app.test.mjs`: Tests zu Weiterleitung, Markierungs-Header und Live-Daten
      entfernen, die übrigen behalten. (done 2026-12-27 01:27)
- [x] `README.md`: Ports, Freigabe von Node.js und PocketBase in der Firewall sowie den Wegfall der
      Superuser-Sperre beschreiben, sicheres Superuser-Passwort empfehlen. `npm run start:frontend` und
      `frontend/server/` in Skripttabelle und Projektstruktur ergänzen. (done 2026-12-27 01:27)
- [x] `REQUIREMENTS.md`: Abschnitt „Auslieferung“ an die neue Aufteilung anpassen. (done 2026-12-27 01:27)

## Hinweise zur Umsetzung

- Für den Browser sind zwei Ports verschiedene Herkünfte (CORS). PocketBase erlaubt standardmäßig alle
  Herkünfte, eine eigene Konfiguration ist nicht nötig.
- In `frontend/` gilt `frontend/.prettierrc` (einfache Anführungszeichen, 100 Zeichen). Die
  verschobenen Dateien werden dadurch umformatiert.

## Akzeptanzkriterien

Kriterien, die von der Trennung betroffen sind, werden nach der Umsetzung neu geprüft.

- [ ] Ein anderes Gerät im Heimnetz öffnet den Viewer ohne Anmeldung über Port 8080, und das Frontend
      erreicht PocketBase über Port 8090.
- [ ] Der Dungeonmaster kann sich über das Netzwerk mit einem Konto aus `users` anmelden.
- [x] Der Webserver des Frontends leitet keine Anfragen an PocketBase weiter. (done 2026-12-27 01:27)
- [ ] Bei `npm run dev` ist Port 8090 von einem anderen Gerät aus nicht erreichbar.
- [ ] Eine Datenänderung erscheint ohne Neuladen auf einem verbundenen Gerät, auch nach mehreren
      Minuten ohne Aktivität.
- [x] Pfade wie `/../` geben keine Dateien außerhalb des Frontend-Ordners preis. (done 2026-12-25 01:57)
- [x] `npm run start:frontend` liefert das gebaute Frontend ohne laufendes PocketBase aus. (done 2026-12-27 01:27)
- [x] `npm run lint` prüft die Dateien in `frontend/server/`. (done 2026-12-27 01:27)
- [x] `scripts/` enthält keinen Code des Webservers mehr außer dessen Start in `start.mjs`. (done 2026-12-27 01:27)
- [ ] Der Start funktioniert unter Windows und Linux.

## Offene Punkte

- **Verschlüsselung:** Über `http` werden die Passwörter des Dungeonmasters und, bei Anmeldung von
  einem anderen Gerät, des Superusers unverschlüsselt im Heimnetz übertragen. Zu klären ist, ob das
  genügt. Für einen Betrieb im Internet wäre HTTPS nötig.

## Nicht Teil dieses Requests

- Inhalt und Gestaltung von Viewer und Dashboard
- Betrieb im Internet
- Zugriff anderer Geräte auf die Entwicklungsumgebung (`npm run dev`)
