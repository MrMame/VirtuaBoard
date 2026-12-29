// ========================================================================================
//  Beschreibung:
//
//  - Tests der Charakteransicht: Porträt, Endwerte, Bereiche und Detailansicht.
//========================================================================================

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Character } from '../character';
import { CharacterCard } from '../character-card';
import { createArea, createCard, createCharacter } from '../character-test-data';
import { CharacterView } from './character-view';

const areas = ['Eigenschaften', 'Kopf', 'Gürtel', 'Geldbeutel', 'Rucksack', 'Umhang'].map(
  (name, index) => createArea(name, { sortOrder: index }),
);

describe('CharacterView', () => {
  let fixture: ComponentFixture<CharacterView>;
  let element: HTMLElement;

  beforeEach(() => {
    Object.assign(HTMLDialogElement.prototype, { showModal: vi.fn(), close: vi.fn() });
  });

  it('zeigt Name, Porträt, Endwerte und jeden Bereich außer dem Geldbeutel genau einmal', async () => {
    await render({ picture: 'zwerg.png' }, [
      createCard('Eigenschaften', 'Zwerg', 1, { attributes: [{ name: 'Leben', value: 10 }] }),
    ]);
    expect(element.querySelector('h2')?.textContent).toBe('Zwerg');
    expect(element.querySelector('.portrait img')?.getAttribute('alt')).toBe('Porträt von Zwerg');
    expect(element.querySelector('app-final-values')?.textContent).toContain('Leben');
    expect(areaNames().sort()).toEqual(['Eigenschaften', 'Gürtel', 'Kopf', 'Rucksack', 'Umhang']);
    expect(element.textContent).not.toContain('Geldbeutel');
  });

  it('behält ohne Porträt die Fläche', async () => {
    await render({});
    expect(element.querySelector('.portrait')).not.toBeNull();
    expect(element.querySelector('.portrait img')).toBeNull();
  });

  it.each([
    ['properties', 'Eigenschaften'],
    ['backpack', 'Rucksack'],
    ['belt', 'Gürtel'],
  ])('blendet mit „%s“ nur „%s“ aus', async (section, name) => {
    await render({});
    const before = areaNames();
    fixture.componentRef.setInput('hiddenSections', new Set([section]));
    await fixture.whenStable();
    expect(areaNames()).toEqual(before.filter((entry) => entry !== name));
    expect(element.querySelector('.portrait')).not.toBeNull();
    expect(element.querySelector('app-final-values')).not.toBeNull();
  });

  it('blendet Porträt und Endwerte gemeinsam aus', async () => {
    await render({});
    const before = areaNames();
    fixture.componentRef.setInput('hiddenSections', new Set(['profile']));
    await fixture.whenStable();
    expect(element.querySelector('.portrait, app-final-values')).toBeNull();
    expect(areaNames()).toEqual(before);
  });

  it('zeigt einen umbenannten Körperbereich mit seinen Karten unter dem Gürtel', async () => {
    await render({}, [createCard('Kopf', 'Helm')]);
    expect(element.querySelector('[data-place="head"]')?.textContent).toContain('Helm');
    const renamed = areas.map((area) => (area.id === 'Kopf' ? { ...area, name: 'Haupt' } : area));
    fixture.componentRef.setInput('areas', renamed);
    await fixture.whenStable();
    expect(element.querySelector('[data-place="head"]')).toBeNull();
    expect(element.querySelector('.other')?.textContent).toContain('Helm');
  });

  it('aktualisiert die offene Detailansicht und schließt sie ohne die Karte', async () => {
    await render({}, [createCard('Kopf', 'Helm')]);
    element.querySelector<HTMLButtonElement>('app-card-tile button')!.click();
    await fixture.whenStable();
    expect(element.querySelector('dialog h2')?.textContent).toBe('Helm');

    // Umbenannt und in den Rucksack verschoben
    const moved = createCard('Rucksack', 'Helm', 1, { name: 'Goldhelm' });
    await setCards([moved]);
    expect(element.querySelector('dialog h2')?.textContent).toBe('Goldhelm');

    await setCards([]);
    expect(element.querySelector('dialog')).toBeNull();
    await setCards([moved]);
    expect(element.querySelector('dialog')).toBeNull();
  });

  async function render(values: Partial<Character>, cards: CharacterCard[] = []): Promise<void> {
    fixture = TestBed.createComponent(CharacterView);
    fixture.componentRef.setInput('character', createCharacter(values));
    fixture.componentRef.setInput('areas', areas);
    element = fixture.nativeElement;
    await setCards(cards);
  }

  async function setCards(cards: CharacterCard[]): Promise<void> {
    fixture.componentRef.setInput('cards', cards);
    await fixture.whenStable();
  }

  function areaNames(): (string | null)[] {
    return [...element.querySelectorAll('app-card-area')].map((area) =>
      area.getAttribute('aria-label'),
    );
  }
});
