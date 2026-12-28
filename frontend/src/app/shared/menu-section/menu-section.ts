// ========================================================================================
//  Beschreibung:
//
//  - Auf- und zuklappbarer Abschnitt im Seitenmenü.
//========================================================================================

import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from '../icon/icon';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  selector: 'app-menu-section',
  styleUrl: './menu-section.scss',
  templateUrl: './menu-section.html',
})
export class MenuSection {
  readonly heading = input.required<string>();
  readonly initiallyOpen = input(true);
}
