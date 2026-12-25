// ========================================================================================
//  Beschreibung:
//
//  - Routen der App.
//========================================================================================

import { Routes } from '@angular/router';
import { ConnectionStatus } from './pages/connection-status/connection-status';

export const routes: Routes = [{ path: '', component: ConnectionStatus }];
