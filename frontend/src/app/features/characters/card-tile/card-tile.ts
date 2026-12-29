// ========================================================================================
//  Beschreibung:
//
//  - Kleine Karte in einem Bereich. Ein Klick öffnet die Detailansicht.
//========================================================================================

import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { CharacterCard } from '../character-card';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-card-tile',
  styleUrl: './card-tile.scss',
  templateUrl: './card-tile.html',
})
export class CardTile {
  readonly entry = input.required<CharacterCard>();
  readonly highlighted = input(false);
  readonly opened = output<void>();
}
