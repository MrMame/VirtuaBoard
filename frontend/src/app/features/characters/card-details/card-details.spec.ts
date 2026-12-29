// ========================================================================================
//  Beschreibung:
//
//  - Tests der Detailansicht. Fokus und Escape prüfen die Browser-Tests, jsdom kennt sie nicht.
//========================================================================================

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CharacterCard } from '../character-card';
import { createCard } from '../character-test-data';
import { CardDetails } from './card-details';

describe('CardDetails', () => {
  const showModal = vi.fn();
  const close = vi.fn();
  let fixture: ComponentFixture<CardDetails>;
  let element: HTMLElement;

  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(HTMLDialogElement.prototype, { showModal, close });
  });

  it('zeigt alle Angaben', async () => {
    await render({
      typeName: 'Item',
      description: 'Glänzt im Dunkeln.',
      frontPicture: 'vorne.png',
      backPicture: 'hinten.png',
      attributes: [{ name: 'Fliegen', value: true }],
      attributes_modifiers: [{ name: 'Stärke', op: 'add', value: 3 }],
    });
    expect(showModal).toHaveBeenCalledTimes(1);
    expect(element.querySelector('h2')?.textContent).toBe('Helm');
    expect([...element.querySelectorAll('img')].map((image) => image.alt)).toEqual([
      'Vorderseite',
      'Rückseite',
    ]);
    expect([...element.querySelectorAll('li')].map((item) => item.textContent)).toEqual([
      'Fliegen: Ja',
      'Stärke: +3',
    ]);
    expect(element.textContent).toContain('Item');
    expect(element.textContent).toContain('Glänzt im Dunkeln.');
  });

  it('lässt fehlende Angaben weg', async () => {
    await render({});
    expect(element.querySelector('p, img, h3, ul')).toBeNull();
  });

  it('schließt per Knopf und Klick daneben, aber nicht per Klick auf den Inhalt', async () => {
    await render({});
    element.querySelector<HTMLElement>('.content')!.click();
    expect(close).not.toHaveBeenCalled();
    element.querySelector('dialog')!.click();
    expect(close).toHaveBeenCalledTimes(1);
    element.querySelector('button')!.click();
    expect(close).toHaveBeenCalledTimes(2);
  });

  it('meldet das Schließen', async () => {
    await render({});
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);
    element.querySelector('dialog')!.dispatchEvent(new Event('close'));
    expect(closed).toHaveBeenCalledTimes(1);
  });

  async function render(values: Partial<CharacterCard['card']>): Promise<void> {
    fixture = TestBed.createComponent(CardDetails);
    fixture.componentRef.setInput('card', createCard('Kopf', 'Helm', 1, values).card);
    element = fixture.nativeElement;
    await fixture.whenStable();
  }
});
