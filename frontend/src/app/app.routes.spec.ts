// ========================================================================================
//  Beschreibung:
//
//  - Tests der Routen und der Liste der Feature-Pages.
//========================================================================================

import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { createRoutes } from './app.routes';
import { featurePages } from './core/feature-pages';

@Component({ template: 'Testseite' })
class TestPage {}

const loadComponent = () => Promise.resolve(TestPage);

describe('createRoutes', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          createRoutes([
            { id: 'start', path: '', title: 'Start', loadComponent },
            { id: 'karten', path: 'karten', title: 'Karten', loadComponent },
          ]),
        ),
      ],
    });
  });

  it('lädt eine Seite über ihre Adresse', async () => {
    const harness = await RouterTestingHarness.create('/karten');
    expect(harness.routeNativeElement?.textContent).toContain('Testseite');
    expect(TestBed.inject(Router).url).toBe('/karten');
  });

  it('führt unbekannte Adressen zur Startseite', async () => {
    await RouterTestingHarness.create('/gibt-es-nicht');
    expect(TestBed.inject(Router).url).toBe('/');
  });
});

describe('featurePages', () => {
  it('enthält jede ID und Adresse nur einmal', () => {
    expect(new Set(featurePages.map((page) => page.id)).size).toBe(featurePages.length);
    expect(new Set(featurePages.map((page) => page.path)).size).toBe(featurePages.length);
  });

  it('hat eine für alle sichtbare Startseite', () => {
    const start = featurePages.find((page) => page.path === '');
    expect(start).toBeDefined();
    expect(start?.dungeonMasterOnly).toBeFalsy();
  });
});
