// ========================================================================================
//  Beschreibung:
//
//  - Tests der Spalte mit den Endwerten.
//========================================================================================

import { TestBed } from '@angular/core/testing';
import { Attribute } from '../attribute';
import { attributeKey } from '../find-changes';
import { FinalValues } from './final-values';

describe('FinalValues', () => {
  it('zeigt Name und Wert in der gelieferten Reihenfolge und hebt Änderungen hervor', async () => {
    const element = await render([
      { name: 'Stärke', value: 10 },
      { name: 'Fliegen', value: true },
      { name: 'Resistenzen', value: ['Feuer', 'Gift'] },
    ]);
    const rows = [...element.querySelectorAll('dl > div')];
    expect(rows.map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
      ['Stärke', '10'],
      ['Fliegen', 'Ja'],
      ['Resistenzen', 'Feuer, Gift'],
    ]);
    expect(rows.map((row) => row.classList.contains('highlighted'))).toEqual([false, true, false]);
  });

  it('nennt fehlende Werte', async () => {
    expect((await render([])).textContent).toContain('Keine Werte');
  });
});

async function render(attributes: Attribute[]): Promise<HTMLElement> {
  const fixture = TestBed.createComponent(FinalValues);
  fixture.componentRef.setInput('attributes', attributes);
  fixture.componentRef.setInput('highlighted', new Set([attributeKey('Fliegen')]));
  await fixture.whenStable();
  return fixture.nativeElement;
}
