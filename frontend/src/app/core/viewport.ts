// ========================================================================================
//  Beschreibung:
//
//  - Meldet, ob der Bildschirm schmal ist (unter 768 px).
//========================================================================================

import { DestroyRef, DOCUMENT, inject, Service, signal } from '@angular/core';

// Muss zum Mixin in src/_breakpoints.scss passen.
const NARROW_QUERY = '(width < 768px)';

@Service()
export class Viewport {
  private readonly query = inject(DOCUMENT).defaultView!.matchMedia(NARROW_QUERY);
  private readonly narrow = signal(this.query.matches);
  readonly isNarrow = this.narrow.asReadonly();

  constructor() {
    const update = () => this.narrow.set(this.query.matches);
    this.query.addEventListener('change', update);
    inject(DestroyRef).onDestroy(() => this.query.removeEventListener('change', update));
  }
}
