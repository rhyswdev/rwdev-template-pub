// Public JWKS served by the portal (the canonical issuer). Hasura's
// HASURA_GRAPHQL_JWT_SECRET points its jwk_url here. A static route segment
// takes precedence over the [...all] catch-all above it.
import { NextResponse } from 'next/server';
import { getPublicJwks } from '@acme/core';

export const dynamic = 'force-dynamic';

export function GET() {
  return NextResponse.json(getPublicJwks(), {
    headers: { 'cache-control': 'public, max-age=300' },
  });
}
