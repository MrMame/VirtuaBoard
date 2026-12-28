// ========================================================================================
//  Beschreibung:
//
//  - Zeigt ein Symbol als SVG in der Textfarbe. Rein dekorativ: den Namen liefert das
//    umgebende Bedienelement.
//========================================================================================

import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconName, iconPaths } from './icon-paths';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-icon',
  styleUrl: './icon.scss',
  templateUrl: './icon.html',
})
export class Icon {
  readonly name = input.required<IconName>();
  protected readonly path = computed(() => iconPaths[this.name()]);
}
