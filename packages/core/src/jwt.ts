/**
 * The JWT bridge between Better Auth sessions and Hasura.
 *
 * `buildHasuraClaims` shapes the `https://hasura.io/jwt/claims` object that maps
 * an org + per-app role onto Hasura's tenant/role model. `signHasuraJwt` mints a
 * short-lived RS256 token signed with the dev private jwk; Hasura validates it
 * against the portal's JWKS. This is the canonical "JWT signing" in the system.
 */
import { SignJWT } from 'jose';
import { getPrivateKey, getKid } from './keys';
import { hasuraNamespace, authIssuerUrl } from './env';

// NB: 'admin' is a reserved Hasura role (full access, bypasses row permissions),
// so the highest app role is named 'owner' to keep tenant isolation intact.
export type AppRole = 'owner' | 'member' | 'viewer';

export interface HasuraClaimInput {
  /** Better Auth user id → x-hasura-user-id */
  userId: string;
  /** Active organization id → x-hasura-org-id (the tenant) */
  orgId: string;
  /** Role for THIS app → x-hasura-default-role */
  defaultRole: AppRole;
  /** Roles this user may request via x-hasura-role header */
  allowedRoles?: AppRole[];
  email?: string;
}

export function buildHasuraClaims(input: HasuraClaimInput): Record<string, unknown> {
  const allowed = Array.from(new Set([...(input.allowedRoles ?? []), input.defaultRole]));
  return {
    [hasuraNamespace()]: {
      'x-hasura-allowed-roles': allowed,
      'x-hasura-default-role': input.defaultRole,
      'x-hasura-user-id': input.userId,
      'x-hasura-org-id': input.orgId,
    },
  };
}

export async function signHasuraJwt(
  input: HasuraClaimInput,
  opts: { expiresIn?: string } = {},
): Promise<string> {
  const key = await getPrivateKey();
  return new SignJWT({ ...buildHasuraClaims(input), email: input.email })
    .setProtectedHeader({ alg: 'RS256', kid: getKid(), typ: 'JWT' })
    .setSubject(input.userId)
    .setIssuedAt()
    .setIssuer(authIssuerUrl())
    .setExpirationTime(opts.expiresIn ?? '5m')
    .sign(key);
}
