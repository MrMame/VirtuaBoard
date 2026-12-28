# Kartenbereiche und Kartenslots (`card_equipment_areas`)

- **Status:** done (2026-12-28 19:54)
- **Priorität:** hoch
- **Reihenfolge:** 4
- **Erstellt:** 2026-12-28
- **Abhängig von:** [FR-001-card-data-structure.md](FR-001-card-data-structure.md),
  [FR-002-character-data-structure.md](FR-002-character-data-structure.md)
- **Quelle:** Interview vom 2026-12-28, bei der Umsetzung vom Nutzer geändert: Volle Bereiche lehnen immer
  ab, statt Karten zu verdrängen oder zu tauschen

## Problem

Bisher wirkt jede Karte, die an einem Charakter angelegt ist, und es gibt keine Begrenzung. Es lässt sich
nicht abbilden, wo ein Charakter eine Karte trägt oder dass er sie nur im Rucksack mitführt. Pro Charakter
und Karte gibt es nur einen Datensatz, gleiche Karten können also nicht an verschiedenen Stellen liegen.

## Ziel

Jede angelegte Karte liegt in einem Bereich des Charakters, z. B. Gürtel, Kopf oder Rucksack. Der Bereich
legt fest, wie viele Karten hineinpassen und ob sie wirken.

## Anforderungen

### 1. Collection `card_equipment_areas` ✅ done (2026-12-28 19:54)

| Feld                | Typ                      | Inhalt                                            |
| ------------------- | ------------------------ | ------------------------------------------------- |
| `id`                | automatisch              | eindeutige Kennung                                |
| `name`              | Text                     | Name des Bereichs (Pflicht, eindeutig)            |
| `slots`             | Zahl                     | Anzahl der Slots, ganze Zahl ab 0, 0 = unbegrenzt |
| `cards_take_effect` | Ja/Nein                  | ob Karten in diesem Bereich wirken                |
| `allowed_card_type` | Verweis auf `card_types` | einziger erlaubter Kartentyp, leer = alle Typen   |
| `sort_order`        | Zahl                     | Reihenfolge der Anzeige                           |

Startwerte in dieser Reihenfolge:

| Bereich       | Slots      | Karten wirken | Nimmt an     |
| ------------- | ---------- | ------------- | ------------ |
| Eigenschaften | unbegrenzt | ja            | alle         |
| Kopf          | 1          | ja            | alle         |
| Rechte Hand   | 1          | ja            | alle         |
| Linke Hand    | 1          | ja            | alle         |
| Kleidung      | 1          | ja            | alle         |
| Schuhe        | 1          | ja            | alle         |
| Gürtel        | 10         | ja            | alle         |
| Geldbeutel    | unbegrenzt | ja            | nur Typ Gold |
| Rucksack      | unbegrenzt | nein          | alle         |

- „Eigenschaften“ nimmt Karten auf, die keine Gegenstände sind: Rasse, Klasse, Fähigkeiten und Zustände
  wie „Wunde“.
- Die Bereiche gelten für alle Charaktere und Vorlagen gleich.
- Lesen dürfen alle, auch ohne Anmeldung. Schreiben darf nur der Dungeonmaster.
- Wird `slots` gesenkt, bleiben überzählige Karten liegen. Nur neue werden abgelehnt.
- Ein Bereich lässt sich nicht löschen, solange Karten darin liegen.

### 2. Kartentyp „Gold“ ✅ done (2026-12-28 19:54)

- Der Kartentyp „Gold“ wird in `card_types` ergänzt, falls er noch fehlt.
- Der Geldbeutel nimmt nur diesen Typ an. Gold darf auch in jedem anderen Bereich liegen.

### 3. Bereich in `character_cards` ✅ done (2026-12-28 19:54)

- Neues Pflichtfeld `equipment_area` (Verweis auf `card_equipment_areas`).
- Eindeutig ist künftig die Kombination aus Charakter, Karte und Bereich. Dieselbe Karte darf damit
  gleichzeitig in mehreren Bereichen eines Charakters liegen.
- Bestehende Datensätze kommen in „Eigenschaften“, damit sie weiter wirken. `quantity` und `created`
  bleiben unverändert.

### 4. Karten anlegen und ablegen ✅ done (2026-12-28 19:54)

- Die Routen `attach` und `detach` verlangen zusätzlich `equipment_area`. Fehlt der Bereich oder ist er unbekannt,
  wird die Anfrage mit 400 abgelehnt.
- Jedes Exemplar belegt einen Slot. Die Belegung ist die Summe von `quantity` im Bereich.
- Slots haben keine festen Plätze, gespeichert wird nur der Bereich.
- Passt der Kartentyp nicht zum Bereich, wird abgelehnt.
- Mehr Exemplare als freie Slots werden als Ganzes abgelehnt, es wird nichts teilweise angelegt. Die
  Meldung nennt den Bereich und die Zahl der freien Slots.
- Es wird keine Karte automatisch verdrängt. Der Dungeonmaster macht zuerst von Hand Platz.

### 5. Karten verschieben ✅ done (2026-12-28 19:54)

- Neue Route `POST /api/character-cards/move` mit `character`, `card`, `from_area`, `to_area` und
  `quantity`. Ohne Angabe der Anzahl gilt 1. Zugriff wie bei `attach` und `detach`.
- Mehr Exemplare als in der Quelle liegen werden abgelehnt, ebenso gleiche Quelle und Ziel.
- Am Ziel gelten dieselben Regeln wie beim Anlegen.
- Verschieben gilt als neues Anlegen: Am Ziel entsteht ein Datensatz mit neuem `created`. Liegt die Karte
  dort schon, steigt `quantity` und `created` bleibt.
- Der ganze Vorgang läuft in einer Transaktion. Wird er abgelehnt, ändert sich nichts.

### 6. Prüfung beim Speichern ✅ done (2026-12-28 19:54)

- Slotzahl und Kartentyp werden zusätzlich in einem PocketBase-Hook geprüft, sobald ein Datensatz in
  `character_cards` angelegt oder geändert wird. So gelten die Grenzen auch bei direktem Schreiben über die
  PocketBase-API oder die Admin-Oberfläche.
- Verstößt der Datensatz gegen eine Grenze, wird das Speichern mit 400 abgelehnt.
- In einem überfüllten Bereich bleibt es möglich, `quantity` zu verringern. Abgelehnt wird nur, was die
  Belegung erhöht.
- Der Kartentyp wird beim Anlegen, beim Wechsel von Karte oder Bereich und bei steigender Belegung geprüft.
  Ändert sich später der Typ an Karte oder Bereich, bleiben liegende Karten unberührt.
- Routen und Hook verwenden dieselbe Prüfung, die Regeln stehen nur an einer Stelle im Code.

### 7. Dokumentation ✅ done (2026-12-28 19:54)

- [character_cards.md](../../../backend/docs/character_cards.md) sowie
  [game_description.md](../../game_descriptions/game_description.md) und
  [game_datastructures.md](../../game_descriptions/game_datastructures.md) an die Bereiche anpassen.

## Akzeptanzkriterien

- [x] Nach der Migration sind die neun Bereiche mit den Startwerten und der Kartentyp „Gold“ vorhanden. (done 2026-12-28 19:54)
- [x] Vorhandene Zuordnungen liegen nach der Migration in „Eigenschaften“, `quantity` und `created` sind
      unverändert. (done 2026-12-28 19:54)
- [x] Dieselbe Karte kann gleichzeitig in beiden Händen und im Rucksack liegen. (done 2026-12-28 19:54)
- [x] Drei gleiche Karten belegen drei Gürtelslots. Die elfte Karte am Gürtel wird abgelehnt. (done 2026-12-28 19:54)
- [x] Zwei Exemplare auf einmal in einen Bereich mit einem Slot werden abgelehnt, die bisherige Karte
      bleibt liegen. (done 2026-12-28 19:54)
- [x] Eine neue Karte in der belegten Hand wird mit 400 abgelehnt, die bisherige bleibt liegen. (done 2026-12-28 19:54)
- [x] Verschieben von Hand zu belegter Hand wird mit 400 abgelehnt, beide Karten bleiben liegen. (done 2026-12-28 19:54)
- [x] Verschieben vom Gürtel in die belegte Hand wird mit 400 abgelehnt, beide Karten bleiben liegen. (done 2026-12-28 19:54)
- [x] Die Meldung bei zu wenig Platz nennt den Bereich und die Zahl der freien Slots. (done 2026-12-28 19:54)
- [x] Eine verschobene Karte hat am Ziel ein neues `created`. Liegt sie dort schon, bleibt `created` gleich. (done 2026-12-28 19:54)
- [x] Der Geldbeutel lehnt andere Kartentypen als Gold ab, der Rucksack nimmt Gold an. (done 2026-12-28 19:54)
- [x] Ein abgelehntes Verschieben ändert keinen Datensatz. (done 2026-12-28 19:54)
- [x] Anlegen ohne oder mit unbekanntem Bereich wird mit 400 abgelehnt. (done 2026-12-28 19:54)
- [x] Ein geänderter Wert in `slots` gilt sofort. Überzählige Karten bleiben liegen, neue werden abgelehnt. (done 2026-12-28 19:54)
- [x] Direktes Anlegen oder Ändern eines Datensatzes in `character_cards` wird mit 400 abgelehnt, wenn die
      Slotzahl überschritten wird oder der Kartentyp nicht passt. Das gilt auch für Superuser. (done 2026-12-28 19:54)
- [x] In einem überfüllten Bereich lässt sich `quantity` verringern, aber nicht erhöhen. (done 2026-12-28 19:54)
- [x] Ein Bereich mit Karten lässt sich nicht löschen. (done 2026-12-28 19:54)
- [x] Ohne Anmeldung sind die Bereiche lesbar, aber nicht änderbar. (done 2026-12-28 19:54)

## Annahmen

- Bereits angelegte Karten kommen in „Eigenschaften“.
- Spieler sehen auch den Inhalt des Rucksacks, weil sie laut `REQUIREMENTS.md` alle Gegenstände sehen.
- Überzählige Karten bleiben nach dem Senken der Slotzahl liegen.
- Bereiche mit Karten sind nicht löschbar.
- Zu viele Exemplare werden als Ganzes abgelehnt.

## Offene Punkte

- **Zweihändige Waffen:** nicht geregelt. Sie belegen vorerst nur eine Hand.

## Nicht Teil dieses Requests

- Oberflächen für Spieler und Dungeonmaster
- Wirkung der Bereiche in der Berechnung: [FR-003-attribute-calculation.md](../FR-003-attribute-calculation.md)
- Kopieren von Vorlagen: [FR-004-character-templates.md](../FR-004-character-templates.md)
- Bei der Umsetzung verworfen: automatisches Verdrängen in den Rucksack und Tauschen zwischen Bereichen mit
  einem Slot. Eine feste Regel ohne Ausnahmen ist einfacher, der Dungeonmaster macht selbst Platz.
- Im Interview verworfen:
  - feste Slotplätze: nur die Anzahl zählt
  - Stapel als ein Slot: jedes Exemplar belegt einen Slot
  - erlaubte Kartentypen für weitere Bereiche oder erlaubte Bereiche an der Karte: der Dungeonmaster
    entscheidet selbst
  - Slotzahl je Charakter und Bereiche fest im Code: stattdessen eine Tabelle für alle Charaktere
  - Rucksack als Standard ohne Angabe: der Bereich ist Pflicht
