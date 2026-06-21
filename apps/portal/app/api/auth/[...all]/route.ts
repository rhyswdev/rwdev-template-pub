// The shared Better Auth surface. Identical in every app → cross-app SSO.
import { createAuthRouteHandlers } from '@acme/auth';

export const { GET, POST } = createAuthRouteHandlers();
