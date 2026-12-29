// ========================================================================================
//  Beschreibung:
//
//  - Kartenbereich mit seinen Karten und seiner Belegung für die Anzeige.
//========================================================================================

import { AreaPlace } from './area-place';
import { CharacterCard } from './character-card';

export interface AreaView {
  readonly id: string;
  readonly name: string;
  readonly place: AreaPlace;
  readonly cards: readonly CharacterCard[];
  /** Belegung wie „4/10“, leer bei unbegrenzten Bereichen. */
  readonly occupancy: string;
  readonly freeSlots: number;
}
