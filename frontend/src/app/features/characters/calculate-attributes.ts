// ========================================================================================
//  Beschreibung:
//
//  - Berechnet die Endwerte der Attribute eines Charakters aus seinen angelegten Karten.
//    Regeln: docs/feature-requests/done/FR-003-attribute-calculation.md
//========================================================================================

import { Attribute } from './attribute';
import { EquippedCard } from './equipped-card';

/** Liefert die Attribute in der Reihenfolge der Anzeige. */
export function calculateAttributes(cards: readonly EquippedCard[]): Attribute[] {
  const effective = cards
    .filter((entry) => entry.equipment_area.cards_take_effect)
    .sort(compareByCreated);
  const baseCards = effective.filter((entry) => entry.card.sets_base_attributes);
  const otherCards = effective.filter((entry) => !entry.card.sets_base_attributes);

  // Beim Überschreiben behält ein Eintrag seinen Platz in der Map. So entsteht die Anzeigereihenfolge.
  const attributes = new Map<string, Attribute>();
  [...baseCards, ...otherCards].forEach((entry) => setAttributes(attributes, entry));
  effective.forEach((entry) => applyModifiers(attributes, entry));
  return [...attributes.values()];
}

function setAttributes(attributes: Map<string, Attribute>, { card }: EquippedCard): void {
  for (const { name, value } of card.attributes || []) {
    attributes.set(toKey(name), { name: name.trim(), value });
  }
}

function applyModifiers(
  attributes: Map<string, Attribute>,
  { card, quantity }: EquippedCard,
): void {
  for (const modifier of card.attributes_modifiers || []) {
    const key = toKey(modifier.name);
    const attribute = attributes.get(key);
    if (typeof attribute?.value !== 'number') continue;
    attributes.set(key, {
      name: attribute.name,
      value: attribute.value + modifier.value * quantity,
    });
  }
}

function toKey(name: string): string {
  return name.trim().toLowerCase();
}

// Bei gleichem Zeitpunkt entscheidet die ID, damit das Ergebnis eindeutig ist.
function compareByCreated(a: EquippedCard, b: EquippedCard): number {
  return compareText(a.created, b.created) || compareText(a.id, b.id);
}

function compareText(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}
