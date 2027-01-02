// ========================================================================================
//  Beschreibung:
//
//  - Tests von Laden, Live-Aktualisierung, Hervorhebung und Wiederverbindung.
//========================================================================================

import { TestBed } from '@angular/core/testing';
import { Character } from './character';
import { CharacterApi } from './character-api';
import { CharacterCard } from './character-card';
import { CharacterData } from './character-data';
import { createCard, createCharacter } from './character-test-data';
import { cardKey } from './find-changes';
import { LiveHandlers } from './live-handlers';

describe('CharacterData', () => {
  const zwerg = createCharacter();
  const elfe = createCharacter({ id: 'elfe', name: 'Elfe' });
  const helmet = createCard('Kopf', 'Helm');
  const potion = createCard('Gürtel', 'Trank');
  const unsubscribe = vi.fn();
  const api = {
    loadCharacters: vi.fn<() => Promise<Character[]>>(),
    loadAreas: vi.fn(),
    loadCards: vi.fn<(id: string) => Promise<CharacterCard[]>>(),
    subscribe: vi.fn<(handlers: LiveHandlers) => Promise<() => void>>(),
  };
  let live: LiveHandlers;
  let data: CharacterData;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetAllMocks();
    localStorage.clear();
    api.loadCharacters.mockResolvedValue([zwerg, elfe]);
    api.loadAreas.mockResolvedValue([]);
    api.loadCards.mockResolvedValue([helmet]);
    api.subscribe.mockImplementation(async (handlers) => {
      live = handlers;
      return unsubscribe;
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('lädt die sortierte Liste und ohne Auswahl keine Karten', async () => {
    await start();
    expect(data.characters()).toEqual([elfe, zwerg]);
    expect(data.selected()).toBeUndefined();
    expect(api.loadCards).not.toHaveBeenCalled();
  });

  it('lädt den ausgewählten Charakter und merkt ihn sich', async () => {
    await start();
    data.select('zwerg');
    expect(data.selected()).toEqual(zwerg);
    expect(data.cards()).toBeNull();
    await settle();
    expect(data.cards()).toEqual([helmet]);

    await start();
    expect(data.selected()).toEqual(zwerg);
    expect(data.cards()).toEqual([helmet]);
  });

  it('lädt mehrere Ereignisse gebündelt nach', async () => {
    await startWithZwerg();
    api.loadCards.mockClear().mockResolvedValue([helmet, potion]);
    live.changed();
    live.changed();
    await settle(50);
    expect(api.loadCards).toHaveBeenCalledTimes(1);
    expect(data.cards()).toEqual([helmet, potion]);
  });

  it('hebt Änderungen zwei Sekunden hervor', async () => {
    await startWithZwerg();
    expect(data.highlighted().size).toBe(0);
    await change([helmet, potion]);
    expect(data.highlighted()).toEqual(new Set([cardKey(potion.id)]));

    await settle(1500);
    await change([helmet, { ...potion, quantity: 2 }]);
    await settle(1500);
    expect(data.highlighted()).toEqual(new Set([cardKey(potion.id)]));
    await settle(500);
    expect(data.highlighted().size).toBe(0);
  });

  it('hebt beim Wechsel des Charakters nichts hervor', async () => {
    await startWithZwerg();
    api.loadCards.mockResolvedValue([potion]);
    data.select('elfe');
    await settle();
    expect(data.cards()).toEqual([potion]);
    expect(data.highlighted().size).toBe(0);
  });

  it('verwirft überholte Antworten', async () => {
    await startWithZwerg();
    const slow = createPending<CharacterCard[]>();
    api.loadCards.mockReturnValueOnce(slow.promise);
    live.changed();
    await settle(50);
    await change([potion]);
    slow.resolve([helmet]);
    await settle();
    expect(data.cards()).toEqual([potion]);
  });

  it('verwirft Karten eines nicht mehr ausgewählten Charakters', async () => {
    await start();
    const slow = createPending<CharacterCard[]>();
    api.loadCards.mockReturnValueOnce(slow.promise).mockResolvedValue([potion]);
    data.select('zwerg');
    data.select('elfe');
    await settle();
    slow.resolve([helmet]);
    await settle();
    expect(data.cards()).toEqual([potion]);
  });

  it('verliert die Auswahl, wenn der Charakter gelöscht wird', async () => {
    await startWithZwerg();
    api.loadCharacters.mockResolvedValue([elfe]);
    await change([]);
    expect(data.selected()).toBeUndefined();
    expect(data.characters()).toEqual([elfe]);
  });

  it('zeigt einen wieder freigegebenen Charakter ohne Hervorhebung', async () => {
    await startWithZwerg();
    api.loadCharacters.mockResolvedValue([elfe]);
    await change([]);
    api.loadCharacters.mockResolvedValue([elfe, zwerg]);
    await change([helmet, potion]);
    expect(data.selected()).toEqual(zwerg);
    expect(data.cards()).toEqual([helmet, potion]);
    expect(data.highlighted().size).toBe(0);
  });

  it('behält bei einem Abbruch die Werte und lädt nach dem Verbinden neu', async () => {
    await startWithZwerg();
    live.disconnected();
    await settle(1000);
    expect(data.connectionLost()).toBe(true);
    expect(data.cards()).toEqual([helmet]);

    api.loadCards.mockResolvedValue([potion]);
    live.connected();
    await settle();
    expect(data.connectionLost()).toBe(false);
    expect(data.cards()).toEqual([potion]);
  });

  it('zeigt bei kurzen Unterbrechungen keinen Hinweis', async () => {
    await start();
    live.disconnected();
    await settle(500);
    live.connected();
    await settle(1000);
    expect(data.connectionLost()).toBe(false);
  });

  it('versucht es weiter, wenn PocketBase beim Öffnen fehlt', async () => {
    api.subscribe.mockRejectedValueOnce(new Error('nicht erreichbar'));
    api.loadCharacters.mockRejectedValueOnce(new Error('nicht erreichbar'));
    await start();
    expect(data.connectionLost()).toBe(true);
    expect(data.characters()).toBeNull();

    await settle(3000);
    expect(data.connectionLost()).toBe(false);
    expect(data.characters()).toEqual([elfe, zwerg]);
    expect(api.subscribe).toHaveBeenCalledTimes(2);
  });

  it('lädt neu, wenn das Gerät aufwacht', async () => {
    await startWithZwerg();
    api.loadCards.mockResolvedValue([potion]);
    document.dispatchEvent(new Event('visibilitychange'));
    await settle();
    expect(data.cards()).toEqual([potion]);
  });

  it('beendet das Abonnement beim Verlassen der Seite', async () => {
    await start();
    TestBed.resetTestingModule();
    expect(unsubscribe).toHaveBeenCalledTimes(1);

    // Verlassen, bevor die Verbindung steht
    const pending = createPending<() => void>();
    api.subscribe.mockReturnValue(pending.promise);
    await start();
    TestBed.resetTestingModule();
    pending.resolve(unsubscribe);
    await settle();
    expect(unsubscribe).toHaveBeenCalledTimes(2);
  });

  async function start(): Promise<void> {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [CharacterData, { provide: CharacterApi, useValue: api }],
    });
    data = TestBed.inject(CharacterData);
    await settle();
  }

  async function startWithZwerg(): Promise<void> {
    await start();
    data.select('zwerg');
    await settle();
  }

  async function change(cards: CharacterCard[]): Promise<void> {
    api.loadCards.mockResolvedValue(cards);
    live.changed();
    await settle(50);
  }

  async function settle(milliseconds = 0): Promise<void> {
    await vi.advanceTimersByTimeAsync(milliseconds);
  }
});

function createPending<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => (resolve = done));
  return { promise, resolve };
}
