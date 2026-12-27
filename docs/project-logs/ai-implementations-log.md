# Log der KI-Umsetzungen

## 2026-12-27 01:27 – FR-005: Eigene Webserver für Frontend und Backend

- **Umgesetzt:** alle 14 Punkte unter „Offene Arbeiten für die Trennung und den Umzug“
- **Entscheidungen:** `/api/…` auf Port 8080 wird wie jeder unbekannte Pfad behandelt.
  `startPocketBase()` bindet ohne Angabe an `127.0.0.1`, nur `npm start` öffnet das Heimnetz.
- **Prüfung:** Lint, Format, Tests und Build fehlerfrei. Start, gemeinsames Beenden, Bindung der
  Ports und Anmeldung über die LAN-Adresse unter Windows geprüft.
- **Offen:** zweites Gerät, Linux, Anmeldung im Dashboard, Live-Aktualisierung nach FR-001

## 2026-12-27 12:08 – FR-001: Kartenkatalog, Kartentypen und Kartenbilder

- **Umgesetzt:** alle 6 Punkte unter „Anforderungen“, `card_pictures` kam während der Umsetzung dazu
- **Entscheidungen:** Karten verweisen auf gemeinsame Bilder, damit dasselbe Bild nur einmal
  hochgeladen wird. Listen in `value` enthalten nur Zahl, Text und Ja/Nein. Unbekannte Schlüssel
  sind erlaubt. Bilder nur als PNG, JPEG, WebP oder GIF bis 10 MB. Namen von Kartentypen und Bildern
  sind in exakter Schreibweise eindeutig. API-Tests werden ohne PocketBase-Binary übersprungen.
- **Prüfung:** Lint, Format, Tests und Build fehlerfrei. Hin- und Rückweg der Migrationen in einer
  Wegwerf-Datenbank geprüft. Feature vom Nutzer bestätigt.
- **Offen:** nichts
