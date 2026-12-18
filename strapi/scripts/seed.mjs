/**
 * Seeds the Avenira demo content into a running Strapi:
 * 4 authors, 7 case studies, 7 insights and their images (data/seed/).
 *
 * - Images are uploaded with the REST upload API: the Strapi MCP server can only
 *   reference existing media, it cannot upload files.
 * - Authors, case studies and insights are created and published through the Strapi
 *   MCP server (POST /mcp), using a short-lived admin token scoped to these content
 *   types. The token is revoked when the script finishes.
 *
 * Usage (Strapi must be running, with an admin account created):
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run seed
 * or keep them in .admin-credentials.local.json ({ "email": "...", "password": "..." }).
 *
 * Skips seeding when case studies already exist, unless you pass --force.
 */
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const STRAPI_URL = (process.env.STRAPI_URL || `http://localhost:${process.env.PORT || 1337}`).replace(/\/+$/, '');
const force = process.argv.includes('--force');
const seedDir = path.resolve('data/seed');

function credentials() {
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) return { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD };
  const file = path.resolve('.admin-credentials.local.json');
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
  throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (or create .admin-credentials.local.json).');
}

async function request(method, url, { jwt, body, form } = {}) {
  const response = await fetch(`${STRAPI_URL}${url}`, {
    method,
    headers: { ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: form ?? (body ? JSON.stringify(body) : undefined),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${method} ${url} -> ${response.status}: ${text.slice(0, 500)}`);
  return text ? JSON.parse(text) : null;
}

/** Minimal client for the Strapi MCP server (Streamable HTTP, stateless: one POST per message). */
function mcpClient(token) {
  let id = 0;
  return async function call(method, params = {}) {
    const response = await fetch(`${STRAPI_URL}/mcp`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }),
    });
    const text = await response.text();
    if (!response.ok) throw new Error(`MCP ${method} -> ${response.status}: ${text.slice(0, 500)}`);
    // Responses come either as JSON or as a single server-sent event.
    const payload = text.trim().startsWith('{') ? text : text.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5)).join('');
    const message = JSON.parse(payload);
    if (message.error) throw new Error(`MCP ${method}: ${JSON.stringify(message.error)}`);
    return message.result;
  };
}

async function callTool(mcp, name, args) {
  const result = await mcp('tools/call', { name, arguments: args });
  const text = result.content?.map((c) => c.text ?? '').join('') ?? '';
  if (result.isError) throw new Error(`${name} failed: ${text.slice(0, 800)}`);
  const data = result.structuredContent ?? JSON.parse(text);
  return data.data ?? data;
}

const CONTENT_TYPES = ['api::author.author', 'api::case.case', 'api::insight.insight'];
const ACTIONS = ['create', 'read', 'update', 'publish'];
const REQUIRED_TOOLS = ['create_author', 'create_case', 'publish_case', 'list_case', 'create_insight', 'publish_insight'];

const { email, password } = credentials();
const { data: login } = await request('POST', '/admin/login', { body: { email, password } });
const jwt = login.token;
const seed = JSON.parse(await readFile(path.join(seedDir, 'seed.json'), 'utf8'));

// Short-lived admin token for the MCP server, limited to the theme's content types.
const { data: adminToken } = await request('POST', '/admin/admin-tokens', {
  jwt,
  body: {
    name: `Avenira seed ${new Date().toISOString()}`,
    description: 'Created by scripts/seed.mjs and revoked when it finishes.',
    lifespan: 7 * 24 * 60 * 60 * 1000,
    adminPermissions: CONTENT_TYPES.flatMap((subject) => ACTIONS.map((action) => ({ action: `plugin::content-manager.explorer.${action}`, subject }))),
  },
});

try {
  const mcp = mcpClient(adminToken.accessKey);
  await mcp('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'avenira-seed', version: '1.0.0' } });
  const { tools } = await mcp('tools/list');
  const names = new Set(tools.map((t) => t.name));
  const missing = REQUIRED_TOOLS.filter((t) => !names.has(t));
  if (missing.length) throw new Error(`MCP tools not available: ${missing.join(', ')}. Tools: ${[...names].join(', ')}`);
  console.log(`MCP: ${tools.length} tools (${[...names].filter((n) => /author|case|insight/.test(n)).join(', ')})`);

  const existing = await callTool(mcp, 'list_case', {});
  if (Array.isArray(existing) && existing.length && !force) {
    console.log(`Case studies already exist (${existing.length}); nothing to do. Use --force to seed again.`);
    process.exit(0);
  }

  // 1. Media (REST upload API). Alt text: the entry title, as on the original site.
  const alts = new Map();
  for (const a of seed.authors) alts.set(a.photo, a.name);
  for (const c of seed.cases) alts.set(c.mainImage, c.shortTitle);
  for (const i of seed.insights) alts.set(i.mainImage, i.title);
  const inline = (md) => [...md.matchAll(/src="seed:([^"]+)"[^>]*alt="([^"]*)"/g)];
  for (const entry of [...seed.cases.map((c) => c.story), ...seed.insights.map((i) => i.body)]) for (const [, file, alt] of inline(entry)) alts.set(file, alt);

  const media = new Map();
  for (const [file, alt] of alts) {
    const form = new FormData();
    form.append('files', new Blob([await readFile(path.join(seedDir, 'images', file))], { type: 'image/webp' }), file);
    form.append('fileInfo', JSON.stringify({ name: file, alternativeText: alt }));
    const [uploaded] = await request('POST', '/upload', { jwt, form });
    media.set(file, uploaded);
  }
  console.log(`Uploaded ${media.size} images`);
  const withMedia = (md) => md.replace(/src="seed:([^"]+)"/g, (m, file) => `src="${media.get(file).url}"`);

  // 2. Authors (MCP; no draft & publish on this type).
  const authors = new Map();
  for (const author of seed.authors) {
    const created = await callTool(mcp, 'create_author', { data: { name: author.name, slug: author.slug, role: author.role, photo: media.get(author.photo).id } });
    authors.set(author.slug, created.documentId);
  }
  console.log(`Created ${authors.size} authors`);

  // 3. Case studies (MCP), created as drafts, then published.
  for (const item of seed.cases) {
    const { leadPartner, mainImage, story, ...fields } = item;
    const created = await callTool(mcp, 'create_case', {
      data: { ...fields, leadPartner: authors.get(leadPartner), mainImage: media.get(mainImage).id, story: withMedia(story) },
    });
    await callTool(mcp, 'publish_case', { documentId: created.documentId });
    console.log(`  case    ${item.slug}`);
  }

  // 4. Insights (MCP).
  for (const item of seed.insights) {
    const { author, mainImage, body, ...fields } = item;
    const created = await callTool(mcp, 'create_insight', {
      data: { ...fields, author: authors.get(author), mainImage: media.get(mainImage).id, body: withMedia(body) },
    });
    await callTool(mcp, 'publish_insight', { documentId: created.documentId });
    console.log(`  insight ${item.slug}`);
  }
  console.log(`Published ${seed.cases.length} case studies and ${seed.insights.length} insights`);
} finally {
  await request('DELETE', `/admin/admin-tokens/${adminToken.id}`, { jwt }).catch((e) => console.warn(`Could not revoke the seed token: ${e.message}`));
}
