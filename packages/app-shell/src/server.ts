/**
 * Server-only app context + route guards. Ties the request's Better Auth session
 * to the multi-tenant model and hands back a tenant-scoped Hasura client.
 *
 * Import from `@acme/app-shell/server` (never from a client component).
 */
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, resolveTenant } from '@acme/auth';
import { appUrl, createHasuraClientForUser, type AppName, type AppRole } from '@acme/core';
import type { AppConfig } from './types';

/** The Hasura client type, derived from core so app-shell needs no extra deps. */
type HasuraClient = Awaited<ReturnType<typeof createHasuraClientForUser>>;

export interface AppContext {
  user: { id: string; name: string; email: string };
  tenant: {
    orgId: string;
    orgName: string;
    defaultRole: AppRole;
    allowedRoles: AppRole[];
  };
}

/** Resolve the current session + tenant for an app, or null if unauthenticated. */
export async function getAppContext(app: AppName): Promise<AppContext | null> {
  const session = await getSession(await headers());
  if (!session) return null;

  const tenant = await resolveTenant(session.user.id, app);
  if (!tenant) return null;

  return {
    user: { id: session.user.id, name: session.user.name, email: session.user.email },
    tenant,
  };
}

/** Route guard: returns the context or redirects to the portal's sign-in page. */
export async function requireSession(config: AppConfig): Promise<AppContext> {
  const ctx = await getAppContext(config.name);
  if (!ctx) {
    redirect(`${appUrl('portal')}/sign-in?from=${config.name}`);
  }
  return ctx;
}

/** Role guard built on requireSession. */
export async function requireRole(config: AppConfig, role: AppRole): Promise<AppContext> {
  const ctx = await requireSession(config);
  if (!ctx.tenant.allowedRoles.includes(role)) {
    redirect(`${appUrl('portal')}/?denied=${config.name}`);
  }
  return ctx;
}

/** A Hasura client signed for this user/tenant — every query is row-scoped. */
export async function getHasuraClient(ctx: AppContext): Promise<HasuraClient> {
  return createHasuraClientForUser({
    userId: ctx.user.id,
    orgId: ctx.tenant.orgId,
    defaultRole: ctx.tenant.defaultRole,
    allowedRoles: ctx.tenant.allowedRoles,
    email: ctx.user.email,
  });
}
