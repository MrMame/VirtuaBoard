# Eigener Webserver für Viewer und Dashboard

- **Status:** teilweise umgesetzt, Grundgerüst done (2026-12-25 01:57)
- **Priorität:** hoch
- **Reihenfolge:** 1 (Grundgerüst), Abschluss nach FR-001: Live-Aktualisierung, Bilder und Uploads
  werden mit echten Karten geprüft
- **Erstellt:** 2026-12-25
- **Abhängig von:** nichts
- **Quelle:** Entscheidung vom 2026-12-25, festgehalten in `REQUIREMENTS.md` unter „Auslieferung“

## Ziel

PocketBase liefert weder den Viewer der Spieler noch das Dashboard des Dungeonmasters aus. Das
übernimmt ein eigener Webserver, den alle Teilnehmer im Heimnetz über eine einzige Adresse
erreichen. PocketBase ist nur noch die Datenbank dahinter.

```
Handy / Tablet / DM-Browser
        │  eine Adresse
        ▼
Webserver (Node.js, Express)
   ├─ /        → Viewer und Dashboard (gebautes Angular-Frontend)
   └─ /api/    → Weiterleitung an PocketBase (127.0.0.1:8090)
```

## Technische Entscheidung

- Der Webserver wird mit **Express** umgesetzt (Entscheidung vom 2026-12-25).
- Der Webserver läuft auf Port 8080, änderbar über die Umgebungsvariable `PORT`.
- `express.static` liefert das gebaute Frontend aus `frontend/dist/frontend/browser/` aus.
- Die Weiterleitung von `/api/` übernimmt das Paket `http-proxy-middleware`, da Express selbst
  keinen Proxy enthält.

## Anforderungen

- Ein Node-Skript (`.mjs`) in `scripts/` startet Webserver und PocketBase zusammen und ist über
  `npm run <name>` aufrufbar. Endet einer der beiden Prozesse, wird auch der andere beendet.
- Der Webserver ist im Heimnetz erreichbar, PocketBase bleibt an `127.0.0.1` gebunden.
- Der Webserver liefert das gebaute Frontend aus. Unbekannte Pfade ohne Dateiendung liefern
  `index.html`, damit Angular-Routen nach dem Neuladen funktionieren.
- Nur `/api/` wird weitergeleitet, einschließlich Bildern und Datei-Uploads. Die Admin-Oberfläche
  `/_/` ist nur auf dem Rechner selbst über die Adresse von PocketBase erreichbar.
- Die Superuser-Anmeldung ist über den Webserver gesperrt. Sie läuft ebenfalls unter `/api/` und
  wäre sonst trotz fehlender Admin-Oberfläche aus dem Netzwerk erreichbar.
- Live-Aktualisierungen (`/api/realtime`, Server-Sent Events) werden ohne Pufferung durchgereicht.
  Trennt ein Browser die Verbindung, wird auch die Verbindung zu PocketBase geschlossen.
- Spieler melden sich nirgends an. Der Dungeonmaster meldet sich im Dashboard mit seinem Konto aus
  `users` an.
- Die Zugriffsregeln der Collections bleiben der eigentliche Schutz der Daten.

### Anpassungen am Bestand

- `scripts/dev.mjs`: Option `--publicDir` mit `pb_public` anpassen, sodass PocketBase keine
  Frontend-Dateien ausliefert.
- `frontend/src/environments/environment.ts`: Kommentar korrigieren, die Adresse `/` bleibt.
- `README.md`: Start für die Spielrunde und den neuen Befehl beschreiben.

## Hinweise zur Umsetzung

- Vor der Weiterleitung keinen Body-Parser (`express.json()`) einsetzen, sonst kommen Anfragen und
  Uploads nicht unverändert bei PocketBase an.
- Für `/api/realtime` keine Komprimierung und kein Leerlauf-Timeout verwenden.
- Vorschlag für die Superuser-Sperre: Der Webserver markiert weitergeleitete Anfragen mit einem
  Header und überschreibt dabei vom Client gesendete Werte. Ein Hook in `backend/pb_hooks/` lehnt die
  Superuser-Anmeldung für markierte Anfragen ab. Ein reiner Pfadfilter ließe sich über kodierte
  Pfade oder die ID der Collection umgehen.

## Akzeptanzkriterien

- [x] Ein anderes Gerät im Heimnetz öffnet den Viewer ohne Anmeldung über die Adresse des
      Webservers. (done 2026-12-25 02:02)
- [x] Der Dungeonmaster kann sich über den Webserver mit einem Konto aus `users` anmelden. (done 2026-12-25 01:57)
- [x] Port 8090 ist von einem anderen Gerät aus nicht erreichbar. (done 2026-12-25 01:57)
- [x] `/_/` liefert über den Webserver nicht die Admin-Oberfläche. (done 2026-12-25 01:57)
- [x] Eine Superuser-Anmeldung über den Webserver schlägt auch mit richtigen Zugangsdaten fehl,
      auch bei kodiertem Pfad oder wenn statt des Namens die ID der Collection verwendet wird. (done 2026-12-25 01:57)
- [ ] Eine Datenänderung erscheint ohne Neuladen auf einem verbundenen Gerät, auch nach mehreren
      Minuten ohne Aktivität.
- [x] Pfade wie `/../` geben keine Dateien außerhalb des Frontend-Ordners preis. (done 2026-12-25 01:57)
- [ ] Der Start funktioniert unter Windows und Linux.

## Offene Punkte

- **Verschlüsselung:** Über `http` wird das Passwort des Dungeonmasters unverschlüsselt im Heimnetz
  übertragen. Zu klären ist, ob das genügt. Für einen Betrieb im Internet wäre HTTPS nötig.

## Nicht Teil dieses Requests

- Inhalt und Gestaltung von Viewer und Dashboard
- Betrieb im Internet
- Zugriff anderer Geräte auf die Entwicklungsumgebung (`npm run dev`)
