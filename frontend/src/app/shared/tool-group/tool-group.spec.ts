// ========================================================================================
//  Beschreibung:
//
//  - Test der Werkzeuggruppe.
//========================================================================================

import { TestBed } from '@angular/core/testing';
import { ToolGroup } from './tool-group';

describe('ToolGroup', () => {
  it('ist eine benannte Gruppe', async () => {
    const fixture = TestBed.createComponent(ToolGroup);
    fixture.componentRef.setInput('label', 'Verlauf');
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.getAttribute('role')).toBe('group');
    expect(element.getAttribute('aria-label')).toBe('Verlauf');
  });
});
