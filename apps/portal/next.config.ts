import path from 'node:path';
import type { NextConfig } from 'next';

const config: NextConfig = {
  // Produce a self-contained server so this app ships as its own Docker image.
  output: 'standalone',
  // Trace files from the monorepo root so workspace deps are included.
  outputFileTracingRoot: path.resolve(process.cwd(), '../../'),
  // Compile workspace packages from source.
  transpilePackages: ['@acme/ui', '@acme/core', '@acme/auth', '@acme/app-shell'],
  // pg is a native-ish server dep — keep it external to the bundle.
  serverExternalPackages: ['pg'],
  // Linting runs as its own Turbo task (`pnpm -w lint`), not during build.
  eslint: { ignoreDuringBuilds: true },
};

export default config;
