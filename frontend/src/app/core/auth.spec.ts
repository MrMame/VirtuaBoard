// ========================================================================================
//  Beschreibung:
//
//  - Test des Anmeldestatus.
//========================================================================================

import { TestBed } from '@angular/core/testing';
import { Auth } from './auth';

describe('Auth', () => {
  it('gilt ohne Anmeldung nicht als Dungeonmaster', () => {
    expect(TestBed.inject(Auth).isDungeonMaster()).toBe(false);
  });
});
