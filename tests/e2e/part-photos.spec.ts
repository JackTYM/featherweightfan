import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { expect, test } from '@playwright/test';
import { neon } from '@neondatabase/serverless';
import { LOCATION, PHOTO } from './photoFixture';

const env = parseEnv(readFileSync('.env.test', 'utf8'));
const sql = neon(env.DATABASE_URL_UNPOOLED!);

test('member offers a part photo, admin approves it, then removes it', async ({ page, request }) => {
  const stamp = Date.now();
  const username = `photo-${stamp}`;
  const [part] = await sql`insert into parts (name) values (${`Photo test ${stamp}`}) returning id`;
  const partPhotos = async () => (await (await request.get(`/api/public/parts/${part!.id}?t=${Math.random()}`)).json()).photos;
  try {
    await page.goto('/register');
    await page.getByLabel('Email').fill(`photo-${stamp}@example.test`);
    await page.getByLabel('Password').fill('e2e-Password-123');
    await page.getByLabel('Display name').fill('Photo Tester');
    await page.getByLabel('Username').fill(username);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/collection$/);

    await page.goto(`/parts/${part!.id}`);
    const file = page.getByLabel('Add a photo of this part');
    await expect(file).toBeDisabled(); // until they confirm it is theirs
    await page.getByLabel(/I took this photo/).check();
    await file.setInputFiles({ name: 'foot.jpg', mimeType: 'image/jpeg', buffer: PHOTO });
    await expect(page.getByText('once an admin approves it')).toBeVisible();

    const [row] = await sql`select id, r2_key from part_photos where part_id = ${part!.id}`;
    expect(await partPhotos()).toEqual([]);
    const stored = await (await request.get(`${env.NUXT_PUBLIC_R2_PUBLIC_BASE_URL}/${row!.r2_key}`)).body();
    expect(stored.length).toBeGreaterThan(100);
    expect(stored.includes(LOCATION)).toBe(false);

    // A plain member is refused by the admin API; the contributor cannot delete the file from under us.
    const call = (path: string, body: object = {}) => page.evaluate(async ([p, b]) => {
      const { token } = await (await fetch('/auth/token')).json();
      return (await fetch(p as string, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(b) })).status;
    }, [path, body] as const);
    expect(await call(`/api/admin/part-photos/${row!.id}/approve`)).toBe(403);
    expect(await call(`/api/admin/part-photos/${row!.id}/remove`)).toBe(403);
    expect(await call('/api/uploads/delete', { key: row!.r2_key })).toBe(409);

    await sql`update profiles set role = 'admin' where username = ${username}`;
    expect(await call(`/api/admin/part-photos/${row!.id}/approve`)).toBe(404); // upload link still live
    await sql`update part_photos set created_at = now() - interval '6 minutes' where id = ${row!.id}`;

    await page.goto('/admin/contributions');
    await page.getByRole('button', { name: `Approve photo of Photo test ${stamp}` }).click();
    await expect(page.getByText('Approved. It can take')).toBeVisible();
    expect(await partPhotos()).toMatchObject([{ username }]);

    await page.goto(`/parts/${part!.id}?fresh`);
    await expect(page.getByRole('img', { name: /photo 1/ })).toBeVisible();
    await page.getByRole('button', { name: 'Remove photo 1' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Remove photo' }).click();
    await expect(page.getByRole('img', { name: /photo 1/ })).toHaveCount(0);
    expect(await sql`select 1 from part_photos where id = ${row!.id}`).toEqual([]);
  } finally {
    await sql`delete from parts where id = ${part!.id}`;
    await sql`update profiles set role = 'user' where username = ${username}`;
  }
});