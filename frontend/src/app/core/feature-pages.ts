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
    id: 'characters',
    path: '',
    title: 'Charaktere',
    loadComponent: () =>
      import('../features/characters/characters').then((module) => module.Characters),
  },
];

export const FEATURE_PAGES = new InjectionToken<readonly FeaturePage[]>('FEATURE_PAGES', {
  factory: () => featurePages,
});
