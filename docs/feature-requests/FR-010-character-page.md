# Feature-Page „Charaktere“

- **Status:** offen
- **Priorität:** hoch
- **Reihenfolge:** 7
- **Erstellt:** 2026-12-29
- **Abhängig von:** [FR-003-attribute-calculation.md](done/FR-003-attribute-calculation.md),
  [FR-007-card-areas.md](done/FR-007-card-areas.md),
  [FR-008-frontend-layout.md](done/FR-008-frontend-layout.md)
- **Quelle:** Interview vom 2026-12-29, Wireframe
  [Feature-Charaktere.jpg](../frontend_wireframes/Frontend-Wireframes/Feature-Charaktere.jpg)

## Problem

Charaktere und ihre Karten gibt es nur im Backend. Spieler und Dungeonmaster können sie im Frontend nicht
ansehen.

## Ziel

Jeder Teilnehmer wählt links einen Charakter und sieht rechts dessen Endwerte, Porträt und Karten. Ändert sich
etwas im Backend, ändert sich die Ansicht sofort mit.

## Anforderungen

### 1. Seite und Navigation

- „Charaktere“ ist eine Feature-Page nach FR-008, für alle sichtbar und die Startseite.
- Die Demoseite entfällt samt Test und nur dort genutzter Symbole. Browser-Tests, die sie verwenden, werden auf
  die neue Seite umgestellt.

### 2. Charakterliste im Seitenmenü

- Sie zeigt die Namen aller Charaktere, die der Benutzer sehen darf, ohne Vorlagen. Das gilt auch, wenn später
  ein angemeldeter Dungeonmaster Vorlagen lesen darf.
- Sortiert ist sie alphabetisch, Zahlen nach ihrem Wert: „Goblin 2“ steht vor „Goblin 10“.
- Ein Klick lädt den Charakter in den Anzeigebereich. Der ausgewählte Eintrag ist nicht nur an der Farbe
  erkennbar.
- Unter 768 px schließt sich das Seitenmenü nach der Auswahl.
- Ohne Auswahl zeigt der Anzeigebereich „Wähle einen Charakter“, unter 768 px mit einem Knopf, der das
  Seitenmenü öffnet. Dasselbe gilt, wenn der gemerkte Charakter nicht mehr lesbar ist.
- Gibt es keine Charaktere, steht das in der Liste.

### 3. Anordnung ab 768 px

| Platz             | Inhalt                                                      |
| ----------------- | ----------------------------------------------------------- |
| oben              | Name, darunter die Beschreibung                             |
| links             | Spalte „Endgültige Werte“, rechts daneben „Eigenschaften“   |
| Mitte             | Porträt mit den Körperbereichen                             |
| rechts            | „Rucksack“, zweispaltig, farblich von den übrigen abgesetzt |
| unter dem Porträt | „Gürtel“, rechts daneben „Geldbeutel“                       |
| unter dem Gürtel  | Bereiche mit unbekanntem Namen, nach `sort_order`           |

- Am Porträt liegen: Kopf oben, Linke Hand links, Rechte Hand rechts (aus Sicht des Betrachters), Kleidung auf
  dem unteren Teil, Schuhe am unteren Rand.
- Eine lange Beschreibung ist gekürzt und aufklappbar. Ohne Beschreibung entfällt die Zeile.
- Ohne Porträt steht dort eine neutrale Fläche, die Körperbereiche bleiben an ihrem Platz.

### 4. Anordnung unter 768 px

- Alles steht untereinander: Name mit Beschreibung, Endgültige Werte, Porträt mit Körperbereichen, Gürtel,
  Eigenschaften, Geldbeutel, Rucksack, übrige Bereiche.

### 5. Werkzeugleiste

| Knopf            | Im Wireframe | Blendet ein und aus      |
| ---------------- | ------------ | ------------------------ |
| Endgültige Werte | C            | Spalte mit den Endwerten |
| Eigenschaften    | A            | Bereich „Eigenschaften“  |
| Rucksack         | R            | Bereich „Rucksack“       |
| Gürtel           | G            | Bereich „Gürtel“         |
| Geldbeutel       | fehlt        | Bereich „Geldbeutel“     |

- Name, Beschreibung, Porträt und Körperbereiche sind immer sichtbar.
- Jeder Knopf wirkt nur auf seinen Bereich. Er ist aktiv, solange der Bereich eingeblendet ist.
- Die übrigen Bereiche nutzen den frei werdenden Platz, ihre Reihenfolge bleibt gleich.

### 6. Symbole

- Jeder Knopf hat ein passendes, selbst gezeichnetes Symbol mit Tooltip.
- Die Symbole sind einzelne `.svg`-Dateien in einem eigenen Bilderordner `frontend/public/images/`. Nichts wird
  aus dem Internet geladen oder verlinkt.
- Ihre Farbe folgt dem Design aus FR-008, auch beim aktiven Knopf. Die Symbol-Komponente wird dafür erweitert.

### 7. Kartenbereiche

- Beschriftung, Slotzahl und Reihenfolge stammen aus `card_equipment_areas`. Ihren Platz im Layout finden die
  Bereiche über den Namen, z. B. „Kopf“.
- Begrenzte Bereiche zeigen jeden freien Slot als leeren Rahmen und die Belegung, z. B. „4/10“. Jedes Exemplar
  belegt einen Slot. In einem überfüllten Bereich gibt es keine leeren Rahmen, die Belegung steht z. B. auf
  „11/10“.
- Unbegrenzte Bereiche zeigen nur ihre Karten und scrollen bei Bedarf. Sind sie leer, steht dort „Keine Karten“.
- Karten stehen in der Reihenfolge des Anlegens (`created`).

### 8. Karten

- Im Slot stehen das kleine Bild und der Name. Ohne Bild steht dort eine neutrale Fläche.
- Mehrere Exemplare in einem Bereich erscheinen als eine Karte mit Anzahl, z. B. „×3“.
- Ein Klick öffnet eine Detailansicht mit Name, Vorder- und Rückseite, Beschreibung, Kartentyp, gesetzten
  Attributen und Modifikatoren. Fehlende Angaben entfallen.
- Sie lässt sich per Knopf, Escape-Taste und Klick daneben schließen. Der Tastaturfokus kehrt zur Karte zurück.

### 9. Endgültige Werte

- Name und Wert jedes Attributs, berechnet und sortiert nach FR-003.
- Ja/Nein-Werte erscheinen als „Ja“ oder „Nein“, Listen mit Komma getrennt.

### 10. Live-Aktualisierung

- Ohne Neuladen übernimmt die Ansicht Änderungen an Charakter, angelegten Karten, Kartendaten, Kartentypen,
  Bildern und Bereichen. Das gilt auch für die Liste und eine geöffnete Detailansicht.
- Wird eine Karte neu angelegt, lädt die Seite auch deren Daten und Bilder nach.
- Geänderte Endwerte und neue oder geänderte Karten leuchten etwa zwei Sekunden auf, nicht aber beim Wechsel des
  Charakters.
- Wird der ausgewählte Charakter gelöscht, verschwindet er aus der Liste und der Hinweis aus Punkt 2 erscheint.
- Bricht die Verbindung ab, bleiben die letzten Werte mit einem Hinweis stehen. Sobald sie wieder da ist, lädt
  die Seite alles neu.

### 11. Gemerkter Zustand

- Der Browser merkt sich je Gerät den ausgewählten Charakter und die eingeblendeten Bereiche. Die Bereiche gelten
  für alle Charaktere gleich.
- Beim ersten Besuch sind alle Bereiche eingeblendet und kein Charakter ist ausgewählt.

## Akzeptanzkriterien

- [ ] Die Startseite ist „Charaktere“, die Demoseite ist entfernt.
- [ ] Die Liste zeigt ohne Anmeldung nur freigegebene Charaktere und sortiert „Goblin 2“ vor „Goblin 10“.
- [ ] Ein Klick auf einen Charakter zeigt dessen Werte, Porträt und Karten.
- [ ] Bei 1280 px Breite entspricht die Anordnung Punkt 3, bei 375 px Punkt 4, ohne dass die ganze Seite
      waagerecht scrollt.
- [ ] Jeder der fünf Knöpfe blendet nur seinen Bereich ein und aus, die übrigen rücken nach.
- [ ] Die Symbole liegen als `.svg`-Dateien im Projekt, die Seite lädt nichts aus dem Internet.
- [ ] Ein Gürtel mit 10 Slots, 3× Trank und 1× Seil zeigt zwei Karten, „×3“, „4/10“ und sechs leere Rahmen.
- [ ] Eine geänderte Slotzahl und ein umbenannter Bereich erscheinen ohne Neuladen. Ein umbenannter „Kopf“ steht
      danach unter dem Gürtel, seine Karten bleiben sichtbar.
- [ ] Wird „Wunde“ angelegt, ändern sich Karte, Anzahl und Leben ohne Neuladen und leuchten auf.
- [ ] Eine geänderte Karte im Katalog aktualisiert die Endwerte des angezeigten Trägers ohne Neuladen.
- [ ] Eine Karte, die vorher kein sichtbarer Charakter trug, erscheint nach dem Anlegen mit Name und Bild.
- [ ] Nach einem Verbindungsabbruch zeigt die Seite wieder den aktuellen Stand.
- [ ] Die Detailansicht ist mit Maus und Tastatur bedienbar.
- [ ] Nach dem Neuladen sind Charakter und eingeblendete Bereiche wie zuvor.
- [ ] Ist der gemerkte Charakter nicht mehr lesbar, erscheint der Hinweis zum Auswählen.
- [ ] Kontrast, Klickflächen und Tastaturbedienung erfüllen FR-008.
- [ ] `npm run test` und `npm run build` laufen fehlerfrei.

## Annahmen

- „Attribute-Slots“ im Wireframe ist der Bereich „Eigenschaften“.
- Der orange beschriftete Teil des Wireframes ist das Seitenmenü, nicht eine zweite Aufklappleiste.
- Die sechs gezeichneten Gürtelslots sind ein Beispiel, es gilt die Slotzahl aus dem Backend.
- Bereiche mit unbekanntem Namen haben keinen Knopf und sind immer sichtbar.
- Vorhandene Symbole wie Menü und Pfeile bleiben in `icon-paths.ts`.
- Eine Änderung am Backend ist nicht nötig.

## Offene Punkte

- keine

## Nicht Teil dieses Requests

- Karten oder Charaktere bearbeiten und die Anmeldung des Dungeonmasters
- Berechnung der Endwerte: [FR-003-attribute-calculation.md](done/FR-003-attribute-calculation.md)
- Sofortiges Erscheinen und Verschwinden beim Freigeben und Verbergen:
  [FR-006-live-visibility-updates.md](FR-006-live-visibility-updates.md)
- Im Interview verworfen:
  - Feste Kennung je Bereich im Backend: Zuordnung über den Namen reicht. Bekannte Folge: Ein umbenannter Bereich
    verliert seinen Platz und gegebenenfalls seinen Knopf.
  - Beschriftungen aus dem Wireframe, z. B. „Shuh-Slot“: Es gelten die Namen aus dem Backend
  - Buchstaben auf den Knöpfen: Symbole wie in FR-008
  - Neue Symbole in `icon-paths.ts`: Der Nutzer möchte einzelne Dateien in einem Bilderordner
  - Jedes Exemplar als eigene Karte: bei viel Gold oder Schaden zu lang
  - Schlagwörter anzeigen, Porträts, Suche oder Gruppen in der Liste
  - Ersten Charakter automatisch auswählen
  - Verkleinertes Wireframe oder nur ein Bereich auf dem Handy
