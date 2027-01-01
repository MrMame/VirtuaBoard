// ========================================================================================
//  Beschreibung:
//
//  - Markiert die Vorlage mit den Werkzeugen einer Seite: <ng-template appToolbar>.
//========================================================================================

import { Directive, inject, TemplateRef } from '@angular/core';

@Directive({
  selector: 'ng-template[appToolbar]',
})
export class Toolbar {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}
