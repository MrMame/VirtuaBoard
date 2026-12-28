# Grundstruktur und Design des Frontends

- **Status:** done (2026-12-28 21:42)
- **Priorität:** hoch
- **Reihenfolge:** 5
- **Erstellt:** 2026-12-28
- **Abhängig von:** nichts
- **Quelle:** Interview vom 2026-12-28, Wireframes
  [eingeklappt](../../frontend_wireframes/Frontend-Wireframes/Folie4.JPG) und
  [ausgeklappt](../../frontend_wireframes/Frontend-Wireframes/Folie5.JPG)

## Problem

Das Frontend besteht nur aus einer vorläufigen Statusseite. Es gibt keine Navigation, keinen gemeinsamen
Seitenaufbau und kein Design. Ohne diese Grundlage würde jede neue Seite eigene Lösungen mitbringen.

## Ziel

Alle Seiten des Frontends sind Feature-Pages mit demselben Aufbau und demselben dunklen, kontrastreichen
Design. Eine neue Feature-Page liefert nur noch ihre Inhalte. Spieler und Dungeonmaster nutzen dieselbe App.

## Anforderungen

### 1. App-Navigation ✅ done (2026-12-28 21:42)

- Eine Leiste am oberen Rand zeigt den Namen „VirtuaBoard“ und die Feature-Pages mit deutschen Namen.
- Die aktive Seite ist durch Akzentfarbe und Unterstrich erkennbar, nicht allein durch Farbe.
- Die Einträge stammen aus einer zentralen Liste. Eine neue Seite braucht dort nur einen Eintrag.
- Eine Seite kann als „nur Dungeonmaster“ markiert werden und fehlt dann im Menü, solange niemand
  angemeldet ist. Bis es eine Anmeldung gibt, gilt jeder als nicht angemeldet.

### 2. Aufbau der Feature-Pages ✅ done (2026-12-28 21:42)

- Unter der Navigation liegen von links nach rechts: Seitenmenü, Aufklappleiste, Werkzeugleiste,
  Anzeigebereich.
- Jede Seite liefert ihre eigenen Inhalte für Seitenmenü, Werkzeugleiste und Anzeigebereich.
- Seitenmenü und Werkzeugleiste sind optional. Fehlt der Inhalt, entfällt die Leiste, beim Seitenmenü auch
  die Aufklappleiste, und der Anzeigebereich nutzt den Platz.
- Der Aufbau füllt das Browserfenster. Seitenmenü, Werkzeugleiste und Anzeigebereich scrollen getrennt.

### 3. Seitenmenü ✅ done (2026-12-28 21:42)

- Ein Klick auf die Aufklappleiste klappt das Menü ein oder aus. Die ganze Leiste ist klickbar und zeigt
  die Richtung mit einem deutlichen Symbol.
- Ausgeklappt schiebt das Menü Werkzeugleiste und Anzeigebereich nach rechts.
- Beim ersten Besuch ist es ausgeklappt. Danach merkt sich der Browser den Zustand je Seite, auch nach dem
  Neuladen.
- Oben steht der Name der Seite. Der Inhalt lässt sich in auf- und zuklappbare Abschnitte gliedern.

### 4. Werkzeugleiste ✅ done (2026-12-28 21:42)

- Werkzeuge sind Symbolknöpfe untereinander und lassen sich in Gruppen trennen.
- Jedes Werkzeug hat einen Namen als Tooltip und für Screenreader.
- Aktive und gesperrte Werkzeuge sind klar von den übrigen zu unterscheiden.

### 5. Schmale Bildschirme ✅ done (2026-12-28 21:42)

Unter 768 px Breite gilt:

- Die App-Navigation liegt hinter einem Menüknopf, daneben steht der Name der aktuellen Seite.
- Das Seitenmenü legt sich über den Inhalt und ist beim Öffnen einer Seite immer eingeklappt.
- Die Werkzeugleiste liegt waagerecht am unteren Rand.

### 6. Design ✅ done (2026-12-28 21:42)

- Die Farben sind zentral als CSS-Variablen festgelegt. Komponenten enthalten keine eigenen Farbwerte.

| Verwendung       | Farbe     |
| ---------------- | --------- |
| Hintergrund      | `#14100d` |
| Leisten und Menü | `#211b16` |
| Bedienelemente   | `#30271f` |
| Rahmen           | `#94816c` |
| Text             | `#f7f0e6` |
| Nebentext        | `#cbbba6` |
| Akzent           | `#f0a04b` |

- Kontrast: Text mindestens 7:1, Symbole und Rahmen von Bedienelementen mindestens 3:1. Gesperrte Elemente
  sind ausgenommen, bleiben aber erkennbar.
- Die Akzentfarbe steht nur für aktive oder ausgewählte Elemente, den Tastaturfokus und die wichtigste
  Aktion. Auf Akzentflächen ist der Text dunkel (`#14100d`). Übrige Knöpfe sind neutral.
- Bildlaufleisten sind dunkel.
- Klickflächen sind mindestens 44 × 44 px groß, die Aufklappleiste darf schmaler sein.
- Alles ist mit der Tastatur bedienbar, der Fokus ist sichtbar.

### 7. Demoseite ✅ done (2026-12-28 21:42)

- Eine Demoseite ist die Startseite und für alle sichtbar. Sie zeigt den Aufbau mit Beispielen für
  Abschnitte, Knöpfe, Felder und Werkzeuge, ohne echte Funktion.
- Auf ihr lassen sich Seitenmenü und Werkzeugleiste testweise ausblenden.
- Sie entfällt, sobald es die erste echte Feature-Page gibt.
- Die bisherige Statusseite `connection-status` wird samt Test ersatzlos entfernt.

### 8. Technik ✅ done (2026-12-28 21:42)

- Eigene Angular-Komponenten mit SCSS, Symbole als SVG. Keine neue Abhängigkeit in der App.
  Playwright (Punkt 9) ist nur eine Entwicklungsabhängigkeit.
- Feature-Pages werden per Lazy Loading geladen.

### 9. Browser-Tests ✅ done (2026-12-28 21:42)

- Playwright prüft Aufbau, Bedienung und Design in einem echten Browser (Chromium) gegen das gebaute
  Frontend, ohne PocketBase.
- Die Browser-Tests laufen in `npm run test` und damit vor jedem Push. Den Browser lädt
  `npm run setup:e2e` einmalig pro Rechner.

## Akzeptanzkriterien

- [x] Die Startseite zeigt die Demoseite mit Navigation, Seitenmenü, Aufklappleiste, Werkzeugleiste und
      Anzeigebereich in der festgelegten Anordnung. (done 2026-12-28 21:42)
- [x] Das Seitenmenü lässt sich per Maus und Tastatur ein- und ausklappen, der Anzeigebereich passt sich an. (done 2026-12-28 21:42)
- [x] Nach dem Neuladen hat das Seitenmenü auf breiten Bildschirmen den letzten Zustand dieser Seite. Zwei
      Seiten beeinflussen sich dabei nicht (Unit-Test). (done 2026-12-28 21:42)
- [x] Ohne Werkzeuge oder Seitenmenü entfällt die jeweilige Leiste. (done 2026-12-28 21:42)
- [x] Eine als „nur Dungeonmaster“ markierte Seite fehlt ohne Anmeldung im Menü (Unit-Test). (done 2026-12-28 21:42)
- [x] Bei 375 px Breite sind Navigation, Seitenmenü und Werkzeuge erreichbar, ohne dass die ganze Seite
      waagerecht scrollt. (done 2026-12-28 21:42)
- [x] Alle Farbpaare aus Text, Symbolen und Rahmen mit ihrem Hintergrund erreichen die Kontrastwerte. (done 2026-12-28 21:42)
- [x] Farbwerte stehen nur an der zentralen Stelle. (done 2026-12-28 21:42)
- [x] Die Statusseite ist entfernt, `npm run test` und `npm run build` laufen fehlerfrei. (done 2026-12-28 21:42)
- [x] Die Browser-Tests laufen als Teil von `npm run test`. (done 2026-12-28 21:42)

## Annahmen

- Das Seitenmenü merkt sich seinen Zustand im Browser, nicht in PocketBase. Er gilt also je Gerät.
- Es gibt nur das dunkle Design, keinen Umschalter.

## Offene Punkte

- **Anmeldung:** Die Anmeldung des Dungeonmasters braucht einen eigenen Request. Bis dahin sind als „nur
  Dungeonmaster“ markierte Seiten im Menü für niemanden sichtbar.
- **Direkter Aufruf:** Das Ausblenden im Menü schützt eine Seite nicht vor dem Aufruf über ihre Adresse.
  Das gehört zur Anmeldung.

## Nicht Teil dieses Requests

- Anmeldung des Dungeonmasters und Schutz der Seiten
- Echte Feature-Pages wie Spielsitzung, Kartenverwaltung, Zeit-Tracker, Dungeon-Tracker und Dungeon-Editor
- Funktionen aus den Wireframes wie Zeichenwerkzeuge, Zoom, Speichern und Export
- Im Interview verworfen:
  - Gelbe Navigationsleiste der Wireframes: hellste Fläche der Seite, inaktive Einträge schlecht lesbar
  - Farbrichtungen „Schiefer + Bernstein“ und „Kohle + Cyan“
  - Name „HQ-Master“ und englische Seitennamen
  - Getrennte Oberflächen für Spieler und Dungeonmaster
  - Alle fünf Seiten der Wireframes als Platzhalter
  - Verbindungsanzeige im App-Menü
  - Angular Material und Angular CDK
