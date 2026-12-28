// ========================================================================================
//  Beschreibung:
//
//  - Fasst Werkzeuge zusammen und trennt sie sichtbar von der vorherigen Gruppe.
//========================================================================================

import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'group', '[attr.aria-label]': 'label()' },
  selector: 'app-tool-group',
  styleUrl: './tool-group.scss',
  templateUrl: './tool-group.html',
})
export class ToolGroup {
  readonly label = input.required<string>();
}
