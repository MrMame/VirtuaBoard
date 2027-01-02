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
    await toggle(page, 'Eigenschaften');
    const main = await box(page.locator('main'));
    const name = await box(page.getByRole('heading', { name: 'Zwerg', exact: true }));
    const values = await box(page.locator('app-final-values'));
    const portrait = await box(page.locator('.portrait'));
    const areas = await areaBoxes(page);

    expect(portrait.top).toBeGreaterThanOrEqual(name.bottom);
    expect(values.top).toBeGreaterThanOrEqual(portrait.bottom);
    expect(values.left).toBeCloseTo(portrait.left, 0);
    expect(values.width).toBeCloseTo(portrait.width, 0);
    expect(portrait.left).toBeGreaterThanOrEqual(areas.Eigenschaften.right);
    expect(areas['Linke Hand'].left).toBeGreaterThanOrEqual(portrait.right);
    expect(areas.Kleidung.left).toBeGreaterThanOrEqual(areas['Linke Hand'].right);
    expect(areas['Rechte Hand'].left).toBeGreaterThanOrEqual(areas.Kleidung.right);
    expect(areas.Rucksack.left).toBeGreaterThanOrEqual(areas['Rechte Hand'].right);
    expect(areas.Rucksack.right).toBeLessThanOrEqual(main.right);
    // Das Kreuz steht linksbündig, der Rucksack füllt den Rest: überall nur der normale Abstand.
    const gap = portrait.left - areas.Eigenschaften.right;
    expect(areas['Linke Hand'].left - portrait.right).toBeCloseTo(gap, 0);
    expect(areas.Rucksack.left - areas['Rechte Hand'].right).toBeCloseTo(gap, 0);

    expectCross(areas);
    for (const side of [values, areas.Eigenschaften, areas.Rucksack]) {
      expect(side.bottom).toBeGreaterThanOrEqual(areas.Schuhe.bottom - 0.5);
      expect(areas.Gürtel.top - side.bottom).toBeCloseTo(gap, 0);
    }
    for (const side of [portrait, areas.Eigenschaften, areas.Rucksack]) {
      expect(side.top).toBeCloseTo(areas.Kopf.top, 0);
    }

    const property = await box(
      page.getByRole('group', { name: 'Eigenschaften' }).locator('app-card-tile').first(),
    );
    expect(property.left - areas.Eigenschaften.left).toBeCloseTo(
      areas.Eigenschaften.right - property.right,
      0,
    );

    expect(areas.Gürtel.top).toBeGreaterThanOrEqual(areas.Schuhe.bottom);
    expect(areas.Gürtel.left).toBeCloseTo(areas.Eigenschaften.left, 0);
    expect(areas.Gürtel.right).toBeCloseTo(areas.Rucksack.right, 0);
    expect(areas.Umhang.top).toBeGreaterThanOrEqual(areas.Gürtel.bottom);
    expect(areas.Ringe.top).toBeGreaterThanOrEqual(areas.Umhang.bottom);
    expect(findOverlaps({ Porträt: portrait, Werte: values, ...areas })).toEqual([]);

    const backpackCards = page.getByRole('group', { name: 'Rucksack' }).locator('app-card-tile');
    const lefts = await leftEdges(backpackCards);
    expect(lefts[1]).toBeGreaterThan(lefts[0]);
    expect(lefts[2]).toBe(lefts[0]);
    expect(await background(page, 'Rucksack')).toBe(await background(page, 'Gürtel'));
    expect(await background(page, 'Rucksack')).not.toBe(await background(page, 'Eigenschaften'));
    expect(await background(page, 'Kopf')).not.toBe(await background(page, 'Eigenschaften'));
    for (const name of ['Linke Hand', 'Rechte Hand', 'Kleidung', 'Schuhe']) {
      expect(await background(page, name)).toBe(await background(page, 'Kopf'));
    }
    expect(await horizontalOverflow(page)).toBe(0);

    // Mit mehr Platz bekommt der Rucksack eine weitere Kartenspalte.
    await toggle(page, 'Eigenschaften');
    await expect(page.getByRole('group', { name: 'Eigenschaften' })).toHaveCount(0);
    const widerLefts = await leftEdges(backpackCards);
    expect(widerLefts[2]).toBeGreaterThan(widerLefts[1]);
  });

  test('füllt die Höhe bis zum unteren Rand und macht dem Gürtel Platz', async ({ page }) => {
    await openCharacter(page);
    await toggle(page, 'Eigenschaften');
    const properties = page.getByRole('group', { name: 'Eigenschaften' });
    const belt = page.getByRole('group', { name: 'Gürtel' });
    const columns = [properties, page.locator('app-final-values')];
    const padding = 16;
    const gap = 12;
    const bottom = (await box(page.locator('main'))).bottom - padding;

    await expect(properties).toBeVisible();
    const beltBox = await box(belt);
    expect(beltBox.bottom).toBeCloseTo(bottom, 0);
    for (const column of columns) {
      expect((await box(column)).bottom).toBeCloseTo(beltBox.top - gap, 0);
    }

    await toggle(page, 'Gürtel');
    await expect(belt).toHaveCount(0);
    for (const column of columns) expect((await box(column)).bottom).toBeCloseTo(bottom, 0);
    expect(await mainVerticalOverflow(page)).toBe(0);

    await toggle(page, 'Gürtel');
    await expect(belt).toBeVisible();
    expect(await box(belt)).toEqual(beltBox);
    expect(await mainVerticalOverflow(page)).toBe(0);
  });

  test('macht die Endwerte so breit, dass nichts umbricht, solange Platz ist', async ({
    page,
    pocketbase,
  }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    // Volle Liste, damit auch die Bildlaufleiste Platz braucht
    pocketbase.cards[0].attributes = Array.from({ length: 40 }, (_, index) => ({
      name: `Widerstand gegen magische Angriffe ${index}`,
      value: index,
    }));
    await openCharacter(page);
    const values = page.locator('app-final-values');
    expect((await box(values)).width).toBeGreaterThan(192);
    expect(await countWrappedRows(values)).toBe(0);
    expect((await box(page.locator('.portrait'))).width).toBeCloseTo(192, 0);

    // Bei Platzmangel werden zuerst die Werte schmaler, die Seite scrollt nicht.
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.locator('.rail').click();
    await expect(page.locator('.side-menu')).toBeHidden();
    await toggle(page, 'Eigenschaften');
    await expect(page.getByRole('group', { name: 'Eigenschaften' })).toBeVisible();
    expect(await mainOverflow(page)).toBe(0);
    expect(await countWrappedRows(values)).toBeGreaterThan(0);
  });

  test('ändert die Breite der Endwerte am Griff und merkt sie sich', async ({ page }) => {
    await openCharacter(page);
    const values = page.locator('app-final-values');
    const handle = page.getByRole('separator', { name: 'Breite der endgültigen Werte' });
    const before = await widthOf(values);
    await dragHandle(page, handle, 60);
    await expect.poll(() => widthOf(values)).toBeCloseTo(before + 60, 0);
    await page.reload();
    await expect(values).toBeVisible();
    expect(await widthOf(values)).toBeCloseTo(before + 60, 0);

    // Weiter als der Platz reicht: Der Rucksack behält seine Mindestbreite.
    await dragHandle(page, handle, 700);
    await expect.poll(() => widthOf(values)).toBeGreaterThan(before + 60);
    expect(await mainOverflow(page)).toBe(0);
    const widest = await widthOf(values);
    await handle.press('ArrowLeft');
    await expect.poll(() => widthOf(values)).toBeCloseTo(widest - 16, 0);

    await handle.dblclick();
    await expect.poll(() => widthOf(values)).toBeCloseTo(before, 0);
    await page.reload();
    await expect(values).toBeVisible();
    expect(await widthOf(values)).toBeCloseTo(before, 0);
  });

  test('beginnt die Karten der mittleren Reihe auch bei umbrechender Beschriftung gleich hoch', async ({
    page,
    pocketbase,
  }) => {
    const hands = ['Linke Hand', 'Kleidung', 'Rechte Hand'];
    // Ohne Belegung bleibt „Kleidung“ einzeilig, die Hände brechen um.
    pocketbase.areas.find((area) => area.id === 'Kleidung').slots = 0;
    pocketbase.attach('Seil', 'Kleidung');
    await openCharacter(page);
    const middle = hands.map((name) => page.getByRole('group', { name }));
    const lines = await Promise.all(
      middle.map((area) =>
        area.locator('h3 > span').evaluateAll((all) => new Set(all.map((e) => e.offsetTop)).size),
      ),
    );
    expect(new Set(lines).size).toBeGreaterThan(1);
    const cards = await Promise.all(middle.map((area) => box(area.locator('li').first())));
    const tops = cards.map((card) => card.top);
    expect(tops[1]).toBeCloseTo(tops[0], 1);
    expect(tops[2]).toBeCloseTo(tops[0], 1);
  });

  // 1007 px: Platz für eine sichtbare Bildlaufleiste, die der Testbrowser ausblendet.
  for (const width of [1024, 1007]) {
    test(`passt bei ${width} px mit eingeklapptem Seitenmenü ohne waagerechtes Scrollen`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 768 });
      await openCharacter(page);
      await page.locator('.rail').click();
      await expect(page.locator('.side-menu')).toBeHidden();
      expect(await mainOverflow(page)).toBe(0);
      await toggle(page, 'Eigenschaften');
      await expect(page.getByRole('group', { name: 'Eigenschaften' })).toBeVisible();
      expect(await mainOverflow(page)).toBe(0);
    });
  }

  test('scrollt bei zu wenig Breite nur den Anzeigebereich', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 768 });
    await openCharacter(page);
    await toggle(page, 'Eigenschaften');
    await expect(page.getByRole('group', { name: 'Eigenschaften' })).toBeVisible();
    expect(await mainOverflow(page)).toBeGreaterThan(0);
    expect(await horizontalOverflow(page)).toBe(0);
    const areas = await areaBoxes(page);
    expect(findOverlaps(areas)).toEqual([]);
    expect(areas.Gürtel.right).toBeCloseTo(areas.Rucksack.right, 0);
  });

  test('zeigt beim ersten Besuch alles außer den Eigenschaften', async ({ page }) => {
    await openCharacter(page);
    await expect(page.locator('.toolbar button')).toHaveCount(4);
    await expect(page.locator('.portrait')).toBeVisible();
    await expect(page.locator('app-final-values')).toBeVisible();
    await expect(page.getByRole('group', { name: 'Rucksack' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Gürtel' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Eigenschaften' })).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText('Ein mürrischer Zwerg.');
    await expect(page.locator('body')).not.toContainText('Geldbeutel');
  });

  test('blendet mit jedem Knopf nur seinen Inhalt aus', async ({ page }) => {
    await openCharacter(page);
    await toggle(page, 'Eigenschaften');
    const parts = page.locator('.portrait, app-final-values, app-card-area');
    await expect(page.getByRole('group', { name: 'Eigenschaften' })).toBeVisible();
    const allParts = await listParts(parts);
    expect(allParts).toHaveLength(10);
    const backpack = page.getByRole('group', { name: 'Rucksack' });
    const { width: backpackWidth } = await box(backpack);
    for (const [name, hidden] of [
      ['Porträt und Werte', ['div', 'app-final-values']],
      ['Eigenschaften', ['Eigenschaften']],
      ['Rucksack', ['Rucksack']],
      ['Gürtel', ['Gürtel']],
    ]) {
      const button = page.locator('.toolbar').getByRole('button', { name });
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'false');
      expect(await listParts(parts)).toEqual(allParts.filter((part) => !hidden.includes(part)));
      if (['Porträt und Werte', 'Eigenschaften'].includes(name)) {
        expect((await box(backpack)).width).toBeGreaterThan(backpackWidth);
      }
      await button.click();
      await expect(parts).toHaveCount(allParts.length);
    }
  });

  test('zeigt auf freien Körperslots mittig ein Symbol aus einer vorhandenen Datei', async ({
    page,
    pocketbase,
  }) => {
    pocketbase.assignments = [];
    await openCharacter(page);
    const slots = page.locator('.body .empty-slot');
    await expect(slots).toHaveCount(5);
    for (const slot of await slots.all()) {
      const image = slot.locator('.image');
      const [outer, inner] = [await box(slot), await box(image)];
      expect(inner.left - outer.left).toBeCloseTo(outer.right - inner.right, 0);
      expect(inner.top - outer.top).toBeCloseTo(outer.bottom - inner.bottom, 0);
      const type = await image.evaluate(async (element) => {
        const [, url] = getComputedStyle(element).maskImage.match(/url\("(.+)"\)/);
        return (await fetch(url)).headers.get('content-type');
      });
      expect(type).toContain('image/svg+xml');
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

  test('scrollt viele Werte und Karten in sich, ohne den Gürtel zu verschieben', async ({
    page,
    pocketbase,
  }) => {
    await openCharacter(page);
    const belt = (await areaBoxes(page)).Gürtel;
    const attributes = [];
    for (let index = 0; index < 40; index++) {
      attributes.push({ name: `Wert ${index}`, value: index });
      pocketbase.cards.push({ ...pocketbase.cards[3], id: `c${index}`, name: `Karte ${index}` });
      pocketbase.attach(`c${index}`, 'Rucksack');
    }
    pocketbase.cards[0].attributes = attributes;
    await page.reload();
    const backpack = page.getByRole('group', { name: 'Rucksack' }).locator('ul');
    const values = page.locator('app-final-values dl');
    await expect(backpack.locator('app-card-tile')).toHaveCount(40);
    await expect(values.locator('> div')).toHaveCount(40);
    for (const list of [backpack, values]) {
      expect(await list.evaluate((all) => all.scrollHeight > all.clientHeight)).toBe(true);
      expect(await list.evaluate((all) => all.scrollWidth - all.clientWidth)).toBe(0);
    }
    expect((await areaBoxes(page)).Gürtel).toEqual(belt);

    // Ohne Bedienelemente darin muss die Liste selbst per Tastatur scrollen.
    await page.locator('.toolbar button').last().focus();
    await page.keyboard.press('Tab');
    await expect(values).toBeFocused();
    await page.keyboard.press('End');
    await expect(values.getByText('Wert 39')).toBeInViewport({ ratio: 1 });
  });

  test('rechnet Karten im Geldbeutel in die Endwerte ein', async ({ page, pocketbase }) => {
    pocketbase.cards[0].attributes.push({ name: 'Gold', value: 0 });
    pocketbase.cards[3].attributes_modifiers = [{ name: 'Gold', op: 'add', value: 10 }];
    pocketbase.assignments = pocketbase.assignments.filter((entry) => entry.card !== 'Seil');
    pocketbase.attach('Seil', 'Geldbeutel', 10);
    await openCharacter(page);
    await expect(page.locator('app-final-values')).toContainText(/Gold\s*100/);
    await expect(page.getByRole('button', { name: 'Seil' })).toHaveCount(0);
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
    await expect.poll(() => icons.length).toBeGreaterThanOrEqual(4);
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

  test('verwirft die vor dem Umbau gemerkten Bereiche einmalig', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('virtuaboard.characters.hidden-sections', 'belt,values');
      localStorage.setItem('virtuaboard.characters.selected', 'zwerg');
    });
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Zwerg', exact: true })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Gürtel' })).toBeVisible();
    await expect(page.locator('app-final-values')).toBeVisible();
    await expect(page.getByRole('group', { name: 'Eigenschaften' })).toHaveCount(0);

    await toggle(page, 'Eigenschaften');
    await toggle(page, 'Gürtel');
    await page.reload();
    await expect(page.getByRole('group', { name: 'Eigenschaften' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Gürtel' })).toHaveCount(0);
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
    await toggle(page, 'Eigenschaften');
    const lit = page.locator('main .highlighted');
    await expect(lit).toHaveCount(0);
    pocketbase.attach('Wunde', 'Eigenschaften');
    await pocketbase.notify('character_cards');
    await expect(lit).toHaveText(['Wunde', /Leben\s*9/]);
    const wound = page.getByRole('button', { name: 'Wunde' });
    const picture = wound.locator('img');
    await expect.poll(() => picture.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
    await expect(lit).toHaveCount(0);

    pocketbase.attach('Wunde', 'Eigenschaften');
    await pocketbase.notify('character_cards');
    await expect(lit).toHaveText([/Wunde\s*×2/, /Leben\s*8/]);
  });

  test('ändert Endwerte auch bei ausgeblendeten Eigenschaften', async ({ page, pocketbase }) => {
    await expect(page.getByRole('group', { name: 'Eigenschaften' })).toHaveCount(0);
    await expect(page.locator('app-final-values')).toContainText(/Leben\s*10/);
    pocketbase.attach('Wunde', 'Eigenschaften');
    await pocketbase.notify('character_cards');
    await expect(page.locator('app-final-values')).toContainText(/Leben\s*9/);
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

  test('entfernt einen verborgenen Charakter und zeigt ihn nach dem Freigeben vollständig', async ({
    page,
    pocketbase,
  }) => {
    const { characters, assignments } = pocketbase;
    const names = page.locator('.side-menu li');
    const dialog = page.getByRole('dialog', { name: 'Helm' });
    await page.getByRole('button', { name: 'Helm' }).click();
    await expect(dialog).toBeVisible();

    pocketbase.characters = characters.filter((entry) => entry.id !== 'zwerg');
    pocketbase.assignments = [];
    await pocketbase.notify('character_catalogue', 'delete');
    await expect(page.getByText('Wähle einen Charakter')).toBeVisible();
    await expect(names).toHaveText(['Goblin 2', 'Goblin 10']);
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('.portrait, app-card-tile')).toHaveCount(0);

    Object.assign(pocketbase, { characters, assignments });
    await pocketbase.notify('character_catalogue');
    await expect(names).toHaveText(['Goblin 2', 'Goblin 10', 'Zwerg']);
    const portrait = page.getByRole('img', { name: 'Porträt von Zwerg' });
    await expect.poll(() => portrait.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
    await expect(page.getByRole('group', { name: 'Kopf' })).toContainText('Helm');
    const potion = page.getByRole('button', { name: 'Trank' }).locator('img');
    await expect.poll(() => potion.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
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
    await expect(page.locator('.side-menu')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('.side-menu button').first()).toBeFocused();
    await selectCharacter(page);
    await expect(page.locator('.side-menu')).toBeHidden();
  });

  test('stellt alles untereinander', async ({ page, pocketbase }) => {
    pocketbase.areas.push({ id: 'Umhang', name: 'Umhang', slots: 1, sort_order: 0 });
    // Volle Listen: Die Endwerte stehen trotzdem in voller Länge da.
    pocketbase.cards[0].attributes = Array.from({ length: 40 }, (_, index) => ({
      name: `Wert ${index}`,
      value: index,
    }));
    await page.goto('/');
    await page.locator('.rail').click();
    await selectCharacter(page);
    await toggle(page, 'Eigenschaften');
    await expect(page.getByRole('group', { name: 'Eigenschaften' })).toBeVisible();
    const areas = await areaBoxes(page);
    const boxes = [
      await box(page.getByRole('heading', { name: 'Zwerg', exact: true })),
      await box(page.locator('.portrait')),
      areas.Eigenschaften,
      await box(page.locator('app-final-values')),
      await box(page.locator('.body')),
      areas.Gürtel,
      areas.Rucksack,
      areas.Umhang,
    ];
    for (let index = 1; index < boxes.length; index++) {
      expect(boxes[index].top).toBeGreaterThanOrEqual(boxes[index - 1].bottom);
    }
    expectCross(areas);
    await expect(page.getByRole('separator')).toBeHidden();
    // Das Kreuz steht mittig: links und rechts bleibt gleich viel Platz.
    const body = await box(page.locator('.body'));
    const freeLeft = areas['Linke Hand'].left - body.left;
    expect(freeLeft).toBeGreaterThan(0);
    expect(body.right - areas['Rechte Hand'].right).toBeCloseTo(freeLeft, 0);
    expect(boxes[1].height).toBeLessThanOrEqual(160);
    const values = page.locator('app-final-values dl');
    expect(await values.evaluate((list) => list.scrollHeight - list.clientHeight)).toBe(0);
    expect(await mainOverflow(page)).toBe(0);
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

async function toggle(page, name) {
  await page.locator('.toolbar').getByRole('button', { name }).click();
}

function listParts(parts) {
  return parts.evaluateAll((all) =>
    all.map((part) => part.getAttribute('aria-label') ?? part.localName),
  );
}

function expectCross(areas) {
  const { Kopf: head, Kleidung: clothes, Schuhe: shoes } = areas;
  const [left, right] = [areas['Linke Hand'], areas['Rechte Hand']];
  expect(clothes.top).toBeGreaterThanOrEqual(head.bottom);
  expect(shoes.top).toBeGreaterThanOrEqual(clothes.bottom);
  expect(clothes.left).toBeGreaterThanOrEqual(left.right);
  expect(right.left).toBeGreaterThanOrEqual(clothes.right);
  for (const area of [head, shoes]) expect(area.left).toBeCloseTo(clothes.left, 0);
  for (const area of [left, right]) expect(area.top).toBeCloseTo(clothes.top, 0);
}

function findOverlaps(boxes) {
  const entries = Object.entries(boxes);
  return entries.flatMap(([name, a], index) =>
    entries
      .slice(index + 1)
      .filter(
        ([, b]) =>
          a.left < b.right - 0.5 &&
          b.left < a.right - 0.5 &&
          a.top < b.bottom - 0.5 &&
          b.top < a.bottom - 0.5,
      )
      .map(([other]) => `${name} / ${other}`),
  );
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

function mainOverflow(page) {
  return page.locator('main').evaluate((element) => element.scrollWidth - element.clientWidth);
}

async function widthOf(element) {
  return (await box(element)).width;
}

// Einzeilige Werte sind 32 px hoch.
function countWrappedRows(values) {
  return values
    .locator('dl > div')
    .evaluateAll((rows) => rows.filter((row) => row.clientHeight > 40).length);
}

async function dragHandle(page, handle, distance) {
  const { left, top } = await box(handle);
  await page.mouse.move(left + 6, top + 100);
  await page.mouse.down();
  await page.mouse.move(left + 6 + distance, top + 100, { steps: 5 });
  await page.mouse.up();
}

function mainVerticalOverflow(page) {
  return page.locator('main').evaluate((element) => element.scrollHeight - element.clientHeight);
}

function leftEdges(elements) {
  return elements.evaluateAll((all) => all.map((element) => element.getBoundingClientRect().left));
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
