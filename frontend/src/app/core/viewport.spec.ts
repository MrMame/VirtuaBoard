// ========================================================================================
//  Beschreibung:
//
//  - Tests der Bildschirmbreite mit nachgebautem matchMedia.
//========================================================================================

import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Viewport } from './viewport';

describe('Viewport', () => {
  it('folgt der Bildschirmbreite', () => {
    const query = Object.assign(new EventTarget(), { matches: false });
    TestBed.configureTestingModule({
      providers: [
        {
          provide: DOCUMENT,
          useValue: { defaultView: { matchMedia: () => query }, querySelectorAll: () => [] },
        },
      ],
    });
    const viewport = TestBed.inject(Viewport);
    expect(viewport.isNarrow()).toBe(false);

    query.matches = true;
    query.dispatchEvent(new Event('change'));
    expect(viewport.isNarrow()).toBe(true);
  });
});
