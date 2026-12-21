import { jwtVerify, type JWTVerifyGetKey } from 'jose';

/** Neon Auth puts its own origin in both iss and aud. Returns the user id (sub). */
export async function verifyNeonJwt(token: string, keys: JWTVerifyGetKey, issuer: string): Promise<string> {
  const { payload } = await jwtVerify(token, keys, { issuer, audience: issuer });
  if (!payload.sub) throw new Error('missing sub claim');
  return payload.sub;
}
