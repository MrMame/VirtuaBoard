// ========================================================================================
//  Beschreibung:
//
//  - Liste der Charaktere im Seitenmenü.
//========================================================================================

import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Character } from '../character';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-character-list',
  styleUrl: './character-list.scss',
  templateUrl: './character-list.html',
})
export class CharacterList {
  /** null, solange die Liste noch lädt. */
  readonly characters = input.required<readonly Character[] | null>();
  readonly selectedId = input<string | null>(null);
  readonly selected = output<string>();
}
