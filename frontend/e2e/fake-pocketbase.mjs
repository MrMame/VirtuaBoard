// ========================================================================================
//  Beschreibung:
//
//  - Stellt den Browser-Tests ein nachgebautes PocketBase bereit: Daten aus dem Speicher und
//    Live-Ereignisse auf Abruf. Ein echtes PocketBase auf Port 8090 wird nie angesprochen.
//========================================================================================

import { test as base } from '@playwright/test';

const PICTURE =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 4"><path fill="gray" d="M0 0h3v4H0z"/></svg>';
const CORS = {
  'access-control-allow-headers': '*',
  'access-control-allow-origin': '*',
};
const CARD_PICTURES = ['small_picture', 'card_front_picture', 'card_back_picture'];

export { expect } from '@playwright/test';

// Jede Seite bekommt ihr eigenes PocketBase, auch wenn der Test es nicht anspricht.
export const test = base.extend({
  pocketbase: [
    async ({ page }, use) => {
      const pocketbase = new FakePocketBase(page);
      await pocketbase.install();
      await use(pocketbase);
    },
    { auto: true },
  ],
});

class FakePocketBase {
  isOnline = true;
  characters = [
    { id: 'goblin10', name: 'Goblin 10', description: '', picture: '' },
    { id: 'zwerg', name: 'Zwerg', description: 'Ein mürrischer Zwerg.', picture: 'portrait' },
    { id: 'goblin2', name: 'Goblin 2', description: '', picture: '' },
  ];
  areas = [
    ['Eigenschaften', 0],
    ['Kopf', 1],
    ['Rechte Hand', 1],
    ['Linke Hand', 1],
    ['Kleidung', 1],
    ['Schuhe', 1],
    ['Gürtel', 10],
    ['Geldbeutel', 0],
    ['Rucksack', 0],
  ].map(([name, slots], index) => ({
    id: name,
    name,
    slots,
    cards_take_effect: name !== 'Rucksack',
    sort_order: index + 1,
  }));
  cards = [
    createCard('Bergzwerg', {
      sets_base_attributes: true,
      attributes: [
        { name: 'Leben', value: 10 },
        { name: 'Stärke', value: 5 },
        { name: 'Dunkelsicht', value: true },
      ],
    }),
    createCard('Helm', {
      card_type: 'Item',
      description: 'Schützt den Kopf.',
      card_front_picture: 'vorne',
      card_back_picture: 'hinten',
      attributes_modifiers: [{ name: 'Stärke', op: 'add', value: 1 }],
    }),
    createCard('Trank', { small_picture: 'trank' }),
    createCard('Seil'),
    createCard('Wunde', {
      small_picture: 'wunde',
      attributes_modifiers: [{ name: 'Leben', op: 'add', value: -1 }],
    }),
  ];
  assignments = [];

  constructor(page) {
    this.page = page;
    this.attach('Bergzwerg', 'Eigenschaften');
    this.attach('Helm', 'Kopf');
    this.attach('Trank', 'Gürtel', 3);
    this.attach('Seil', 'Gürtel');
  }

  attach(card, area, quantity = 1) {
    const id = `${area}-${card}`;
    const existing = this.assignments.find((entry) => entry.id === id);
    if (existing) {
      existing.quantity += quantity;
      return;
    }
    const created = `2026-12-29 10:00:00.${String(this.assignments.length).padStart(3, '0')}Z`;
    this.assignments.push({
      id,
      character: 'zwerg',
      card,
      equipment_area: area,
      quantity,
      created,
    });
  }

  async install() {
    await this.page.addInitScript(replaceEventSource);
    await this.page.route(/^http:\/\/[^/]+:8090\//, (route) => this.answer(route));
  }

  // Meldet eine Änderung wie PocketBase an die Abonnenten der Collection.
  async notify(collection, action = 'update') {
    await this.page.evaluate(
      ([topic, data]) => window.liveStream.dispatchEvent(new MessageEvent(topic, { data })),
      [`${collection}/*`, JSON.stringify({ action })],
    );
  }

  async goOffline() {
    this.isOnline = false;
    await this.page.evaluate(() => window.liveStream.onerror());
  }

  answer(route) {
    if (!this.isOnline) return route.abort();
    const request = route.request();
    const { pathname, searchParams } = new URL(request.url());
    if (request.method() !== 'GET') return route.fulfill({ status: 204, headers: CORS });
    if (pathname === '/api/realtime') return route.fulfill({ body: '', headers: CORS });
    if (pathname.startsWith('/api/files/')) {
      return route.fulfill({ body: PICTURE, contentType: 'image/svg+xml', headers: CORS });
    }
    const items = this.findRecords(pathname.split('/')[3], searchParams.get('filter') ?? '');
    const result = { page: 1, perPage: 1000, totalItems: items.length, totalPages: 1, items };
    return route.fulfill({ json: result, headers: CORS });
  }

  findRecords(collection, filter) {
    switch (collection) {
      case 'character_catalogue':
        return this.characters.map((entry) => ({
          ...entry,
          expand: expandPictures(entry, ['picture']),
        }));
      case 'card_equipment_areas':
        return this.areas;
      case 'character_cards':
        return this.assignments
          .filter((entry) => filter.includes(`"${entry.character}"`))
          .map((entry) => this.expandAssignment(entry));
      default:
        throw new Error(`Unerwartete Abfrage: ${collection}`);
    }
  }

  expandAssignment(assignment) {
    const card = this.cards.find((entry) => entry.id === assignment.card);
    const expand = expandPictures(card, CARD_PICTURES);
    if (card.card_type) expand.card_type = { id: card.card_type, name: card.card_type };
    return {
      ...assignment,
      expand: {
        equipment_area: this.areas.find((entry) => entry.id === assignment.equipment_area),
        card: { ...card, expand },
      },
    };
  }
}

function createCard(name, values = {}) {
  return {
    id: name,
    name,
    description: '',
    sets_base_attributes: false,
    attributes: null,
    attributes_modifiers: null,
    ...values,
  };
}

function expandPictures(record, fields) {
  return Object.fromEntries(
    fields
      .filter((field) => record[field])
      .map((field) => [
        field,
        { id: record[field], collectionId: 'pictures', picture: `${record[field]}.svg` },
      ]),
  );
}

// Läuft im Browser: Playwright kann offene Ereignisströme nicht nachbilden.
function replaceEventSource() {
  window.EventSource = class extends EventTarget {
    constructor(url) {
      super();
      window.liveStream = this;
      fetch(url).then(
        () =>
          this.dispatchEvent(new MessageEvent('PB_CONNECT', { data: '{}', lastEventId: 'test' })),
        () => this.onerror?.(),
      );
    }

    close() {}
  };
}
