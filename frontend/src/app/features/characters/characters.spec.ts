// ========================================================================================
//  Beschreibung:
//
//  - Tests der Seite „Charaktere“: Hinweise, Auswahl und Werkzeugleiste.
//========================================================================================

import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { Viewport } from '../../core/viewport';
import { CharacterApi } from './character-api';
import { createArea, createCharacter } from './character-test-data';
import { Characters } from './characters';

describe('Characters', () => {
  const isNarrow = signal(false);
  const api = {
    loadCharacters: vi.fn(),
    loadAreas: vi.fn(),
    loadCards: vi.fn(),
    subscribe: vi.fn(),
  };
  let fixture: ComponentFixture<Characters>;
  let element: HTMLElement;

  beforeEach(() => {
    localStorage.clear();
    isNarrow.set(false);
    api.loadCharacters.mockResolvedValue([createCharacter()]);
    api.loadAreas.mockResolvedValue([createArea('Gürtel'), createArea('Rucksack')]);
    api.loadCards.mockResolvedValue([]);
    api.subscribe.mockResolvedValue(() => undefined);
  });

  it('bittet ohne Auswahl um einen Charakter und zeigt ihn nach dem Klick', async () => {
    await render();
    expect(element.querySelector('.hint')?.textContent).toContain('Wähle einen Charakter');
    expect(element.querySelector('.hint button')).toBeNull();
    await selectCharacter();
    expect(element.querySelector('app-character-view h2')?.textContent).toBe('Zwerg');
  });

  it('bittet um eine Auswahl, wenn der gemerkte Charakter nicht mehr lesbar ist', async () => {
    localStorage.setItem('virtuaboard.characters.selected', 'verborgen');
    await render();
    expect(element.querySelector('.hint')?.textContent).toContain('Wähle einen Charakter');
  });

  it('öffnet schmal das Seitenmenü per Knopf und schließt es nach der Auswahl', async () => {
    isNarrow.set(true);
    await render();
    const menu = element.querySelector<HTMLElement>('.side-menu')!;
    expect(menu.hidden).toBe(true);
    element.querySelector<HTMLButtonElement>('.hint button')!.click();
    await fixture.whenStable();
    expect(menu.hidden).toBe(false);
    await selectCharacter();
    expect(menu.hidden).toBe(true);
  });

  it('bietet vier Knöpfe und blendet anfangs nur die Eigenschaften aus', async () => {
    await render();
    const tools = [...element.querySelectorAll('.toolbar button')];
    expect(
      tools.map((tool) => [tool.getAttribute('aria-label'), tool.getAttribute('aria-pressed')]),
    ).toEqual([
      ['Porträt und Werte', 'true'],
      ['Eigenschaften', 'false'],
      ['Rucksack', 'true'],
      ['Gürtel', 'true'],
    ]);
  });

  it('schaltet Bereiche um und merkt sich das', async () => {
    await render();
    await selectCharacter();
    await toggle('Gürtel');
    expect(shownAreas()).toEqual(['Rucksack']);
    expect(findTool('Gürtel').getAttribute('aria-pressed')).toBe('false');
    expect(findTool('Rucksack').getAttribute('aria-pressed')).toBe('true');

    await render();
    expect(shownAreas()).toEqual(['Rucksack']);
    await toggle('Gürtel');
    expect(shownAreas()).toEqual(['Rucksack', 'Gürtel']);
  });

  it('meldet eine fehlende Verbindung', async () => {
    api.loadCharacters.mockRejectedValue(new Error('nicht erreichbar'));
    await render();
    expect(element.querySelector('[role="status"]')?.textContent).toContain('Keine Verbindung');
  });

  async function render(): Promise<void> {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: CharacterApi, useValue: api },
        { provide: Viewport, useValue: { isNarrow } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { featurePage: { id: 'characters', title: 'C' } } } },
        },
      ],
    });
    fixture = TestBed.createComponent(Characters);
    element = fixture.nativeElement;
    await settle();
  }

  async function selectCharacter(): Promise<void> {
    element.querySelector<HTMLButtonElement>('app-character-list button')!.click();
    await settle();
  }

  async function toggle(label: string): Promise<void> {
    findTool(label).click();
    await fixture.whenStable();
  }

  // Die Antworten der nachgebauten API kommen erst nach einigen Mikrotasks an.
  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }

  function findTool(label: string): HTMLButtonElement {
    return element.querySelector(`.toolbar button[aria-label="${label}"]`)!;
  }

  function shownAreas(): (string | null)[] {
    return [...element.querySelectorAll('app-card-area')].map((area) =>
      area.getAttribute('aria-label'),
    );
  }
});
