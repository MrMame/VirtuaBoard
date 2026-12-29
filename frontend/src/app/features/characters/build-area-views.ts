// ========================================================================================
//  Beschreibung:
//
//  - Verteilt die Karten eines Charakters auf die Bereiche und berechnet deren Belegung.
//========================================================================================

import { findAreaPlace } from './area-place';
import { AreaView } from './area-view';
import { CharacterCard } from './character-card';
import { EquipmentArea } from './equipment-area';

/** Liefert die Bereiche nach sort_order. Die Reihenfolge der Karten bleibt erhalten. */
export function buildAreaViews(
  areas: readonly EquipmentArea[],
  cards: readonly CharacterCard[],
): AreaView[] {
  return [...areas]
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'de'))
    .map((area) => buildAreaView(area, cards));
}

function buildAreaView(area: EquipmentArea, allCards: readonly CharacterCard[]): AreaView {
  const cards = allCards.filter((entry) => entry.equipment_area.id === area.id);
  const occupied = cards.reduce((sum, entry) => sum + entry.quantity, 0);
  return {
    id: area.id,
    name: area.name,
    place: findAreaPlace(area.name),
    cards,
    occupancy: area.slots > 0 ? `${occupied}/${area.slots}` : '',
    freeSlots: Math.max(0, area.slots - occupied),
  };
}
