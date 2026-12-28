# Attributberechnung aus angelegten Karten

- **Status:** offen
- **Priorität:** hoch
- **Reihenfolge:** 5
- **Erstellt:** 2026-12-25
- **Abhängig von:** [FR-001-card-data-structure.md](done/FR-001-card-data-structure.md),
  [FR-002-character-data-structure.md](done/FR-002-character-data-structure.md),
  [FR-007-card-areas.md](done/FR-007-card-areas.md)
- **Quelle:** [Charakter-Interview](../interviews/charakter-datenstruktur-2026-12-25-0110.md),
  [Karten-Interview](../interviews/karten-datenstruktur-2026-12-25-0049.md)

## Ziel

Das Frontend berechnet die Attribute eines Charakters allein aus seinen angelegten Karten.
Endwerte werden nicht gespeichert. Damit macht das Ablegen einer Karte ihre Wirkung von selbst
rückgängig, und Änderungen an einer Karte wirken bei allen Trägern.

## Anforderungen

### Wirksame Karten

- Nur Karten in Bereichen mit `cards_take_effect = true` zählen, siehe
  [FR-007-card-areas.md](done/FR-007-card-areas.md). Karten im Rucksack wirken nicht.
- Liegt dieselbe Karte in mehreren wirksamen Bereichen, addieren sich ihre Modifikatoren.

### Reihenfolge der Wirkung

1. `attributes` der Grundkarten (`sets_base_attributes = true`)
2. `attributes` der übrigen Karten
3. `attributes_modifiers` aller Karten, jeweils mal `quantity`

Setzen zwei Karten derselben Stufe dasselbe Attribut, gilt die zuletzt angelegte (`created`).

### Regeln

- Beim Vergleich von Attributnamen werden Groß-/Kleinschreibung und Leerzeichen am Rand ignoriert.
- Ein gesetztes Attribut ersetzt den alten Wert vollständig, auch bei Listen.
- Ein Modifikator wirkt auch auf ein Attribut, das erst eine andere Karte hinzufügt.
- Ein Modifikator wird ignoriert, wenn das Attribut fehlt oder keine Zahl ist.
- „Leben“ und „Leben max“ sind zwei normale Attribute. Die App kennt keinen Zusammenhang und
  begrenzt keine Werte.

### Reihenfolge der Anzeige

1. Attribute der Grundkarten in der Reihenfolge ihrer Liste an der Karte
2. neue Attribute der übrigen Karten nach Anlegezeitpunkt

## Beispiel Thorin

| Karte              | Wirkung               | Stärke | Leben | Leben max |
| ------------------ | --------------------- | ------ | ----- | --------- |
| Zwerg (Grundkarte) | setzt alle drei Werte | 5      | 10    | 10        |
| Schwert            | setzt Stärke = 10     | 10     | 10    | 10        |
| Wunde ×3           | Leben -1              | 10     | 7     | 10        |

## Akzeptanzkriterien

Unit-Tests im Frontend decken folgende Fälle ab:

- [ ] Das Beispiel Thorin ergibt Stärke 10, Leben 7, Leben max 10 in dieser Reihenfolge.
- [ ] Grundkarte setzt Stärke 5, Karte A setzt 10, Karte B gibt +3: Das Ergebnis ist bei jeder
      Anlegereihenfolge 13.
- [ ] Setzen zwei Karten derselben Stufe dasselbe Attribut, gewinnt die zuletzt angelegte.
- [ ] Eine Karte mit +3 und `quantity` 2 ergibt +6.
- [ ] Eine Karte im Rucksack ändert keine Attribute und fügt keine hinzu.
- [ ] Je ein Exemplar einer Karte mit +3 in beiden Händen ergibt +6.
- [ ] Modifikatoren auf fehlende Attribute sowie auf Text, Ja/Nein und Listen ändern nichts.
- [ ] `" stärke "` und `"Stärke"` gelten als dasselbe Attribut.
- [ ] Eine gesetzte Liste ersetzt die vorherige vollständig.
- [ ] Leben darf unter 0 fallen und Leben max übersteigen.
- [ ] Ohne angelegte Karten ist die Attributliste leer.

## Offene Punkte

- **Anzeigename:** Schreiben zwei Karten dasselbe Attribut unterschiedlich, ist nicht festgelegt,
  welche Schreibweise angezeigt wird. Vorschlag: die der Karte, die das Attribut zuerst einführt.
- **Mehrere Grundkarten:** Ihre Reihenfolge in der Anzeige ist nicht festgelegt. Vorschlag: nach
  Anlegezeitpunkt.

## Nicht Teil dieses Requests

- Gestaltung der Charakteransicht
- Weitere Rechenarten neben `add`
- Im Interview verworfen: Attribut mit eingebautem Maximum, Rangzahl pro Karte
