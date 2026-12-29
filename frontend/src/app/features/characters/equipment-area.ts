// ========================================================================================
//  Beschreibung:
//
//  - Bereich, in dem ein Charakter Karten trägt, siehe backend/docs/character_cards.md.
//========================================================================================

export interface EquipmentArea {
  readonly id: string;
  readonly name: string;
  /** 0 bedeutet unbegrenzt. */
  readonly slots: number;
  readonly sortOrder: number;
}
