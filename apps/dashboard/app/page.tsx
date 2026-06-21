export const dynamic = 'force-dynamic';

import { CheckCircle2, ListTodo, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { AppShell } from '@acme/app-shell';
import { requireSession, getHasuraClient } from '@acme/app-shell/server';
import { gql } from '@acme/core';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@acme/ui';
import { dashboardApp } from '../lib/app';

const OVERVIEW = gql`
  query Overview {
    total: task_aggregate {
      aggregate {
        count
      }
    }
    done: task_aggregate(where: { status: { _eq: "done" } }) {
      aggregate {
        count
      }
    }
    members: membership_aggregate {
      aggregate {
        count
      }
    }
  }
`;

interface AggregateCount {
  aggregate: { count: number };
}
interface OverviewData {
  total: AggregateCount;
  done: AggregateCount;
  members: AggregateCount;
}

function Stat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  hint: string;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <Icon className="h-4 w-4" /> {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold">{value}</div>
        <CardDescription className="mt-1">{hint}</CardDescription>
      </CardContent>
    </Card>
  );
}

export default async function DashboardPage() {
  const ctx = await requireSession(dashboardApp);

  let data: OverviewData | null = null;
  let error: string | null = null;
  try {
    const client = await getHasuraClient(ctx);
    data = await client.request<OverviewData>(OVERVIEW);
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load overview.';
  }

  const total = data?.total.aggregate.count ?? 0;
  const done = data?.done.aggregate.count ?? 0;
  const members = data?.members.aggregate.count ?? 0;
  const completion = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <AppShell app={dashboardApp} user={{ email: ctx.user.email, role: ctx.tenant.defaultRole }}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{ctx.tenant.orgName}</h1>
          <p className="text-muted-foreground">
            Reading the very same Hasura tables the Tasks app writes — no separate backend.
          </p>
        </div>

        {error ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base text-destructive">Could not reach Hasura</CardTitle>
              <CardDescription>{error}</CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat icon={ListTodo} label="Total tasks" value={total} hint="in your organization" />
            <Stat
              icon={CheckCircle2}
              label="Completed"
              value={`${done} · ${completion}%`}
              hint="marked done"
            />
            <Stat icon={Users} label="Members" value={members} hint="people in this org" />
          </div>
        )}
      </div>
    </AppShell>
  );
}
