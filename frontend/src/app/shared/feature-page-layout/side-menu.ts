// ========================================================================================
//  Beschreibung:
//
//  - Markiert die Vorlage mit dem Inhalt des Seitenmenüs: <ng-template appSideMenu>.
//========================================================================================

import { Directive, inject, TemplateRef } from '@angular/core';

@Directive({
  selector: 'ng-template[appSideMenu]',
})
export class SideMenu {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}
