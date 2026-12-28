// ========================================================================================
//  Beschreibung:
//
//  - Tests der Navigation: sichtbare Seiten, aktive Seite und Menüknopf.
//========================================================================================

import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { createRoutes } from '../../app.routes';
import { Auth } from '../../core/auth';
import { FeaturePage } from '../../core/feature-page';
import { FEATURE_PAGES } from '../../core/feature-pages';
import { AppNavigation } from './app-navigation';

@Component({ template: '' })
class TestPage {}

const loadComponent = () => Promise.resolve(TestPage);
const pages: FeaturePage[] = [
  { id: 'start', path: '', title: 'Start', loadComponent },
  { id: 'karten', path: 'karten', title: 'Karten', loadComponent },
  { id: 'leitung', path: 'leitung', title: 'Leitung', dungeonMasterOnly: true, loadComponent },
];

describe('AppNavigation', () => {
  const isDungeonMaster = signal(false);
  let fixture: ComponentFixture<AppNavigation>;
  let element: HTMLElement;

  beforeEach(async () => {
    isDungeonMaster.set(false);
    TestBed.configureTestingModule({
      providers: [
        provideRouter(createRoutes(pages)),
        { provide: FEATURE_PAGES, useValue: pages },
        { provide: Auth, useValue: { isDungeonMaster } },
      ],
    });
    fixture = TestBed.createComponent(AppNavigation);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('blendet Seiten des Dungeonmasters ohne Anmeldung aus', async () => {
    expect(linkTitles()).toEqual(['Start', 'Karten']);

    isDungeonMaster.set(true);
    await fixture.whenStable();
    expect(linkTitles()).toEqual(['Start', 'Karten', 'Leitung']);
  });

  it('kennzeichnet nur die aktive Seite und nennt ihren Namen', async () => {
    await TestBed.inject(Router).navigateByUrl('/karten');
    await fixture.whenStable();
    const current = [...element.querySelectorAll('[aria-current="page"]')];
    expect(current.map((link) => link.textContent)).toEqual(['Karten']);
    expect(element.querySelector('.current-page')?.textContent).toBe('Karten');
  });

  it('schließt das Menü nach der Auswahl und mit Escape', async () => {
    const button = element.querySelector('button')!;
    button.click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('true');

    element.querySelectorAll('a')[1].click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('false');

    button.click();
    element
      .querySelector('a')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  function linkTitles(): (string | null)[] {
    return [...element.querySelectorAll('a')].map((link) => link.textContent);
  }
});
