import * as React from 'react';
import { LayoutGrid } from 'lucide-react';
import { APP_NAMES, APPS, appUrl } from '@acme/core';
import { Badge, cn } from '@acme/ui';
import { UserMenu } from './user-menu';
import type { AppConfig } from './types';

export interface AppShellProps {
  app: AppConfig;
  user?: { email: string; role?: string } | null;
  children: React.ReactNode;
}

/** The shared chrome every app renders: app switcher, nav, and user menu. */
export function AppShell({ app, user, children }: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center gap-4">
          <div className="flex items-center gap-2 font-semibold">
            <LayoutGrid className="h-5 w-5" />
            <span>{app.title}</span>
            {user?.role ? (
              <Badge variant="secondary" className="ml-1">
                {user.role}
              </Badge>
            ) : null}
          </div>

          {/* App switcher — shared SSO means these links land you signed-in. */}
          <nav className="flex items-center gap-1">
            {APP_NAMES.map((name) => (
              <a
                key={name}
                href={appUrl(name)}
                className={cn(
                  'rounded-md px-2.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground',
                  name === app.name && 'bg-accent text-foreground',
                )}
              >
                {APPS[name].title}
              </a>
            ))}
          </nav>

          {app.nav?.length ? (
            <nav className="hidden items-center gap-1 md:flex">
              {app.nav.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          ) : null}

          <div className="ml-auto">
            {user ? (
              <UserMenu email={user.email} />
            ) : (
              <a
                href={`${appUrl('portal')}/sign-in`}
                className="text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                Sign in
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="container flex-1 py-8">{children}</main>

      <footer className="border-t py-6">
        <div className="container text-sm text-muted-foreground">
          {app.description} · shared auth · shared GraphQL · one database
        </div>
      </footer>
    </div>
  );
}
