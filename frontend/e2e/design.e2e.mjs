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

// [Vordergrund, Hintergrund, Mindestkontrast] für alle verwendeten Farbpaare
const COLOR_PAIRS = [
  ['text', 'background', 7],
  ['text', 'surface', 7],
  ['text', 'control', 7],
  ['text-muted', 'background', 7],
  ['text-muted', 'surface', 7],
  ['text-muted', 'control', 7],
  ['accent', 'surface', 7],
  ['on-accent', 'accent', 7],
  ['border', 'background', 3],
  ['border', 'surface', 3],
  ['border', 'control', 3],
  ['accent', 'background', 3],
  ['accent', 'control', 3],
  ['text', 'backpack', 7],
  ['text-muted', 'backpack', 7],
  ['border', 'backpack', 3],
  ['accent', 'backpack', 3],
  ['highlight', 'surface', 3],
  ['highlight', 'control', 3],
  ['highlight', 'backpack', 3],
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
    .locator('a:visible, button:enabled:visible, summary:visible, input:visible, select:visible')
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
        control: document.activeElement.matches('a, button, summary, input, select'),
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

async function readColor(page, name) {
  const color = await page.evaluate((variable) => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.color = `var(--color-${variable})`;
    const result = getComputedStyle(probe).color;
    probe.remove();
    return result;
  }, name);
  return parseRgb(color);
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
    while (getComputedStyle(ancestor).backgroundColor === 'rgba(0, 0, 0, 0)') {
      ancestor = ancestor.parentElement;
    }
    result.push({
      text,
      inDialog: element.closest('dialog') !== null,
      color: getComputedStyle(element).color,
      background: getComputedStyle(ancestor).backgroundColor,
    });
  }
  return result;
}

function parseRgb(color) {
  return color.match(/[\d.]+/g).map(Number);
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
