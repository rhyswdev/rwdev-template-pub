import { defineApp } from '@acme/app-shell';

export const dashboardApp = defineApp({
  name: 'dashboard',
  title: 'Dashboard',
  description: 'An at-a-glance org overview from the same GraphQL layer Tasks writes to.',
  accent: 'bg-emerald-600',
});
