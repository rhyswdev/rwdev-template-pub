/**
 * Tiny, dependency-free env/config helpers. Everything is read LAZILY (at call
 * time, not module load) so `next build` never needs real secrets — values are
 * only required when a request actually runs.
 */

export function env(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`[@acme/core] Missing required environment variable: ${name}`);
  }
  return value;
}

export function optionalEnv(name: string, fallback: string): string {
  const value = process.env[name];
  return value === undefined || value === '' ? fallback : value;
}

/** Hasura's custom-claims namespace. Must match HASURA_GRAPHQL_JWT_SECRET. */
export function hasuraNamespace(): string {
  return optionalEnv('HASURA_JWT_CLAIMS_NAMESPACE', 'https://hasura.io/jwt/claims');
}

/** Public origin of the canonical auth issuer (the portal app). */
export function authIssuerUrl(): string {
  return optionalEnv('AUTH_ISSUER_URL', 'http://localhost:3000');
}

/** Base URL of the Hasura instance (no path). */
export function hasuraBaseUrl(): string {
  return optionalEnv('HASURA_GRAPHQL_ENDPOINT', 'http://localhost:8080').replace(/\/$/, '');
}
