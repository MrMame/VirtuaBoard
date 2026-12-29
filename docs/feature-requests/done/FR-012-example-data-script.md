# Beispieldatenbank per Skript erzeugen

- **Status:** done (2026-12-30 00:36)
- **Priorität:** hoch
- **Reihenfolge:** 9
- **Erstellt:** 2026-12-30
- **Abhängig von:** nichts
- **Quelle:** Interview vom 2026-12-30

## Problem

Eine neue Datenbank enthält nur Kartentypen und Bereiche. Wer die App ausprobieren oder weiterentwickeln will,
muss Karten, Bilder, Charaktere und Vorlagen von Hand anlegen.

## Ziel

Ein Befehl erzeugt eine vollständige Beispieldatenbank, die alles zeigt, was die Datenbank kann. Vorhandene
Spieldaten werden nur nach Rückfrage und Sicherung gelöscht.

## Anforderungen

### 1. SVG als Bildformat erlauben ✅ done (2026-12-30 00:36)

- Eine neue Migration mit Rückweg erlaubt `image/svg+xml` zusätzlich in `card_pictures` und
  `character_pictures`.
- `backend/docs/card_catalogue.md` und die Liste der Migrationen in `backend/README.md` anpassen.

### 2. Skript und Aufruf ✅ done (2026-12-30 00:36)

- `scripts/setup-pocketbase-example-data.mjs`, Aufruf mit `npm run setup:pb:example-data`.
- Zugangsdaten aus `.env`: `POCKETBASE_SUPERUSER_EMAIL` und `POCKETBASE_SUPERUSER_PASSWORD`. Fehlen sie oder
  schlägt die Anmeldung fehl, bricht das Skript mit einer Anleitung ab.
- Das Skript arbeitet immer mit `http://127.0.0.1:8090` und `backend/pb_data/`. `POCKETBASE_URL` gilt nicht.
- Läuft PocketBase dort, nutzt das Skript diese Instanz. Sonst startet es PocketBase nur für den eigenen
  Rechner und beendet es am Ende wieder, auch bei Fehlern.
- Erlaubt eine laufende Instanz noch kein SVG, bricht das Skript ab und verlangt einen Neustart von PocketBase.
- Die Prüfungen laufen vor der Rückfrage und ändern keine Spieldaten.

### 3. Rückfrage, Sicherung und Löschen ✅ done (2026-12-30 00:36)

- Die Rückfrage nennt die Adresse und die Anzahl der vorhandenen Datensätze je Collection. Sie erscheint immer,
  auch bei leerer Datenbank.
- Nur `j` oder `ja` (Groß-/Kleinschreibung egal) startet das Löschen. Jede andere Antwort, auch eine leere
  oder fehlende Eingabe, beendet das Skript ohne Änderung.
- Vor dem Löschen entsteht eine PocketBase-Sicherung, ihr Name wird ausgegeben. Schlägt sie fehl, wird nichts
  gelöscht.
- Gelöscht wird der gesamte Inhalt von `character_cards`, `character_catalogue`, `character_pictures`,
  `card_catalogue`, `card_pictures`, `card_equipment_areas` und `card_types`.
- Konten in `users` und `_superusers` sowie die Einstellungen von PocketBase bleiben.
- Bei einem Fehler nach dem Löschen endet das Skript mit Fehlercode und nennt die Sicherung.

### 4. Beispieldaten ✅ done (2026-12-30 00:36)

- Kartentypen und Bereiche wie nach den Migrationen, mit denselben Namen, Slots und Regeln.
- Etwa 40 Karten zu klassischer Fantasy, Texte auf Deutsch. Darunter:
  - Grundkarten für Rassen und Klassen, Ausrüstung für jeden Körperbereich, Tränke und Werkzeug
  - Fähigkeiten, Zustände und „Wunde“ (Leben -1)
  - Gold: Eine Grundkarte setzt „Gold“ auf 0, die Goldkarten erhöhen den Wert.
- 4 sichtbare Helden, 2 sichtbare Gegner, 1 verborgener Charakter und 4 Vorlagen (Goblin, Skelett, Wolf, Ork).
  Die 2 sichtbaren Gegner entstehen aus Vorlagen.
- Zusammen kommen vor:
  - jeder Kartentyp, jeder Bereich und jedes Feld der Collections
  - die Werte Zahl, Text, Ja/Nein und Liste sowie positive und negative Modifikatoren
  - Anzahl größer 1, ein voller Gürtel, dieselbe Karte in zwei Bereichen
  - eine Karte, die ein Attribut einer Grundkarte überschreibt
  - eine Karte, die an keinem Charakter liegt

### 5. Bilder ✅ done (2026-12-30 00:36)

- Alle Bilder sind selbst erstellte SVGs ohne fremde Vorlagen, ohne Skripte und ohne nachgeladene Inhalte.
- Jede Karte hat ein eigenes Symbol und eine eigene Vorderseite: Kartenrahmen, Symbol und Name.
- Die Rückseite ist je Kartentyp gleich. Jeder Charakter und jede Vorlage hat ein eigenes Porträt, nur die
  Gegner aus Vorlagen teilen es mit ihrer Vorlage.
- Symbole und Porträts sind quadratisch und auf dem dunklen Design der App gut erkennbar.

### 6. Konto des Dungeonmasters ✅ done (2026-12-30 00:36)

- Stehen `DM_EMAIL` und `DM_PASSWORD` in `.env` und fehlt das Konto in `users`, legt das Skript es an.
- Ein vorhandenes Konto bleibt unverändert, auch sein Passwort.
- Fehlen die Angaben, gibt das Skript einen Hinweis aus und läuft weiter.

### 7. Dokumentation ✅ done (2026-12-30 00:36)

- `README.md`: Voraussetzungen, Aufruf, was gelöscht wird und was bleibt, Wiederherstellen der Sicherung,
  Eintrag in der Tabelle der npm-Skripte.
- `env.example`: Hinweis, dass das Skript die Zugangsdaten des Superusers braucht.

## Akzeptanzkriterien

- [x] Auf einer Datenbank, die nur Migrationen und Superuser enthält, erzeugt das Skript alle Daten aus Punkt 4. (done 2026-12-30 00:36)
- [x] Ein zweiter Lauf mit „ja“ ergibt wieder denselben Bestand ohne Duplikate. (done 2026-12-30 00:36)
- [x] Bei „nein“, leerer oder fehlender Eingabe bleiben alle Spieldaten und Konten unverändert. (done 2026-12-30 00:36)
- [x] Nach „ja“ sind eigene Karten, Kartentypen und Bereiche weg, vorhandene Konten können sich weiter anmelden. (done 2026-12-30 00:36)
- [x] Vor dem Löschen existiert eine Sicherung. Schlägt sie fehl, bleiben alle Daten erhalten. (done 2026-12-30 00:36)
- [x] Das Skript funktioniert mit laufendem und mit gestopptem PocketBase. Ein selbst gestartetes PocketBase
      läuft danach nicht weiter. (done 2026-12-30 00:36)
- [x] Fehlende oder falsche Superuser-Daten, eine fehlende PocketBase-Binary und eine Instanz ohne
      SVG-Freigabe führen vor der Rückfrage zu einer verständlichen Meldung und einem Fehlercode. (done 2026-12-30 00:36)
- [x] Ein Test belegt, dass jeder Punkt der Liste „Zusammen kommen vor“ erfüllt ist. (done 2026-12-30 00:36)
- [x] Beide Bild-Collections nehmen SVG an und lehnen andere nicht erlaubte Dateitypen weiter ab. (done 2026-12-30 00:36)
- [x] Die Seite „Charaktere“ zeigt ohne Anmeldung genau die 6 sichtbaren Charaktere mit Porträts und
      Kartenbildern, „Gold“ steht bei mindestens einem Helden in den Endwerten. (done 2026-12-30 00:36)
- [x] Mit Angaben in `.env` ist die Anmeldung als Dungeonmaster nach dem Lauf möglich. (done 2026-12-30 00:36)
- [x] Die Tests verwenden nur Wegwerf-Datenbanken, `npm run test` enthält sie. (done 2026-12-30 00:36)
- [x] README und `env.example` beschreiben das Skript. (done 2026-12-30 00:36)
- [x] `npm run test`, `npm run lint` und `npm run build` laufen fehlerfrei. (done 2026-12-30 00:36)

## Annahmen

- Namen, Werte und Texte der Beispieldaten legt die Umsetzung fest.
- Das Skript braucht keine neue Abhängigkeit.
- Die Daten und SVGs liegen in einem eigenen Ordner unter `scripts/`, getrennt vom Ablauf des Skripts.
- Kartenrahmen und Rückseiten dürfen beim Lauf aus gemeinsamen SVG-Bausteinen zusammengesetzt werden.
- Nach dem Löschen haben alle Spieldaten neue IDs. Ein im Browser gemerkter Charakter wird nicht wiedergefunden.

## Offene Punkte

- keine. Geklärt bei der Umsetzung: Unter Windows meldet PocketBase beim Wiederherstellen Erfolg, stellt aber
  nichts wieder her. Die README beschreibt deshalb den Weg von Hand.

## Nicht Teil dieses Requests

- Änderungen am Frontend
- Automatischer Aufruf beim Setup oder Start
- Im Interview verworfen:
  - SVGs in PNG umwandeln: braucht eine Abhängigkeit oder den Browser aus `setup:e2e`
  - Konten oder die ganze Datenbank löschen: der Zugang ginge verloren
  - Bei „nein“ Beispiele ergänzen: Karten und Charaktere kämen doppelt vor
  - Festes Beispielkonto: das Passwort stünde im Git und wäre im Heimnetz bekannt
  - Kleiner oder großer Umfang: Bereiche kaum gefüllt oder zu viel Pflege
  - Nur Symbole je Karte: die Detailansicht zeigte oft dasselbe Bild
  - Löschen ohne Sicherung: ein versehentliches „ja“ wäre endgültig
  - Nur mit laufendem oder nur mit gestopptem PocketBase: unnötige Einschränkung
  - Temporärer Superuser oder Abfrage im Terminal: Konto könnte zurückbleiben oder Eingabe bei jedem Lauf nötig
