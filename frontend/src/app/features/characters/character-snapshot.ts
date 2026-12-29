// ========================================================================================
//  Beschreibung:
//
//  - Gemeinsam geladener Stand aller Daten der Seite.
//========================================================================================

import { Character } from './character';
import { CharacterCard } from './character-card';
import { EquipmentArea } from './equipment-area';

export interface CharacterSnapshot {
  readonly characters: readonly Character[];
  readonly areas: readonly EquipmentArea[];
  /** Charakter, zu dem cards gehört. */
  readonly characterId: string | null;
  readonly cards: readonly CharacterCard[];
}
