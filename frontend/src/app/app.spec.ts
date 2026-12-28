// ========================================================================================
//  Beschreibung:
//
//  - Test der Wurzelkomponente.
//========================================================================================

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  it('zeigt die Navigation', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('VirtuaBoard');
  });
});
