// ========================================================================================
//  Beschreibung:
//
//  - Browser-Tests des Seitenaufbaus auf breiten und schmalen Bildschirmen.
//========================================================================================

import { expect, test } from './fake-pocketbase.mjs';

test.describe('breiter Bildschirm', () => {
  test.use({ viewport: { width: 1280, height: 400 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main')).toBeVisible();
  });

  test('ordnet alle Bereiche an und füllt das Fenster', async ({ page }) => {
    const navigation = await page.locator('app-navigation').boundingBox();
    const areas = [];
    for (const selector of ['.side-menu', 'app-resize-handle', '.rail', '.toolbar', 'main']) {
      areas.push(await page.locator(selector).boundingBox());
    }
    expect(navigation).toMatchObject({ x: 0, y: 0, width: 1280 });
    let left = 0;
    for (const area of areas) {
      expect(area.x).toBeCloseTo(left, 0);
      expect(area.y).toBeCloseTo(navigation.height, 0);
      expect(area.y + area.height).toBeCloseTo(400, 0);
      left = area.x + area.width;
    }
    expect(left).toBeCloseTo(1280, 0);
  });

  test('scrollt die Bereiche getrennt', async ({ page, pocketbase }) => {
    for (let index = 0; index < 10; index++) {
      pocketbase.characters.push({ id: `elfe${index}`, name: `Elfe ${index}`, description: '' });
    }
    await page.reload();
    await page.getByRole('button', { name: 'Zwerg' }).click();
    await expect(page.locator('.portrait')).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 220 });
    const selectors = ['.side-menu', '.toolbar', 'main'];
    for (const selector of selectors) {
      await page.locator(selector).evaluate((element) => element.scrollTo(0, 40));
      const positions = await page.evaluate(
        (all) => all.map((entry) => document.querySelector(entry).scrollTop),
        selectors,
      );
      expect(positions).toEqual(selectors.map((entry) => (entry === selector ? 40 : 0)));
      await page.locator(selector).evaluate((element) => element.scrollTo(0, 0));
    }
    expect(await pageOverflow(page)).toEqual({ x: 0, y: 0 });
  });

  test('klappt das Seitenmenü per Maus und Tastatur und merkt sich den Zustand', async ({
    page,
  }) => {
    const menu = page.locator('.side-menu');
    const rail = page.locator('.rail');
    const expandedWidth = (await page.locator('main').boundingBox()).width;
    // Mit dem Menü verschwindet auch sein Griff.
    const menuWidth = (await rail.boundingBox()).x;

    // Klick ganz unten: Die ganze Leiste ist klickbar, nicht nur das Symbol.
    await rail.click({ position: { x: 5, y: 300 } });
    await expect(menu).toBeHidden();
    expect((await page.locator('main').boundingBox()).width).toBeCloseTo(
      expandedWidth + menuWidth,
      0,
    );

    await page.reload();
    await expect(rail).toBeVisible();
    await expect(menu).toBeHidden();

    await rail.focus();
    await page.keyboard.press('Enter');
    await expect(menu).toBeVisible();
    await page.keyboard.press('Space');
    await expect(menu).toBeHidden();
    await page.keyboard.press('Space');
    await page.reload();
    await expect(menu).toBeVisible();
  });

  test('ändert die Breite des Seitenmenüs am Griff und merkt sie sich', async ({ page }) => {
    const menu = page.locator('.side-menu');
    const handle = page.getByRole('separator', { name: 'Breite des Seitenmenüs' });
    const before = await widthOf(menu);
    const mainBefore = await widthOf(page.locator('main'));
    await dragHandle(page, handle, 100);
    await expect.poll(() => widthOf(menu)).toBeCloseTo(before + 100, 0);
    expect(await widthOf(page.locator('main'))).toBeCloseTo(mainBefore - 100, 0);
    await page.reload();
    await expect(menu).toBeVisible();
    expect(await widthOf(menu)).toBeCloseTo(before + 100, 0);

    // Einklappen verwirft die Breite nicht.
    await page.locator('.rail').click();
    await expect(handle).toBeHidden();
    await page.locator('.rail').click();
    await expect(menu).toBeVisible();
    await expect.poll(() => widthOf(menu)).toBeCloseTo(before + 100, 0);

    await dragHandle(page, handle, 700);
    await expect.poll(() => widthOf(menu)).toBeCloseTo(640, 0);
    await dragHandle(page, handle, -630);
    await expect.poll(() => widthOf(menu)).toBeCloseTo(192, 0);
    expect(await pageOverflow(page)).toEqual({ x: 0, y: 0 });

    await handle.dblclick();
    await expect.poll(() => widthOf(menu)).toBeCloseTo(before, 0);
  });

  test('gibt den Platz ausgeblendeter Leisten an den Anzeigebereich', async ({ page }) => {
    // Keine Seite verzichtet bisher auf die Leisten. Dass sie dann entfallen, prüft der Unit-Test.
    await page
      .locator('.side-menu, app-resize-handle, .rail, .toolbar')
      .evaluateAll((all) => all.forEach((element) => element.remove()));
    expect(await page.locator('main').boundingBox()).toMatchObject({ x: 0, width: 1280 });
  });

  test('führt unbekannte Adressen zur Startseite', async ({ page }) => {
    await page.goto('/gibt-es-nicht');
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('link', { name: 'Charaktere' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
});

test.describe('schmaler Bildschirm', () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main')).toBeVisible();
  });

  test('zeigt die Navigation hinter dem Menüknopf', async ({ page }) => {
    const link = page.getByRole('link', { name: 'Charaktere' });
    await expect(page.locator('.current-page')).toHaveText('Charaktere');
    await expect(link).toBeHidden();
    await page.getByRole('button', { name: 'Menü', exact: true }).click();
    await expect(link).toBeVisible();
    await link.click();
    await expect(link).toBeHidden();
  });

  test('legt das Seitenmenü über den Inhalt und startet eingeklappt', async ({ page }) => {
    const menu = page.locator('.side-menu');
    const rail = page.locator('.rail');
    await expect(menu).toBeHidden();
    const before = await page.locator('main').boundingBox();

    await rail.click();
    await expect(menu).toBeVisible();
    await expect(page.getByRole('separator')).toHaveCount(0);
    expect(await page.locator('main').boundingBox()).toEqual(before);
    const menuBox = await menu.boundingBox();
    const railBox = await rail.boundingBox();
    expect(railBox.x).toBeCloseTo(menuBox.x + menuBox.width, 0);
    expect(railBox.x + railBox.width).toBeLessThanOrEqual(375);
    expect(await pageOverflow(page)).toEqual({ x: 0, y: 0 });

    await page.reload();
    await expect(rail).toBeVisible();
    await expect(menu).toBeHidden();
  });

  test('zeigt die Werkzeuge waagerecht am unteren Rand', async ({ page }) => {
    const toolbar = await page.locator('.toolbar').boundingBox();
    expect(toolbar).toMatchObject({ x: 0, width: 375 });
    expect(toolbar.y + toolbar.height).toBeCloseTo(667, 0);
    const buttons = page.locator('.toolbar button');
    const rows = await buttons.evaluateAll((all) =>
      all.map((button) => button.getBoundingClientRect().top),
    );
    expect(new Set(rows).size).toBe(1);

    await buttons.last().scrollIntoViewIfNeeded();
    await expect(buttons.last()).toBeInViewport({ ratio: 1 });
    expect(await pageOverflow(page)).toEqual({ x: 0, y: 0 });
  });
});

async function widthOf(element) {
  return (await element.boundingBox()).width;
}

async function dragHandle(page, handle, distance) {
  const { x, y } = await handle.boundingBox();
  await page.mouse.move(x + 6, y + 100);
  await page.mouse.down();
  await page.mouse.move(x + 6 + distance, y + 100, { steps: 5 });
  await page.mouse.up();
}

function pageOverflow(page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    return {
      x: root.scrollWidth - root.clientWidth,
      y: root.scrollHeight - root.clientHeight,
    };
  });
}
