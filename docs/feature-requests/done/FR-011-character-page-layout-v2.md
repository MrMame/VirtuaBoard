# Neues Layout der Feature-Page „Charaktere“

- **Status:** done (2026-12-29 23:56)
- **Priorität:** hoch
- **Reihenfolge:** 8
- **Erstellt:** 2026-12-29
- **Abhängig von:** [FR-010-character-page.md](FR-010-character-page.md)
- **Quelle:** Interview vom 2026-12-29, Wireframe
  [Feature-Charaktere-v2.jpg](../../frontend_wireframes/Frontend-Wireframes/Feature-Charaktere-v2.jpg)

## Problem

Die Charakterseite braucht viel Breite. Die Körperbereiche verdecken das Porträt, und Porträt und Endwerte
stehen getrennt voneinander.

## Ziel

Der Charakter passt auf ein quer gehaltenes Tablet. Porträt und Endwerte stehen zusammen links, die
Körperbereiche liegen übersichtlich als Kreuz daneben.

## Anforderungen

### 1. Anordnung ab 768 px ✅ done (2026-12-29 23:56)

| Platz            | Inhalt                                                      |
| ---------------- | ----------------------------------------------------------- |
| oben             | Name                                                        |
| links            | Porträt, darunter „Endgültige Werte“ in gleicher Breite     |
| daneben          | „Eigenschaften“, nur wenn eingeblendet                      |
| Mitte            | Körperbereiche als Kreuz                                    |
| rechts           | „Rucksack“, zweispaltig, farblich von den übrigen abgesetzt |
| darunter         | „Gürtel“ über die ganze Breite                              |
| unter dem Gürtel | Bereiche mit unbekanntem Namen, nach `sort_order`           |

- Im Kreuz liegen: Kopf oben, darunter Linke Hand, Kleidung und Rechte Hand nebeneinander, Schuhe unten. Linke
  Hand ist links aus Sicht des Betrachters. Die Bereiche überdecken weder einander noch das Porträt.
- Die Karten von Linker Hand, Kleidung und Rechter Hand beginnen auf gleicher Höhe, auch wenn eine Beschriftung
  umbricht.
- Linke Spalte, „Eigenschaften“ und „Rucksack“ enden auf der Höhe des Kreuzes. Passt ihr Inhalt nicht hinein,
  scrollen „Endgültige Werte“, „Eigenschaften“ und „Rucksack“ in sich. Der Gürtel behält seinen Platz.
- Bei 1024 px Breite und eingeklapptem Seitenmenü passt alles ohne waagerechtes Scrollen, auch mit
  eingeblendeten „Eigenschaften“. Reicht die Breite nicht, scrollt nur der Anzeigebereich waagerecht.
- Ohne Porträt steht dort weiterhin eine neutrale Fläche.
- Die Beschriftungen und Belegungen bleiben oben im jeweiligen Bereich.

### 2. Anordnung unter 768 px ✅ done (2026-12-29 23:56)

- Alles steht untereinander: Name, Porträt, Endgültige Werte, Körperbereiche als Kreuz, Gürtel, Eigenschaften
  (falls eingeblendet), Rucksack, übrige Bereiche.
- „Endgültige Werte“ stehen dort in voller Länge.
- Das Porträt ist dort höchstens 160 px hoch, damit die Körperbereiche früher sichtbar sind.

### 3. Entfallende Inhalte ✅ done (2026-12-29 23:56)

- Die Beschreibung des Charakters samt Knopf „Mehr anzeigen“ entfällt.
- Der Bereich „Geldbeutel“, sein Knopf und das Symbol `purse.svg` entfallen. Er erscheint auch nicht unter den
  Bereichen mit unbekanntem Namen.
- Karten im Geldbeutel wirken weiterhin auf die Endwerte. Gold erscheint dort als normales Attribut ohne
  Sonderbehandlung.

### 4. Werkzeugleiste ✅ done (2026-12-29 23:56)

| Knopf             | Im Wireframe | Blendet ein und aus            | Beim ersten Besuch |
| ----------------- | ------------ | ------------------------------ | ------------------ |
| Porträt und Werte | C            | Porträt und „Endgültige Werte“ | eingeblendet       |
| Eigenschaften     | A            | Bereich „Eigenschaften“        | ausgeblendet       |
| Rucksack          | R            | Bereich „Rucksack“             | eingeblendet       |
| Gürtel            | G            | Bereich „Gürtel“               | eingeblendet       |

- Name und Körperbereiche sind immer sichtbar. Die übrigen Bereiche nutzen den frei werdenden Platz.
- Die Symbole der vier Knöpfe bleiben.
- Der Browser merkt sich die Auswahl wie bisher. Der vor dem Umbau gemerkte Zustand der Bereiche wird einmalig
  verworfen, damit jeder mit der neuen Voreinstellung startet. Der ausgewählte Charakter bleibt gemerkt.

## Akzeptanzkriterien

- [x] Bei 1280 px Breite entspricht die Anordnung Punkt 1, bei 375 px Punkt 2. (done 2026-12-29 23:56)
- [x] Bei 1024 px Breite und eingeklapptem Seitenmenü scrollt der Anzeigebereich nicht waagerecht, weder mit noch
      ohne „Eigenschaften“. (done 2026-12-29 23:56)
- [x] Bei 375 px Breite ist das Porträt höchstens 160 px hoch. (done 2026-12-29 23:56)
- [x] Die Karten beider Hände und der Kleidung beginnen auf gleicher Höhe. (done 2026-12-29 23:56)
- [x] Kein Körperbereich überdeckt das Porträt oder einen anderen Bereich. (done 2026-12-29 23:56)
- [x] Mit 40 Endwerten und 40 verschiedenen Karten im Rucksack scrollen beide in sich, der Gürtel steht an
      derselben Stelle wie bei einem Charakter mit wenigen Werten und Karten. (done 2026-12-29 23:56)
- [x] Beim ersten Besuch ist „Eigenschaften“ ausgeblendet, die übrigen Bereiche sind sichtbar. (done 2026-12-29 23:56)
- [x] Jeder der vier Knöpfe blendet nur seinen Inhalt aus Punkt 4 ein und aus. (done 2026-12-29 23:56)
- [x] Ein vor dem Umbau gemerkter Zustand der Bereiche ändert die Voreinstellung nicht. Danach übersteht die
      Auswahl das Neuladen. (done 2026-12-29 23:56)
- [x] Beschreibung und „Geldbeutel“ erscheinen nirgends auf der Seite. (done 2026-12-29 23:56)
- [x] Setzt eine Karte „Gold“ auf 0 und liegt eine Karte mit „Gold +10“ zehnmal im Geldbeutel, steht bei den
      Endwerten „Gold 100“. (done 2026-12-29 23:56)
- [x] Eine neu angelegte „Wunde“ ändert Leben auch bei ausgeblendeten „Eigenschaften“ ohne Neuladen. (done 2026-12-29 23:56)
- [x] Kontrast, Klickflächen und Tastaturbedienung erfüllen weiterhin FR-008. (done 2026-12-29 23:56)
- [x] `npm run test` und `npm run build` laufen fehlerfrei. (done 2026-12-29 23:56)

## Annahmen

- Das Wireframe gibt die Anordnung vor, nicht Farben, Beschriftungen oder Slotzahlen. Es gelten das Design aus
  FR-008 und die Daten aus `card_equipment_areas`.
- Der Gürtel bricht in weitere Zeilen um, wenn seine Slots nicht nebeneinander passen.
- Der Knopf „Endgültige Werte“ heißt künftig „Porträt und Werte“, weil er beides ausblendet.
- „Eigenschaften“ behält eingeblendet seine einspaltige Form.
- Alles Übrige aus FR-010 bleibt: Charakterliste, Karten, Detailansicht, Live-Aktualisierung.
- Das Backend ändert sich nicht. Der Bereich „Geldbeutel“ und das Feld für die Beschreibung bleiben dort.

## Offene Punkte

- keine

## Nicht Teil dieses Requests

- Kartendaten für Gold anlegen. Bekannte Folge: Ohne Karte, die das Attribut „Gold“ setzt, ist der Inhalt des
  Geldbeutels auf der Seite nicht zu sehen.
- Live-Aktualisierung beim Freigeben und Verbergen:
  [FR-006-live-visibility-updates.md](../FR-006-live-visibility-updates.md)
- Im Interview verworfen:
  - „Eigenschaften“ immer anzeigen: braucht zu viel Breite
  - „Eigenschaften“ ganz entfernen: Wunden und Fähigkeiten wären nicht mehr einsehbar
  - Gold als Anzahl der Karten im Geldbeutel oder Geldbeutel per Knopf: ein normales Attribut genügt
  - Gold farblich abheben: der Name wäre fest im Code hinterlegt
  - Beschriftungen unten wie im Wireframe: oben erkennt man den Bereich auch beim Scrollen
  - Bereiche mit dem Inhalt wachsen lassen: der Gürtel würde nach unten rutschen
  - Ohne waagerechtes Scrollen schon ab 768 px oder bei 1024 px mit offenem Seitenmenü: Karten müssten
    voraussichtlich kleiner werden
  - Porträt neben den Werten oder Werte zuerst auf dem Handy
