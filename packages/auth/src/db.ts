/**
 * One lazily-created pg Pool against the shared Postgres, reused by Better Auth
 * and by tenant resolution. Connection details are read at call time so that
 * `next build` never needs a live database.
 */
import { Pool } from 'pg';
import { optionalEnv } from '@acme/core';

let pool: Pool | undefined;

export function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: optionalEnv(
        'APP_DATABASE_URL',
        'postgres://acme:acme_dev_password@localhost:5432/appdb',
      ),
      max: 10,
    });
  }
  return pool;
}
