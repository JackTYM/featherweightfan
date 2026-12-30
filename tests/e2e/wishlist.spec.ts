import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { neon } from '@neondatabase/serverless';
import { expect, test } from '@playwright/test';
import { PHOTO } from './photoFixture';

const env = parseEnv(readFileSync('.env.test', 'utf8'));
const sql = neon(env.DATABASE_URL_UNPOOLED!);
const SHOP_PHOTO = 'https://cdn.shopify.com/e2e/wish.jpg';

test('a wishlist item shows its part’s photo or one of its own; tidy-up lists only what needs doing', async ({ page }) => {
  const stamp = Date.now();
  const name = `Wish test ${stamp}`;
  await page.route(`${SHOP_PHOTO}*`, (route) => route.fulfill({ contentType: 'image/jpeg', body: PHOTO }));
  const [part] = await sql`insert into parts (name) values (${name}) returning id`;
  try {
    await sql`insert into part_sources (part_id, source, external_id, url, image_url)
      values (${part!.id}, 'featherweight-shop', ${`e2e-${stamp}`}, 'https://example.test/part', ${SHOP_PHOTO})`;
    await page.goto('/register');
    await page.getByLabel('Email').fill(`wish-${stamp}@example.test`);
    await page.getByLabel('Password').fill('e2e-Password-123');
    await page.getByLabel('Display name').fill('Wish Tester');
    await page.getByLabel('Username').fill(`wish-${stamp}`);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText('Your catalogue is empty')).toBeVisible();
    await expect(page.getByText('Worth a tidy-up')).toHaveCount(0);

    // The covers map is cached for five minutes, so answer it here.
    await page.route('**/api/public/parts/covers', (route) => route.fulfill({ json: { [part!.id]: SHOP_PHOTO } }));
    await page.goto(`/wishlist?part=${part!.id}`);
    await expect(page.getByRole('img', { name: 'Photo of the linked part' })).toBeVisible();
    await page.getByRole('button', { name: 'Add to wishlist' }).click();
    await expect(page.getByText('Reference photo', { exact: true })).toBeVisible();
    await page.getByLabel('Add your own photo').setInputFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: PHOTO });
    await page.getByRole('button', { name: 'Use this crop' }).click();
    await expect(page.getByLabel('Change photo')).toBeAttached();
    await expect(page.getByText('Reference photo', { exact: true })).toHaveCount(0);

    // One with no part, and its photo chosen in the form.
    await page.getByLabel('Name', { exact: true }).fill('Oil can');
    await page.getByLabel('Add a photo').setInputFiles({ name: 'b.jpg', mimeType: 'image/jpeg', buffer: PHOTO });
    await page.getByRole('button', { name: 'Keep whole photo' }).click();
    await page.getByRole('button', { name: 'Add to wishlist' }).click();
    const own = page.getByRole('img', { name: 'Oil can' });
    await expect(own).toBeVisible();
    await page.reload();
    await expect(own).toBeVisible();

    await page.goto('/entry/new');
    await page.getByLabel('Part name').fill('Tidy test');
    await page.getByRole('button', { name: 'Save entry' }).click();
    await expect(page).toHaveURL(/\/edit$/);
    await page.goto('/collection');
    await expect(page.getByRole('link', { name: /^Valuations over two years old/ })).toHaveCount(0);
    const filter = page.getByRole('link', { name: /^With no valuation/ });
    await filter.click();
    await expect(filter).toHaveAttribute('aria-current', 'true');
    await filter.click();
    await expect(page).toHaveURL(/\/collection$/);
  } finally {
    await sql`delete from parts where id = ${part!.id}`;
  }
});
