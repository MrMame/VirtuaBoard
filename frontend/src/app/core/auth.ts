// ========================================================================================
//  Beschreibung:
//
//  - Gibt an, ob der Dungeonmaster angemeldet ist. Bis es eine Anmeldung gibt, gilt jeder
//    als nicht angemeldet.
//========================================================================================

import { Service, signal } from '@angular/core';

@Service()
export class Auth {
  readonly isDungeonMaster = signal(false).asReadonly();
}
