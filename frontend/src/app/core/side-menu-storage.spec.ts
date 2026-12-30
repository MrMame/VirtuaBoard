// ========================================================================================
//  Beschreibung:
//
//  - Tests des gespeicherten Seitenmenü-Zustands.
//========================================================================================

import { TestBed } from '@angular/core/testing';
import { SideMenuStorage } from './side-menu-storage';

describe('SideMenuStorage', () => {
  let storage: SideMenuStorage;

  beforeEach(() => {
    localStorage.clear();
    storage = TestBed.inject(SideMenuStorage);
  });

  afterEach(() => vi.restoreAllMocks());

  it('ist beim ersten Besuch ausgeklappt', () => {
    expect(storage.isExpanded('demo')).toBe(true);
  });

  it('merkt sich den Zustand je Seite', () => {
    storage.save('demo', false);
    expect(storage.isExpanded('demo')).toBe(false);
    expect(storage.isExpanded('karten')).toBe(true);

    storage.save('karten', false);
    storage.save('demo', true);
    expect(storage.isExpanded('demo')).toBe(true);
    expect(storage.isExpanded('karten')).toBe(false);
  });

  it('merkt sich die Breite und vergisst sie beim Zurücksetzen', () => {
    expect(storage.loadWidth()).toBeUndefined();
    storage.saveWidth(320);
    expect(storage.loadWidth()).toBe(320);
    storage.saveWidth(undefined);
    expect(storage.loadWidth()).toBeUndefined();
    localStorage.setItem('virtuaboard.side-menu-width', 'breit');
    expect(storage.loadWidth()).toBeUndefined();
  });

  it('kommt mit gesperrtem Speicher zurecht', () => {
    const blocked = () => {
      throw new DOMException('gesperrt', 'SecurityError');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    expect(() => storage.save('demo', false)).not.toThrow();
    expect(storage.isExpanded('demo')).toBe(true);
    expect(() => storage.saveWidth(320)).not.toThrow();
    expect(storage.loadWidth()).toBeUndefined();
  });
});
