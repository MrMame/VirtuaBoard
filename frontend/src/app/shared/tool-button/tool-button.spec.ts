// ========================================================================================
//  Beschreibung:
//
//  - Tests des Werkzeugknopfs.
//========================================================================================

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToolButton } from './tool-button';

describe('ToolButton', () => {
  let fixture: ComponentFixture<ToolButton>;
  let button: HTMLButtonElement;
  const used = vi.fn();

  beforeEach(async () => {
    used.mockClear();
    fixture = TestBed.createComponent(ToolButton);
    fixture.componentRef.setInput('label', 'Pinsel');
    fixture.componentRef.setInput('icon', 'brush');
    fixture.componentInstance.used.subscribe(used);
    await fixture.whenStable();
    button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
  });

  it('nennt seinen Namen als Tooltip und für Screenreader', () => {
    expect(button.title).toBe('Pinsel');
    expect(button.getAttribute('aria-label')).toBe('Pinsel');
  });

  it('meldet die Auswahl nur bei auswählbaren Werkzeugen', async () => {
    expect(button.hasAttribute('aria-pressed')).toBe(false);
    fixture.componentRef.setInput('active', false);
    await fixture.whenStable();
    expect(button.getAttribute('aria-pressed')).toBe('false');
    fixture.componentRef.setInput('active', true);
    await fixture.whenStable();
    expect(button.getAttribute('aria-pressed')).toBe('true');
  });

  it('reagiert auf Klicks, aber nicht im gesperrten Zustand', async () => {
    button.click();
    expect(used).toHaveBeenCalledTimes(1);
    fixture.componentRef.setInput('disabled', true);
    await fixture.whenStable();
    button.click();
    expect(used).toHaveBeenCalledTimes(1);
  });
});
