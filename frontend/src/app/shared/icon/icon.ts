// ========================================================================================
//  Beschreibung:
//
//  - Zeigt ein Symbol in der Textfarbe, entweder aus icon-paths.ts oder aus einer SVG-Datei.
//    Rein dekorativ: den Namen liefert das umgebende Bedienelement.
//========================================================================================

import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconImage } from './icon-image';
import { IconName, iconPaths } from './icon-paths';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-icon',
  styleUrl: './icon.scss',
  templateUrl: './icon.html',
})
export class Icon {
  readonly name = input.required<IconName | IconImage>();

  protected readonly path = computed(() => {
    const name = this.name();
    return isImage(name) ? undefined : iconPaths[name];
  });
  protected readonly mask = computed(() => `url("${this.name()}")`);
}

function isImage(name: IconName | IconImage): name is IconImage {
  return name.endsWith('.svg');
}
