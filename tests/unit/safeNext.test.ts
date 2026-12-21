import { describe, it, expect } from 'vitest';
import { safeNext } from '../../shared/safeNext';

describe('safeNext', () => {
  it('keeps same-site paths, including query strings', () => {
    expect(safeNext('/entry/abc/edit')).toBe('/entry/abc/edit');
    expect(safeNext('/collection?q=hemmer&cat=Foot')).toBe('/collection?q=hemmer&cat=Foot');
  });
  it('falls back for absolute, protocol-relative, backslash and non-string values', () => {
    for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', '/ok\\path', 'collection', '', undefined, null, ['/a'], 5]) {
      expect(safeNext(bad), String(bad)).toBe('/collection');
    }
  });
  it('uses a custom fallback', () => expect(safeNext('//x', '/')).toBe('/'));
});
