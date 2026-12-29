// ========================================================================================
//  Beschreibung:
//
//  - Charakter, wie ihn Liste und Ansicht anzeigen.
//========================================================================================

export interface Character {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  /** Adresse des Porträts, leer ohne Porträt. */
  readonly picture: string;
}
