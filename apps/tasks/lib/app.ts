import { defineApp } from '@acme/app-shell';

export const tasksApp = defineApp({
  name: 'tasks',
  title: 'Tasks',
  description: 'A simple org-scoped task list, served by shared Hasura GraphQL.',
  accent: 'bg-blue-600',
});
