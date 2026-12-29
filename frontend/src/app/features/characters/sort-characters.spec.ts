// ========================================================================================
//  Beschreibung:
//
//  - Tests der Sortierung der Charakterliste.
//========================================================================================

import { createCharacter } from './character-test-data';
import { sortCharacters } from './sort-characters';

describe('sortCharacters', () => {
  it('sortiert alphabetisch und Zahlen nach ihrem Wert', () => {
    const names = ['Zwerg', 'Goblin 10', 'Ölgötze', 'Goblin 2', 'elfe', 'Goblin'];
    const sorted = sortCharacters(names.map((name) => createCharacter({ id: name, name })));
    expect(sorted.map((character) => character.name)).toEqual([
      'elfe',
      'Goblin',
      'Goblin 2',
      'Goblin 10',
      'Ölgötze',
      'Zwerg',
    ]);
  });

  it('ordnet gleiche Namen immer gleich', () => {
    const a = createCharacter({ id: 'a' });
    const b = createCharacter({ id: 'b' });
    expect(sortCharacters([b, a])).toEqual([a, b]);
  });
});
