// ========================================================================================
//  Beschreibung:
//
//  - Tests der Abfragen und Live-Abonnements mit nachgebautem PocketBase-Client.
//========================================================================================

import { TestBed } from '@angular/core/testing';
import { PocketBaseClient } from '../../core/pocketbase-client';
import { CharacterApi } from './character-api';

describe('CharacterApi', () => {
  const getFullList = vi.fn();
  const collection = vi.fn(() => ({ getFullList }));
  const realtime = {
    onDisconnect: undefined as (() => void) | undefined,
    subscribe: vi.fn(),
    unsubscribeByTopicAndListener: vi.fn(),
  };
  const handlers = { changed: vi.fn(), connected: vi.fn(), disconnected: vi.fn() };
  let api: CharacterApi;

  beforeEach(() => {
    vi.clearAllMocks();
    realtime.onDisconnect = undefined;
    realtime.subscribe.mockResolvedValue(undefined);
    realtime.unsubscribeByTopicAndListener.mockResolvedValue(undefined);
    const client = {
      collection,
      filter: (text: string, values: object) => `${text} ${JSON.stringify(values)}`,
      files: {
        getURL: (record: { id: string }, file: string) => `http://pb/${record.id}/${file}`,
      },
      realtime,
    };
    TestBed.configureTestingModule({
      providers: [{ provide: PocketBaseClient, useValue: { client } }],
    });
    api = TestBed.inject(CharacterApi);
  });

  it('lädt Charaktere ohne Vorlagen mit der Adresse des Porträts', async () => {
    getFullList.mockResolvedValue([
      {
        id: 'zwerg',
        name: 'Zwerg',
        description: 'mürrisch',
        expand: { picture: { id: 'bild', picture: 'zwerg.png' } },
      },
      { id: 'elfe', name: 'Elfe', description: '' },
    ]);
    expect(await api.loadCharacters()).toEqual([
      {
        id: 'zwerg',
        name: 'Zwerg',
        description: 'mürrisch',
        picture: 'http://pb/bild/zwerg.png',
      },
      { id: 'elfe', name: 'Elfe', description: '', picture: '' },
    ]);
    expect(getFullList.mock.lastCall![0].filter).toBe('is_template = false');
  });

  it('lädt Bereiche', async () => {
    getFullList.mockResolvedValue([{ id: 'kopf', name: 'Kopf', slots: 1, sort_order: 2 }]);
    expect(await api.loadAreas()).toEqual([{ id: 'kopf', name: 'Kopf', slots: 1, sortOrder: 2 }]);
  });

  it('lädt Karten mit Kartentyp, Bildern und Bereich in Anlegereihenfolge', async () => {
    getFullList.mockResolvedValue([
      {
        id: 'zuordnung',
        created: '2026-12-29 10:00:00.000Z',
        quantity: 2,
        expand: {
          equipment_area: { id: 'kopf', cards_take_effect: true },
          card: {
            id: 'helm',
            name: 'Helm',
            description: 'glänzt',
            sets_base_attributes: false,
            attributes: null,
            attributes_modifiers: [],
            expand: {
              card_type: { id: 'item', name: 'Item' },
              small_picture: { id: 'klein', picture: 'k.png' },
              card_back_picture: { id: 'hinten', picture: 'h.png' },
            },
          },
        },
      },
      { id: 'gerade gelöscht', quantity: 1 },
    ]);
    expect(await api.loadCards('zwerg')).toEqual([
      {
        id: 'zuordnung',
        created: '2026-12-29 10:00:00.000Z',
        quantity: 2,
        card: {
          id: 'helm',
          name: 'Helm',
          description: 'glänzt',
          typeName: 'Item',
          smallPicture: 'http://pb/klein/k.png',
          frontPicture: '',
          backPicture: 'http://pb/hinten/h.png',
          sets_base_attributes: false,
          attributes: null,
          attributes_modifiers: [],
        },
        equipment_area: { id: 'kopf', cards_take_effect: true },
      },
    ]);
    const options = getFullList.mock.lastCall![0];
    expect(options.sort).toBe('created,id');
    expect(options.filter).toContain('"characterId":"zwerg"');
  });

  it('abonniert alle Daten der Seite und meldet sie wieder ab', async () => {
    const unsubscribe = await api.subscribe(handlers);
    const subscribed = realtime.subscribe.mock.calls;
    expect(subscribed.map(([topic]) => topic)).toEqual([
      'card_catalogue/*',
      'card_equipment_areas/*',
      'card_pictures/*',
      'card_types/*',
      'character_cards/*',
      'character_catalogue/*',
      'character_pictures/*',
      'PB_CONNECT',
    ]);
    expect(realtime.onDisconnect).toBe(handlers.disconnected);

    unsubscribe();
    expect(realtime.unsubscribeByTopicAndListener.mock.calls).toEqual(subscribed);
    expect(realtime.onDisconnect).toBeUndefined();
  });

  it('räumt auf, wenn PocketBase nicht erreichbar ist', async () => {
    realtime.subscribe.mockRejectedValue(new Error('nicht erreichbar'));
    await expect(api.subscribe(handlers)).rejects.toThrow('nicht erreichbar');
    expect(realtime.unsubscribeByTopicAndListener).toHaveBeenCalledTimes(8);
  });
});
