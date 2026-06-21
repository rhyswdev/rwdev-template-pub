/**
 * Next.js glue. Every app's `app/api/auth/[...all]/route.ts` does exactly:
 *
 *     export const { GET, POST } = createAuthRouteHandlers();
 *
 * so all apps expose the identical Better Auth surface against the shared DB.
 */
import { toNextJsHandler } from 'better-auth/next-js';
import { getAuth } from './auth';

export function createAuthRouteHandlers() {
  return toNextJsHandler(getAuth());
}

/** Server-side session lookup for the current request. Returns null if signed out. */
export async function getSession(headers: Headers) {
  return getAuth().api.getSession({ headers });
}

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getSession>>>['user'];
