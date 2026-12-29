// ========================================================================================
//  Beschreibung:
//
//  - Browser-Tests der Seite „Charaktere“: Auswahl, Anordnung, Werkzeugleiste, Karten,
//    Live-Aktualisierung und gemerkter Zustand.
//========================================================================================

import { expect, test } from './fake-pocketbase.mjs';

test.describe('breiter Bildschirm', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('sortiert die Liste und zeigt den angeklickten Charakter', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Wähle einen Charakter')).toBeVisible();
    await expect(page.locator('.side-menu li')).toHaveText(['Goblin 2', 'Goblin 10', 'Zwerg']);

    await selectCharacter(page);
    await expect(page.locator('.side-menu [aria-current]')).toHaveText('Zwerg');
    await expect(page.getByText('Ein mürrischer Zwerg.')).toBeVisible();
    await expect(page.locator('app-final-values dl > div')).toHaveText([
      /Leben\s*10/,
      /Stärke\s*6/,
      /Dunkelsicht\s*Ja/,
    ]);
    const portrait = page.getByRole('img', { name: 'Porträt von Zwerg' });
    await expect.poll(() => portrait.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  });

  test('ordnet alles wie im Wireframe an', async ({ page, pocketbase }) => {
    pocketbase.areas.push(
      { id: 'Ringe', name: 'Ringe', slots: 2, cards_take_effect: true, sort_order: 11 },
      { id: 'Umhang', name: 'Umhang', slots: 1, cards_take_effect: true, sort_order: 10 },
    );
    for (const card of ['Trank', 'Seil', 'Helm']) pocketbase.attach(card, 'Rucksack');
    await openCharacter(page);
    const main = await page.locator('main').boundingBox();
    const name = await box(page.getByRole('heading', { name: 'Zwerg', exact: true }));
    const description = await box(page.getByText('Ein mürrischer Zwerg.'));
    const values = await box(page.locator('app-final-values'));
    const portrait = await box(page.locator('.portrait'));
    const areas = await areaBoxes(page);

    expect(description.top).toBeGreaterThanOrEqual(name.bottom);
    expect(values.top).toBeGreaterThanOrEqual(description.bottom);
    expect(areas.Eigenschaften.left).toBeGreaterThanOrEqual(values.right);
    expect(areas['Linke Hand'].left).toBeGreaterThanOrEqual(areas.Eigenschaften.right);
    expect(portrait.left).toBeGreaterThanOrEqual(areas['Linke Hand'].right - 1);
    expect(areas['Rechte Hand'].left).toBeGreaterThanOrEqual(portrait.right - 1);
    expect(areas.Rucksack.left).toBeGreaterThanOrEqual(areas['Rechte Hand'].right);
    expect(areas.Rucksack.right).toBeLessThanOrEqual(main.x + main.width);

    expect(areas.Kopf.top).toBeLessThan(portrait.top);
    expect(areas.Kopf.bottom).toBeGreaterThan(portrait.top);
    expect(areas.Kleidung.top).toBeGreaterThan(areas.Kopf.bottom);
    expect(areas.Kleidung.bottom).toBeLessThanOrEqual(portrait.bottom);
    expect(areas.Schuhe.top).toBeGreaterThanOrEqual(areas.Kleidung.bottom);
    expect(areas.Schuhe.top).toBeLessThan(portrait.bottom);
    expect(areas.Schuhe.bottom).toBeGreaterThan(portrait.bottom);

    expect(areas.Gürtel.top).toBeGreaterThanOrEqual(areas.Schuhe.bottom);
    expect(areas.Geldbeutel.left).toBeGreaterThanOrEqual(areas.Gürtel.right);
    expect(areas.Geldbeutel.top).toBeCloseTo(areas.Gürtel.top, 0);
    expect(areas.Umhang.top).toBeGreaterThanOrEqual(areas.Gürtel.bottom);
    expect(areas.Ringe.top).toBeGreaterThanOrEqual(areas.Umhang.bottom);

    const backpackCards = page.getByRole('group', { name: 'Rucksack' }).locator('app-card-tile');
    const lefts = await backpackCards.evaluateAll((all) =>
      all.map((card) => card.getBoundingClientRect().left),
    );
    expect(lefts[1]).toBeGreaterThan(lefts[0]);
    expect(lefts[2]).toBe(lefts[0]);
    expect(await background(page, 'Rucksack')).not.toBe(await background(page, 'Gürtel'));
    expect(await horizontalOverflow(page)).toBe(0);
  });

  test('blendet mit jedem Knopf nur seinen Bereich aus', async ({ page }) => {
    await openCharacter(page);
    const areas = page.locator('main app-final-values, main app-card-area');
    const allAreas = await areas.count();
    const fullWidth = await middleWidth(page);
    for (const name of ['Endgültige Werte', 'Eigenschaften', 'Rucksack', 'Gürtel', 'Geldbeutel']) {
      const button = page.locator('.toolbar').getByRole('button', { name });
      const area = areas.filter({ has: page.getByRole('heading', { name, exact: false }) });
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await expect(area).toHaveCount(1);
      const beltWidth = (await areaBoxes(page)).Gürtel.width;

      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'false');
      await expect(area).toHaveCount(0);
      await expect(areas).toHaveCount(allAreas - 1);
      if (name === 'Geldbeutel') {
        expect((await areaBoxes(page)).Gürtel.width).toBeGreaterThan(beltWidth);
      } else if (name !== 'Gürtel') {
        expect(await middleWidth(page)).toBeGreaterThan(fullWidth);
      }
      await button.click();
      await expect(areas).toHaveCount(allAreas);
    }
  });

  test('zeigt Anzahl, Belegung und freie Slots des Gürtels', async ({ page }) => {
    await openCharacter(page);
    const belt = page.getByRole('group', { name: 'Gürtel' });
    await expect(belt.locator('app-card-tile')).toHaveCount(2);
    await expect(belt.getByText('×3')).toBeVisible();
    await expect(belt.getByText('4/10')).toBeVisible();
    await expect(belt.locator('.empty-slot')).toHaveCount(6);
    await expect(page.getByRole('group', { name: 'Rucksack' })).toContainText('Keine Karten');
  });

  test('scrollt volle unbegrenzte Bereiche in sich', async ({ page, pocketbase }) => {
    for (let index = 0; index < 40; index++) {
      pocketbase.cards.push({ ...pocketbase.cards[3], id: `c${index}`, name: `Karte ${index}` });
      pocketbase.attach(`c${index}`, 'Rucksack');
    }
    await openCharacter(page);
    const list = page.getByRole('group', { name: 'Rucksack' }).locator('ul');
    expect(await list.evaluate((all) => all.scrollHeight > all.clientHeight)).toBe(true);
    await expect(list.locator('app-card-tile')).toHaveCount(40);
  });

  test('färbt die Symbole passend zum Zustand des Knopfs', async ({ page }) => {
    const icons = [];
    page.on('response', (response) => {
      if (response.url().endsWith('.svg')) icons.push(response);
    });
    await page.goto('/');
    const button = page.getByRole('button', { name: 'Gürtel' });
    const [active, activeText] = await iconAndTextColor(button);
    expect(active).toBe(activeText);
    await button.click();
    const [inactive, inactiveText] = await iconAndTextColor(button);
    expect(inactive).toBe(inactiveText);
    expect(inactive).not.toBe(active);
    await expect(button).toHaveAttribute('title', 'Gürtel');
    await expect.poll(() => icons.length).toBeGreaterThanOrEqual(5);
    expect(icons.every((response) => response.ok())).toBe(true);
  });

  test('lädt nichts aus dem Internet', async ({ page }) => {
    const hosts = new Set();
    page.on('request', (request) => hosts.add(new URL(request.url()).host));
    await openCharacter(page);
    await page.getByRole('button', { name: 'Helm' }).click();
    await expect(page.getByRole('img', { name: 'Rückseite' })).toBeVisible();
    expect([...hosts].sort()).toEqual(['localhost:4300', 'localhost:8090']);
  });

  test('bedient die Detailansicht mit Maus und Tastatur', async ({ page }) => {
    await openCharacter(page);
    const card = page.getByRole('button', { name: 'Helm' });
    const dialog = page.getByRole('dialog', { name: 'Helm' });

    await card.focus();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Item');
    await expect(dialog).toContainText('Schützt den Kopf.');
    await expect(dialog).toContainText('Stärke: +1');
    await expect(dialog.getByRole('img')).toHaveCount(2);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(card).toBeFocused();

    await page.keyboard.press('Enter');
    await dialog.getByRole('button', { name: 'Schließen' }).press('Enter');
    await expect(dialog).toBeHidden();
    await expect(card).toBeFocused();

    await card.click();
    await dialog.getByText('Schützt den Kopf.').click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(dialog).toBeHidden();
    await expect(card).toBeFocused();
  });

  test('merkt sich Charakter und Bereiche über das Neuladen', async ({ page }) => {
    await openCharacter(page);
    await page.getByRole('button', { name: 'Rucksack' }).click();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Zwerg', exact: true })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Rucksack' })).toHaveCount(0);
    await expect(page.getByRole('group', { name: 'Gürtel' })).toBeVisible();
  });
});

test.describe('Live-Aktualisierung', () => {
  test.beforeEach(async ({ page }) => openCharacter(page));

  test('übernimmt Slotzahl und Namen der Bereiche', async ({ page, pocketbase }) => {
    pocketbase.areas.find((area) => area.id === 'Gürtel').slots = 5;
    pocketbase.areas.find((area) => area.id === 'Kopf').name = 'Haupt';
    await pocketbase.notify('card_equipment_areas');
    await expect(page.getByRole('group', { name: 'Gürtel' })).toContainText('4/5');
    await expect(page.getByRole('group', { name: 'Haupt' })).toContainText('Helm');
    const areas = await areaBoxes(page);
    expect(areas.Haupt.top).toBeGreaterThanOrEqual(areas.Gürtel.bottom);
  });

  test('zeigt eine neue Karte mit Bild und lässt Änderungen kurz leuchten', async ({
    page,
    pocketbase,
  }) => {
    const lit = page.locator('main .highlighted');
    await expect(lit).toHaveCount(0);
    pocketbase.attach('Wunde', 'Eigenschaften');
    await pocketbase.notify('character_cards');
    await expect(lit).toHaveText([/Leben\s*9/, 'Wunde']);
    const wound = page.getByRole('button', { name: 'Wunde' });
    const picture = wound.locator('img');
    await expect.poll(() => picture.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
    await expect(lit).toHaveCount(0);

    pocketbase.attach('Wunde', 'Eigenschaften');
    await pocketbase.notify('character_cards');
    await expect(lit).toHaveText([/Leben\s*8/, /Wunde\s*×2/]);
  });

  test('übernimmt eine geänderte Karte auch in der offenen Detailansicht', async ({
    page,
    pocketbase,
  }) => {
    await page.getByRole('button', { name: 'Helm' }).click();
    Object.assign(
      pocketbase.cards.find((card) => card.id === 'Helm'),
      { name: 'Goldhelm', attributes_modifiers: [{ name: 'Stärke', op: 'add', value: 4 }] },
    );
    await pocketbase.notify('card_catalogue');
    await expect(page.getByRole('dialog', { name: 'Goldhelm' })).toContainText('Stärke: +4');
    await expect(page.locator('app-final-values')).toContainText(/Stärke\s*9/);
  });

  test('entfernt einen gelöschten Charakter', async ({ page, pocketbase }) => {
    pocketbase.characters = pocketbase.characters.filter((entry) => entry.id !== 'zwerg');
    pocketbase.assignments = [];
    await pocketbase.notify('character_catalogue');
    await expect(page.getByText('Wähle einen Charakter')).toBeVisible();
    await expect(page.locator('.side-menu li')).toHaveText(['Goblin 2', 'Goblin 10']);
    await page.reload();
    await expect(page.getByText('Wähle einen Charakter')).toBeVisible();
  });

  test('behält bei einem Abbruch die Werte und holt Änderungen nach', async ({
    page,
    pocketbase,
  }) => {
    await pocketbase.goOffline();
    await expect(page.getByText('Keine Verbindung')).toBeVisible();
    await expect(page.locator('app-final-values')).toContainText(/Leben\s*10/);
    pocketbase.attach('Wunde', 'Eigenschaften', 3);
    pocketbase.isOnline = true;
    await expect(page.locator('app-final-values')).toContainText(/Leben\s*7/);
    await expect(page.getByText('Keine Verbindung')).toBeHidden();
  });
});

test('verbindet sich, wenn PocketBase erst nach der Seite startet', async ({
  page,
  pocketbase,
}) => {
  pocketbase.isOnline = false;
  await page.goto('/');
  await expect(page.getByText('Keine Verbindung')).toBeVisible();
  pocketbase.isOnline = true;
  await expect(page.locator('.side-menu li')).toHaveCount(3);
  await expect(page.getByText('Keine Verbindung')).toBeHidden();
});

test.describe('schmaler Bildschirm', () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test('öffnet die Liste per Knopf und schließt sie nach der Auswahl', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Wähle einen Charakter')).toBeVisible();
    await page.getByRole('button', { name: 'Charaktere anzeigen' }).click();
    await page.keyboard.press('Tab');
    await expect(page.locator('.side-menu button').first()).toBeFocused();
    await selectCharacter(page);
    await expect(page.locator('.side-menu')).toBeHidden();
  });

  test('stellt alles untereinander', async ({ page, pocketbase }) => {
    pocketbase.areas.push({ id: 'Umhang', name: 'Umhang', slots: 1, sort_order: 0 });
    await page.goto('/');
    await page.locator('.rail').click();
    await selectCharacter(page);
    const areas = await areaBoxes(page);
    const boxes = [
      await box(page.getByRole('heading', { name: 'Zwerg', exact: true })),
      await box(page.getByText('Ein mürrischer Zwerg.')),
      await box(page.locator('app-final-values')),
      await box(page.locator('.figure')),
      areas.Gürtel,
      areas.Eigenschaften,
      areas.Geldbeutel,
      areas.Rucksack,
      areas.Umhang,
    ];
    for (let index = 1; index < boxes.length; index++) {
      expect(boxes[index].top).toBeGreaterThanOrEqual(boxes[index - 1].bottom);
    }
    const main = page.locator('main');
    expect(await main.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
    expect(await horizontalOverflow(page)).toBe(0);
  });
});

async function openCharacter(page) {
  await page.goto('/');
  await selectCharacter(page);
}

async function selectCharacter(page) {
  await page.locator('.side-menu').getByRole('button', { name: 'Zwerg' }).click();
  await expect(page.getByRole('heading', { name: 'Zwerg', exact: true })).toBeVisible();
}

async function box(locator) {
  return locator.evaluate((element) => element.getBoundingClientRect().toJSON());
}

function areaBoxes(page) {
  return page
    .locator('app-card-area')
    .evaluateAll((all) =>
      Object.fromEntries(
        all.map((area) => [area.getAttribute('aria-label'), area.getBoundingClientRect().toJSON()]),
      ),
    );
}

function middleWidth(page) {
  return page.locator('.middle').evaluate((element) => element.clientWidth);
}

function iconAndTextColor(button) {
  return button.evaluate((element) => [
    getComputedStyle(element.querySelector('.image')).backgroundColor,
    getComputedStyle(element).color,
  ]);
}

function background(page, name) {
  return page
    .getByRole('group', { name })
    .evaluate((element) => getComputedStyle(element).backgroundColor);
}

function horizontalOverflow(page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth - root.clientWidth;
  });
}
