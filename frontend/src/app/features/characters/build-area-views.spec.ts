// ========================================================================================
//  Beschreibung:
//
//  - Tests der Kartenbereiche: Reihenfolge, Platz und Belegung.
//========================================================================================

import { buildAreaViews } from './build-area-views';
import { createArea, createCard } from './character-test-data';

describe('buildAreaViews', () => {
  it('zählt jedes Exemplar als belegten Slot', () => {
    const [belt] = buildAreaViews(
      [createArea('Gürtel', { slots: 10 })],
      [createCard('Gürtel', 'Trank', 3), createCard('Gürtel', 'Seil'), createCard('Kopf', 'Helm')],
    );
    expect(belt).toMatchObject({ place: 'belt', occupancy: '4/10', freeSlots: 6 });
    expect(belt.cards.map((entry) => entry.card.name)).toEqual(['Trank', 'Seil']);
  });

  it('hat in überfüllten Bereichen keine freien Slots', () => {
    const [belt] = buildAreaViews(
      [createArea('Gürtel', { slots: 10 })],
      [createCard('Gürtel', 'Trank', 11)],
    );
    expect(belt).toMatchObject({ occupancy: '11/10', freeSlots: 0 });
  });

  it('nennt bei unbegrenzten Bereichen keine Belegung', () => {
    const [backpack] = buildAreaViews([createArea('Rucksack')], [createCard('Rucksack', 'Seil')]);
    expect(backpack).toMatchObject({ place: 'backpack', occupancy: '', freeSlots: 0 });
  });

  it('zählt den Geldbeutel nicht zu den unbekannten Bereichen', () => {
    expect(buildAreaViews([createArea('Geldbeutel')], [])[0].place).toBe('purse');
  });

  it('ordnet nach sort_order und erkennt unbekannte Namen', () => {
    const views = buildAreaViews(
      [
        createArea('Umhang', { sortOrder: 3 }),
        createArea('Kopf', { sortOrder: 2 }),
        createArea('Ringe', { sortOrder: 1 }),
      ],
      [],
    );
    expect(views.map(({ name, place }) => [name, place])).toEqual([
      ['Ringe', 'other'],
      ['Kopf', 'head'],
      ['Umhang', 'other'],
    ]);
  });
});
