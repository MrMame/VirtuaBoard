# Log der KI-Umsetzungen

## 2026-12-27 01:27 – FR-005: Eigene Webserver für Frontend und Backend

- **Umgesetzt:** alle 14 Punkte unter „Offene Arbeiten für die Trennung und den Umzug“
- **Entscheidungen:** `/api/…` auf Port 8080 wird wie jeder unbekannte Pfad behandelt.
  `startPocketBase()` bindet ohne Angabe an `127.0.0.1`, nur `npm start` öffnet das Heimnetz.
- **Prüfung:** Lint, Format, Tests und Build fehlerfrei. Start, gemeinsames Beenden, Bindung der
  Ports und Anmeldung über die LAN-Adresse unter Windows geprüft.
- **Offen:** zweites Gerät, Linux, Anmeldung im Dashboard, Live-Aktualisierung nach FR-001
