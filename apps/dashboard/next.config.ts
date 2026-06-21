import path from 'node:path';
import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.resolve(process.cwd(), '../../'),
  transpilePackages: ['@acme/ui', '@acme/core', '@acme/auth', '@acme/app-shell'],
  serverExternalPackages: ['pg'],
  eslint: { ignoreDuringBuilds: true },
};

export default config;
