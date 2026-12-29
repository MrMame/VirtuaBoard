// ========================================================================================
//  Beschreibung:
//
//  - Tests des Symbols.
//========================================================================================

import { TestBed } from '@angular/core/testing';
import { Icon } from './icon';
import { iconPaths } from './icon-paths';

describe('Icon', () => {
  it('zeichnet das gewählte Symbol und bleibt für Screenreader unsichtbar', async () => {
    const fixture = TestBed.createComponent(Icon);
    fixture.componentRef.setInput('name', 'menu');
    await fixture.whenStable();
    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg')!;
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.querySelector('path')?.getAttribute('d')).toBe(iconPaths.menu);
  });

  it('nutzt eine SVG-Datei als Schablone für die Textfarbe', async () => {
    const fixture = TestBed.createComponent(Icon);
    fixture.componentRef.setInput('name', 'images/belt.svg');
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const image = element.querySelector<HTMLElement>('.image')!;
    expect(image.style.getPropertyValue('mask-image')).toContain('images/belt.svg');
    expect(image.getAttribute('aria-hidden')).toBe('true');
    expect(element.querySelector('svg')).toBeNull();
  });
});
