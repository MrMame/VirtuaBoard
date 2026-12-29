// ========================================================================================
//  Beschreibung:
//
//  - Charaktere und Vorlagen der Beispieldaten mit ihren angelegten Karten. portrait nennt die
//    Datei in images/portraits/, Karten und Bereiche stehen mit ihrem Namen.
//========================================================================================

export const CHARACTERS = [
  {
    name: "Borin Eisenfaust",
    portrait: "borin",
    description: "Schmied aus den Nebelbergen. Sucht seinen verlorenen Bruder.",
    tags: ["Held"],
    is_visible: true,
    is_template: false,
    cards: [
      place("Eigenschaften", "Zwerg"),
      place("Eigenschaften", "Krieger"),
      place("Eigenschaften", "Schildwall"),
      place("Eigenschaften", "Wunde", 3),
      place("Kopf", "Eisenhelm"),
      place("Rechte Hand", "Streitaxt"),
      place("Linke Hand", "Holzschild"),
      place("Kleidung", "Kettenhemd"),
      place("Schuhe", "Lederstiefel"),
      // Dieselbe Karte in zwei Bereichen
      place("Gürtel", "Heiltrank", 2),
      place("Rucksack", "Heiltrank", 3),
      place("Gürtel", "Fackel"),
      place("Geldbeutel", "Goldbeutel", 2),
      place("Geldbeutel", "Goldmünze", 5),
      place("Rucksack", "Seil"),
      place("Rucksack", "Proviant", 4),
    ],
  },
  {
    name: "Lirael Mondschein",
    portrait: "lirael",
    description: "Sternkundige Magierin mit einer Schwäche für alte Bücher.",
    tags: ["Held", "Magie"],
    is_visible: true,
    is_template: false,
    cards: [
      place("Eigenschaften", "Elf"),
      place("Eigenschaften", "Magier"),
      place("Eigenschaften", "Feuerball"),
      place("Kopf", "Zauberhut"),
      place("Rechte Hand", "Zauberstab"),
      place("Kleidung", "Magierrobe"),
      place("Schuhe", "Lederstiefel"),
      place("Gürtel", "Manatrank", 3),
      place("Gürtel", "Heiltrank"),
      place("Geldbeutel", "Goldmünze", 8),
      place("Rucksack", "Dolch"),
      place("Rucksack", "Proviant", 2),
    ],
  },
  {
    name: "Alva Sonnwald",
    portrait: "alva",
    description: "Wandernde Heilerin, die niemanden zurücklässt.",
    tags: ["Held", "Heilung"],
    is_visible: true,
    is_template: false,
    cards: [
      place("Eigenschaften", "Mensch"),
      place("Eigenschaften", "Kleriker"),
      place("Eigenschaften", "Heilendes Licht"),
      place("Eigenschaften", "Gesegnet"),
      place("Rechte Hand", "Streitkolben"),
      place("Linke Hand", "Holzschild"),
      place("Kleidung", "Kettenhemd"),
      place("Schuhe", "Lederstiefel"),
      place("Gürtel", "Heiltrank", 4),
      place("Gürtel", "Manatrank"),
      place("Geldbeutel", "Goldbeutel"),
      place("Rucksack", "Fackel", 3),
      place("Rucksack", "Proviant", 3),
    ],
  },
  {
    name: "Finn Flinkfinger",
    portrait: "finn",
    description: "Behauptet, die Stiefel ehrlich gewonnen zu haben.",
    tags: ["Held", "Heimlichkeit"],
    is_visible: true,
    is_template: false,
    cards: [
      place("Eigenschaften", "Mensch"),
      place("Eigenschaften", "Schurke"),
      place("Eigenschaften", "Schleichen"),
      place("Eigenschaften", "Vergiftet"),
      place("Eigenschaften", "Wunde", 2),
      place("Rechte Hand", "Dolch"),
      place("Linke Hand", "Dolch"),
      place("Kleidung", "Lederrüstung"),
      // Überschreibt das Tempo der Grundkarte
      place("Schuhe", "Stiefel der Eile"),
      // Voller Gürtel: 10 von 10 Slots
      place("Gürtel", "Dietrich", 5),
      place("Gürtel", "Heiltrank", 2),
      place("Gürtel", "Fackel", 2),
      place("Gürtel", "Seil"),
      place("Geldbeutel", "Goldbeutel", 4),
      place("Geldbeutel", "Goldmünze", 7),
      place("Rucksack", "Proviant"),
    ],
  },
  {
    name: "Der Schattenkönig",
    portrait: "schattenkoenig",
    description: "Wartet unter der alten Festung. Die Spieler wissen es nicht.",
    tags: ["Monster", "Endgegner"],
    is_visible: false,
    is_template: false,
    cards: [
      place("Eigenschaften", "Untoter"),
      place("Eigenschaften", "Magier"),
      place("Eigenschaften", "Feuerball"),
      place("Kopf", "Eisenhelm"),
      place("Rechte Hand", "Langschwert"),
      place("Kleidung", "Magierrobe"),
      place("Geldbeutel", "Goldbeutel", 10),
    ],
  },
  {
    name: "Goblin",
    portrait: "goblin",
    description: "Lauert gern im Gebüsch.",
    tags: ["Monster"],
    is_visible: false,
    is_template: true,
    cards: [
      place("Eigenschaften", "Goblin"),
      place("Eigenschaften", "Rudeltaktik"),
      place("Rechte Hand", "Dolch"),
      place("Gürtel", "Fackel"),
      place("Geldbeutel", "Goldmünze", 3),
    ],
  },
  {
    name: "Skelett",
    portrait: "skelett",
    description: "Klappert durch vergessene Grüfte.",
    tags: ["Monster", "Untot"],
    is_visible: false,
    is_template: true,
    cards: [
      place("Eigenschaften", "Untoter"),
      place("Rechte Hand", "Langschwert"),
      place("Linke Hand", "Holzschild"),
    ],
  },
  {
    name: "Wolf",
    portrait: "wolf",
    description: "Jagt im Rudel.",
    tags: ["Monster", "Tier"],
    is_visible: false,
    is_template: true,
    cards: [
      place("Eigenschaften", "Tier"),
      place("Eigenschaften", "Rudeltaktik"),
    ],
  },
  {
    name: "Ork",
    portrait: "ork",
    description: "Erst zuschlagen, dann fragen.",
    tags: ["Monster"],
    is_visible: false,
    is_template: true,
    cards: [
      place("Eigenschaften", "Ork"),
      place("Eigenschaften", "Krieger"),
      place("Rechte Hand", "Streitaxt"),
      place("Kleidung", "Lederrüstung"),
      place("Schuhe", "Lederstiefel"),
      place("Geldbeutel", "Goldmünze", 6),
    ],
  },
];

// Kopien der Vorlagen, für die Spieler sichtbar. Ohne Namen nummeriert das Backend selbst. cards
// kommt zu den Karten der Vorlage hinzu.
export const CHARACTERS_FROM_TEMPLATES = [
  { template: "Goblin", cards: [place("Eigenschaften", "Wunde", 2)] },
  {
    template: "Ork",
    name: "Ork-Häuptling",
    cards: [place("Kopf", "Eisenhelm"), place("Gürtel", "Heiltrank")],
  },
];

function place(area, card, quantity = 1) {
  return { area, card, quantity };
}
