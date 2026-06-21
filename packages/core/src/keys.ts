/**
 * Loads the RS256 dev keypair from base64-encoded JWKs in the environment.
 * Generate locally with `pnpm keys:gen`. The PUBLIC jwk is served by the portal
 * as a JWKS (see getPublicJwks); the PRIVATE jwk signs short-lived Hasura JWTs.
 */
import { importJWK, type JWK, type KeyLike } from 'jose';
import { env, optionalEnv } from './env';

function decodeJwk(b64: string, which: string): JWK {
  try {
    return JSON.parse(Buffer.from(b64, 'base64').toString('utf8')) as JWK;
  } catch {
    throw new Error(`[@acme/core] ${which} is not valid base64-encoded JWK JSON. Run \`pnpm keys:gen\`.`);
  }
}

export function getKid(): string {
  return optionalEnv('JWT_KID', 'acme-dev-key');
}

export function getPrivateJwk(): JWK {
  return decodeJwk(env('JWT_PRIVATE_JWK_B64'), 'JWT_PRIVATE_JWK_B64');
}

export function getPublicJwk(): JWK {
  return decodeJwk(env('JWT_PUBLIC_JWK_B64'), 'JWT_PUBLIC_JWK_B64');
}

export async function getPrivateKey(): Promise<KeyLike | Uint8Array> {
  return importJWK(getPrivateJwk(), 'RS256');
}

/** The JWKS document Hasura validates tokens against. Served by the portal. */
export function getPublicJwks(): { keys: JWK[] } {
  const jwk = getPublicJwk();
  return { keys: [{ ...jwk, kid: jwk.kid ?? getKid(), alg: 'RS256', use: 'sig' }] };
}
