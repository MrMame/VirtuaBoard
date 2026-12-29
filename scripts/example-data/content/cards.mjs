// ========================================================================================
//  Beschreibung:
//
//  - Karten der Beispieldaten. Aufbau der Attribute: backend/docs/card_catalogue.md.
//    symbol nennt die Datei in images/symbols/, card_type einen Namen aus card-areas.mjs.
//========================================================================================

const RACES = [
  {
    name: "Mensch",
    symbol: "mensch",
    description: "Anpassungsfähig und in jedem Land zu Hause.",
    tags: ["Volk"],
    attributes: createBaseAttributes({
      life: 10,
      strength: 5,
      dexterity: 5,
      intelligence: 5,
      speed: 6,
      size: "Mittel",
      darkvision: false,
      languages: ["Gemeinsprache"],
    }),
  },
  {
    name: "Zwerg",
    symbol: "zwerg",
    description: "Zäh, stur und unter dem Berg geboren.",
    tags: ["Volk"],
    attributes: createBaseAttributes({
      life: 12,
      strength: 7,
      dexterity: 3,
      intelligence: 4,
      speed: 4,
      size: "Klein",
      darkvision: true,
      languages: ["Gemeinsprache", "Zwergisch"],
    }),
  },
  {
    name: "Elf",
    symbol: "elf",
    description: "Langlebig, flink und den Sternen verbunden.",
    tags: ["Volk"],
    attributes: createBaseAttributes({
      life: 8,
      strength: 3,
      dexterity: 7,
      intelligence: 7,
      speed: 7,
      size: "Mittel",
      darkvision: true,
      languages: ["Gemeinsprache", "Elfisch"],
    }),
  },
  {
    name: "Goblin",
    symbol: "goblin",
    description: "Klein, frech und selten allein.",
    tags: ["Volk", "Monster"],
    attributes: createBaseAttributes({
      life: 5,
      strength: 3,
      dexterity: 6,
      intelligence: 2,
      speed: 6,
      size: "Klein",
      darkvision: true,
      languages: ["Goblinisch"],
    }),
  },
  {
    name: "Ork",
    symbol: "ork",
    description: "Laut, stark und leicht zu reizen.",
    tags: ["Volk", "Monster"],
    attributes: createBaseAttributes({
      life: 14,
      strength: 8,
      dexterity: 3,
      intelligence: 2,
      speed: 5,
      size: "Groß",
      darkvision: true,
      languages: ["Orkisch"],
    }),
  },
  {
    name: "Untoter",
    symbol: "untoter",
    description: "Kennt weder Schmerz noch Müdigkeit.",
    tags: ["Monster"],
    attributes: [
      ...createBaseAttributes({
        life: 7,
        strength: 4,
        dexterity: 4,
        intelligence: 1,
        speed: 4,
        size: "Mittel",
        darkvision: true,
        languages: [],
      }),
      { name: "Immunitäten", value: ["Gift", "Schlaf"] },
    ],
  },
  {
    name: "Tier",
    symbol: "tier",
    description: "Folgt seinem Instinkt.",
    tags: ["Tier"],
    attributes: createBaseAttributes({
      life: 6,
      strength: 4,
      dexterity: 7,
      intelligence: 1,
      speed: 9,
      size: "Mittel",
      darkvision: true,
      languages: [],
    }),
  },
].map((card) => ({
  ...card,
  card_type: "Rasse",
  sets_base_attributes: true,
}));

const CLASSES = [
  {
    name: "Krieger",
    symbol: "krieger",
    description: "Steht in der ersten Reihe.",
    tags: ["Nahkampf"],
    attributes: [
      { name: "Kampfstil", value: "Nahkampf" },
      { name: "Rüstung", value: 1 },
    ],
    attributes_modifiers: [
      add("Leben", 5),
      add("Leben max", 5),
      add("Stärke", 2),
    ],
  },
  {
    name: "Magier",
    symbol: "magier",
    description: "Formt die Welt mit Worten und Willen.",
    tags: ["Magie"],
    attributes: [
      { name: "Kampfstil", value: "Magie" },
      { name: "Rüstung", value: 0 },
      { name: "Mana", value: 12 },
    ],
    attributes_modifiers: [add("Intelligenz", 3), add("Stärke", -1)],
  },
  {
    name: "Schurke",
    symbol: "schurke",
    description: "Kommt durch jede Tür, meistens ungesehen.",
    tags: ["Heimlichkeit"],
    attributes: [
      { name: "Kampfstil", value: "Hinterhalt" },
      { name: "Rüstung", value: 0 },
      { name: "Schlösser öffnen", value: 2 },
    ],
    attributes_modifiers: [add("Geschicklichkeit", 3)],
  },
  {
    name: "Kleriker",
    symbol: "kleriker",
    description: "Heilt Wunden und vertreibt Untote.",
    tags: ["Magie", "Heilung"],
    attributes: [
      { name: "Kampfstil", value: "Unterstützung" },
      { name: "Rüstung", value: 1 },
      { name: "Mana", value: 8 },
    ],
    attributes_modifiers: [
      add("Leben", 2),
      add("Leben max", 2),
      add("Intelligenz", 1),
    ],
  },
].map((card) => ({
  ...card,
  card_type: "Klasse",
  sets_base_attributes: true,
}));

const ITEMS = [
  {
    name: "Eisenhelm",
    symbol: "eisenhelm",
    description: "Verbeult, aber zuverlässig.",
    tags: ["Rüstung", "Kopf"],
    attributes_modifiers: [add("Rüstung", 1)],
  },
  {
    name: "Zauberhut",
    symbol: "zauberhut",
    description: "Die Krempe flüstert manchmal.",
    tags: ["Magie", "Kopf"],
    attributes_modifiers: [add("Mana", 3)],
  },
  {
    name: "Langschwert",
    symbol: "langschwert",
    description: "Gut ausgewogene Klinge für eine Hand.",
    tags: ["Waffe"],
    attributes: [{ name: "Schaden", value: 6 }],
  },
  {
    name: "Streitaxt",
    symbol: "streitaxt",
    description: "Schwer und furchteinflößend.",
    tags: ["Waffe"],
    attributes: [{ name: "Schaden", value: 8 }],
    attributes_modifiers: [add("Tempo", -1)],
  },
  {
    name: "Dolch",
    symbol: "dolch",
    description: "Klein genug für jeden Ärmel.",
    tags: ["Waffe"],
    attributes: [{ name: "Schaden", value: 3 }],
  },
  {
    name: "Zauberstab",
    symbol: "zauberstab",
    description: "Der Kristall leuchtet im Dunkeln.",
    tags: ["Waffe", "Magie"],
    attributes: [
      { name: "Schaden", value: 4 },
      { name: "Schadensart", value: "Arkan" },
    ],
    attributes_modifiers: [add("Intelligenz", 1)],
  },
  {
    name: "Streitkolben",
    symbol: "streitkolben",
    description: "Geweiht und mit Nachdruck geführt.",
    tags: ["Waffe"],
    attributes: [
      { name: "Schaden", value: 5 },
      { name: "Schadensart", value: "Heilig" },
    ],
  },
  {
    name: "Holzschild",
    symbol: "holzschild",
    description: "Eiche mit eisernem Buckel.",
    tags: ["Rüstung"],
    attributes_modifiers: [add("Rüstung", 2)],
  },
  {
    name: "Kettenhemd",
    symbol: "kettenhemd",
    description: "Schützt gut, klirrt aber bei jedem Schritt.",
    tags: ["Rüstung"],
    attributes_modifiers: [add("Rüstung", 3), add("Geschicklichkeit", -1)],
  },
  {
    name: "Lederrüstung",
    symbol: "lederruestung",
    description: "Leicht und leise.",
    tags: ["Rüstung"],
    attributes_modifiers: [add("Rüstung", 2)],
  },
  {
    name: "Magierrobe",
    symbol: "magierrobe",
    description: "Mit silbernen Sternen bestickt.",
    tags: ["Magie"],
    attributes: [{ name: "Resistenzen", value: ["Feuer", "Kälte"] }],
    attributes_modifiers: [add("Mana", 2)],
  },
  {
    name: "Lederstiefel",
    symbol: "lederstiefel",
    description: "Eingelaufen und wasserdicht.",
    tags: ["Schuhe"],
    attributes_modifiers: [add("Tempo", 1)],
  },
  {
    name: "Stiefel der Eile",
    symbol: "stiefel-der-eile",
    description: "Setzen das Tempo auf 10, egal wer sie trägt.",
    tags: ["Magie", "Schuhe"],
    attributes: [{ name: "Tempo", value: 10 }],
  },
  {
    name: "Heiltrank",
    symbol: "heiltrank",
    description: "Austrinken und bis zu 5 Wunden ablegen.",
    tags: ["Trank", "Heilung"],
  },
  {
    name: "Manatrank",
    symbol: "manatrank",
    description: "Schmeckt nach Blaubeeren und Gewitter.",
    tags: ["Trank", "Magie"],
  },
  {
    name: "Fackel",
    symbol: "fackel",
    description: "Brennt etwa eine Stunde.",
    tags: ["Werkzeug", "Licht"],
    attributes: [{ name: "Lichtquelle", value: true }],
  },
  {
    name: "Dietrich",
    symbol: "dietrich",
    description: "Bricht leicht ab, besser mehrere mitnehmen.",
    tags: ["Werkzeug"],
    attributes_modifiers: [add("Schlösser öffnen", 1)],
  },
  {
    name: "Seil",
    symbol: "seil",
    description: "15 Meter Hanfseil.",
    tags: ["Werkzeug"],
  },
  {
    name: "Proviant",
    symbol: "proviant",
    description: "Brot, Käse und Dörrfleisch für einen Tag.",
    tags: ["Verbrauch"],
  },
  {
    name: "Drachenschwert",
    symbol: "drachenschwert",
    description:
      "Verschollene Klinge aus Drachenfeuer. Noch hat sie niemand gefunden.",
    tags: ["Waffe", "Magie", "Legendär"],
    attributes: [
      { name: "Schaden", value: 12 },
      { name: "Schadensart", value: "Feuer" },
      { name: "Resistenzen", value: ["Feuer"] },
    ],
    attributes_modifiers: [add("Stärke", 3)],
  },
].map((card) => ({ ...card, card_type: "Item" }));

const ABILITIES = [
  {
    name: "Schildwall",
    symbol: "schildwall",
    description: "Schützt auch die Gefährten nebenan.",
    tags: ["Nahkampf"],
    attributes_modifiers: [add("Rüstung", 1)],
  },
  {
    name: "Feuerball",
    symbol: "feuerball",
    description: "Trifft alle in einem kleinen Umkreis. Kostet 4 Mana.",
    tags: ["Magie", "Feuer"],
    attributes: [{ name: "Zauber", value: ["Feuerball"] }],
  },
  {
    name: "Heilendes Licht",
    symbol: "heilendes-licht",
    description: "Entfernt 3 Wunden bei einem Ziel. Kostet 3 Mana.",
    tags: ["Magie", "Heilung"],
    attributes: [{ name: "Zauber", value: ["Heilendes Licht"] }],
  },
  {
    name: "Schleichen",
    symbol: "schleichen",
    description: "Lautlos von Schatten zu Schatten.",
    tags: ["Heimlichkeit"],
    attributes: [{ name: "Schleichen", value: true }],
  },
  {
    name: "Rudeltaktik",
    symbol: "rudeltaktik",
    description: "Wird gefährlicher, wenn Verbündete in der Nähe sind.",
    tags: ["Monster"],
    attributes: [{ name: "Rudeltaktik", value: true }],
    attributes_modifiers: [add("Stärke", 1)],
  },
].map((card) => ({ ...card, card_type: "Fähigkeit" }));

const CONDITIONS = [
  {
    name: "Wunde",
    symbol: "wunde",
    description: "Jedes Exemplar kostet 1 Leben. Heilen legt Exemplare ab.",
    tags: ["Schaden"],
    attributes_modifiers: [add("Leben", -1)],
  },
  {
    name: "Vergiftet",
    symbol: "vergiftet",
    description: "Schwächt, bis ein Gegengift gefunden ist.",
    tags: ["Schaden", "Gift"],
    attributes: [{ name: "Vergiftet", value: true }],
    attributes_modifiers: [add("Stärke", -2), add("Tempo", -1)],
  },
  {
    name: "Gesegnet",
    symbol: "gesegnet",
    description: "Ein warmes Licht begleitet jeden Schritt.",
    tags: ["Magie"],
    attributes_modifiers: [add("Stärke", 1), add("Intelligenz", 1)],
  },
].map((card) => ({ ...card, card_type: "Zustand" }));

const GOLD = [
  {
    name: "Goldmünze",
    symbol: "goldmuenze",
    description: "Eine einzelne Münze.",
    tags: ["Geld"],
    attributes_modifiers: [add("Gold", 1)],
  },
  {
    name: "Goldbeutel",
    symbol: "goldbeutel",
    description: "Prall gefüllt mit 10 Münzen.",
    tags: ["Geld"],
    attributes_modifiers: [add("Gold", 10)],
  },
].map((card) => ({ ...card, card_type: "Gold" }));

export const CARDS = [
  ...RACES,
  ...CLASSES,
  ...ITEMS,
  ...ABILITIES,
  ...CONDITIONS,
  ...GOLD,
];

function createBaseAttributes(values) {
  return [
    { name: "Leben", value: values.life },
    { name: "Leben max", value: values.life },
    { name: "Stärke", value: values.strength },
    { name: "Geschicklichkeit", value: values.dexterity },
    { name: "Intelligenz", value: values.intelligence },
    { name: "Tempo", value: values.speed },
    { name: "Größe", value: values.size },
    { name: "Dunkelsicht", value: values.darkvision },
    { name: "Sprachen", value: values.languages },
    // Ohne diesen Startwert hätten die Goldkarten keine Wirkung.
    { name: "Gold", value: 0 },
  ];
}

function add(name, value) {
  return { name, op: "add", value };
}
