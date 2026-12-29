// ========================================================================================
//  Beschreibung:
//
//  - Tests der Textausgabe von Attributwerten.
//========================================================================================

import { formatAttributeValue, formatModifier } from './format-attribute-value';

describe('formatAttributeValue', () => {
  it.each([
    [true, 'Ja'],
    [false, 'Nein'],
    [1500, '1500'],
    [0.1 + 0.2, '0,3'],
    ['Feuer', 'Feuer'],
    [['Feuer', 2, true], 'Feuer, 2, Ja'],
    [[], ''],
  ])('zeigt %j als „%s“', (value, text) => {
    expect(formatAttributeValue(value)).toBe(text);
  });
});

describe('formatModifier', () => {
  it('nennt das Vorzeichen', () => {
    expect([3, -2, 0].map(formatModifier)).toEqual(['+3', '-2', '0']);
  });
});
