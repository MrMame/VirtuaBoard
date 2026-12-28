// ========================================================================================
//  Beschreibung:
//
//  - Beschreibt eine Feature-Page für Navigation und Routen.
//========================================================================================

import { Type } from '@angular/core';

export interface FeaturePage {
  /** Eindeutiger, dauerhafter Schlüssel, z. B. für den gespeicherten Zustand des Seitenmenüs. */
  readonly id: string;
  /** Adresse ohne führenden Schrägstrich, leer für die Startseite. */
  readonly path: string;
  /** Deutscher Name in Navigation und Seitenmenü. */
  readonly title: string;
  /** Blendet die Seite im Menü aus, solange der Dungeonmaster nicht angemeldet ist. */
  readonly dungeonMasterOnly?: boolean;
  readonly loadComponent: () => Promise<Type<unknown>>;
}
