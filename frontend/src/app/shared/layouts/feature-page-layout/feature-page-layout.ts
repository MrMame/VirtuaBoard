// ========================================================================================
//  Beschreibung:
//
//  - Gemeinsamer Aufbau der Feature-Pages: Seitenmenü, Aufklappleiste, Werkzeugleiste und
//    Anzeigebereich. Seitenmenü und Werkzeugleiste entfallen, wenn die Seite keine Vorlage
//    dafür liefert.
//========================================================================================

import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  inject,
  Injector,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FeaturePage } from '../../../core/feature-page';
import { SideMenuStorage } from '../../../core/side-menu-storage';
import { Viewport } from '../../../core/viewport';
import { Icon } from '../../icon/icon';
import { ResizeHandle } from '../../resize-handle/resize-handle';
import { SideMenu } from './side-menu';
import { Toolbar } from './toolbar';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, NgTemplateOutlet, ResizeHandle],
  selector: 'app-feature-page-layout',
  styleUrl: './feature-page-layout.scss',
  templateUrl: './feature-page-layout.html',
})
export class FeaturePageLayout {
  private readonly injector = inject(Injector);
  protected readonly storage = inject(SideMenuStorage);
  protected readonly isNarrow = inject(Viewport).isNarrow;
  protected readonly page = inject(ActivatedRoute).snapshot.data['featurePage'] as FeaturePage;

  protected readonly sideMenu = contentChild(SideMenu);
  protected readonly toolbar = contentChild(Toolbar);
  private readonly menuPanel = viewChild<ElementRef<HTMLElement>>('menuPanel');
  private readonly rail = viewChild<ElementRef<HTMLButtonElement>>('rail');

  private readonly wideExpanded = signal(this.storage.isExpanded(this.page.id));
  // Auf schmalen Bildschirmen immer eingeklappt beginnen, auch nach einem Wechsel der Breite.
  private readonly narrowExpanded = linkedSignal({
    source: this.isNarrow,
    computation: () => false,
  });
  protected readonly expanded = computed(() =>
    this.isNarrow() ? this.narrowExpanded() : this.wideExpanded(),
  );

  // Gilt für alle Seiten, aber nur auf breiten Bildschirmen.
  protected readonly menuWidth = signal(this.storage.loadWidth());

  /** Öffnet das Seitenmenü und setzt den Tastaturfokus hinein. */
  openSideMenu(): void {
    this.setExpanded(true);
    afterNextRender(() => this.menuPanel()?.nativeElement.focus(), { injector: this.injector });
  }

  /** Schließt das Seitenmenü nur auf schmalen Bildschirmen, wo es über dem Inhalt liegt. */
  closeOverlay(): void {
    if (this.isNarrow() && this.narrowExpanded()) {
      this.narrowExpanded.set(false);
      this.rail()?.nativeElement.focus();
    }
  }

  protected toggleSideMenu(): void {
    this.setExpanded(!this.expanded());
  }

  private setExpanded(expanded: boolean): void {
    if (this.isNarrow()) {
      this.narrowExpanded.set(expanded);
      return;
    }
    this.wideExpanded.set(expanded);
    this.storage.save(this.page.id, expanded);
  }
}
