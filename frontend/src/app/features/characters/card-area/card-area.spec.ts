// ========================================================================================
//  Beschreibung:
//
//  - Tests des Kartenbereichs.
//========================================================================================

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { buildAreaViews } from '../build-area-views';
import { CharacterCard } from '../character-card';
import { createArea, createCard } from '../character-test-data';
import { cardKey } from '../find-changes';
import { CardArea } from './card-area';

describe('CardArea', () => {
  let fixture: ComponentFixture<CardArea>;
  let element: HTMLElement;

  it('zeigt Karten, Belegung und freie Slots', async () => {
    const potion = createCard('Gürtel', 'Trank', 3);
    await render('Gürtel', 10, [potion, createCard('Gürtel', 'Seil')]);
    expect(element.getAttribute('aria-label')).toBe('Gürtel');
    expect(element.querySelector('.occupancy')?.textContent).toBe('4/10');
    expect(element.querySelectorAll('app-card-tile')).toHaveLength(2);
    expect(element.querySelectorAll('.empty-slot')).toHaveLength(6);

    fixture.componentRef.setInput('highlighted', new Set([cardKey(potion.id)]));
    await fixture.whenStable();
    expect(element.querySelectorAll('.highlighted')).toHaveLength(1);
  });

  it('meldet die angeklickte Karte', async () => {
    await render('Gürtel', 10, [createCard('Gürtel', 'Trank')]);
    const opened = vi.fn();
    fixture.componentInstance.opened.subscribe(opened);
    element.querySelector('button')!.click();
    expect(opened).toHaveBeenCalledWith('Trank');
  });

  it('nennt leere unbegrenzte Bereiche ohne Belegung', async () => {
    await render('Rucksack', 0, []);
    expect(element.textContent).toContain('Keine Karten');
    expect(element.querySelector('.occupancy, .empty-slot')).toBeNull();
  });

  it.each([
    ['Kopf', 'head', false],
    ['Linke Hand', 'hand', true],
    ['Rechte Hand', 'hand', false],
    ['Kleidung', 'armor', false],
    ['Schuhe', 'feet', false],
  ])('zeigt auf dem freien Slot von „%s“ das Symbol „%s“', async (name, image, mirrored) => {
    await render(name, 1, []);
    const icon = element.querySelector('.empty-slot app-icon')!;
    const mask = icon.querySelector<HTMLElement>('.image')!.style.getPropertyValue('mask-image');
    expect(mask).toContain(`images/${image}.svg`);
    expect(icon.classList.contains('mirrored')).toBe(mirrored);

    await render(name, 1, [createCard(name, 'Karte')]);
    expect(element.querySelector('app-icon')).toBeNull();
  });

  it('lässt freie Slots außerhalb des Körpers ohne Symbol', async () => {
    await render('Gürtel', 2, []);
    expect(element.querySelectorAll('.empty-slot')).toHaveLength(2);
    expect(element.querySelector('app-icon')).toBeNull();
  });

  async function render(name: string, slots: number, cards: CharacterCard[]): Promise<void> {
    fixture = TestBed.createComponent(CardArea);
    fixture.componentRef.setInput('view', buildAreaViews([createArea(name, { slots })], cards)[0]);
    element = fixture.nativeElement;
    await fixture.whenStable();
  }
});
