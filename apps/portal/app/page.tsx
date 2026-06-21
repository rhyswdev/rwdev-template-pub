export const dynamic = 'force-dynamic';

import Link from 'next/link';
import { ArrowRight, KeyRound, ShieldCheck } from 'lucide-react';
import { AppShell } from '@acme/app-shell';
import { getAppContext } from '@acme/app-shell/server';
import { APP_NAMES, APPS, appUrl } from '@acme/core';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Badge,
} from '@acme/ui';
import { portalApp } from '../lib/app';

export default async function PortalHome() {
  const ctx = await getAppContext('portal');

  if (!ctx) {
    return (
      <AppShell app={portalApp} user={null}>
        <section className="mx-auto max-w-2xl py-16 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm text-muted-foreground">
            <ShieldCheck className="h-4 w-4" /> One sign-in for every app
          </div>
          <h1 className="text-4xl font-bold tracking-tight">Welcome to the ACME suite</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Create an account in the portal and you are instantly signed in across the Tasks and
            Dashboard apps — same session, same organization, one set of credentials.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/sign-up">
                Create account <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/sign-in">Sign in</Link>
            </Button>
          </div>
        </section>
      </AppShell>
    );
  }

  return (
    <AppShell app={portalApp} user={{ email: ctx.user.email, role: ctx.tenant.defaultRole }}>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Your apps</h1>
          <p className="text-muted-foreground">
            Signed in as <span className="font-medium text-foreground">{ctx.user.email}</span> ·
            organization <span className="font-medium text-foreground">{ctx.tenant.orgName}</span>
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {APP_NAMES.map((name) => {
            const meta = APPS[name];
            const current = name === 'portal';
            return (
              <Card key={name}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{meta.title}</CardTitle>
                    {current ? <Badge variant="secondary">you are here</Badge> : null}
                  </div>
                  <CardDescription>localhost:{meta.port}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button asChild variant={current ? 'outline' : 'default'} className="w-full">
                    <a href={appUrl(name)}>
                      Open {meta.title} <ArrowRight className="h-4 w-4" />
                    </a>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="h-4 w-4" /> This app is the JWT issuer
            </CardTitle>
            <CardDescription>
              The portal publishes the JWKS at <code>/api/auth/jwks</code> that Hasura validates
              every GraphQL token against.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </AppShell>
  );
}
