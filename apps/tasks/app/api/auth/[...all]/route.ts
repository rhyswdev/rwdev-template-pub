// The SAME shared handler the portal mounts → this app shares the session.
import { createAuthRouteHandlers } from '@acme/auth';

export const { GET, POST } = createAuthRouteHandlers();
