// ========================================================================================
//  Beschreibung:
//
//  - Wurzelkomponente: Navigation und darunter die Seite der aktuellen Route.
//========================================================================================

import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppNavigation } from './layout/app-navigation/app-navigation';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AppNavigation, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {}
