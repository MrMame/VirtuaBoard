// ========================================================================================
//  Beschreibung:
//
//  - Vorläufige Startseite: zeigt, ob das Gerät PocketBase über den Webserver erreicht. Wird
//    mit FR-001 durch die Kartenliste ersetzt.
//========================================================================================

import { Component, inject, signal } from '@angular/core';
import { PocketBaseService } from '../../core/pocketbase.service';

type ConnectionState = 'checking' | 'connected' | 'failed';

@Component({
  selector: 'app-connection-status',
  styleUrl: './connection-status.scss',
  templateUrl: './connection-status.html',
})
export class ConnectionStatus {
  private readonly pocketBase = inject(PocketBaseService);
  protected readonly state = signal<ConnectionState>('checking');

  constructor() {
    void this.check();
  }

  protected async check(): Promise<void> {
    this.state.set('checking');
    try {
      await this.pocketBase.client.health.check({ requestKey: null });
      this.state.set('connected');
    } catch {
      this.state.set('failed');
    }
  }
}
