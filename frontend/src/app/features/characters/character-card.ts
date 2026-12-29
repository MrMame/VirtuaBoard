// ========================================================================================
//  Beschreibung:
//
//  - Angelegte Karte mit allen Angaben für Berechnung, Kartenbereich und Detailansicht.
//========================================================================================

import { EquippedCard } from './equipped-card';

export interface CharacterCard extends EquippedCard {
  readonly card: EquippedCard['card'] & {
    readonly id: string;
    readonly name: string;
    readonly description: string;
    readonly typeName: string;
    /** Adressen der Bilder, leer ohne Bild. */
    readonly smallPicture: string;
    readonly frontPicture: string;
    readonly backPicture: string;
  };
  readonly equipment_area: EquippedCard['equipment_area'] & { readonly id: string };
}
