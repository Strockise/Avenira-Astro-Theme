// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { loadEnv } from 'vite';

const { SITE_URL } = loadEnv(process.env.NODE_ENV ?? 'development', process.cwd(), '');
// On Vercel, fall back to the production domain when SITE_URL is not set.
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined;

// https://astro.build/config
export default defineConfig({
  site: SITE_URL || vercelUrl || 'https://example.com',
  // Pages are linked without a trailing slash (/about), so canonical and sitemap URLs match.
  trailingSlash: 'never',
  // Always emit CSS as /_astro/*.css files instead of inlining it.
  build: { inlineStylesheets: 'never' },
  // Utility pages are noindex, so they stay out of the sitemap too.
  integrations: [sitemap({ filter: (page) => !/\/(404|style-guide|licenses|instructions|changelog)\/?$/.test(page) })],
  // The three Google Fonts the template uses, self-hosted by Astro at build time.
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Plus Jakarta Sans',
      cssVariable: '--font-plus-jakarta-sans',
      weights: [200, 300, 400, 500, 600, 700, 800],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['sans-serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Host Grotesk',
      cssVariable: '--font-host-grotesk',
      weights: [300, 400, 500, 600, 700, 800],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['sans-serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Geist Mono',
      cssVariable: '--font-geist-mono',
      weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['sans-serif'],
    },
  ],
});
