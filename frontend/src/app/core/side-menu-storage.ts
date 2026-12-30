// ========================================================================================
//  Beschreibung:
//
//  - Merkt sich im Browser je Feature-Page, ob das Seitenmenü ausgeklappt ist, und für alle Seiten
//    gemeinsam seine gezogene Breite.
//========================================================================================

import { Service } from '@angular/core';

const KEY_PREFIX = 'virtuaboard.side-menu.';
// Ohne Punkt nach „side-menu“, damit keine Seiten-ID denselben Schlüssel ergibt.
const WIDTH_KEY = 'virtuaboard.side-menu-width';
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

  // Ohne gemerkten Wert gilt die Standardbreite.
  loadWidth(): number | undefined {
    try {
      const width = Number(localStorage.getItem(WIDTH_KEY));
      return Number.isFinite(width) && width > 0 ? width : undefined;
    } catch {
      return undefined; // Speicher im Browser gesperrt
    }
  }

  saveWidth(width: number | undefined): void {
    try {
      localStorage.setItem(WIDTH_KEY, String(width ?? ''));
    } catch {
      // Speicher im Browser gesperrt: Die Breite gilt dann nur bis zum Neuladen.
    }
  }
}
