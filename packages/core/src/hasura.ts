/**
 * Thin Hasura GraphQL client factory. Two flavours:
 *   - user client:  carries a signed Hasura JWT (per-request, tenant-scoped)
 *   - admin client: carries the admin secret (server/init tasks only)
 */
import { GraphQLClient } from 'graphql-request';
import { hasuraBaseUrl, env } from './env';
import { signHasuraJwt, type HasuraClaimInput } from './jwt';

export function hasuraEndpoint(): string {
  return `${hasuraBaseUrl()}/v1/graphql`;
}

/** A Hasura client authenticated as a specific user/tenant via a Bearer JWT. */
export function createUserHasuraClient(token: string): GraphQLClient {
  return new GraphQLClient(hasuraEndpoint(), {
    headers: { authorization: `Bearer ${token}` },
  });
}

/** Sign a Hasura JWT for the given claims and return a ready-to-use client. */
export async function createHasuraClientForUser(input: HasuraClaimInput): Promise<GraphQLClient> {
  return createUserHasuraClient(await signHasuraJwt(input));
}

/** Admin-secret client. Use only in trusted server/init contexts, never in apps. */
export function createAdminHasuraClient(): GraphQLClient {
  return new GraphQLClient(hasuraEndpoint(), {
    headers: { 'x-hasura-admin-secret': env('HASURA_GRAPHQL_ADMIN_SECRET') },
  });
}

export { gql } from 'graphql-request';
