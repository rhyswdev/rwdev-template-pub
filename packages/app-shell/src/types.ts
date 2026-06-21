import type { AppName } from '@acme/core';

export interface NavLink {
  label: string;
  href: string;
}

/** Static descriptor for an app: used by AppShell chrome and the route guards. */
export interface AppConfig {
  name: AppName;
  title: string;
  description: string;
  /** Accent colour token (Tailwind class fragment, e.g. "bg-blue-500"). */
  accent?: string;
  nav?: NavLink[];
}

/** Identity function that gives an app config its precise type. */
export function defineApp(config: AppConfig): AppConfig {
  return config;
}
