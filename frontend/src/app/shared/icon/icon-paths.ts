// ========================================================================================
//  Beschreibung:
//
//  - SVG-Pfade aller Symbole, gezeichnet als Linien in einem Feld von 24 × 24.
//========================================================================================

export const iconPaths = {
  brush: 'M20 4 10 14M8 13c-3 0-3 3-3 4s-1 2-2 2c1 1 3 2 5 2 3 0 4-2 4-4 0-2-2-4-4-4Z',
  'chevron-down': 'm5 9 7 7 7-7',
  'chevron-left': 'm15 5-7 7 7 7',
  'chevron-right': 'm9 5 7 7-7 7',
  cursor: 'm5 3 14 8-6 2-3 6Z',
  eraser: 'm4 15 10-11 6 6-9 10H8ZM9 10l6 6M11 20h10',
  menu: 'M4 6h16M4 12h16M4 18h16',
  redo: 'm15 4 5 5-5 5M20 9H10a6 6 0 0 0 0 12h3',
  square: 'M5 5h14v14H5Z',
  undo: 'M9 4 4 9l5 5M4 9h10a6 6 0 0 1 0 12h-3',
} as const;

export type IconName = keyof typeof iconPaths;
