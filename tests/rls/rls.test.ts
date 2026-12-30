import { beforeAll, describe, expect, it } from 'vitest';
import { api, del, deniedOrEmpty, patch, post, signUp, userIdOf, type Api } from './helpers';

let a: Api; let b: Api; let anon: Api;
let aId: string; let bId: string;
let aEntry: string; let bEntry: string; let aCollection: string; let bCollection: string; let aContribution: string;
let aValuation: string; let aPhoto: string; let aDocument: string; let aWishlist: string; let aLink: string;

beforeAll(async () => {
  const [ta, tb] = await Promise.all([signUp('a'), signUp('b')]);
  aId = userIdOf(ta); bId = userIdOf(tb);
  a = api(ta); b = api(tb); anon = api(null);

  // The first Data API write after the database has been idle is refused with 42501 even for a valid JWT (see retryOnColdStart in app/utils/unwrap.ts); this test posts raw, so it retries itself.
  let first = await post(a, 'profiles', { username: `rls-a-${Date.now()}`, display_name: 'A' });
  for (let i = 0; i < 5 && (first.status === 401 || first.status === 403); i++) {
    await new Promise((r) => setTimeout(r, 1500));
    first = await post(a, 'profiles', { username: `rls-a-${Date.now()}`, display_name: 'A' });
  }
  expect(first.status).toBe(201);
  expect((await post(b, 'profiles', { username: `rls-b-${Date.now()}`, display_name: 'B' })).status).toBe(201);

  const ea = await post(a, 'entries', { name: 'A private hemmer' });
  expect(ea.status).toBe(201); aEntry = ea.body[0].id;
  const eb = await post(b, 'entries', { name: 'B foot' });
  expect(eb.status).toBe(201); bEntry = eb.body[0].id;
  const ea2 = await post(a, 'entries', { name: 'A second foot' });
  expect(ea2.status).toBe(201);

  const v = await post(a, 'valuations', { entry_id: aEntry, amount: 40, valued_on: '2025-01-01' });
  expect(v.status).toBe(201); aValuation = v.body[0].id;
  const p = await post(a, 'entry_photos', { entry_id: aEntry, r2_key: `${aId}/${aEntry}/x.jpg` });
  expect(p.status).toBe(201); aPhoto = p.body[0].id;
  const d = await post(a, 'entry_documents', { entry_id: aEntry, r2_key: `${aId}/${aEntry}/r.pdf`, filename: 'r.pdf', mime: 'application/pdf', size_bytes: 10 });
  expect(d.status).toBe(201); aDocument = d.body[0].id;
  const l = await post(a, 'entry_links', { entry_id: aEntry, linked_entry_id: ea2.body[0].id });
  expect(l.status).toBe(201); aLink = l.body[0].id;
  const ca = await post(a, 'studio_collections', { name: 'A set' }); aCollection = ca.body[0].id;
  const cb = await post(b, 'studio_collections', { name: 'B set' }); bCollection = cb.body[0].id;
  expect((await post(a, 'studio_collection_entries', { collection_id: aCollection, entry_id: aEntry })).status).toBe(201);
  const w = await post(a, 'wishlist_items', { name: 'Ruffler' });
  expect(w.status).toBe(201); aWishlist = w.body[0].id;
  const k = await post(a, 'part_contributions', { proposed: { name: 'Mystery gauge' }, note: 'seen at a show' });
  expect(k.status).toBe(201); aContribution = k.body[0].id;
});

describe('owner access', () => {
  it('A reads own entry with embedded children', async () => {
    const r = await a(`entries?id=eq.${aEntry}&select=id,valuations(amount),entry_photos(r2_key)`);
    expect(r.status).toBe(200);
    expect(r.body).toHaveLength(1);
    expect(r.body[0].valuations).toHaveLength(1);
    expect(r.body[0].entry_photos).toHaveLength(1);
  });
  it('A sees only their own profile', async () => {
    const r = await a('profiles?select=id');
    expect(r.body).toEqual([{ id: aId }]);
  });
});

describe('B cannot read A', () => {
  for (const table of ['valuations', 'entry_photos', 'entry_documents', 'studio_collection_entries', 'wishlist_items', 'part_contributions', 'entry_links']) {
    it(`reads nothing from ${table}`, async () => {
      const r = await b(`${table}?select=*`);
      expect(r.status).toBe(200);
      expect(r.body).toEqual([]);
    });
  }
  it('cannot see A entry, collection or profile', async () => {
    expect((await b(`entries?id=eq.${aEntry}`)).body).toEqual([]);
    expect((await b(`studio_collections?id=eq.${aCollection}`)).body).toEqual([]);
    expect((await b(`profiles?id=eq.${aId}`)).body).toEqual([]);
  });
});

describe('B cannot change A', () => {
  it('update and delete of A entry touch nothing', async () => {
    expect(deniedOrEmpty(await patch(b, `entries?id=eq.${aEntry}`, { name: 'hacked' }))).toBe(true);
    expect(deniedOrEmpty(await del(b, `entries?id=eq.${aEntry}`))).toBe(true);
    const still = await a(`entries?id=eq.${aEntry}&select=name`);
    expect(still.body).toEqual([{ name: 'A private hemmer' }]);
  });
  // Update and delete on every other user table; A's row must be unchanged afterwards.
  const cases: Array<{ table: string; id: () => string; col: string; value: unknown }> = [
    { table: 'valuations', id: () => aValuation, col: 'amount', value: 1 },
    { table: 'entry_photos', id: () => aPhoto, col: 'caption', value: 'hacked' },
    { table: 'entry_documents', id: () => aDocument, col: 'filename', value: 'hacked.pdf' },
    { table: 'entry_links', id: () => aLink, col: 'note', value: 'hacked' },
    { table: 'studio_collections', id: () => aCollection, col: 'name', value: 'hacked' },
    { table: 'wishlist_items', id: () => aWishlist, col: 'name', value: 'hacked' },
  ];
  for (const c of cases) {
    it(`update and delete of A ${c.table} row touch nothing`, async () => {
      expect(deniedOrEmpty(await patch(b, `${c.table}?id=eq.${c.id()}`, { [c.col]: c.value }))).toBe(true);
      expect(deniedOrEmpty(await del(b, `${c.table}?id=eq.${c.id()}`))).toBe(true);
      const still = await a(`${c.table}?id=eq.${c.id()}&select=${c.col}`);
      expect(still.body).toHaveLength(1);
      expect(still.body[0][c.col]).not.toBe(c.value);
    });
  }
  it('update and delete of A collection membership touch nothing', async () => {
    const q = `studio_collection_entries?collection_id=eq.${aCollection}&entry_id=eq.${aEntry}`;
    expect(deniedOrEmpty(await patch(b, q, { sort_order: 99 }))).toBe(true);
    expect(deniedOrEmpty(await del(b, q))).toBe(true);
    expect((await a(q + '&select=sort_order')).body).toEqual([{ sort_order: 0 }]);
  });
  it('update of A profile touches nothing', async () => {
    expect(deniedOrEmpty(await patch(b, `profiles?id=eq.${aId}`, { display_name: 'hacked' }))).toBe(true);
    expect((await a('profiles?select=display_name')).body).toEqual([{ display_name: 'A' }]);
  });
  it('cannot attach children to A entry', async () => {
    expect((await post(b, 'valuations', { entry_id: aEntry, amount: 1, valued_on: '2025-01-01' })).status).toBeGreaterThanOrEqual(400);
    expect((await post(b, 'entry_photos', { entry_id: aEntry, r2_key: `${bId}/x.jpg` })).status).toBeGreaterThanOrEqual(400);
    expect((await post(b, 'entry_documents', { entry_id: aEntry, r2_key: `${bId}/x.pdf`, filename: 'x.pdf', mime: 'application/pdf', size_bytes: 1 })).status).toBeGreaterThanOrEqual(400);
  });
  it('cannot repoint own child row at A entry', async () => {
    const own = await post(b, 'valuations', { entry_id: bEntry, amount: 5, valued_on: '2025-01-01' });
    expect(own.status).toBe(201);
    expect(deniedOrEmpty(await patch(b, `valuations?id=eq.${own.body[0].id}`, { entry_id: aEntry }))).toBe(true);
    expect((await a(`valuations?entry_id=eq.${aEntry}&select=id`)).body).toHaveLength(1);
  });
  it('cannot store a photo key under A prefix, even on own entry', async () => {
    expect((await post(b, 'entry_photos', { entry_id: bEntry, r2_key: `${aId}/stolen.jpg` })).status).toBeGreaterThanOrEqual(400);
    expect((await post(b, 'entry_documents', { entry_id: bEntry, r2_key: `${aId}/stolen.pdf`, filename: 's.pdf', mime: 'application/pdf', size_bytes: 1 })).status).toBeGreaterThanOrEqual(400);
    expect((await post(b, 'entry_photos', { entry_id: bEntry, r2_key: `${bId}/${bEntry}/ok.jpg` })).status).toBe(201);
  });
  it('cannot link to or collect A entry', async () => {
    expect((await post(b, 'entry_links', { entry_id: bEntry, linked_entry_id: aEntry })).status).toBeGreaterThanOrEqual(400);
    expect((await post(b, 'studio_collection_entries', { collection_id: bCollection, entry_id: aEntry })).status).toBeGreaterThanOrEqual(400);
    expect((await post(b, 'studio_collection_entries', { collection_id: aCollection, entry_id: bEntry })).status).toBeGreaterThanOrEqual(400);
  });
  it('can only give a wishlist item a photo from their own folder', async () => {
    expect((await post(b, 'wishlist_items', { name: 'x', photo_key: `${aId}/x/f.jpg` })).status).toBeGreaterThanOrEqual(400);
    expect((await post(b, 'wishlist_items', { name: 'x', photo_key: `${bId}/x/f.jpg` })).status).toBe(201);
  });
  it('cannot create rows owned by A', async () => {
    expect((await post(b, 'entries', { name: 'planted', user_id: aId })).status).toBeGreaterThanOrEqual(400);
    expect((await post(b, 'wishlist_items', { name: 'planted', user_id: aId })).status).toBeGreaterThanOrEqual(400);
    expect((await post(b, 'studio_collections', { name: 'planted', user_id: aId })).status).toBeGreaterThanOrEqual(400);
  });
});

describe('roles and moderation', () => {
  it('cannot make themselves admin', async () => {
    expect((await patch(b, `profiles?id=eq.${bId}`, { role: 'admin' })).status).toBeGreaterThanOrEqual(400);
    const me = await b('profiles?select=role');
    expect(me.body).toEqual([{ role: 'user' }]);
  });
  it('cannot insert a profile as admin', async () => {
    const c = api((await signUp('c')));
    expect((await post(c, 'profiles', { username: `rls-c-${Date.now()}`, display_name: 'C', role: 'admin' })).status).toBeGreaterThanOrEqual(400);
  });
  it('cannot self-approve or edit contributions', async () => {
    expect((await post(b, 'part_contributions', { proposed: { name: 'x' }, status: 'approved' })).status).toBeGreaterThanOrEqual(400);
    expect(deniedOrEmpty(await patch(a, `part_contributions?id=eq.${aContribution}`, { status: 'approved' }))).toBe(true);
    expect((await a(`part_contributions?id=eq.${aContribution}&select=status`)).body).toEqual([{ status: 'pending' }]);
  });
  it('cannot delete contributions', async () => {
    expect(deniedOrEmpty(await del(a, `part_contributions?id=eq.${aContribution}`))).toBe(true);
    expect((await a(`part_contributions?id=eq.${aContribution}&select=id`)).body).toHaveLength(1);
  });
});

describe('parts tables are server-only', () => {
  it('authenticated users get no access', async () => {
    expect((await b('parts?select=id')).status).toBeGreaterThanOrEqual(400);
    expect((await b('part_sources?select=id')).status).toBeGreaterThanOrEqual(400);
    expect((await b('part_photos?select=id')).status).toBeGreaterThanOrEqual(400);
    expect((await b('source_images?select=url')).status).toBeGreaterThanOrEqual(400);
    expect((await post(b, 'parts', { name: 'x' })).status).toBeGreaterThanOrEqual(400);
  });
  it('anonymous callers get nothing', async () => {
    expect(deniedOrEmpty(await anon('parts?select=id'))).toBe(true);
    expect(deniedOrEmpty(await anon('entries?select=id'))).toBe(true);
    expect(deniedOrEmpty(await anon('profiles?select=id'))).toBe(true);
  });
});
