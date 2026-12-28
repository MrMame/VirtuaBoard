// ========================================================================================
//  Beschreibung:
//
//  - Routen der App, erzeugt aus der Liste der Feature-Pages.
//========================================================================================

import { Routes } from '@angular/router';
import { FeaturePage } from './core/feature-page';
import { featurePages } from './core/feature-pages';

export const routes: Routes = createRoutes(featurePages);

export function createRoutes(pages: readonly FeaturePage[]): Routes {
  return [
    ...pages.map((page) => ({
      path: page.path,
      pathMatch: page.path === '' ? ('full' as const) : ('prefix' as const),
      loadComponent: page.loadComponent,
      data: { featurePage: page },
    })),
    { path: '**', redirectTo: '' },
  ];
}
