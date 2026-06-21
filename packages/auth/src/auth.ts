/**
 * The ONE Better Auth configuration, shared by every app in the monorepo.
 *
 * Because every app constructs Better Auth with the same secret, the same shared
 * Postgres, and the same cookie prefix, a session created in one app is valid in
 * all of them. On localhost the session cookie is host-scoped (`localhost`), so
 * it is sent across ports → single sign-on between portal / tasks / dashboard.
 *
 * Schema note: Better Auth's tables are owned by Liquibase (changelog 001), not
 * auto-migrated. The field map below pins every column to snake_case so the DDL
 * is conventional Postgres. If you change Better Auth's version or plugins,
 * regenerate the expected schema with `npx @better-auth/cli generate` and
 * reconcile changelog 001.
 */
import { betterAuth } from 'better-auth';
import { optionalEnv, appUrl } from '@acme/core';
import { getPool } from './db';
import { provisionTenant } from './tenancy';

function createAuthInstance() {
  return betterAuth({
    database: getPool(),
    secret: optionalEnv('BETTER_AUTH_SECRET', 'dev-insecure-secret-change-me-min-32-chars'),
    baseURL: optionalEnv('AUTH_ISSUER_URL', 'http://localhost:3000'),
    trustedOrigins: [appUrl('portal'), appUrl('tasks'), appUrl('dashboard')],
    emailAndPassword: { enabled: true, autoSignIn: true },
    // Shared cookie prefix → the same session cookie is recognised by every app.
    advanced: { cookiePrefix: 'acme' },
    // On signup, give the user their own org + owner role on every app.
    databaseHooks: {
      user: {
        create: {
          after: async (user: { id: string; name?: string | null }) => {
            await provisionTenant(user.id, user.name ?? '');
          },
        },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      modelName: 'sessions',
      fields: {
        expiresAt: 'expires_at',
        token: 'token',
        ipAddress: 'ip_address',
        userAgent: 'user_agent',
        userId: 'user_id',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      },
    },
    user: {
      modelName: 'users',
      fields: {
        emailVerified: 'email_verified',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      },
    },
    account: {
      modelName: 'accounts',
      fields: {
        accountId: 'account_id',
        providerId: 'provider_id',
        userId: 'user_id',
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
        idToken: 'id_token',
        accessTokenExpiresAt: 'access_token_expires_at',
        refreshTokenExpiresAt: 'refresh_token_expires_at',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      },
    },
    verification: {
      modelName: 'verifications',
      fields: {
        expiresAt: 'expires_at',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      },
    },
  });
}

let instance: ReturnType<typeof createAuthInstance> | undefined;

export function getAuth(): ReturnType<typeof createAuthInstance> {
  if (!instance) instance = createAuthInstance();
  return instance;
}

export type Auth = ReturnType<typeof createAuthInstance>;
