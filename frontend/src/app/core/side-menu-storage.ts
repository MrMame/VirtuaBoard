// ========================================================================================
//  Beschreibung:
//
//  - Merkt sich im Browser je Feature-Page, ob das Seitenmenü ausgeklappt ist.
//========================================================================================

import { Service } from '@angular/core';

const KEY_PREFIX = 'virtuaboard.side-menu.';
const COLLAPSED = 'collapsed';

@Service()
export class SideMenuStorage {
  isExpanded(pageId: string): boolean {
    try {
      return localStorage.getItem(KEY_PREFIX + pageId) !== COLLAPSED;
    } catch {
      return true; // Speicher im Browser gesperrt
    }
  }

  save(pageId: string, expanded: boolean): void {
    try {
      localStorage.setItem(KEY_PREFIX + pageId, expanded ? 'expanded' : COLLAPSED);
    } catch {
      // Speicher im Browser gesperrt: Der Zustand gilt dann nur bis zum Neuladen.
    }
  }
}
