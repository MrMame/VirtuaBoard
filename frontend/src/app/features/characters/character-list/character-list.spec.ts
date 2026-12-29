// ========================================================================================
//  Beschreibung:
//
//  - Tests der Charakterliste.
//========================================================================================

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Character } from '../character';
import { createCharacter } from '../character-test-data';
import { CharacterList } from './character-list';

describe('CharacterList', () => {
  let fixture: ComponentFixture<CharacterList>;
  let element: HTMLElement;

  it('kennzeichnet die Auswahl und meldet Klicks', async () => {
    await render([createCharacter({ id: 'elfe', name: 'Elfe' }), createCharacter()]);
    fixture.componentRef.setInput('selectedId', 'zwerg');
    await fixture.whenStable();
    const selected = vi.fn();
    fixture.componentInstance.selected.subscribe(selected);

    const [elf, dwarf] = element.querySelectorAll('button');
    expect(elf.hasAttribute('aria-current')).toBe(false);
    expect(dwarf.getAttribute('aria-current')).toBe('true');
    elf.click();
    expect(selected).toHaveBeenCalledWith('elfe');
  });

  it('unterscheidet eine leere von einer noch ladenden Liste', async () => {
    await render(null);
    expect(element.textContent).toContain('Wird geladen');
    await render([]);
    expect(element.textContent).toContain('Keine Charaktere vorhanden');
  });

  async function render(characters: Character[] | null): Promise<void> {
    fixture = TestBed.createComponent(CharacterList);
    fixture.componentRef.setInput('characters', characters);
    element = fixture.nativeElement;
    await fixture.whenStable();
  }
});
