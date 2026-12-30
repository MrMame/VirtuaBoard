// ========================================================================================
//  Beschreibung:
//
//  - Kartenbereich mit Namen, Belegung, Karten und freien Slots.
//========================================================================================

import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Icon } from '../../../shared/icon/icon';
import { IconImage } from '../../../shared/icon/icon-image';
import { AreaPlace } from '../area-place';
import { AreaView } from '../area-view';
import { CardTile } from '../card-tile/card-tile';
import { cardKey } from '../find-changes';

// Zeigt auf freien Slots der Körperbereiche, was dort hingehört.
const SLOT_ICONS: Partial<Record<AreaPlace, IconImage>> = {
  head: 'images/head.svg',
  'left-hand': 'images/hand.svg',
  'right-hand': 'images/hand.svg',
  clothes: 'images/armor.svg',
  shoes: 'images/feet.svg',
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'group', '[attr.aria-label]': 'view().name' },
  imports: [CardTile, Icon],
  selector: 'app-card-area',
  styleUrl: './card-area.scss',
  templateUrl: './card-area.html',
})
export class CardArea {
  readonly view = input.required<AreaView>();
  readonly highlighted = input<ReadonlySet<string>>(new Set());
  /** Meldet die ID der angeklickten Karte aus card_catalogue. */
  readonly opened = output<string>();

  protected readonly slotIcon = computed(() => SLOT_ICONS[this.view().place]);
  protected readonly cardKey = cardKey;
  protected readonly emptySlots = computed(() =>
    Array.from({ length: this.view().freeSlots }, (_, index) => index),
  );
}
