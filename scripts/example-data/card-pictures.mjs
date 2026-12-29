// ========================================================================================
//  Beschreibung:
//
//  - Setzt Vorder- und Rückseiten der Beispielkarten als SVG zusammen. Die Farbe zeigt den
//    Kartentyp.
//========================================================================================

const COLORS = {
  Fähigkeit: { dark: "#4a2366", light: "#c79be8" },
  Gold: { dark: "#6b4a00", light: "#f5cf5b" },
  Item: { dark: "#1f3f5c", light: "#8fc1ea" },
  Klasse: { dark: "#6a2020", light: "#f0a090" },
  Rasse: { dark: "#1f4d2e", light: "#93d6a4" },
  Zustand: { dark: "#0f4c4c", light: "#85dbd6" },
};
const FONT = 'font-family="Georgia, serif" font-weight="700"';

// svg ist das quadratische Symbol der Karte.
export function drawCardFront({ name, type, svg }) {
  const { dark, light } = COLORS[type];
  const symbol = svg
    .trim()
    .replace("<svg ", '<svg x="40" y="75" width="170" height="170" ');
  return drawCard(
    type,
    `<rect x="22" y="22" width="206" height="36" rx="8" fill="${light}"/>
  <text x="125" y="47" text-anchor="middle" font-size="${name.length > 14 ? 19 : 22}" ${FONT} fill="#14100d">${escapeXml(name)}</text>
  <rect x="22" y="66" width="206" height="188" rx="8" fill="#14100d" stroke="${light}" stroke-width="2"/>
  ${symbol}
  <path d="M40 292H88M162 292H210" stroke="${light}" stroke-width="2"/>
  <path d="M125 272L145 292L125 312L105 292Z" fill="${dark}" stroke="${light}" stroke-width="3"/>`,
  );
}

export function drawCardBack(type) {
  const { dark, light } = COLORS[type];
  return drawCard(
    type,
    `<g fill="none" stroke="${light}" stroke-width="2" opacity="0.6">
    <path d="M125 30L220 175L125 320L30 175Z"/>
    <path d="M125 60L200 175L125 290L50 175Z"/>
    <path d="M24 24L70 70M226 24L180 70M24 326L70 280M226 326L180 280"/>
  </g>
  <circle cx="125" cy="175" r="52" fill="#14100d" stroke="${light}" stroke-width="4"/>
  <circle cx="125" cy="175" r="43" fill="${dark}"/>
  <text x="125" y="194" text-anchor="middle" font-size="54" ${FONT} fill="${light}">${type[0]}</text>`,
  );
}

function drawCard(type, content) {
  const { dark, light } = COLORS[type];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 350">
  <rect width="250" height="350" rx="16" fill="#14100d"/>
  <rect x="8" y="8" width="234" height="334" rx="12" fill="${dark}" stroke="${light}" stroke-width="4"/>
  ${content}
</svg>
`;
}

function escapeXml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
