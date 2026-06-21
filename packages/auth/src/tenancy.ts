/**
 * Maps a Better Auth user onto the multi-tenant model: their active org plus the
 * role they hold for a SPECIFIC app. This is what becomes the Hasura claim set
 * (x-hasura-org-id / x-hasura-default-role). Roles are per-app, so the same user
 * can be an admin in `tasks` but only a viewer in `dashboard`.
 */
import { type AppName, type AppRole, APP_NAMES } from '@acme/core';
import { getPool } from './db';

export interface ResolvedTenant {
  orgId: string;
  orgName: string;
  defaultRole: AppRole;
  allowedRoles: AppRole[];
}

const HIERARCHY: AppRole[] = ['viewer', 'member', 'owner'];

/** Every role at or below the granted role — used for x-hasura-allowed-roles. */
function rolesUpTo(role: AppRole): AppRole[] {
  const idx = HIERARCHY.indexOf(role);
  return idx < 0 ? ['viewer'] : HIERARCHY.slice(0, idx + 1);
}

export async function resolveTenant(userId: string, app: AppName): Promise<ResolvedTenant | null> {
  const { rows } = await getPool().query<{
    org_id: string;
    org_name: string;
    role: AppRole | null;
  }>(
    `select o.id as org_id,
            o.name as org_name,
            r.role as role
       from app.membership m
       join app.organization o on o.id = m.organization_id
       left join app.app_role r
         on r.user_id = m.user_id
        and r.organization_id = m.organization_id
        and r.app = $2
      where m.user_id = $1
      order by m.created_at asc
      limit 1`,
    [userId, app],
  );

  const row = rows[0];
  if (!row) return null;

  const defaultRole = (row.role ?? 'viewer') as AppRole;
  return {
    orgId: row.org_id,
    orgName: row.org_name,
    defaultRole,
    allowedRoles: rolesUpTo(defaultRole),
  };
}

/**
 * Give a brand-new user their own organization with owner access to every app.
 * Wired to Better Auth's `user.create.after` hook so signup → usable tenant.
 * Idempotent: safe to re-run for the same user.
 */
export async function provisionTenant(userId: string, displayName: string): Promise<void> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('begin');

    // Reuse an existing org for this user if one was already provisioned.
    const existing = await client.query<{ organization_id: string }>(
      `select organization_id from app.membership where user_id = $1 limit 1`,
      [userId],
    );

    let orgId = existing.rows[0]?.organization_id;
    if (!orgId) {
      const orgName = `${(displayName || 'New').trim()}'s Organization`;
      const created = await client.query<{ id: string }>(
        `insert into app.organization (name) values ($1) returning id`,
        [orgName],
      );
      orgId = created.rows[0]!.id;
      await client.query(
        `insert into app.membership (user_id, organization_id) values ($1, $2)
         on conflict (user_id, organization_id) do nothing`,
        [userId, orgId],
      );
    }

    for (const app of APP_NAMES) {
      await client.query(
        `insert into app.app_role (user_id, organization_id, app, role)
         values ($1, $2, $3, 'owner')
         on conflict (user_id, organization_id, app) do nothing`,
        [userId, orgId, app],
      );
    }

    await client.query('commit');
  } catch (err) {
    await client.query('rollback');
    throw err;
  } finally {
    client.release();
  }
}
