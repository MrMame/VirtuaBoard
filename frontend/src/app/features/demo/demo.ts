// ========================================================================================
//  Beschreibung:
//
//  - Vorläufige Startseite: zeigt den Aufbau der Feature-Pages mit Beispielen ohne echte
//    Funktion. Entfällt mit der ersten echten Feature-Page.
//========================================================================================

import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FeaturePageLayout } from '../../shared/feature-page-layout/feature-page-layout';
import { SideMenu } from '../../shared/feature-page-layout/side-menu';
import { Toolbar } from '../../shared/feature-page-layout/toolbar';
import { IconName } from '../../shared/icon/icon-paths';
import { MenuSection } from '../../shared/menu-section/menu-section';
import { ToolButton } from '../../shared/tool-button/tool-button';
import { ToolGroup } from '../../shared/tool-group/tool-group';

interface DemoTool {
  readonly icon: IconName;
  readonly label: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FeaturePageLayout, MenuSection, SideMenu, Toolbar, ToolButton, ToolGroup],
  selector: 'app-demo',
  styleUrl: './demo.scss',
  templateUrl: './demo.html',
})
export class Demo {
  protected readonly tools: readonly DemoTool[] = [
    { icon: 'cursor', label: 'Auswählen' },
    { icon: 'brush', label: 'Pinsel' },
    { icon: 'square', label: 'Rechteck' },
    { icon: 'eraser', label: 'Radierer' },
  ];
  protected readonly activeTool = signal<IconName>('cursor');
  protected readonly showSideMenu = signal(true);
  protected readonly showToolbar = signal(true);

  protected toggleSideMenu(): void {
    this.showSideMenu.update((shown) => !shown);
  }

  protected toggleToolbar(): void {
    this.showToolbar.update((shown) => !shown);
  }
}
