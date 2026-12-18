/**
 * Exports the published Strapi content into the repository, so the site can be built on
 * hosts that cannot reach your Strapi server (the build reads this snapshot whenever
 * STRAPI_URL is not set):
 *
 *   src/data/cms/cases.json      Case studies
 *   src/data/cms/insights.json   Insights
 *   src/data/cms/authors.json    Authors
 *   public/cms/                  Every image they use (media fields and rich-text images)
 *
 * Usage: npm run cms:sync   (reads STRAPI_URL and STRAPI_API_TOKEN from .env)
 */
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { CMS_MEDIA, CMS_QUERIES, CMS_RICH_TEXT } from '../src/lib/cms-queries.mjs';

const STRAPI_URL = (process.env.STRAPI_URL || 'http://localhost:1337').replace(/\/+$/, '');
const TOKEN = process.env.STRAPI_API_TOKEN;
const headers = { Accept: 'application/json', ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}) };

const root = process.cwd();
const dataDir = path.join(root, 'src/data/cms');
const mediaDir = path.join(root, 'public/cms');

async function fetchAll(collection, params) {
  const entries = [];
  let page = 1;
  let pageCount = 1;
  do {
    const search = new URLSearchParams([...params, ['pagination[page]', String(page)], ['pagination[pageSize]', '100']]);
    const url = `${STRAPI_URL}/api/${collection}?${search}`;
    const response = await fetch(url, { headers });
    if (!response.ok) throw new Error(`Strapi ${response.status} for ${url}: ${await response.text()}`);
    const body = await response.json();
    entries.push(...body.data);
    pageCount = body.meta.pagination?.pageCount ?? 1;
    page += 1;
  } while (page <= pageCount);
  return entries;
}

const downloads = new Map();
/** Queues a Strapi media URL for download and returns its snapshot path (/cms/<file>). */
function localUrl(url) {
  const source = new URL(url, STRAPI_URL);
  const name = path.posix.basename(source.pathname);
  downloads.set(name, source.href);
  return `/cms/${name}`;
}

// Fetch everything first, so a failed request leaves the current snapshot untouched.
const snapshot = {};
for (const [collection, params] of Object.entries(CMS_QUERIES)) {
  snapshot[collection] = await fetchAll(collection, params);
}
for (const [collection, entries] of Object.entries(snapshot)) {
  for (const entry of entries) {
    for (const field of CMS_MEDIA[collection] ?? []) {
      if (entry[field]?.url) entry[field] = { ...entry[field], url: localUrl(entry[field].url) };
    }
    const rich = CMS_RICH_TEXT[collection];
    if (rich && typeof entry[rich] === 'string') {
      entry[rich] = entry[rich].replace(/src="((?:https?:\/\/[^"]+)?\/uploads\/[^"]+)"/g, (m, url) => `src="${localUrl(url)}"`);
    }
  }
}
const files = await Promise.all(
  [...downloads].map(async ([name, href]) => {
    const response = await fetch(href);
    if (!response.ok) throw new Error(`Media ${response.status}: ${href}`);
    return [name, Buffer.from(await response.arrayBuffer())];
  }),
);

await rm(mediaDir, { recursive: true, force: true });
await mkdir(mediaDir, { recursive: true });
await mkdir(dataDir, { recursive: true });
for (const [name, buffer] of files) await writeFile(path.join(mediaDir, name), buffer);
for (const [collection, entries] of Object.entries(snapshot)) {
  await writeFile(path.join(dataDir, `${collection}.json`), `${JSON.stringify(entries, null, 2)}\n`);
  console.log(`${collection}: ${entries.length} entries`);
}
console.log(`${files.length} media files -> public/cms/`);
