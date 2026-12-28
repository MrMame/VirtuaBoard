// ========================================================================================
//  Beschreibung:
//
//  - Zentrale Liste der Feature-Pages. Navigation und Routen entstehen daraus, eine neue
//    Seite braucht nur hier einen Eintrag.
//========================================================================================

import { InjectionToken } from '@angular/core';
import { FeaturePage } from './feature-page';

export const featurePages: readonly FeaturePage[] = [
  {
    id: 'demo',
    path: '',
    title: 'Demo',
    loadComponent: () => import('../features/demo/demo').then((module) => module.Demo),
  },
];

export const FEATURE_PAGES = new InjectionToken<readonly FeaturePage[]>('FEATURE_PAGES', {
  factory: () => featurePages,
});
