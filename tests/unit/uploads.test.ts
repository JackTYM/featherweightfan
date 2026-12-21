import { describe, it, expect } from 'vitest';
import { validateUpload, objectKey, isOwnedKey, sanitizeFilename, HEIC_MESSAGE, MAX_PHOTO_BYTES, MAX_DOCUMENT_BYTES } from '../../shared/uploads';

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
    expect(isOwnedKey(user, `${user}/${entry}/abc-x.png`)).toBe(true);
    expect(isOwnedKey(user, `33333333-3333-3333-3333-333333333333/x.png`)).toBe(false);
    expect(isOwnedKey(user, `${user}/../other/x.png`)).toBe(false);
    expect(isOwnedKey(user, `${user}xyz/x.png`)).toBe(false);
  });
});
