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

  it('beginnt ohne Charakter und nur mit ausgeblendeten Eigenschaften', () => {
    expect(storage.loadCharacterId()).toBeNull();
    expect(storage.loadHiddenSections()).toEqual(new Set(['properties']));
  });

  it('verwirft die vor FR-011 gemerkten Bereiche, aber nicht den Charakter', () => {
    localStorage.setItem('virtuaboard.characters.selected', 'zwerg');
    localStorage.setItem('virtuaboard.characters.hidden-sections', 'belt,backpack');
    expect(storage.loadCharacterId()).toBe('zwerg');
    expect(storage.loadHiddenSections()).toEqual(new Set(['properties']));
  });

  it('merkt sich Charakter und ausgeblendete Bereiche', () => {
    storage.saveCharacterId('zwerg');
    storage.saveHiddenSections(new Set(['belt', 'profile']));
    expect(storage.loadCharacterId()).toBe('zwerg');
    expect(storage.loadHiddenSections()).toEqual(new Set(['profile', 'belt']));

    storage.saveHiddenSections(new Set());
    expect(storage.loadHiddenSections().size).toBe(0);
  });

  it('merkt sich die Breite der Profilspalte und vergisst sie beim Zurücksetzen', () => {
    expect(storage.loadProfileWidth()).toBeUndefined();
    storage.saveProfileWidth(320);
    expect(storage.loadProfileWidth()).toBe(320);
    storage.saveProfileWidth(undefined);
    expect(storage.loadProfileWidth()).toBeUndefined();
    localStorage.setItem('virtuaboard.characters.profile-width', 'breit');
    expect(storage.loadProfileWidth()).toBeUndefined();
  });

  it('ignoriert unbekannte Bereiche', () => {
    localStorage.setItem('virtuaboard.characters.hidden-sections-v2', 'belt,karte');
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
    expect(storage.loadHiddenSections().has('properties')).toBe(true);
  });
});
