import { describe, it, expect } from 'vitest';
import { validateUpload, objectKey, isOwnedKey, ownedAvatarKey, sanitizeFilename, HEIC_MESSAGE, MAX_PHOTO_BYTES, MAX_DOCUMENT_BYTES } from '../../shared/uploads';

describe('validateUpload', () => {
  it('rejects HEIC by type or extension with the convert message', () => {
    expect(validateUpload('photo', 'image/heic', 1000, 'IMG_1.HEIC')).toBe(HEIC_MESSAGE);
    expect(validateUpload('photo', '', 1000, 'IMG_1.heic')).toBe(HEIC_MESSAGE);
  });
  it('accepts allowed photos within the limit', () => {
    expect(validateUpload('photo', 'image/jpeg', MAX_PHOTO_BYTES, 'a.jpg')).toBeNull();
    expect(validateUpload('avatar', 'image/webp', 2000, 'a.webp')).toBeNull();
  });
  it('rejects oversize, empty and wrong-type photos', () => {
    expect(validateUpload('photo', 'image/jpeg', MAX_PHOTO_BYTES + 1, 'a.jpg')).toMatch(/too large.*15 MB/);
    expect(validateUpload('photo', 'image/jpeg', 0, 'a.jpg')).toMatch(/empty/);
    expect(validateUpload('photo', 'application/pdf', 10, 'a.pdf')).toMatch(/JPEG, PNG or WebP/);
  });
  it('allows PDFs as documents up to 25 MB', () => {
    expect(validateUpload('document', 'application/pdf', MAX_DOCUMENT_BYTES, 'manual.pdf')).toBeNull();
    expect(validateUpload('document', 'application/pdf', MAX_DOCUMENT_BYTES + 1, 'manual.pdf')).toMatch(/25 MB/);
    expect(validateUpload('document', 'text/html', 10, 'x.html')).toMatch(/PDF/);
  });
});

describe('object keys', () => {
  const user = '11111111-1111-1111-1111-111111111111';
  const entry = '22222222-2222-2222-2222-222222222222';
  it('scopes photos to user and entry, avatars to user', () => {
    expect(objectKey(user, 'photo', entry, 'My Foot.JPG', 'abc')).toBe(`${user}/${entry}/abc-My_Foot.JPG`);
    expect(objectKey(user, 'avatar', null, 'me.png', 'abc')).toBe(`${user}/avatar/abc-me.png`);
  });
  it('sanitises path tricks out of filenames', () => {
    expect(sanitizeFilename('../../other/x.png')).toBe('x.png');
    expect(sanitizeFilename('..hidden')).toBe('hidden');
    expect(sanitizeFilename('')).toBe('file');
  });
  it('recognises owned keys only', () => {
    expect(isOwnedKey(user, `${user}/${entry}/44444444-4444-4444-4444-444444444444-x.png`)).toBe(true);
    expect(isOwnedKey(user, `33333333-3333-3333-3333-333333333333/x.png`)).toBe(false);
    expect(isOwnedKey(user, `${user}/../other/x.png`)).toBe(false);
    expect(isOwnedKey(user, `${user}xyz/x.png`)).toBe(false);
  });
  const id = '44444444-4444-4444-4444-444444444444';
  const other = '33333333-3333-3333-3333-333333333333';
  it('accepts every shape objectKey() produces', () => {
    for (const name of ['My Foot.JPG', '../../x.png', '..hidden', '', 'a%2e%2eb.png', 'a\\b/c.pdf', '日本.png', 'x'.repeat(500)]) {
      expect(isOwnedKey(user, objectKey(user, 'photo', entry, name, id))).toBe(true);
      expect(isOwnedKey(user, objectKey(user, 'document', entry, name, id))).toBe(true);
      expect(isOwnedKey(user, objectKey(user, 'avatar', null, name, id))).toBe(true);
    }
  });
  it('rejects encoded and other traversal tricks', () => {
    const bad = [
      `${user}/%2e%2e/${other}/${entry}/${id}-f.jpg`,
      `${user}/%2E%2e/${other}/${entry}/${id}-f.jpg`,
      `${user}/..%2f${other}/${entry}/${id}-f.jpg`,
      `${user}/${entry}\\..\\x/${id}-f.jpg`,
      `${user}//${entry}/${id}-f.jpg`,
      `${user}/${entry}//${id}-f.jpg`,
      `${user}/${entry}/${id}-100%.jpg`,
      `${user}/${entry}/${id}-f.jpg/`,
      `${user}/${entry}/${id}-f.jpg/extra`,
      `${user}/${entry}/${id}-f.jpg?x=1`,
      `${user}/${entry}/${id}-f.jpg#x`,
      `${user}/${entry}/${id}-`,
      `${user}/avatar/not-a-uuid-f.jpg`,
      `${user}/${entry}/${id}-f.jpg\n`,
    ];
    for (const key of bad) expect(isOwnedKey(user, key), JSON.stringify(key)).toBe(false);
  });
  it('rejects a non-uuid user id', () => {
    expect(isOwnedKey('a', `a/avatar/${id}-f.jpg`)).toBe(false);
  });
});
describe('ownedAvatarKey', () => {
  const user = '11111111-1111-1111-1111-111111111111';
  const other = '33333333-3333-3333-3333-333333333333';
  const id = '44444444-4444-4444-4444-444444444444';
  const base = 'https://image.featherweightfan.com';
  it('returns the key for the user\'s own avatar URL', () => {
    expect(ownedAvatarKey(user, `${base}/${user}/avatar/${id}-me.png`, base)).toBe(`${user}/avatar/${id}-me.png`);
  });
  it('returns null for foreign hosts, other users, non-avatar keys and empty values', () => {
    expect(ownedAvatarKey(user, `https://evil.example/${user}/avatar/${id}-me.png`, base)).toBeNull();
    expect(ownedAvatarKey(user, `${base}/${other}/avatar/${id}-me.png`, base)).toBeNull();
    expect(ownedAvatarKey(user, `${base}/${user}/22222222-2222-2222-2222-222222222222/${id}-x.png`, base)).toBeNull();
    expect(ownedAvatarKey(user, `${base}/cdn-cgi/image/width=64/${user}/avatar/${id}-me.png`, base)).toBeNull();
    expect(ownedAvatarKey(user, null, base)).toBeNull();
    expect(ownedAvatarKey(user, `${base}/${user}/avatar/${id}-me.png`, '')).toBeNull();
  });
});
