// ========================================================================================
//  Beschreibung:
//
//  - Test der Wurzelkomponente.
//========================================================================================

import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it('wird erstellt', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });
});
