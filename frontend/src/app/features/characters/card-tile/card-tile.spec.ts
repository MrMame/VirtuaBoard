// ========================================================================================
//  Beschreibung:
//
//  - Tests der kleinen Karte.
//========================================================================================

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CharacterCard } from '../character-card';
import { createCard } from '../character-test-data';
import { CardTile } from './card-tile';

describe('CardTile', () => {
  let fixture: ComponentFixture<CardTile>;
  let element: HTMLElement;

  it('zeigt Bild, Name und Anzahl', async () => {
    await render(createCard('Gürtel', 'Trank', 3, { smallPicture: 'trank.png' }));
    expect(element.querySelector('img')?.getAttribute('src')).toBe('trank.png');
    expect(element.querySelector('.name')?.textContent).toBe('Trank');
    expect(element.querySelector('.quantity')?.textContent).toBe('×3');
  });

  it('lässt Bild und Anzahl weg, wenn sie fehlen oder 1 sind', async () => {
    await render(createCard('Gürtel', 'Seil'));
    expect(element.querySelector('img, .quantity')).toBeNull();
    expect(element.querySelector('.picture')).not.toBeNull();
  });

  it('leuchtet auf und meldet Klicks', async () => {
    await render(createCard('Gürtel', 'Seil'));
    const opened = vi.fn();
    fixture.componentInstance.opened.subscribe(opened);
    fixture.componentRef.setInput('highlighted', true);
    await fixture.whenStable();
    const button = element.querySelector('button')!;
    expect(button.classList).toContain('highlighted');
    button.click();
    expect(opened).toHaveBeenCalledTimes(1);
  });

  async function render(entry: CharacterCard): Promise<void> {
    fixture = TestBed.createComponent(CardTile);
    fixture.componentRef.setInput('entry', entry);
    element = fixture.nativeElement;
    await fixture.whenStable();
  }
});
