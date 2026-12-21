import { describe, it, expect } from 'vitest';
import { isAuthError, unwrap } from '../../app/utils/unwrap';

describe('isAuthError', () => {
  it('recognises 401, PostgREST JWT codes and the SDK AuthRequiredError', () => {
    expect(isAuthError({ status: 401 })).toBe(true);
    expect(isAuthError({ code: 'PGRST301' })).toBe(true);
    expect(isAuthError({ code: 'PGRST302' })).toBe(true);
    expect(isAuthError(new Error('AuthRequiredError: Authentication required. A valid token is needed'))).toBe(true);
  });
  it('does not treat other failures as auth failures', () => {
    expect(isAuthError(null)).toBe(false);
    expect(isAuthError({ status: 500 })).toBe(false);
    expect(isAuthError({ code: '42501' })).toBe(false);
    expect(isAuthError(new Error('fetch failed'))).toBe(false);
  });
  it('unwrap carries the HTTP status and code through', () => {
    try {
      unwrap({ data: null, error: { message: 'JWT expired', code: 'PGRST301' }, status: 401 });
    } catch (e) {
      expect(isAuthError(e)).toBe(true);
      expect((e as { status?: number }).status).toBe(401);
    }
  });
});
