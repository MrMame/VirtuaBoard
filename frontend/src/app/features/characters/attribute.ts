// ========================================================================================
//  Beschreibung:
//
//  - Attribut eines Charakters oder einer Karte, siehe backend/docs/card_catalogue.md.
//========================================================================================

type SimpleValue = number | string | boolean;

export type AttributeValue = SimpleValue | readonly SimpleValue[];

export interface Attribute {
  readonly name: string;
  readonly value: AttributeValue;
}
