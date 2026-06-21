export const dynamic = 'force-dynamic';

import { CheckCircle2, Circle, Plus } from 'lucide-react';
import { AppShell } from '@acme/app-shell';
import { requireSession, getHasuraClient } from '@acme/app-shell/server';
import { gql } from '@acme/core';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '@acme/ui';
import { tasksApp } from '../lib/app';
import { createTask, setTaskStatus } from './actions';

interface Task {
  id: string;
  title: string;
  status: string;
  created_at: string;
}

const LIST_TASKS = gql`
  query Tasks {
    task(order_by: { created_at: desc }) {
      id
      title
      status
      created_at
    }
  }
`;

export default async function TasksPage() {
  const ctx = await requireSession(tasksApp);

  let tasks: Task[] = [];
  let error: string | null = null;
  try {
    const client = await getHasuraClient(ctx);
    const data = await client.request<{ task: Task[] }>(LIST_TASKS);
    tasks = data.task;
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load tasks.';
  }

  const open = tasks.filter((t) => t.status !== 'done');
  const done = tasks.filter((t) => t.status === 'done');

  return (
    <AppShell app={tasksApp} user={{ email: ctx.user.email, role: ctx.tenant.defaultRole }}>
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
          <p className="text-muted-foreground">
            Scoped to <span className="font-medium text-foreground">{ctx.tenant.orgName}</span> —
            every row is filtered by your Hasura <code>x-hasura-org-id</code> claim.
          </p>
        </div>

        <Card>
          <CardContent className="pt-6">
            <form action={createTask} className="flex gap-2">
              <Input name="title" placeholder="Add a task…" required autoComplete="off" />
              <Button type="submit">
                <Plus className="h-4 w-4" /> Add
              </Button>
            </form>
          </CardContent>
        </Card>

        {error ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base text-destructive">Could not reach Hasura</CardTitle>
              <CardDescription>{error}</CardDescription>
            </CardHeader>
          </Card>
        ) : null}

        <div className="space-y-2">
          {open.length === 0 && done.length === 0 && !error ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No tasks yet. Add your first one above.
            </p>
          ) : null}

          {[...open, ...done].map((task) => {
            const isDone = task.status === 'done';
            return (
              <form
                key={task.id}
                action={setTaskStatus}
                className="flex items-center gap-3 rounded-lg border bg-card px-4 py-3"
              >
                <input type="hidden" name="id" value={task.id} />
                <input type="hidden" name="status" value={isDone ? 'todo' : 'done'} />
                <button type="submit" className="text-muted-foreground hover:text-foreground">
                  {isDone ? (
                    <CheckCircle2 className="h-5 w-5 text-primary" />
                  ) : (
                    <Circle className="h-5 w-5" />
                  )}
                </button>
                <span className={isDone ? 'flex-1 text-muted-foreground line-through' : 'flex-1'}>
                  {task.title}
                </span>
                <Badge variant={isDone ? 'secondary' : 'outline'}>{task.status}</Badge>
              </form>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
