// ========================================================================================
//  Beschreibung:
//
//  - Merkt sich im Browser den ausgewählten Charakter und die ausgeblendeten Bereiche.
//========================================================================================

import { Service } from '@angular/core';
import { PageSection, pageSectionTools } from './page-section';

const CHARACTER_KEY = 'virtuaboard.characters.selected';
const HIDDEN_SECTIONS_KEY = 'virtuaboard.characters.hidden-sections';

@Service()
export class CharacterPageStorage {
  loadCharacterId(): string | null {
    return read(CHARACTER_KEY);
  }

  saveCharacterId(id: string): void {
    write(CHARACTER_KEY, id);
  }

  loadHiddenSections(): ReadonlySet<PageSection> {
    const saved = (read(HIDDEN_SECTIONS_KEY) ?? '').split(',');
    return new Set(
      pageSectionTools.map((tool) => tool.section).filter((section) => saved.includes(section)),
    );
  }

  saveHiddenSections(sections: ReadonlySet<PageSection>): void {
    write(HIDDEN_SECTIONS_KEY, [...sections].join(','));
  }
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // Speicher im Browser gesperrt
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Speicher im Browser gesperrt: Der Zustand gilt dann nur bis zum Neuladen.
  }
}
