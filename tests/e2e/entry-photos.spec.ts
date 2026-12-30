import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { neon } from '@neondatabase/serverless';
import { expect, test } from '@playwright/test';
import { HEIC, PHOTO } from './photoFixture';

const env = parseEnv(readFileSync('.env.test', 'utf8'));
const sql = neon(env.DATABASE_URL_UNPOOLED!);
const SHOP_PHOTO = 'https://cdn.shopify.com/e2e/part.jpg';

test('an entry shows its part’s photo until it has cropped photos of its own', async ({ page }) => {
  const stamp = Date.now();
  await page.route(`${SHOP_PHOTO}*`, (route) => route.fulfill({ contentType: 'image/jpeg', body: PHOTO }));
  const [part] = await sql`insert into parts (name) values (${`Entry photo test ${stamp}`}) returning id`;
  try {
    await sql`insert into part_sources (part_id, source, external_id, url, image_url)
      values (${part!.id}, 'featherweight-shop', ${`e2e-${stamp}`}, 'https://example.test/part', ${SHOP_PHOTO})`;
    await page.goto('/register');
    await page.getByLabel('Email').fill(`entry-${stamp}@example.test`);
    await page.getByLabel('Password').fill('e2e-Password-123');
    await page.getByLabel('Display name').fill('Entry Tester');
    await page.getByLabel('Username').fill(`entry-${stamp}`);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/collection$/);

    const reference = page.getByRole('img', { name: 'Photo of the linked part' });
    await page.goto(`/entry/new?part=${part!.id}`);
    await expect(reference).toBeVisible();
    await page.getByRole('button', { name: 'Save entry' }).click();
    await expect(page).toHaveURL(/\/edit$/);
    await expect(reference).toBeVisible();
    await page.goto('/collection');
    await expect(page.getByText('Reference photo')).toBeVisible();

    await page.goto(`/entry/new?part=${part!.id}`);
    await expect(page.getByLabel('Part name', { exact: true })).not.toHaveValue(''); // filled in from the part
    await page.getByLabel('Add photos').setInputFiles([
      ...['a.jpg', 'b.jpg'].map((name) => ({ name, mimeType: 'image/jpeg', buffer: PHOTO })),
      { name: 'IMG_1.HEIC', mimeType: 'image/heic', buffer: HEIC },
    ]);
    await expect(page.getByRole('heading', { name: 'Crop photo 1 of 3' })).toBeVisible();
    await page.getByRole('button', { name: 'Use this crop' }).click();
    await expect(page.getByRole('heading', { name: 'Crop photo 2 of 3' })).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('button', { name: 'Keep whole photo' }).click();
    await expect(page.getByRole('img', { name: /^Photo \d/ })).toHaveCount(2);
    await expect(reference).toHaveCount(0);
    await page.getByRole('button', { name: 'Adjust crop of photo 2' }).click();
    await page.getByRole('slider', { name: 'Zoom' }).fill('2');
    await page.getByRole('button', { name: 'Use this crop' }).click();
    await page.getByRole('button', { name: 'Save entry' }).click();
    await expect(page).toHaveURL(/\/edit$/);

    const first = page.getByRole('img', { name: 'Photo 1' });
    await expect(page.getByRole('img', { name: /^Photo \d/ })).toHaveCount(2);
    expect(await first.evaluate(async (img: HTMLImageElement) => { await img.decode(); return img.naturalWidth / img.naturalHeight; })).toBeCloseTo(4 / 3, 1);

    // Recropping a stored photo swaps the file and keeps its place.
    const before = await first.getAttribute('src');
    await page.getByRole('button', { name: 'Adjust crop of photo 1' }).click();
    await page.getByRole('slider', { name: 'Zoom' }).fill('2');
    await page.getByRole('button', { name: 'Use this crop' }).click();
    await expect(first).not.toHaveAttribute('src', before!);
    await expect(page.getByRole('img', { name: /^Photo \d/ })).toHaveCount(2);

    // Removing things asks first, in our own dialog.
    const dialog = page.getByRole('dialog');
    await page.getByRole('button', { name: 'Remove photo 2' }).click();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('img', { name: /^Photo \d/ })).toHaveCount(2);
    await page.getByRole('button', { name: 'Remove photo 2' }).click();
    await dialog.getByRole('button', { name: 'Remove photo' }).click();
    await expect(page.getByRole('img', { name: /^Photo \d/ })).toHaveCount(1);
    const docs = page.getByRole('region', { name: 'Documents' });
    await docs.getByLabel('Add documents').setInputFiles({ name: 'manual.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });
    await docs.getByRole('button', { name: 'Remove' }).click();
    await dialog.getByRole('button', { name: 'Remove document' }).click();
    await expect(docs.getByText('No documents yet')).toBeVisible();

    const linked = page.getByRole('region', { name: 'Linked entries' });
    await linked.getByLabel('Link note').fill('came in this box');
    await linked.getByRole('button', { name: /^Add Entry photo test/ }).click();
    await expect(linked.getByText('came in this box')).toBeVisible();
    await expect(linked.getByText('Every other entry is already linked.')).toBeVisible();

    // A collection made here holds this entry; Save also adds a value that was only typed.
    await page.getByLabel('New collection name').fill('Feet');
    await page.getByRole('button', { name: 'Create and add' }).click();
    await expect(page.getByRole('button', { name: /^Feet/ })).toHaveAttribute('aria-pressed', 'true');
    await page.getByLabel('New value (USD)').fill('45');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page).toHaveURL(/\/entry\/[^/]+$/);
    await expect(page.getByText('$45.00')).toBeVisible();

    await page.getByRole('link', { name: 'Edit' }).click();
    await page.getByRole('button', { name: 'Delete this entry' }).click();
    await dialog.getByRole('button', { name: 'Delete entry' }).click();
    await expect(page).toHaveURL(/\/collection$/);
    await expect(page.getByTestId('metric-entries')).toHaveText('1');
  } finally {
    await sql`delete from parts where id = ${part!.id}`;
  }
});
