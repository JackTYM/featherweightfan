import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { expect, test } from '@playwright/test';
import { neon } from '@neondatabase/serverless';

const env = parseEnv(readFileSync('.env.test', 'utf8'));
const sql = neon(env.DATABASE_URL_UNPOOLED!);

// A 32×24 JPEG with an Exif block added, as a phone would write.
const JPEG = Buffer.from('/9j/4AAQSkZJRgABAQAASABIAAD/4QBARXhpZgAATU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAAqACAAQAAAABAAAAIKADAAQAAAABAAAAGAAAAAD/7QA4UGhvdG9zaG9wIDMuMAA4QklNBAQAAAAAAAA4QklNBCUAAAAAABDUHYzZjwCyBOmACZjs+EJ+/+ICKElDQ19QUk9GSUxFAAEBAAACGGFwcGwEAAAAbW50clJHQiBYWVogB+YAAQABAAAAAAAAYWNzcEFQUEwAAAAAQVBQTAAAAAAAAAAAAAAAAAAAAAAAAPbWAAEAAAAA0y1hcHBsAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKZGVzYwAAAPwAAAAwY3BydAAAASwAAABQd3RwdAAAAXwAAAAUclhZWgAAAZAAAAAUZ1hZWgAAAaQAAAAUYlhZWgAAAbgAAAAUclRSQwAAAcwAAAAgY2hhZAAAAewAAAAsYlRSQwAAAcwAAAAgZ1RSQwAAAcwAAAAgbWx1YwAAAAAAAAABAAAADGVuVVMAAAAUAAAAHABEAGkAcwBwAGwAYQB5ACAAUAAzbWx1YwAAAAAAAAABAAAADGVuVVMAAAA0AAAAHABDAG8AcAB5AHIAaQBnAGgAdAAgAEEAcABwAGwAZQAgAEkAbgBjAC4ALAAgADIAMAAyADJYWVogAAAAAAAA9tUAAQAAAADTLFhZWiAAAAAAAACD3wAAPb////+7WFlaIAAAAAAAAEq/AACxNwAACrlYWVogAAAAAAAAKDgAABELAADIuXBhcmEAAAAAAAMAAAACZmYAAPKnAAANWQAAE9AAAApbc2YzMgAAAAAAAQxCAAAF3v//8yYAAAeTAAD9kP//+6L///2jAAAD3AAAwG7/wAARCAAYACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9sAQwAJCQkJCQkQCQkQFhAQEBYeFhYWFh4mHh4eHh4mLiYmJiYmJi4uLi4uLi4uNzc3Nzc3QEBAQEBISEhISEhISEhI/9sAQwELDAwSERIfEREfSzMqM0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tL/90ABAAC/9oADAMBAAIRAxEAPwDsbO6ZW61qX2v2WlxRyXrMFckDAz0rhbrUxYwmbaWwDjHrXEajq8N5Esl67+YMgxqc4Ptn7tYRbNGj1SL4gaVIyhkdVZsAn+eK2YZ9J1WWSeJVLocFgcEj1rwGytjcyxJG4Cu3zDnOOvp6dK9Wt7i3tgxtIzGW980+drZk8qe5/9BJGJBArlZdIldsh1BySTgknP411Ddaqt/rPw/rXKmbtGZp9lNbTCR9vTB25APvg+1dCJKqL1qZaGJI/9k=', 'base64');
const exif = Buffer.from('Exif\0\0GPS-SECRET-LOCATION');
const PHOTO = Buffer.concat([JPEG.subarray(0, 2), Buffer.from([0xff, 0xe1, 0, exif.length + 2]), exif, JPEG.subarray(2)]);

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
    expect(stored.includes('GPS-SECRET-LOCATION')).toBe(false);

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
    page.once('dialog', (d) => d.accept());
    await page.getByRole('button', { name: 'Remove photo 1' }).click();
    await expect(page.getByRole('img', { name: /photo 1/ })).toHaveCount(0);
    expect(await sql`select 1 from part_photos where id = ${row!.id}`).toEqual([]);
  } finally {
    await sql`delete from parts where id = ${part!.id}`;
    await sql`update profiles set role = 'user' where username = ${username}`;
  }
});
