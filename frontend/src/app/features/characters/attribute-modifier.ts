// ========================================================================================
//  Beschreibung:
//
//  - Änderung eines Attributs durch eine Karte, siehe backend/docs/card_catalogue.md.
//========================================================================================

export interface AttributeModifier {
  readonly name: string;
  readonly op: 'add';
  readonly value: number;
}
