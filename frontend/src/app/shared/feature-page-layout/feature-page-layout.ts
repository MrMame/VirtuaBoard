// ========================================================================================
//  Beschreibung:
//
//  - Gemeinsamer Aufbau der Feature-Pages: Seitenmenü, Aufklappleiste, Werkzeugleiste und
//    Anzeigebereich. Seitenmenü und Werkzeugleiste entfallen, wenn die Seite keine Vorlage
//    dafür liefert.
//========================================================================================

import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FeaturePage } from '../../core/feature-page';
import { SideMenuStorage } from '../../core/side-menu-storage';
import { Viewport } from '../../core/viewport';
import { Icon } from '../icon/icon';
import { SideMenu } from './side-menu';
import { Toolbar } from './toolbar';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, NgTemplateOutlet],
  selector: 'app-feature-page-layout',
  styleUrl: './feature-page-layout.scss',
  templateUrl: './feature-page-layout.html',
})
export class FeaturePageLayout {
  private readonly storage = inject(SideMenuStorage);
  private readonly viewport = inject(Viewport);
  protected readonly page = inject(ActivatedRoute).snapshot.data['featurePage'] as FeaturePage;

  protected readonly sideMenu = contentChild(SideMenu);
  protected readonly toolbar = contentChild(Toolbar);
  private readonly rail = viewChild<ElementRef<HTMLButtonElement>>('rail');

  private readonly wideExpanded = signal(this.storage.isExpanded(this.page.id));
  // Auf schmalen Bildschirmen immer eingeklappt beginnen, auch nach einem Wechsel der Breite.
  private readonly narrowExpanded = linkedSignal({
    source: this.viewport.isNarrow,
    computation: () => false,
  });
  protected readonly expanded = computed(() =>
    this.viewport.isNarrow() ? this.narrowExpanded() : this.wideExpanded(),
  );

  protected toggleSideMenu(): void {
    const expanded = !this.expanded();
    if (this.viewport.isNarrow()) {
      this.narrowExpanded.set(expanded);
      return;
    }
    this.wideExpanded.set(expanded);
    this.storage.save(this.page.id, expanded);
  }

  protected closeOverlay(): void {
    if (this.viewport.isNarrow() && this.narrowExpanded()) {
      this.narrowExpanded.set(false);
      this.rail()?.nativeElement.focus();
    }
  }
}
