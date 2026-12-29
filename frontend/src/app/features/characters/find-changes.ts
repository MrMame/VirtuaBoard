// ========================================================================================
//  Beschreibung:
//
//  - Findet neue und geänderte Karten und Endwerte, damit die Ansicht sie hervorheben kann.
//========================================================================================

import { calculateAttributes } from './calculate-attributes';
import { CharacterCard } from './character-card';

/** Liefert die Schlüssel aus cardKey und attributeKey. */
export function findChanges(
  previous: readonly CharacterCard[],
  next: readonly CharacterCard[],
): string[] {
  const known = describe(previous);
  return [...describe(next)]
    .filter(([key, content]) => known.get(key) !== content)
    .map(([key]) => key);
}

export function cardKey(id: string): string {
  return `card:${id}`;
}

export function attributeKey(name: string): string {
  return `attribute:${name.toLowerCase()}`;
}

function describe(cards: readonly CharacterCard[]): Map<string, string> {
  return new Map([
    ...cards.map(
      ({ id, card, quantity }) => [cardKey(id), JSON.stringify([card, quantity])] as const,
    ),
    ...calculateAttributes(cards).map(
      ({ name, value }) => [attributeKey(name), JSON.stringify(value)] as const,
    ),
  ]);
}
