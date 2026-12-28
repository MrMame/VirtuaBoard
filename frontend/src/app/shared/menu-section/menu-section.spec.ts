// ========================================================================================
//  Beschreibung:
//
//  - Tests des Abschnitts im Seitenmenü.
//========================================================================================

import { TestBed } from '@angular/core/testing';
import { MenuSection } from './menu-section';

describe('MenuSection', () => {
  it('zeigt die Überschrift und ist zu Beginn offen', async () => {
    const details = await renderSection(true);
    expect(details.querySelector('summary')?.textContent).toContain('Datei');
    expect(details.open).toBe(true);
  });

  it('kann zugeklappt starten', async () => {
    expect((await renderSection(false)).open).toBe(false);
  });
});

async function renderSection(initiallyOpen: boolean): Promise<HTMLDetailsElement> {
  const fixture = TestBed.createComponent(MenuSection);
  fixture.componentRef.setInput('heading', 'Datei');
  fixture.componentRef.setInput('initiallyOpen', initiallyOpen);
  await fixture.whenStable();
  return (fixture.nativeElement as HTMLElement).querySelector('details')!;
}
