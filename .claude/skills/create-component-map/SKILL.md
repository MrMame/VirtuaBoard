---
name: create-component-map
description: 'Erstellt oder aktualisiert eine grafische Landkarte der Komponenten als HTML-Datei, für ein einzelnes Feature oder die gesamte App: Seitenaufbau, Komponentenbaum, Datenflüsse und Services. Verwenden, wenn der Nutzer eine Landkarte, Übersicht oder Grafik der Komponenten will oder wissen möchte, wie Komponenten zusammenhängen, z. B. "/create-component-map characters" oder "/create-component-map app".'
argument-hint: <feature> | app
---

# Komponenten-Landkarte erstellen

Argumente: `$ARGUMENTS` — Name oder Ordner eines Features oder `app` für die gesamte App.

Ergebnis im Projekt: `docs/architecture/<feature>-component-map.html` oder `docs/architecture/app-component-map.html`. Die Dateien sind eigenständig und öffnen sich per Doppelklick.

Der Skill braucht keine Einrichtung. `<skill>` steht unten für den Ordner dieser Datei. Anwendungscode nie ändern, nichts installieren, nicht von sich aus committen.

## 1. Umfang bestimmen

Im Projektverzeichnis `node <skill>/check-map.mjs scan` ausführen. Die Ausgabe nennt vorhandene Karten und je App Quellordner, Startkomponente (`root`), über Routen erreichbare Seiten (`pages`), Komponenten und Services samt Verwendern.

- **Ohne Argument:** vorhandene Karten und Features ohne Karte auflisten und fragen, was gemeint ist.
- **Mehrere Apps:** fragen, welche gemeint ist. Dateinamen dann mit dem App-Namen beginnen.
- **Karte gibt es schon:** aktualisieren statt neu erstellen.
- **`app`:** zuerst für jedes Feature die Karte erstellen oder aktualisieren, dann die App-Karte. Sind es mehr als fünf fehlende Karten, vorher fragen, ob alle gewünscht sind.

Wenn etwas fehlt, trotzdem weitermachen und die Lücke im Bericht nennen:

- **Kein `angular.json`, aber Angular:** Quellordner mitgeben: `scan <quellordner>`.
- **Kein Angular:** Den Code selbst lesen und die Karte mit denselben Angaben füllen (Inputs = Props, Outputs = Ereignisse). Die Prüfung in Schritt 4 von Hand machen.
- **Kein Node.js:** ebenso von Hand.

## 2. Code lesen

Maßgeblich ist der Arbeitsstand einschließlich nicht committeter Änderungen. Die Bestandsaufnahme liefert Namen und Verbindungen, aber nicht die Bedeutung. Deshalb Templates, Klassen und Services im Umfang selbst lesen und klären:

- Zweck jeder Komponente in ein bis zwei Sätzen
- Anordnung auf der Seite in der breiten Ansicht (Template und Styles)
- Bedingungen, unter denen etwas sichtbar ist
- wichtigste Abläufe: Daten laden, Auswahl, Öffnen und Schließen
- Inhalte, die eine Komponente liefert und eine andere platziert (`ng-content`, `ng-template`)

Bei der App-Karte zusätzlich Routen, Navigation und Startdatei.

## 3. Karte füllen

- **Neu:** `<skill>/component-map.html` an den Zielort kopieren. Die Beispiele darin vollständig ersetzen.
- **Aktualisieren:** zuerst Schritt 4 ausführen, dann nur ändern, was vom Code abweicht, und `date` setzen. Auch Beschreibungen und Abläufe mit dem Code abgleichen, die das Skript nicht prüft.

Geändert werden nur zwei Stellen: der Bereich zwischen `<!-- Seitenaufbau: Anfang -->` und `<!-- Seitenaufbau: Ende -->` und der Datenblock `map-data`. Gestaltung und Skript bleiben in allen Karten gleich.

### Datenblock

| Angabe       | Bedeutung                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------- |
| `level`      | `feature` oder `app`                                                                                          |
| `title`      | z. B. `Seite „Charaktere“` oder `gesamte App`                                                                 |
| `ownLabel`   | Legende der blauen Flächen, z. B. `nur für „Charaktere“` oder `Bestandteil der App`                           |
| `date`       | Datum im Format `JJJJ-MM-TT`                                                                                  |
| `sourcePath` | Weg von der Karte zum Quellordner, z. B. `../../src`. Alle Dateipfade gelten ab dort.                         |
| `folder`     | nur bei `feature`: Ordner des Features ab Quellordner                                                         |
| `links`      | Verweise oben auf der Seite als `label` und `href`. Feature-Karten verlinken die App-Karte, sobald es sie gibt. |
| `components` | Komponenten nach Klassenname. Die Reihenfolge bestimmt die Nummern.                                           |
| `tree`       | Baum aus `name`, `note` und `children`                                                                        |
| `flows`      | Abläufe aus `title` und `steps` (`name`, `note`; `external: true` für alles außerhalb des Codes)              |
| `parts`      | Tabelle der Services, Funktionen und weiteren Bausteine: `name`, `files`, `purpose`, `usedBy`                 |

Eine Komponente hat `files` (Klasse, dann Template), `purpose`, `inputs`, `outputs`, `services`, `usedBy` und bei Bedarf:

- `shared: true`: gemeinsam genutzt. Auf Feature-Karten alles, was außerhalb von `folder` liegt.
- `route`: Pfad ohne führenden Schrägstrich, nur bei Seiten. `usedBy` entfällt dann.
- `map`: auf der App-Karte der Dateiname der Feature-Karte.

Einträge in `inputs`, `outputs`, `services` und `usedBy` sind Namen oder `{ "name": …, "note": … }`. Das Zeichen `<` im Datenblock als `\u003c` schreiben.

**Umfang:**

- **Feature:** alle Komponenten im Ordner, dazu alle, die sie direkt oder indirekt verwenden. In `parts` die eigenen Services, auch indirekt verwendete, und die wichtigsten Hilfsfunktionen.
- **App:** alles von der Startkomponente bis zu den Seiten. Seiten sind Endpunkte, ihr Inneres steht auf der Feature-Karte. In `parts` alle Komponenten und Services außerhalb der Features mit ihren Verwendern in der ganzen App. Ein leeres `usedBy` erscheint als „nicht verwendet“.

**Baum:** Platzierte Inhalte hängen unter der Komponente, die sie anzeigt; `note` nennt, wer sie liefert. Dieselbe Komponente darf mehrfach vorkommen.

### Seitenaufbau

Jede Komponente kommt mindestens einmal vor, verschachtelt wie auf der Seite. Nummer, Name und Farbe ergänzt die Karte selbst.

- `<div class="zone" data-component="Name"><small>Lage</small>…</div>`: Fläche einer Komponente
- zusätzlich `class="zone thin"` und `data-short`: schmale Fläche, zeigt nur die Nummer
- zusätzlich `class="zone dialog"`: liegt über der Seite
- `<div class="columns" style="grid-template-columns: 7rem 1fr">`: nebeneinander
- `<div class="stack">`: untereinander
- `<div class="plain">`: Fläche ohne eigene Komponente

## 4. Gegen den Code prüfen

`node <skill>/check-map.mjs <karte>` ausführen, ohne Angabe prüft es alle Karten. Abweichungen in der Karte beheben, bis keine mehr gemeldet wird. Das Skript liest den Code über Textmuster: Widerspricht eine Meldung dem Code, gilt der Code, und die Meldung gehört in den Bericht.

Selbst kontrollieren, weil das Skript es nicht kann: Beschreibungen, Abläufe, Anordnung und Bedingungen.

Hat das Projekt einen Formatierer, die Karte damit formatieren.

## 5. Darstellung ansehen

Mit einem vorhandenen Browser-Werkzeug oder einem im Projekt installierten Playwright öffnen, in breiter (1500 px) und schmaler Ansicht, hell und dunkel. Hilfsdateien nicht im Projekt ablegen. Auf abgeschnittene Texte, falsche Anordnung, Klick und Links achten.

Gibt es kein Browser-Werkzeug, den Nutzer bitten, die Karte anzusehen.

## 6. Berichten

- Link zu den Karten
- Auffälligkeiten, z. B. nicht verwendete Bausteine
- bei Aktualisierung: was sich gegenüber der alten Karte geändert hat
- was nicht geprüft werden konnte
