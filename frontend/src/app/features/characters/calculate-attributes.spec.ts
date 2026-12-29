// ========================================================================================
//  Beschreibung:
//
//  - Tests der Attributberechnung aus angelegten Karten.
//========================================================================================

import { Attribute, AttributeValue } from './attribute';
import { calculateAttributes } from './calculate-attributes';
import { EquippedCard } from './equipped-card';

interface CardOptions {
  /** Anlegezeitpunkt als Sekunde, größer = später angelegt. */
  at?: number;
  id?: string;
  base?: boolean;
  quantity?: number;
  inBackpack?: boolean;
  sets?: EquippedCard['card']['attributes'];
  adds?: Record<string, number>;
}

describe('calculateAttributes', () => {
  it('berechnet das Beispiel Thorin in der richtigen Reihenfolge', () => {
    const dwarf = card({
      at: 1,
      base: true,
      sets: [attribute('Stärke', 5), attribute('Leben', 10), attribute('Leben max', 10)],
    });
    const sword = card({ at: 2, sets: [attribute('Stärke', 10)] });
    const wound = card({ at: 3, quantity: 3, adds: { Leben: -1 } });

    expect(calculateAttributes([dwarf, sword, wound])).toEqual([
      attribute('Stärke', 10),
      attribute('Leben', 7),
      attribute('Leben max', 10),
    ]);
  });

  it.each([
    [1, 2, 3],
    [1, 3, 2],
    [2, 1, 3],
    [2, 3, 1],
    [3, 1, 2],
    [3, 2, 1],
  ])('wirkt unabhängig von der Anlegereihenfolge (%i, %i, %i)', (baseAt, setterAt, adderAt) => {
    const cards = [
      card({ at: baseAt, base: true, sets: [attribute('Stärke', 5)] }),
      card({ at: setterAt, sets: [attribute('Stärke', 10)] }),
      card({ at: adderAt, adds: { Stärke: 3 } }),
    ];
    expect(calculateAttributes(cards)).toEqual([attribute('Stärke', 13)]);
  });

  it.each([true, false])('nimmt den Wert der zuletzt angelegten Karte (Grundkarte: %s)', (base) => {
    const older = card({ at: 1, base, sets: [attribute('Stärke', 5)] });
    const newer = card({ at: 2, base, sets: [attribute('Stärke', 8)] });
    expect(calculateAttributes([older, newer])).toEqual([attribute('Stärke', 8)]);
    expect(calculateAttributes([newer, older])).toEqual([attribute('Stärke', 8)]);
  });

  it('entscheidet bei gleichem Zeitpunkt nach der ID', () => {
    const a = card({ id: 'a', sets: [attribute('Stärke', 5)] });
    const b = card({ id: 'b', sets: [attribute('Stärke', 8)] });
    expect(calculateAttributes([a, b])).toEqual([attribute('Stärke', 8)]);
    expect(calculateAttributes([b, a])).toEqual([attribute('Stärke', 8)]);
  });

  it('rechnet Modifikatoren mal Anzahl', () => {
    const cards = [strength(0), card({ quantity: 2, adds: { Stärke: 3 } })];
    expect(calculateAttributes(cards)).toEqual([attribute('Stärke', 6)]);
  });

  it('addiert dieselbe Karte in beiden Händen', () => {
    const leftHand = card({ id: 'links', adds: { Stärke: 3 } });
    const rightHand = card({ id: 'rechts', adds: { Stärke: 3 } });
    expect(calculateAttributes([strength(0), leftHand, rightHand])).toEqual([
      attribute('Stärke', 6),
    ]);
  });

  it('ignoriert Karten im Rucksack', () => {
    const inBackpack = card({
      at: 2,
      inBackpack: true,
      sets: [attribute('Stärke', 99), attribute('Mut', 1)],
      adds: { Stärke: 3 },
    });
    expect(calculateAttributes([strength(5), inBackpack])).toEqual([attribute('Stärke', 5)]);
  });

  it('ignoriert Modifikatoren auf fehlende Attribute', () => {
    const cards = [strength(5), card({ adds: { Mut: 3 } })];
    expect(calculateAttributes(cards)).toEqual([attribute('Stärke', 5)]);
  });

  it.each<[AttributeValue]>([['Text'], ['5'], [''], [true], [false], [[1, 2]], [[]]])(
    'ignoriert Modifikatoren auf %j',
    (value) => {
      const cards = [card({ sets: [attribute('Wert', value)] }), card({ adds: { Wert: 3 } })];
      expect(calculateAttributes(cards)).toEqual([attribute('Wert', value)]);
    },
  );

  it('ignoriert Groß-/Kleinschreibung und Leerzeichen am Rand', () => {
    const cards = [
      card({ at: 1, sets: [attribute('Stärke', 5)] }),
      card({ at: 2, sets: [attribute(' stärke ', 7)] }),
      card({ at: 3, adds: { ' STÄRKE ': 1 } }),
    ];
    expect(calculateAttributes(cards).map(({ value }) => value)).toEqual([8]);
  });

  it('zeigt die Schreibweise der setzenden Karte, der Platz bleibt', () => {
    const cards = [
      card({ at: 1, base: true, sets: [attribute('Stärke', 5), attribute('Mut', 1)] }),
      card({ at: 2, sets: [attribute(' STÄRKE ', 7)] }),
      card({ at: 3, adds: { stärke: 1 } }),
    ];
    expect(calculateAttributes(cards)).toEqual([attribute('STÄRKE', 8), attribute('Mut', 1)]);
  });

  it('ersetzt Listen vollständig', () => {
    const cards = [
      card({ at: 1, sets: [attribute('Resistenzen', ['Feuer', 'Gift'])] }),
      card({ at: 2, sets: [attribute('Resistenzen', ['Eis'])] }),
    ];
    expect(calculateAttributes(cards)).toEqual([attribute('Resistenzen', ['Eis'])]);
  });

  it.each([
    [-15, -5],
    [5, 15],
  ])('begrenzt Leben nicht (%i ergibt %i)', (change, expected) => {
    const cards = [
      card({ base: true, sets: [attribute('Leben', 10), attribute('Leben max', 10)] }),
      card({ adds: { Leben: change } }),
    ];
    expect(calculateAttributes(cards)).toEqual([
      attribute('Leben', expected),
      attribute('Leben max', 10),
    ]);
  });

  it('zeigt Grundkarten zuerst, sonst nach Anlegezeitpunkt', () => {
    const cards = [
      card({ at: 4, base: true, sets: [attribute('Klasse', 'Krieger')] }),
      card({ at: 2, sets: [attribute('Glück', 1)] }),
      card({ at: 3, base: true, sets: [attribute('Volk', 'Zwerg'), attribute('Alter', 80)] }),
      card({ at: 1, sets: [attribute('Mut', 1)] }),
    ];
    expect(calculateAttributes(cards).map(({ name }) => name)).toEqual([
      'Volk',
      'Alter',
      'Klasse',
      'Mut',
      'Glück',
    ]);
  });

  it('liefert ohne Karten eine leere Liste', () => {
    expect(calculateAttributes([])).toEqual([]);
  });

  it('zählt Gold wie jedes andere Attribut', () => {
    const gold = card({ base: true, sets: [attribute('Gold', 0)] });
    const coins = card({ at: 1, quantity: 10, adds: { Gold: 10 } });
    expect(calculateAttributes([gold, coins])).toEqual([attribute('Gold', 100)]);
    expect(calculateAttributes([coins])).toEqual([]);
  });

  it.each([[null], [''], [[]]] as const)('kommt mit leeren JSON-Feldern zurecht (%j)', (empty) => {
    const entry = card({});
    const emptyCard = { ...entry.card, attributes: empty, attributes_modifiers: empty };
    expect(calculateAttributes([{ ...entry, card: emptyCard }])).toEqual([]);
  });

  it('lässt die übergebenen Karten unverändert', () => {
    const cards = [card({ at: 2, adds: { Stärke: 3 } }), strength(5)];
    const before = structuredClone(cards);
    calculateAttributes(cards);
    expect(cards).toEqual(before);
  });
});

function strength(value: number): EquippedCard {
  return card({ base: true, sets: [attribute('Stärke', value)] });
}

function attribute(name: string, value: AttributeValue): Attribute {
  return { name, value };
}

function card(options: CardOptions): EquippedCard {
  const { at = 0, id = 'karte', base = false, quantity = 1, inBackpack = false } = options;
  return {
    id,
    created: `2026-12-29 10:00:0${at}.000Z`,
    quantity,
    card: {
      sets_base_attributes: base,
      attributes: options.sets ?? [],
      attributes_modifiers: Object.entries(options.adds ?? {}).map(([name, value]) => ({
        name,
        op: 'add',
        value,
      })),
    },
    equipment_area: { cards_take_effect: !inBackpack },
  };
}
