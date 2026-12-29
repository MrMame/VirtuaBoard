// ========================================================================================
//  Beschreibung:
//
//  - Platz eines Kartenbereichs im Layout. Die Zuordnung läuft über den Namen, Bereiche mit
//    unbekanntem Namen stehen unter dem Gürtel.
//========================================================================================

const PLACES = {
  Eigenschaften: 'properties',
  // Ohne Platz auf der Seite, darf aber nicht unter den unbekannten Bereichen erscheinen.
  Geldbeutel: 'purse',
  Gürtel: 'belt',
  Kleidung: 'clothes',
  Kopf: 'head',
  'Linke Hand': 'left-hand',
  'Rechte Hand': 'right-hand',
  Rucksack: 'backpack',
  Schuhe: 'shoes',
} as const;

export type AreaPlace = (typeof PLACES)[keyof typeof PLACES] | 'other';

const placesByName = new Map<string, AreaPlace>(Object.entries(PLACES));

export function findAreaPlace(name: string): AreaPlace {
  return placesByName.get(name.trim()) ?? 'other';
}
