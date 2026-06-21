import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@acme/ui/styles.css';

export const metadata: Metadata = {
  title: 'Tasks · ACME',
  description: 'A per-organization task list on shared GraphQL.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background antialiased">{children}</body>
    </html>
  );
}
