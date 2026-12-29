// ========================================================================================
//  Beschreibung:
//
//  - Tests des gemerkten Zustands der Seite „Charaktere“.
//========================================================================================

import { TestBed } from '@angular/core/testing';
import { CharacterPageStorage } from './character-page-storage';

describe('CharacterPageStorage', () => {
  let storage: CharacterPageStorage;

  beforeEach(() => {
    localStorage.clear();
    storage = TestBed.inject(CharacterPageStorage);
  });

  afterEach(() => vi.restoreAllMocks());

  it('beginnt ohne Charakter und mit allen Bereichen', () => {
    expect(storage.loadCharacterId()).toBeNull();
    expect(storage.loadHiddenSections().size).toBe(0);
  });

  it('merkt sich Charakter und ausgeblendete Bereiche', () => {
    storage.saveCharacterId('zwerg');
    storage.saveHiddenSections(new Set(['belt', 'values']));
    expect(storage.loadCharacterId()).toBe('zwerg');
    expect(storage.loadHiddenSections()).toEqual(new Set(['values', 'belt']));

    storage.saveHiddenSections(new Set());
    expect(storage.loadHiddenSections().size).toBe(0);
  });

  it('ignoriert unbekannte Bereiche', () => {
    localStorage.setItem('virtuaboard.characters.hidden-sections', 'belt,karte');
    expect(storage.loadHiddenSections()).toEqual(new Set(['belt']));
  });

  it('kommt mit gesperrtem Speicher zurecht', () => {
    const blocked = () => {
      throw new DOMException('gesperrt', 'SecurityError');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    expect(() => storage.saveCharacterId('zwerg')).not.toThrow();
    expect(storage.loadCharacterId()).toBeNull();
    expect(storage.loadHiddenSections().size).toBe(0);
  });
});
