// ========================================================================================
//  Beschreibung:
//
//  - Test des Symbols.
//========================================================================================

import { TestBed } from '@angular/core/testing';
import { Icon } from './icon';
import { iconPaths } from './icon-paths';

describe('Icon', () => {
  it('zeichnet das gewählte Symbol und bleibt für Screenreader unsichtbar', async () => {
    const fixture = TestBed.createComponent(Icon);
    fixture.componentRef.setInput('name', 'undo');
    await fixture.whenStable();
    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg')!;
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.querySelector('path')?.getAttribute('d')).toBe(iconPaths.undo);
  });
});
