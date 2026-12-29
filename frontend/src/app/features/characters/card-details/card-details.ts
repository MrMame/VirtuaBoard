// ========================================================================================
//  Beschreibung:
//
//  - Detailansicht einer Karte als Dialog. Tastaturfokus, Escape und die Rückkehr des Fokus zur
//    Karte übernimmt das dialog-Element des Browsers.
//========================================================================================

import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { CharacterCard } from '../character-card';
import { formatAttributeValue, formatModifier } from '../format-attribute-value';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-card-details',
  styleUrl: './card-details.scss',
  templateUrl: './card-details.html',
})
export class CardDetails {
  readonly card = input.required<CharacterCard['card']>();
  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly attributes = computed(() =>
    (this.card().attributes || []).map(
      ({ name, value }) => `${name}: ${formatAttributeValue(value)}`,
    ),
  );
  protected readonly modifiers = computed(() =>
    (this.card().attributes_modifiers || []).map(
      ({ name, value }) => `${name}: ${formatModifier(value)}`,
    ),
  );

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  /** Der Inhalt füllt den Dialog ganz aus. Nur Klicks daneben treffen das dialog-Element selbst. */
  protected closeFromBackdrop(event: Event): void {
    if (event.target === this.dialog().nativeElement) this.dialog().nativeElement.close();
  }
}
