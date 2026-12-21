import { describe, it, expect, beforeAll } from 'vitest';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair, type CryptoKey, type JWTVerifyGetKey } from 'jose';
import { verifyNeonJwt } from '../../server/utils/jwt';

const ISS = 'https://auth.example.test';
let privateKey: CryptoKey;
let keys: JWTVerifyGetKey;

beforeAll(async () => {
  const pair = await generateKeyPair('ES256');
  privateKey = pair.privateKey;
  const jwk = await exportJWK(pair.publicKey);
  keys = createLocalJWKSet({ keys: [{ ...jwk, kid: 'k1', alg: 'ES256' }] });
});

function token(claims: Record<string, unknown>, opts: { iss?: string; exp?: number | string } = {}) {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: 'ES256', kid: 'k1' })
    .setIssuer(opts.iss ?? ISS)
    .setAudience(opts.iss ?? ISS)
    .setExpirationTime(opts.exp ?? '5m')
    .sign(privateKey);
}

describe('verifyNeonJwt', () => {
  it('returns sub for a valid token', async () => {
    expect(await verifyNeonJwt(await token({ sub: 'user-1' }), keys, ISS)).toBe('user-1');
  });
  it('rejects a token from another issuer', async () => {
    await expect(verifyNeonJwt(await token({ sub: 'u' }, { iss: 'https://evil.test' }), keys, ISS)).rejects.toThrow();
  });
  it('rejects an expired token', async () => {
    await expect(verifyNeonJwt(await token({ sub: 'u' }, { exp: Math.floor(Date.now() / 1000) - 60 }), keys, ISS)).rejects.toThrow();
  });
  it('rejects a token without sub', async () => {
    await expect(verifyNeonJwt(await token({}), keys, ISS)).rejects.toThrow(/sub/);
  });
});
