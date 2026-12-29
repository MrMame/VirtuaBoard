// ========================================================================================
//  Beschreibung:
//
//  - Sortiert Charaktere alphabetisch, Zahlen im Namen nach ihrem Wert.
//========================================================================================

import { Character } from './character';

const collator = new Intl.Collator('de', { numeric: true });

export function sortCharacters(characters: readonly Character[]): Character[] {
  return [...characters].sort(
    (a, b) => collator.compare(a.name, b.name) || collator.compare(a.id, b.id),
  );
}
