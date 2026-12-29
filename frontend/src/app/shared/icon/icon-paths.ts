// ========================================================================================
//  Beschreibung:
//
//  - SVG-Pfade der Symbole des Seitenaufbaus, gezeichnet als Linien in einem Feld von 24 × 24.
//    Symbole einzelner Seiten liegen als Dateien in frontend/public/images/.
//========================================================================================

export const iconPaths = {
  'chevron-down': 'm5 9 7 7 7-7',
  'chevron-left': 'm15 5-7 7 7 7',
  'chevron-right': 'm9 5 7 7-7 7',
  menu: 'M4 6h16M4 12h16M4 18h16',
} as const;

export type IconName = keyof typeof iconPaths;
