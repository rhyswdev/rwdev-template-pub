/**
 * The canonical registry of apps in this monorepo. One place that knows every
 * app's name, default port, and public-URL env var — used by the app switcher,
 * cross-app links, and per-app role resolution.
 */
import { optionalEnv } from './env';

export type AppName = 'portal' | 'tasks' | 'dashboard';

export interface AppMeta {
  name: AppName;
  title: string;
  /** Default localhost port when launched via ./apps.sh */
  port: number;
  /** Env var holding this app's public origin */
  envUrlKey: string;
}

export const APPS: Record<AppName, AppMeta> = {
  portal: { name: 'portal', title: 'Portal', port: 3000, envUrlKey: 'NEXT_PUBLIC_PORTAL_URL' },
  tasks: { name: 'tasks', title: 'Tasks', port: 3001, envUrlKey: 'NEXT_PUBLIC_TASKS_URL' },
  dashboard: { name: 'dashboard', title: 'Dashboard', port: 3002, envUrlKey: 'NEXT_PUBLIC_DASHBOARD_URL' },
};

export const APP_NAMES = Object.keys(APPS) as AppName[];

export function appUrl(name: AppName): string {
  const meta = APPS[name];
  return optionalEnv(meta.envUrlKey, `http://localhost:${meta.port}`);
}
