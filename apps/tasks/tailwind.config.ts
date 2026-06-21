import type { Config } from 'tailwindcss';
import preset from '@acme/ui/tailwind-preset';

export default {
  presets: [preset],
  content: [
    './app/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
    '../../packages/app-shell/src/**/*.{ts,tsx}',
  ],
} satisfies Config;
