// ========================================================================================
//  Beschreibung:
//
//  - Tests der Statusseite mit nachgebautem PocketBase-Client.
//========================================================================================

import { TestBed } from '@angular/core/testing';
import { PocketBaseService } from '../../core/pocketbase.service';
import { ConnectionStatus } from './connection-status';

describe('ConnectionStatus', () => {
  it('meldet eine bestehende Verbindung', async () => {
    expect(await renderStatus(() => Promise.resolve({}))).toContain(
      'Verbindung zu PocketBase steht',
    );
  });

  it('meldet eine fehlende Verbindung', async () => {
    expect(await renderStatus(() => Promise.reject(new Error('offline')))).toContain(
      'Keine Verbindung zu PocketBase',
    );
  });
});

async function renderStatus(check: () => Promise<unknown>): Promise<string> {
  TestBed.configureTestingModule({
    providers: [{ provide: PocketBaseService, useValue: { client: { health: { check } } } }],
  });
  const fixture = TestBed.createComponent(ConnectionStatus);
  await fixture.whenStable();
  return (fixture.nativeElement as HTMLElement).textContent ?? '';
}
