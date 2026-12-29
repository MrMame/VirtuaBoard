// ========================================================================================
//  Beschreibung:
//
//  - Bereiche der Seite, die sich über die Werkzeugleiste ein- und ausblenden lassen.
//========================================================================================

export const pageSectionTools = [
  { section: 'values', label: 'Endgültige Werte', icon: 'images/values.svg' },
  { section: 'properties', label: 'Eigenschaften', icon: 'images/properties.svg' },
  { section: 'backpack', label: 'Rucksack', icon: 'images/backpack.svg' },
  { section: 'belt', label: 'Gürtel', icon: 'images/belt.svg' },
  { section: 'purse', label: 'Geldbeutel', icon: 'images/purse.svg' },
] as const;

export type PageSection = (typeof pageSectionTools)[number]['section'];
