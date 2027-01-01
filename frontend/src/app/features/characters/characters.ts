// ========================================================================================
//  Beschreibung:
//
//  - Feature-Page „Charaktere“: Liste im Seitenmenü, Werkzeugleiste zum Ein- und Ausblenden der
//    Bereiche und Ansicht des ausgewählten Charakters.
//========================================================================================

import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FeaturePageLayout } from '../../shared/layouts/feature-page-layout/feature-page-layout';
import { SideMenu } from '../../shared/layouts/feature-page-layout/side-menu';
import { Toolbar } from '../../shared/layouts/feature-page-layout/toolbar';
import { ToolButton } from '../../shared/tool-button/tool-button';
import { ToolGroup } from '../../shared/tool-group/tool-group';
import { Viewport } from '../../core/viewport';
import { CharacterData } from './character-data';
import { CharacterList } from './character-list/character-list';
import { CharacterPageStorage } from './character-page-storage';
import { CharacterView } from './character-view/character-view';
import { PageSection, pageSectionTools } from './page-section';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CharacterList,
    CharacterView,
    FeaturePageLayout,
    SideMenu,
    Toolbar,
    ToolButton,
    ToolGroup,
  ],
  providers: [CharacterData],
  selector: 'app-characters',
  styleUrl: './characters.scss',
  templateUrl: './characters.html',
})
export class Characters {
  private readonly storage = inject(CharacterPageStorage);
  protected readonly data = inject(CharacterData);
  protected readonly isNarrow = inject(Viewport).isNarrow;

  protected readonly tools = pageSectionTools;
  protected readonly hiddenSections = signal(this.storage.loadHiddenSections());

  protected toggleSection(section: PageSection): void {
    const hidden = new Set(this.hiddenSections());
    if (!hidden.delete(section)) hidden.add(section);
    this.hiddenSections.set(hidden);
    this.storage.saveHiddenSections(hidden);
  }
}
