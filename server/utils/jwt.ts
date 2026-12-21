import { isUuid } from '#shared/ids';
import { jwtVerify, type JWTVerifyGetKey } from 'jose';

/** Neon Auth puts its own origin in both iss and aud. Returns the user id (sub). */
export async function verifyNeonJwt(token: string, keys: JWTVerifyGetKey, issuer: string): Promise<string> {
  const { payload } = await jwtVerify(token, keys, { issuer, audience: issuer, algorithms: ['EdDSA'] });
  if (!payload.sub) throw new Error('missing sub claim');
  if (!isUuid(payload.sub)) throw new Error('sub claim is not a uuid');
  return payload.sub;
}
