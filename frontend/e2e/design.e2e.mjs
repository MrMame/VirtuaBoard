// ========================================================================================
//  Beschreibung:
//
//  - Browser-Tests des Designs: Kontraste, zentrale Farbwerte, Klickflächen und Fokus.
//========================================================================================

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from './fake-pocketbase.mjs';

const APP_DIR = join(import.meta.dirname, '..', 'src', 'app');
const COLOR_VALUE = /#[0-9a-f]{3,8}\b(?=\s*[;,)'"])|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i;

// [Vordergrund, Hintergrund, Mindestkontrast] für alle verwendeten Farbpaare. Nicht dabei sind
// --color-border und --color-navigation-border: Sie sind rein dekorativ.
const COLOR_PAIRS = [
  ['text', 'background', 7],
  ['text', 'surface', 7],
  ['text', 'control', 7],
  ['text-muted', 'background', 7],
  ['text-muted', 'surface', 7],
  ['text-muted', 'control', 7],
  ['accent', 'surface', 7],
  ['on-accent', 'accent', 7],
  ['outline', 'background', 3],
  ['outline', 'surface', 3],
  ['outline', 'control', 3],
  ['accent', 'background', 3],
  ['accent', 'control', 3],
  ['text', 'leather', 7],
  ['text-muted', 'leather', 7],
  ['outline', 'leather', 3],
  ['accent', 'leather', 3],
  ['text', 'body-area', 7],
  ['text-muted', 'body-area', 7],
  ['outline', 'body-area', 3],
  ['accent', 'body-area', 3],
  ['highlight', 'body-area', 3],
  ['highlight', 'surface', 3],
  ['highlight', 'control', 3],
  ['highlight', 'leather', 3],
];

test('alle Farbpaare erreichen den Mindestkontrast', async ({ page }) => {
  await page.goto('/');
  for (const [foreground, background, minimum] of COLOR_PAIRS) {
    const ratio = contrast(await readColor(page, foreground), await readColor(page, background));
    expect.soft(ratio, `${foreground} auf ${background}`).toBeGreaterThanOrEqual(minimum);
  }
});

test('sichtbarer Text erreicht 7:1 in der gerenderten Seite', async ({ page }) => {
  await openCharacter(page);
  const texts = await page.evaluate(collectTextColors);
  expect(texts.length).toBeGreaterThan(10);
  for (const { text, color, background } of texts) {
    expect.soft(contrast(parseRgb(color), parseRgb(background)), text).toBeGreaterThanOrEqual(7);
  }
});

test('auf dem Hintergrundbild steht kein Text ohne eigene Fläche', async ({ page }) => {
  const response = page.waitForResponse(/Stein-Kachel\.jpg$/);
  await page.goto('/');
  expect((await response).headers()['content-type']).toBe('image/jpeg');
  await expect(page.getByText('Wähle einen Charakter')).toBeVisible();
  expect((await page.evaluate(collectTextColors)).filter(({ onImage }) => onImage)).toEqual([]);

  await openCharacter(page);
  expect((await page.evaluate(collectTextColors)).filter(({ onImage }) => onImage)).toEqual([]);
});

test('Text erreicht 7:1 auch auf den hellsten Stellen des Holzes im Seitenmenü', async ({
  page,
}) => {
  // So groß, dass jede Stelle der Kachel (1024 × 1024 px) in der Höhe und die halbe Breite zu sehen ist
  await page.setViewportSize({ width: 1280, height: 1100 });
  await page.addInitScript(() => localStorage.setItem('virtuaboard.side-menu-width', '640'));
  const response = page.waitForResponse(/Holzbretter-Boden\.jpg$/);
  await page.goto('/');
  expect((await response).headers()['content-type']).toBe('image/jpeg');
  await expect(page.getByRole('button', { name: 'Zwerg' })).toBeVisible();
  await page.addStyleTag({ content: '.side-menu > * { visibility: hidden }' });
  await expectReadableTexture(page, '.side-menu');
});

for (const [selector, file] of [
  ['app-navigation header', 'Nahtloser-Holz-Boden-horizontal.jpg'],
  ['.toolbar', 'Nahtloser-Holz-Boden.jpg'],
]) {
  test(`das Holz von „${selector}“ trifft den Ton der Fläche und lässt Text lesbar`, async ({
    page,
  }) => {
    const response = page.waitForResponse(`**/images/${file}`);
    await page.goto('/');
    expect((await response).headers()['content-type']).toBe('image/jpeg');
    // Vergrößert, damit die ganze Kachel (425 × 425 px) zu sehen ist
    await page.addStyleTag({
      content: `${selector} { flex: none !important; min-width: 425px; height: 426px; border: 0 !important }
        ${selector} > * { visibility: hidden }`,
    });
    const { mean } = await expectReadableTexture(page, selector);
    const surface = await readColor(page, 'surface');
    mean.forEach((value, index) => expect(Math.abs(value - surface[index])).toBeLessThan(2));
  });
}

test('jeder Bereich der Charakterseite wirft einen verschwommenen Schatten', async ({ page }) => {
  await openCharacter(page);
  const shadows = await page
    .locator('main h2, .portrait, app-final-values, app-card-area')
    .evaluateAll((all) => all.map((element) => getComputedStyle(element).boxShadow));
  expect(shadows).toHaveLength(11);
  // Farbe, Versatz x und y, Unschärfe, Ausdehnung
  for (const shadow of shadows) expect(shadow).toMatch(/^rgba\(0, 0, 0, 0\.8\) 0px 4px 14px 2px$/);
});

test('der Rucksack ist dunkler als der Gürtel', async ({ page }) => {
  await openCharacter(page);
  await page.waitForLoadState('networkidle');
  await page.addStyleTag({
    content: `.backpack, .belt { border: 0 !important; border-radius: 0 !important }
      .backpack > *, .belt > * { visibility: hidden }`,
  });
  const backpack = await expectReadableTexture(page, '.backpack');
  const belt = await expectReadableTexture(page, '.belt');
  expect(luminance(backpack.mean)).toBeLessThan(luminance(belt.mean));
});

for (const [area, file] of [
  ['.backpack', 'Nahtloser-Ledersack-Boden.jpg'],
  ['.belt', 'Nahtloser-Ledersack-Boden.jpg'],
  ['[data-place=head]', 'Nahtloser-Stein-Kachel.jpg'],
]) {
  test(`Text erreicht 7:1 auch auf den hellsten Stellen des Bildes in „${area}“`, async ({
    page,
  }) => {
    const response = page.waitForResponse(`**/images/${file}`);
    await openCharacter(page);
    expect((await response).headers()['content-type']).toBe('image/jpeg');
    // Vergrößert, damit die ganze Kachel (höchstens 554 × 554 px) zu sehen ist
    await page.setViewportSize({ width: 1600, height: 1000 });
    await page.addStyleTag({
      content: `main * { visibility: hidden }
      main ${area} { visibility: visible; min-width: 556px; min-height: 556px; border: 0 !important }`,
    });
    const { mean } = await expectReadableTexture(page, area);
    if (area === '[data-place=head]') {
      const tone = await readColor(page, 'body-area');
      mean.forEach((value, index) => expect(Math.abs(value - tone[index])).toBeLessThan(4));
    }
  });
}

test('Knöpfe, freie Slots, Symbole und Griffe nutzen die erkennbare Farbe', async ({ page }) => {
  await openCharacter(page);
  // Ausgeblendet, damit der Knopf „Gürtel“ nicht aktiv ist
  await page.locator('.toolbar').getByRole('button', { name: 'Gürtel' }).click();
  await page.mouse.move(0, 0);
  const outline = await readColor(page, 'outline');
  for (const [selector, property] of [
    ['.toolbar [aria-pressed=false]', 'borderTopColor'],
    ['.body .empty-slot', 'borderTopColor'],
    ['.body .empty-slot app-icon', 'color'],
    ['.grip', 'backgroundColor'],
  ]) {
    const element = page.locator(selector).first();
    const color = await element.evaluate((node, name) => getComputedStyle(node)[name], property);
    expect(parseRgb(color), selector).toEqual(outline);
  }
});

test('Farbwerte stehen nur in styles.scss', () => {
  const files = readdirSync(APP_DIR, { recursive: true }).filter((file) =>
    /\.(scss|html|ts)$/.test(file),
  );
  expect(files.length).toBeGreaterThan(0);
  const hits = files.filter((file) => COLOR_VALUE.test(readFileSync(join(APP_DIR, file), 'utf8')));
  expect(hits).toEqual([]);
});

test('die Detailansicht erreicht 7:1 und hat eine große Klickfläche', async ({ page }) => {
  await openCharacter(page);
  await page.getByRole('button', { name: 'Helm' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const texts = (await page.evaluate(collectTextColors)).filter(({ inDialog }) => inDialog);
  expect(texts.length).toBeGreaterThan(4);
  for (const { text, color, background } of texts) {
    expect.soft(contrast(parseRgb(color), parseRgb(background)), text).toBeGreaterThanOrEqual(7);
  }
  const button = await dialog.getByRole('button').boundingBox();
  expect(Math.min(button.width, button.height)).toBeGreaterThanOrEqual(44);
});

for (const width of [1280, 375]) {
  test(`Klickflächen sind bei ${width} px mindestens 44 × 44 px groß`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openCharacter(page);
    if (width === 375) {
      await page.locator('.rail').click();
      await page.getByRole('button', { name: 'Menü', exact: true }).click();
    }
    const targets = page.locator(
      'a:visible, button:not(.rail):visible, summary:visible, .field input:visible, select:visible, .choice:visible',
    );
    expect(await targets.count()).toBeGreaterThan(10);
    for (const target of await targets.all()) {
      const box = await target.boundingBox();
      const name = await target.evaluate((element) => element.outerHTML.slice(0, 80));
      expect.soft(box.width, name).toBeGreaterThanOrEqual(44);
      expect.soft(box.height, name).toBeGreaterThanOrEqual(44);
    }
  });
}

test('alle Bedienelemente sind per Tabulator mit sichtbarem Fokus erreichbar', async ({ page }) => {
  await openCharacter(page);
  const expected = await page
    .locator(
      'a:visible, button:enabled:visible, summary:visible, input:visible, select:visible, [role=separator]:visible',
    )
    .count();
  const accent = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.color = 'var(--color-accent)';
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  });
  for (let index = 0; index < expected; index++) {
    await page.keyboard.press('Tab');
    const focus = await page.evaluate(() => {
      const style = getComputedStyle(document.activeElement);
      const isNew = !document.activeElement.dataset.visited;
      document.activeElement.dataset.visited = 'true';
      return {
        isNew,
        control: document.activeElement.matches(
          'a, button, summary, input, select, [role=separator]',
        ),
        outline: style.outlineStyle,
        color: style.outlineColor,
      };
    });
    expect(focus).toEqual({ isNew: true, control: true, outline: 'solid', color: accent });
  }
});

// Eine Seite mit möglichst vielen verschiedenen Bedienelementen
async function openCharacter(page) {
  await page.addInitScript(() => {
    localStorage.setItem('virtuaboard.characters.selected', 'zwerg');
    localStorage.setItem('virtuaboard.characters.hidden-sections-v2', '');
  });
  await page.goto('/');
  await expect(page.locator('.portrait')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Eigenschaften' })).toBeVisible();
}

async function readColor(page, name, parent = 'body') {
  const color = await page.evaluate(
    ([variable, selector]) => {
      const probe = document.querySelector(selector).appendChild(document.createElement('i'));
      probe.style.color = `var(--color-${variable})`;
      const result = getComputedStyle(probe).color;
      probe.remove();
      return result;
    },
    [name, parent],
  );
  return parseRgb(color);
}

async function expectReadableTexture(page, selector) {
  const image = await page.locator(selector).screenshot();
  const { colors, mean } = await page.evaluate(readColors, image.toString('base64'));
  // Mehr als eine Farbe: Das Bild ist wirklich zu sehen.
  expect(colors.length).toBeGreaterThan(20);
  const brightest = colors.reduce((a, b) => (luminance(a) > luminance(b) ? a : b));
  for (const name of ['text', 'text-muted']) {
    const ratio = contrast(await readColor(page, name, selector), brightest);
    expect.soft(ratio, `${name} auf ${brightest}`).toBeGreaterThanOrEqual(7);
  }
  return { mean };
}

// Läuft im Browser: alle verschiedenen Farben eines PNG und ihr Durchschnitt.
async function readColors(base64) {
  const image = new Image();
  image.src = `data:image/png;base64,${base64}`;
  await image.decode();
  const canvas = new OffscreenCanvas(image.width, image.height).getContext('2d');
  canvas.drawImage(image, 0, 0);
  const { data } = canvas.getImageData(0, 0, image.width, image.height);
  const colors = new Set();
  const sums = [0, 0, 0];
  for (let index = 0; index < data.length; index += 4) {
    colors.add((data[index] << 16) | (data[index + 1] << 8) | data[index + 2]);
    sums.forEach((_, channel) => (sums[channel] += data[index + channel]));
  }
  return {
    colors: [...colors].map((color) => [color >> 16, (color >> 8) & 255, color & 255]),
    mean: sums.map((sum) => sum / (data.length / 4)),
  };
}

// Läuft im Browser: Textfarbe und nächster deckender Hintergrund jedes sichtbaren Textes.
function collectTextColors() {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const result = [];
  while (walker.nextNode()) {
    const element = walker.currentNode.parentElement;
    const text = walker.currentNode.textContent.trim();
    if (!text || !element.checkVisibility() || element.closest(':disabled, script, option')) {
      continue;
    }
    let ancestor = element;
    let onImage = false;
    while (getComputedStyle(ancestor).backgroundColor === 'rgba(0, 0, 0, 0)') {
      onImage ||= getComputedStyle(ancestor).backgroundImage !== 'none';
      ancestor = ancestor.parentElement;
    }
    result.push({
      text,
      onImage,
      inDialog: element.closest('dialog') !== null,
      color: getComputedStyle(element).color,
      background: getComputedStyle(ancestor).backgroundColor,
    });
  }
  return result;
}

function parseRgb(color) {
  const values = color.match(/[\d.]+/g).map(Number);
  // Mit color-mix() gemischte Farben liefert der Browser als color(srgb …) mit Werten von 0 bis 1.
  return color.startsWith('color(srgb') ? values.map((value) => value * 255) : values;
}

function contrast(first, second) {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

function luminance([red, green, blue]) {
  const [r, g, b] = [red, green, blue].map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
