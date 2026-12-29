// ========================================================================================
//  Beschreibung:
//
//  - Stellt der gesamten App eine einzige PocketBase-Client-Instanz zur Verfügung.
//    Zugriff in Komponenten/Services: inject(PocketBaseClient).client
//========================================================================================

import { Injectable } from '@angular/core';
import PocketBase from 'pocketbase';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PocketBaseClient {
  readonly client = new PocketBase(environment.pocketbaseUrl);
}
