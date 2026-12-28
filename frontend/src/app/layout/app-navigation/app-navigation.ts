// ========================================================================================
//  Beschreibung:
//
//  - Navigation am oberen Rand mit den sichtbaren Feature-Pages. Auf schmalen
//    Bildschirmen liegen die Einträge hinter einem Menüknopf.
//========================================================================================

import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import { Auth } from '../../core/auth';
import { FeaturePage } from '../../core/feature-page';
import { FEATURE_PAGES } from '../../core/feature-pages';
import { Icon } from '../../shared/icon/icon';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown.escape)': 'closeMenu()' },
  imports: [Icon, RouterLink, RouterLinkActive],
  selector: 'app-navigation',
  styleUrl: './app-navigation.scss',
  templateUrl: './app-navigation.html',
})
export class AppNavigation {
  private readonly auth = inject(Auth);
  private readonly pages = inject(FEATURE_PAGES);
  private readonly router = inject(Router);

  private readonly menuButton = viewChild.required<ElementRef<HTMLButtonElement>>('menuButton');

  protected readonly menuOpen = signal(false);
  protected readonly visiblePages = computed(() =>
    this.pages.filter((page) => !page.dungeonMasterOnly || this.auth.isDungeonMaster()),
  );
  protected readonly currentTitle = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.findCurrentPage()?.title ?? ''),
    ),
    { initialValue: '' },
  );

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    if (this.menuOpen()) {
      this.menuOpen.set(false);
      this.menuButton().nativeElement.focus();
    }
  }

  private findCurrentPage(): FeaturePage | undefined {
    return this.router.routerState.snapshot.root.firstChild?.data['featurePage'] as
      FeaturePage | undefined;
  }
}
