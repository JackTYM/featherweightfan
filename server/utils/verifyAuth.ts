import { createRemoteJWKSet } from 'jose';
import type { H3Event } from 'h3';
import { verifyNeonJwt } from './jwt';

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;
let issuer: string | null = null;

/** Reads "Authorization: Bearer <Neon Auth JWT>" and returns the user id, or throws 401. */
export async function requireUserId(event: H3Event): Promise<string> {
  const header = getHeader(event, 'authorization');
  if (!header?.startsWith('Bearer ')) {
    throw createError({ statusCode: 401, message: 'Please sign in again.' });
  }
  if (!jwks || !issuer) {
    const config = useRuntimeConfig(event);
    jwks = createRemoteJWKSet(new URL(`${config.public.neonAuthUrl}/.well-known/jwks.json`));
    issuer = new URL(config.public.neonAuthUrl).origin;
  }
  try {
    return await verifyNeonJwt(header.slice('Bearer '.length), jwks, issuer);
  } catch (err) {
    console.error('[requireUserId] JWT verification failed:', err);
    throw createError({ statusCode: 401, message: 'Your session has expired. Please sign in again.' });
  }
}
