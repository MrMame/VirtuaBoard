// ========================================================================================
//  Beschreibung:
//
//  - Symbolknopf für die Werkzeugleiste mit Namen als Tooltip und für Screenreader.
//========================================================================================

import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Icon } from '../icon/icon';
import { IconImage } from '../icon/icon-image';
import { IconName } from '../icon/icon-paths';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  selector: 'app-tool-button',
  styleUrl: './tool-button.scss',
  templateUrl: './tool-button.html',
})
export class ToolButton {
  readonly label = input.required<string>();
  readonly icon = input.required<IconName | IconImage>();
  /** Nur für auswählbare Werkzeuge setzen, nicht für einmalige Aktionen wie „Rückgängig“. */
  readonly active = input<boolean>();
  readonly disabled = input(false);
  readonly used = output<void>();
}
