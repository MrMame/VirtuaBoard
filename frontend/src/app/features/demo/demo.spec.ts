// ========================================================================================
//  Beschreibung:
//
//  - Tests der Demoseite: Schalter für die Leisten und Werkzeugauswahl.
//========================================================================================

import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { Viewport } from '../../core/viewport';
import { Demo } from './demo';

describe('Demo', () => {
  let fixture: ComponentFixture<Demo>;
  let element: HTMLElement;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        { provide: Viewport, useValue: { isNarrow: signal(false) } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { featurePage: { id: 'demo', title: 'Demo' } } } },
        },
      ],
    });
    fixture = TestBed.createComponent(Demo);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('blendet Seitenmenü und Werkzeugleiste über die Schalter aus und ein', async () => {
    const [sideMenu, toolbar] = element.querySelectorAll<HTMLInputElement>('main input');
    for (const [toggle, selector] of [
      [sideMenu, '.side-menu'],
      [toolbar, '.toolbar'],
    ] as const) {
      toggle.click();
      await fixture.whenStable();
      expect(element.querySelector(selector)).toBeNull();
      toggle.click();
      await fixture.whenStable();
      expect(element.querySelector(selector)).not.toBeNull();
    }
  });

  it('hat immer genau ein aktives Werkzeug', async () => {
    element.querySelector<HTMLButtonElement>('[aria-label="Pinsel"]')!.click();
    await fixture.whenStable();
    const active = [...element.querySelectorAll('[aria-pressed="true"]')];
    expect(active.map((tool) => tool.getAttribute('aria-label'))).toEqual(['Pinsel']);
  });
});
