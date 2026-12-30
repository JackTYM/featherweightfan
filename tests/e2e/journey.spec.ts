import { expect, test, type APIRequestContext, type Locator } from '@playwright/test';
import { LOCATION, PHOTO } from './photoFixture';

/** Fetches the stored original behind a thumbnail and checks its metadata is gone. */
async function expectNoLocation(request: APIRequestContext, img: Locator) {
  const original = (await img.getAttribute('src'))!.replace(/\/cdn-cgi\/image\/[^/]+/, '');
  const res = await request.get(original);
  expect(res.ok()).toBe(true);
  expect((await res.body()).includes(LOCATION)).toBe(false);
}

test('collector journey: register → catalogue → Studio → share publicly', async ({ page, browser, request }) => {
  const stamp = Date.now();
  const username = `e2e-${stamp}`;

  await page.goto('/register');
  await page.getByLabel('Email').fill(`e2e-${stamp}@example.test`);
  await page.getByLabel('Password').fill('e2e-Password-123');
  await page.getByLabel('Display name').fill('E2E Collector');
  await page.getByLabel('Username').fill(username);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/collection$/);

  await page.getByRole('banner').getByRole('link', { name: '+ Add item' }).click();
  await page.getByLabel('Part name', { exact: true }).fill('Adjustable Hemmer');
  await page.getByLabel('Part #', { exact: true }).fill('35931');
  await page.getByLabel('Common Basic', { exact: true }).check();
  await page.getByRole('combobox', { name: /^Rarity/ }).selectOption('Common');
  await page.getByLabel('Estimated value (USD)').fill('45');
  await page.getByRole('button', { name: 'Save entry' }).click();
  await expect(page).toHaveURL(/\/entry\/[0-9a-f-]+\/edit$/);

  await page.getByLabel('Add photos').setInputFiles({ name: 'hemmer.jpg', mimeType: 'image/jpeg', buffer: PHOTO });
  await page.getByRole('button', { name: 'Use this crop' }).click();
  await expect(page.getByRole('img', { name: 'Photo 1' })).toBeVisible();
  await expectNoLocation(request, page.getByRole('img', { name: 'Photo 1' }));

  await page.goto('/studio');
  await page.getByLabel('Collection name').fill('Hemmers');
  await page.getByRole('button', { name: 'Create collection' }).click();
  await page.getByRole('link', { name: /Hemmers/ }).click();
  await page.getByRole('button', { name: 'Add Adjustable Hemmer (35931)' }).click();
  await expect(page.getByRole('list', { name: 'Entries in this collection' }).getByText('Adjustable Hemmer')).toBeVisible();

  await page.goto('/collection');
  await expect(page.getByRole('heading', { name: 'Adjustable Hemmer' })).toBeVisible();
  await expect(page.getByTestId('metric-entries')).toHaveText('1');
  await expect(page.getByTestId('metric-value')).toHaveText('$45.00');
  await expect(page.getByTestId('rarity-count-Common')).toHaveText('1');

  await page.goto('/settings');
  await page.getByLabel('Share my collection publicly').check();
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByRole('button', { name: 'Saved ✓' })).toBeVisible();
  await page.getByLabel('Choose a photo').setInputFiles({ name: 'me.jpg', mimeType: 'image/jpeg', buffer: PHOTO });
  await page.getByRole('button', { name: 'Use this crop' }).click();
  await expect(page.getByText('Avatar updated')).toBeVisible();
  await expectNoLocation(request, page.getByRole('banner').locator('img[src*="/avatar/"]'));

  const anon = await browser.newContext({ baseURL: test.info().project.use.baseURL, ignoreHTTPSErrors: true });
  const anonPage = await anon.newPage();
  await anonPage.goto(`/u/${username}`);
  await expect(anonPage.getByRole('heading', { name: 'Adjustable Hemmer' })).toBeVisible();
  await expect(anonPage.getByRole('heading', { name: 'Hemmers' })).toBeVisible();
  await expect(anonPage.locator('main img[src*="/avatar/"], .who img[src*="/avatar/"]').first()).toBeVisible();
  // What a link preview reads: server-rendered, with the collection's own photo or the site card.
  const html = await (await request.get(`/u/${username}`)).text();
  expect(html).toContain('<meta property="og:title" content="E2E Collector\'s Featherweight collection">');
  expect(html.match(/property="og:image" content="https:/g)).toHaveLength(1);
  await anon.close();
});
