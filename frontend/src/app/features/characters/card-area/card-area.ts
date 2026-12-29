// ========================================================================================
//  Beschreibung:
//
//  - Kartenbereich mit Namen, Belegung, Karten und freien Slots.
//========================================================================================

import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { AreaView } from '../area-view';
import { CardTile } from '../card-tile/card-tile';
import { cardKey } from '../find-changes';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'group', '[attr.aria-label]': 'view().name' },
  imports: [CardTile],
  selector: 'app-card-area',
  styleUrl: './card-area.scss',
  templateUrl: './card-area.html',
})
export class CardArea {
  readonly view = input.required<AreaView>();
  readonly highlighted = input<ReadonlySet<string>>(new Set());
  /** Meldet die ID der angeklickten Karte aus card_catalogue. */
  readonly opened = output<string>();

  protected readonly cardKey = cardKey;
  protected readonly emptySlots = computed(() =>
    Array.from({ length: this.view().freeSlots }, (_, index) => index),
  );
}
