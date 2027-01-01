// ========================================================================================
//  Beschreibung:
//
//  - Tests des Seitenaufbaus: optionale Leisten und Zustand des Seitenmenüs.
//========================================================================================

import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { Viewport } from '../../../core/viewport';
import { FeaturePageLayout } from './feature-page-layout';
import { SideMenu } from './side-menu';
import { Toolbar } from './toolbar';

@Component({
  imports: [FeaturePageLayout, SideMenu, Toolbar],
  template: `
    <app-feature-page-layout #layout>
      @if (hasSideMenu()) {
        <ng-template appSideMenu><input /></ng-template>
      }
      @if (hasToolbar()) {
        <ng-template appToolbar>Hammer</ng-template>
      }
      Inhalt
      <button class="open" (click)="layout.openSideMenu()">Öffnen</button>
    </app-feature-page-layout>
  `,
})
class TestPage {
  readonly hasSideMenu = signal(true);
  readonly hasToolbar = signal(true);
}

describe('FeaturePageLayout', () => {
  const isNarrow = signal(false);
  let fixture: ComponentFixture<TestPage>;
  let element: HTMLElement;

  beforeEach(() => {
    localStorage.clear();
    isNarrow.set(false);
  });

  it('zeigt Seitennamen und alle Bereiche', async () => {
    await renderPage('demo');
    expect(element.querySelector('h1')?.textContent).toBe('Seite demo');
    expect(element.querySelector('.toolbar')?.textContent).toContain('Hammer');
    expect(element.querySelector('main')?.textContent).toContain('Inhalt');
  });

  it('lässt Seitenmenü samt Aufklappleiste und Werkzeugleiste ohne Inhalt weg', async () => {
    await renderPage('demo');
    fixture.componentInstance.hasSideMenu.set(false);
    fixture.componentInstance.hasToolbar.set(false);
    await fixture.whenStable();
    expect(element.querySelector('.side-menu, .rail, .toolbar')).toBeNull();
    expect(element.querySelector('main')?.textContent).toContain('Inhalt');
  });

  it('merkt sich den Zustand je Seite', async () => {
    await renderPage('demo');
    expect(isMenuVisible()).toBe(true);
    await toggleMenu();
    expect(isMenuVisible()).toBe(false);

    await renderPage('karten');
    expect(isMenuVisible()).toBe(true);
    await renderPage('demo');
    expect(isMenuVisible()).toBe(false);
  });

  it('bietet den Griff für die Breite nur am ausgeklappten Menü auf breiten Bildschirmen', async () => {
    await renderPage('demo');
    expect(element.querySelector('app-resize-handle')).not.toBeNull();
    await toggleMenu();
    expect(element.querySelector('app-resize-handle')).toBeNull();

    isNarrow.set(true);
    await fixture.whenStable();
    await toggleMenu();
    expect(isMenuVisible()).toBe(true);
    expect(element.querySelector('app-resize-handle')).toBeNull();
  });

  it('übernimmt die gemerkte Breite auf jeder Seite, aber nicht schmal', async () => {
    localStorage.setItem('virtuaboard.side-menu-width', '400');
    for (const id of ['demo', 'karten']) {
      await renderPage(id);
      expect(menuStyleWidth()).toBe('400px');
    }
    isNarrow.set(true);
    await fixture.whenStable();
    expect(menuStyleWidth()).toBe('');
  });

  it('behält Eingaben im eingeklappten Menü', async () => {
    await renderPage('demo');
    element.querySelector('input')!.value = 'Notiz';
    await toggleMenu();
    await toggleMenu();
    expect(element.querySelector('input')!.value).toBe('Notiz');
  });

  it('beginnt schmal eingeklappt und lässt den gespeicherten Zustand unverändert', async () => {
    isNarrow.set(true);
    await renderPage('demo');
    expect(isMenuVisible()).toBe(false);
    await toggleMenu();
    expect(isMenuVisible()).toBe(true);
    await toggleMenu();

    isNarrow.set(false);
    await fixture.whenStable();
    expect(isMenuVisible()).toBe(true);
    expect(localStorage.length).toBe(0);
  });

  it('schließt das Menü mit Escape nur auf schmalen Bildschirmen', async () => {
    await renderPage('demo');
    await pressEscape();
    expect(isMenuVisible()).toBe(true);

    isNarrow.set(true);
    await fixture.whenStable();
    await toggleMenu();
    await pressEscape();
    expect(isMenuVisible()).toBe(false);
  });

  it('lässt die Seite das Menü öffnen und setzt den Fokus hinein', async () => {
    isNarrow.set(true);
    await renderPage('demo');
    document.body.append(element);
    element.querySelector<HTMLButtonElement>('.open')!.click();
    await fixture.whenStable();
    expect(isMenuVisible()).toBe(true);
    expect(document.activeElement).toBe(element.querySelector('.side-menu'));
  });

  async function renderPage(id: string): Promise<void> {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: Viewport, useValue: { isNarrow } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { featurePage: { id, title: `Seite ${id}` } } } },
        },
      ],
    });
    fixture = TestBed.createComponent(TestPage);
    element = fixture.nativeElement;
    await fixture.whenStable();
  }

  async function toggleMenu(): Promise<void> {
    element.querySelector<HTMLButtonElement>('.rail')!.click();
    await fixture.whenStable();
  }

  async function pressEscape(): Promise<void> {
    element
      .querySelector('input')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
  }

  function menuStyleWidth(): string {
    return element.querySelector<HTMLElement>('.side-menu')!.style.width;
  }

  function isMenuVisible(): boolean {
    return !element.querySelector<HTMLElement>('.side-menu')!.hidden;
  }
});
