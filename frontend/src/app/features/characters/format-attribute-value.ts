// ========================================================================================
//  Beschreibung:
//
//  - Wandelt Attributwerte in Text um: Ja/Nein, deutsche Zahlen und Listen mit Komma.
//========================================================================================

import { AttributeValue } from './attribute';

// Verbirgt Rechenreste von Kommazahlen wie 0,30000000000000004.
const numberFormat = new Intl.NumberFormat('de-DE', {
  maximumFractionDigits: 10,
  useGrouping: false,
});

export function formatAttributeValue(value: AttributeValue): string {
  if (typeof value === 'boolean') return value ? 'Ja' : 'Nein';
  if (typeof value === 'number') return numberFormat.format(value);
  if (typeof value === 'string') return value;
  return value.map(formatAttributeValue).join(', ');
}

/** Mit Vorzeichen, z. B. „+3“. */
export function formatModifier(value: number): string {
  return (value > 0 ? '+' : '') + numberFormat.format(value);
}
