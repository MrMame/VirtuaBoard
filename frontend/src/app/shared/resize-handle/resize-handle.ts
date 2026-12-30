// ========================================================================================
//  Beschreibung:
//
//  - Griff am rechten Rand eines Elements, der dessen Breite per Ziehen oder Pfeiltasten ändert.
//    Doppelklick oder Eingabetaste stellt die automatische Breite wieder her.
//========================================================================================

import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
} from '@angular/core';

const KEY_STEP = 16;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'separator',
    tabindex: '0',
    title: 'Ziehen ändert die Breite, Doppelklick setzt sie zurück',
    'aria-orientation': 'vertical',
    '[attr.aria-label]': 'label()',
    '[attr.aria-valuemin]': 'minWidth()',
    '[attr.aria-valuenow]': 'currentWidth() ?? minWidth()',
    '(focus)': 'updateCurrentWidth()',
    '(pointerdown)': 'startDrag($event)',
    '(pointermove)': 'drag($event)',
    '(lostpointercapture)': 'endDrag()',
    '(dblclick)': 'reset()',
    '(keydown.arrowLeft)': 'step($event, -1)',
    '(keydown.arrowRight)': 'step($event, 1)',
    '(keydown.enter)': 'reset()',
  },
  selector: 'app-resize-handle',
  styleUrl: './resize-handle.scss',
  templateUrl: './resize-handle.html',
})
export class ResizeHandle {
  private readonly injector = inject(Injector);

  readonly label = input.required<string>();
  readonly target = input.required<HTMLElement>();
  readonly minWidth = input.required<number>();
  // Ohne Wert gilt die automatische Breite.
  readonly width = model<number>();
  // Meldet die Breite erst am Ende einer Änderung.
  readonly committed = output<number | undefined>();

  protected readonly currentWidth = signal<number | undefined>(undefined);
  private dragStart?: { x: number; width: number; moved: boolean };

  protected updateCurrentWidth(): void {
    this.currentWidth.set(this.measure());
  }

  protected startDrag(event: PointerEvent): void {
    if (event.button !== 0) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.dragStart = { x: event.clientX, width: this.measure(), moved: false };
  }

  protected drag(event: PointerEvent): void {
    if (!this.dragStart) return;
    const distance = event.clientX - this.dragStart.x;
    if (distance === 0 && !this.dragStart.moved) return;
    this.dragStart.moved = true;
    this.resize(this.dragStart.width + distance);
  }

  protected endDrag(): void {
    const moved = this.dragStart?.moved;
    this.dragStart = undefined;
    if (moved) this.commit();
  }

  protected step(event: Event, direction: 1 | -1): void {
    event.preventDefault();
    this.resize(this.measure() + direction * KEY_STEP);
    this.commit();
  }

  protected reset(): void {
    this.width.set(undefined);
    this.committed.emit(undefined);
    afterNextRender({ read: () => this.updateCurrentWidth() }, { injector: this.injector });
  }

  private resize(width: number): void {
    this.width.set(Math.max(this.minWidth(), Math.round(width)));
  }

  // Übernimmt die tatsächliche Breite: Fehlt der Platz, bleibt das Element schmaler als gezogen.
  private commit(): void {
    afterNextRender(
      {
        read: () => {
          if (this.width() === undefined) return;
          this.resize(this.measure());
          this.updateCurrentWidth();
          this.committed.emit(this.width());
        },
      },
      { injector: this.injector },
    );
  }

  private measure(): number {
    return Math.round(this.target().getBoundingClientRect().width);
  }
}
