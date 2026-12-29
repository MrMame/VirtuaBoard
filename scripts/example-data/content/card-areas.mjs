// ========================================================================================
//  Beschreibung:
//
//  - Kartentypen und Bereiche wie nach den Migrationen in backend/pb_migrations/. Das Frontend
//    ordnet die Bereiche über ihren Namen an.
//========================================================================================

export const CARD_TYPES = [
  "Item",
  "Klasse",
  "Rasse",
  "Fähigkeit",
  "Zustand",
  "Gold",
];

// slots 0 = unbegrenzt. Die Reihenfolge der Liste wird zu sort_order.
export const CARD_AREAS = [
  { name: "Eigenschaften", slots: 0, cards_take_effect: true },
  { name: "Kopf", slots: 1, cards_take_effect: true },
  { name: "Rechte Hand", slots: 1, cards_take_effect: true },
  { name: "Linke Hand", slots: 1, cards_take_effect: true },
  { name: "Kleidung", slots: 1, cards_take_effect: true },
  { name: "Schuhe", slots: 1, cards_take_effect: true },
  { name: "Gürtel", slots: 10, cards_take_effect: true },
  {
    name: "Geldbeutel",
    slots: 0,
    cards_take_effect: true,
    allowed_card_type: "Gold",
  },
  { name: "Rucksack", slots: 0, cards_take_effect: false },
];
