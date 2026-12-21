import { describe, it, expect, beforeAll } from 'vitest';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair, type CryptoKey, type JWTVerifyGetKey } from 'jose';
import { verifyNeonJwt } from '../../server/utils/jwt';

const USER = '11111111-1111-1111-1111-111111111111';
const ISS = 'https://auth.example.test';
let privateKey: CryptoKey;
let keys: JWTVerifyGetKey;

beforeAll(async () => {
  const pair = await generateKeyPair('EdDSA');
  privateKey = pair.privateKey;
  const jwk = await exportJWK(pair.publicKey);
  keys = createLocalJWKSet({ keys: [{ ...jwk, kid: 'k1', alg: 'EdDSA' }] });
});

function token(claims: Record<string, unknown>, opts: { iss?: string; exp?: number | string } = {}) {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: 'EdDSA', kid: 'k1' })
    .setIssuer(opts.iss ?? ISS)
    .setAudience(opts.iss ?? ISS)
    .setExpirationTime(opts.exp ?? '5m')
    .sign(privateKey);
}

describe('verifyNeonJwt', () => {
  it('returns sub for a valid token', async () => {
    expect(await verifyNeonJwt(await token({ sub: USER }), keys, ISS)).toBe(USER);
  });
  it('rejects a token from another issuer', async () => {
    await expect(verifyNeonJwt(await token({ sub: USER }, { iss: 'https://evil.test' }), keys, ISS)).rejects.toThrow();
  });
  it('rejects an expired token', async () => {
    await expect(verifyNeonJwt(await token({ sub: USER }, { exp: Math.floor(Date.now() / 1000) - 60 }), keys, ISS)).rejects.toThrow();
  });
  it('rejects a token without sub', async () => {
    await expect(verifyNeonJwt(await token({}), keys, ISS)).rejects.toThrow(/sub/);
  });
  it('rejects a sub that is not a uuid', async () => {
    await expect(verifyNeonJwt(await token({ sub: 'user-1' }), keys, ISS)).rejects.toThrow(/uuid/);
  });
  it('rejects a token signed with a disallowed algorithm', async () => {
    const pair = await generateKeyPair('ES256');
    const jwk = await exportJWK(pair.publicKey);
    const es = createLocalJWKSet({ keys: [{ ...jwk, kid: 'k2', alg: 'ES256' }] });
    const bad = await new SignJWT({ sub: USER }).setProtectedHeader({ alg: 'ES256', kid: 'k2' })
      .setIssuer(ISS).setAudience(ISS).setExpirationTime('5m').sign(pair.privateKey);
    await expect(verifyNeonJwt(bad, es, ISS)).rejects.toThrow();
  });
});