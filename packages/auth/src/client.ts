'use client';

/**
 * Browser-side auth client. Imported by client components via the dedicated
 * `@acme/auth/client` entry so that server-only deps (pg, Better Auth server)
 * are never pulled into the browser bundle. baseURL defaults to the current
 * app's own origin — every app talks to its own mounted handler.
 */
import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient({
  baseURL: typeof window !== 'undefined' ? window.location.origin : undefined,
});

export const { signIn, signUp, signOut, useSession } = authClient;
