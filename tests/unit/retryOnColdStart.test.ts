import { describe, it, expect, vi } from 'vitest';
import { retryOnColdStart } from '../../app/utils/unwrap';

const rls = () => Object.assign(new Error('new row violates row-level security policy for table "profiles"'), { code: '42501' });
const fast = { delays: [0, 0, 0] };

describe('retryOnColdStart', () => {
  it('retries the first-request RLS refusal Neon returns after the Data API has been idle', async () => {
    const fn = vi.fn().mockRejectedValueOnce(rls()).mockResolvedValueOnce('row');
    await expect(retryOnColdStart(fn, fast)).resolves.toBe('row');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('gives up and surfaces the error when the refusal persists', async () => {
    const fn = vi.fn().mockRejectedValue(rls());
    await expect(retryOnColdStart(fn, fast)).rejects.toMatchObject({ code: '42501' });
    expect(fn).toHaveBeenCalledTimes(4);
  });

  it('does not retry any other error', async () => {
    const fn = vi.fn().mockRejectedValue(Object.assign(new Error('taken'), { code: '23505' }));
    await expect(retryOnColdStart(fn, fast)).rejects.toMatchObject({ code: '23505' });
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
