// ========================================================================================
//  Beschreibung:
//
//  - Tests der Erkennung geänderter Karten und Endwerte.
//========================================================================================

import { createCard } from './character-test-data';
import { attributeKey, cardKey, findChanges } from './find-changes';

const dwarf = createCard('Eigenschaften', 'Zwerg', 1, {
  attributes: [
    { name: 'Leben', value: 10 },
    { name: 'Stärke', value: 5 },
  ],
});
const wound = createCard('Eigenschaften', 'Wunde', 1, {
  attributes_modifiers: [{ name: 'Leben', op: 'add', value: -1 }],
});

describe('findChanges', () => {
  it('meldet ohne Änderung nichts', () => {
    expect(findChanges([dwarf, wound], structuredClone([dwarf, wound]))).toEqual([]);
  });

  it('meldet eine neue Karte und den geänderten Endwert', () => {
    expect(findChanges([dwarf], [dwarf, wound])).toEqual([
      cardKey(wound.id),
      attributeKey('Leben'),
    ]);
  });

  it('meldet eine andere Anzahl und geänderte Kartendaten', () => {
    const renamed = { ...dwarf, card: { ...dwarf.card, name: 'Bergzwerg' } };
    expect(findChanges([dwarf, wound], [renamed, { ...wound, quantity: 2 }])).toEqual([
      cardKey(dwarf.id),
      cardKey(wound.id),
      attributeKey('Leben'),
    ]);
  });

  it('meldet bei einer entfernten Karte nur die Endwerte', () => {
    expect(findChanges([dwarf, wound], [dwarf])).toEqual([attributeKey('Leben')]);
  });
});
