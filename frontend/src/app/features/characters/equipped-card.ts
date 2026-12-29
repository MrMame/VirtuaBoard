// ========================================================================================
//  Beschreibung:
//
//  - Angelegte Karte mit den Angaben, die für die Berechnung der Attribute nötig sind.
//    Die Feldnamen entsprechen denen in PocketBase.
//========================================================================================

import { Attribute } from './attribute';
import { AttributeModifier } from './attribute-modifier';

export interface EquippedCard {
  readonly id: string;
  /** Anlegezeitpunkt im Format von PocketBase, z. B. „2026-12-29 10:00:00.000Z“. */
  readonly created: string;
  readonly quantity: number;
  readonly card: {
    readonly sets_base_attributes: boolean;
    readonly attributes: JsonList<Attribute>;
    readonly attributes_modifiers: JsonList<AttributeModifier>;
  };
  readonly equipment_area: {
    readonly cards_take_effect: boolean;
  };
}

/** Leere JSON-Felder dürfen in PocketBase auch null oder "" enthalten. */
type JsonList<T> = readonly T[] | null | '';
