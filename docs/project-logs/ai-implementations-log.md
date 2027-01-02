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

## 2026-12-27 13:09 – FR-002: Charaktere, Porträts und Kartenzuordnungen

- **Umgesetzt:** alle 5 Punkte unter „Anforderungen“, `character_pictures` kam bei der Planung dazu
- **Entscheidungen:** An- und Ablegen läuft über Backend-Routen in einer Transaktion, mit optionaler
  Anzahl. Charaktere verweisen auf gemeinsame Porträts, damit kein Bild doppelt hochgeladen wird.
- **Prüfung:** Lint, Format, Tests und Build fehlerfrei. Hin- und Rückweg der Migrationen in einer
  Wegwerf-Datenbank geprüft.
- **Offen:** Live-Aktualisierung beim Freigeben und Verbergen, jetzt FR-006. Dass sich Namen
  verborgener Charaktere über API-Filter erraten lassen, ist akzeptiert (siehe REQUIREMENTS.md).

## 2026-12-28 20:20 – FR-007: Kartenbereiche und Kartenslots

- **Umgesetzt:** alle 7 Punkte unter „Anforderungen“
- **Entscheidungen:** Volle Bereiche lehnen neue Karten immer ab. Das ursprünglich geplante Verdrängen in
  den Rucksack und das Tauschen entfallen auf Wunsch des Nutzers. Mehr Exemplare zu verschieben als
  vorhanden wird abgelehnt. Ändert sich später ein Kartentyp, bleiben liegende Karten. Der Rückweg der
  Migration zählt gleiche Karten aus mehreren Bereichen zusammen.
- **Umbenennung:** Auf Wunsch des Nutzers heißt die Collection `card_equipment_areas` statt `card_areas`
  und das Feld in `character_cards` `equipment_area` statt `area`. Dafür gibt es zwei eigene
  Migrationen, weil die Datenbank des Nutzers die früheren schon ausgeführt hatte.
- **Prüfung:** Lint, Format, Tests und Build fehlerfrei. Hin- und Rückweg der Migrationen mit
  Bestandsdaten durch einen automatischen Test in einer Wegwerf-Datenbank geprüft, die Umbenennungen
  zusätzlich an einer Kopie der echten Datenbank.
- **Offen:** zweihändige Waffen belegen vorerst nur eine Hand

## 2026-12-28 20:36 – FR-004: Charaktere aus Vorlagen

- **Umgesetzt:** alle 10 Anforderungen
- **Entscheidungen:** Kopierte Zuordnungen erhalten `created` mit je 1 ms Abstand, die letzte die aktuelle
  Zeit. Ein Name nur aus Leerzeichen gilt als leer, `null` wird abgelehnt. Als Nummer zählen nur Zahlen mit
  höchstens neun Ziffern.
- **Prüfung:** Lint, Format, Tests und Build fehlerfrei. Gleiche Attribute von Vorlage und Kopie sind über
  Karten, Bereiche, Anzahlen und Reihenfolge belegt, weil die Berechnung (FR-003) noch fehlt.
- **Offen:** nichts

## 2026-12-28 21:31 – FR-005: Abschluss

- **Umgesetzt:** nichts Neues, der Request ist auf Wunsch des Nutzers geschlossen
- **Entscheidungen:** Im Heimnetz genügt `http`, HTTPS wird nicht eingerichtet.
- **Offen:** Nicht geprüft sind der Zugriff von einem zweiten Gerät, die Anmeldung des Dungeonmasters über
  das Netzwerk, die Sperre von Port 8090 bei `npm run dev`, die Live-Aktualisierung und der Start unter
  Windows und Linux.

## 2026-12-28 21:42 – FR-008: Grundstruktur und Design des Frontends

- **Umgesetzt:** alle 9 Punkte unter „Anforderungen“, Punkt 9 (Browser-Tests) kam bei der Planung dazu
- **Entscheidungen:** Playwright ist nur Entwicklungsabhängigkeit und läuft auf Wunsch des Nutzers in
  `npm run test`, also auch vor jedem Push. Die Akzentfarbe dient auf Bedienelementen nicht als Textfarbe,
  weil der Kontrast dort unter 7:1 liegt.
- **Prüfung:** Lint, Format, Tests und Build fehlerfrei. Darstellung bei 1280 und 375 px an Screenshots
  geprüft.
- **Offen:** nicht geprüft sind andere Browser als Chromium, echte Touch-Geräte und Linux

## 2026-12-29 22:07 – FR-009: API-Dokumentation unter `/api/docs`

- **Umgesetzt:** alle 7 Punkte unter „Anforderungen“
- **Entscheidungen:** Zugriffsregeln mit Teilzugriff gelten als „ohne Anmeldung eingeschränkt nutzbar“, die
  Regel steht im Text. 401 und 403 ergeben sich aus `routerAdd`, nicht aus dem Schema. Die Eingabeprüfung lehnt
  Schemas mit Regeln ab, die sie nicht prüft. `swagger-parser` und `ajv` sind nur Entwicklungsabhängigkeiten.
  `backend/docs/api-docs.md` kam bei der Planung dazu.
- **Prüfung:** Lint, Format, Tests und Build fehlerfrei. Anmeldung und geschützter Aufruf in Swagger UI mit einer
  Wegwerf-Datenbank geprüft.
- **Offen:** nicht geprüft sind Postman und Linux

## 2026-12-29 22:53 – FR-003: Attributberechnung aus angelegten Karten

- **Umgesetzt:** alle 4 Punkte unter „Anforderungen“
- **Entscheidungen:** Angezeigt wird die Schreibweise der Karte, die den Wert setzt. Mehrere Grundkarten stehen
  nach Anlegezeitpunkt, bei gleichem Zeitpunkt entscheidet die ID. Werte werden nicht gerundet.
- **Prüfung:** Lint, Format, Tests und Build fehlerfrei. Alle Akzeptanzkriterien durch Unit-Tests belegt.
- **Offen:** Laden der Karten und Anzeige der Endwerte folgen mit FR-010

## 2026-12-29 23:11 – FR-010: Feature-Page „Charaktere“

- **Umgesetzt:** alle 11 Punkte unter „Anforderungen“
- **Entscheidungen:** Jedes Live-Ereignis lädt die Daten der Seite neu, statt Einzeländerungen
  einzupflegen. Rucksack und Aufleuchten haben eigene Farbvariablen. Die Detailansicht schließt sich,
  wenn der Charakter die Karte nicht mehr trägt. Die Browser-Tests nutzen ein nachgebautes PocketBase,
  ein neuer Backend-Test belegt die Live-Ereignisse ohne Anmeldung.
- **Prüfung:** Lint, Format, Tests und Build fehlerfrei. Die ganze Seite zusätzlich gegen ein echtes
  PocketBase mit Wegwerf-Datenbank geprüft, Darstellung bei 1280 und 375 px an Screenshots.
- **Offen:** nicht geprüft sind andere Browser als Chromium, echte Touch-Geräte und Linux

## 2026-12-29 23:56 – FR-011: Neues Layout der Feature-Page „Charaktere“

- **Umgesetzt:** alle 4 Punkte unter „Anforderungen“
- **Entscheidungen:** Nur das Kreuz bestimmt die Höhe der oberen Zeile, die Spalten daneben scrollen in sich.
  Ein neuer Speicherschlüssel verwirft den alten Zustand der Bereiche. „Geldbeutel“ bleibt als Name bekannt,
  damit er nicht unter den unbekannten Bereichen erscheint.
- **Prüfung:** Lint, Format, Tests und Build fehlerfrei. Darstellung bei 1280, 1024 und 375 px an
  Screenshots geprüft.
- **Offen:** nicht geprüft sind andere Browser als Chromium, echte Tablets und Linux

## 2026-12-30 00:36 – FR-012: Beispieldatenbank per Skript

- **Umgesetzt:** alle 7 Punkte unter „Anforderungen“
- **Entscheidungen:** Das Konto des Dungeonmasters entsteht vor dem Löschen, damit ein ungültiges Passwort keine
  Daten kostet. Ohne vorhandene Datenbank bricht das Skript ab, statt PocketBase zu starten. Vorder- und
  Rückseiten der Karten entstehen beim Lauf. Sicherungen werden von Hand wiederhergestellt, weil PocketBase das
  unter Windows nicht kann. `.gitignore` erfasst auch umbenannte Datenordner.
- **Prüfung:** Lint, Format, Tests und Build fehlerfrei. Skript, Wiederherstellung und die Seite „Charaktere“
  zusätzlich in einer Projektkopie mit Wegwerf-Datenbank geprüft.
- **Offen:** nicht geprüft sind Linux und macOS

## 2027-01-02 01:06 – FR-006: Live-Aktualisierung beim Freigeben und Verbergen

- **Umgesetzt:** alle 3 Punkte unter „Anforderungen“
- **Entscheidungen:** PocketBase meldet Spielern das Verbergen nicht, deshalb schickt ein Hook ihnen ein
  `delete`-Ereignis nur mit der ID. Ein wieder freigegebener Charakter erscheint ohne Hervorhebung.
- **Prüfung:** Lint, Format, Tests und Build fehlerfrei. Die Seite zusätzlich gegen ein echtes PocketBase
  mit Wegwerf-Datenbank geprüft.
- **Offen:** nicht geprüft sind echte Handys und Tablets und das Umschalten in der Admin-Oberfläche
