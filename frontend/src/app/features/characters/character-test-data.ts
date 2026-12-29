// ========================================================================================
//  Beschreibung:
//
//  - Beispieldaten für die Tests der Seite „Charaktere“.
//========================================================================================

import { Character } from './character';
import { CharacterCard } from './character-card';
import { EquipmentArea } from './equipment-area';

export function createCharacter(values: Partial<Character> = {}): Character {
  return { id: 'zwerg', name: 'Zwerg', description: '', picture: '', ...values };
}

export function createArea(name: string, values: Partial<EquipmentArea> = {}): EquipmentArea {
  return { id: name, name, slots: 0, sortOrder: 1, ...values };
}

/** Die ID der Zuordnung besteht aus Bereich und Karte. */
export function createCard(
  area: string,
  name: string,
  quantity = 1,
  values: Partial<CharacterCard['card']> = {},
): CharacterCard {
  return {
    id: `${area}/${name}`,
    created: '2026-12-29 10:00:00.000Z',
    quantity,
    card: {
      id: name,
      name,
      description: '',
      typeName: '',
      smallPicture: '',
      frontPicture: '',
      backPicture: '',
      sets_base_attributes: false,
      attributes: null,
      attributes_modifiers: null,
      ...values,
    },
    equipment_area: { id: area, cards_take_effect: area !== 'Rucksack' },
  };
}
