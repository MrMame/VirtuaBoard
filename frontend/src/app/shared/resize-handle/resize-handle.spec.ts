// ========================================================================================
//  Beschreibung:
//
//  - Tests des Griffs zum Ändern der Breite: Ziehen, Pfeiltasten, Grenzen und Zurücksetzen.
//========================================================================================

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ResizeHandle } from './resize-handle';

describe('ResizeHandle', () => {
  let fixture: ComponentFixture<ResizeHandle>;
  let handle: HTMLElement;
  let committed: (number | undefined)[];
  let available: number;

  beforeEach(async () => {
    available = 1000;
    committed = [];
    fixture = TestBed.createComponent(ResizeHandle);
    handle = fixture.nativeElement;
    handle.setPointerCapture = vi.fn();
    // jsdom berechnet kein Layout: automatische Breite 200, sonst die gesetzte, soweit Platz ist.
    const target = document.createElement('div');
    target.getBoundingClientRect = () =>
      new DOMRect(0, 0, Math.min(available, fixture.componentInstance.width() ?? 200), 10);
    fixture.componentRef.setInput('label', 'Breite');
    fixture.componentRef.setInput('target', target);
    fixture.componentRef.setInput('minWidth', 192);
    fixture.componentInstance.committed.subscribe((width) => committed.push(width));
    await fixture.whenStable();
  });

  it('ändert die Breite beim Ziehen und meldet sie erst am Ende', async () => {
    point('pointerdown', 100);
    point('pointermove', 130);
    point('pointermove', 150);
    expect(fixture.componentInstance.width()).toBe(250);
    expect(committed).toEqual([]);
    await release();
    expect(committed).toEqual([250]);
    expect(handle.getAttribute('aria-valuenow')).toBe('250');

    point('pointermove', 400);
    expect(fixture.componentInstance.width()).toBe(250);
  });

  it('unterschreitet die Mindestbreite nicht', async () => {
    point('pointerdown', 100);
    point('pointermove', 0);
    await release();
    expect(committed).toEqual([192]);
  });

  it('merkt sich nur die Breite, für die Platz ist', async () => {
    available = 300;
    point('pointerdown', 100);
    point('pointermove', 900);
    await release();
    expect(committed).toEqual([300]);
    expect(fixture.componentInstance.width()).toBe(300);
  });

  it('behält bei einem Klick und mit anderen Maustasten die automatische Breite', async () => {
    point('pointerdown', 100);
    point('pointermove', 100);
    await release();
    point('pointerdown', 100, 2);
    point('pointermove', 150);
    await release();
    expect(fixture.componentInstance.width()).toBeUndefined();
    expect(committed).toEqual([]);
  });

  it('ändert die Breite mit den Pfeiltasten', async () => {
    await press('ArrowRight');
    await press('ArrowRight');
    await press('ArrowLeft');
    expect(committed).toEqual([216, 232, 216]);
  });

  it.each(['dblclick', 'Enter'])('stellt mit „%s“ die automatische Breite her', async (action) => {
    await press('ArrowRight');
    if (action === 'Enter') await press('Enter');
    else handle.dispatchEvent(new MouseEvent('dblclick'));
    await fixture.whenStable();
    expect(fixture.componentInstance.width()).toBeUndefined();
    expect(committed).toEqual([216, undefined]);
  });

  function point(type: string, clientX: number, button = 0): void {
    handle.dispatchEvent(new MouseEvent(type, { clientX, button }));
  }

  async function release(): Promise<void> {
    handle.dispatchEvent(new Event('lostpointercapture'));
    await fixture.whenStable();
  }

  async function press(key: string): Promise<void> {
    handle.dispatchEvent(new KeyboardEvent('keydown', { key }));
    await fixture.whenStable();
  }
});
