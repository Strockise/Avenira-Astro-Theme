/**
 * Checks the build output is detected as Astro only (`npm run check:fingerprints`, after a build).
 *
 * Every HTML page must have the Astro generator meta and an external /_astro/*.css stylesheet,
 * and no page or script may carry a Webflow signal (data-wf-*, window.Webflow, Webflow generator
 * meta, Webflow CDN assets, Webflow badge).
 */
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const dir = path.resolve(process.argv[2] ?? 'dist');

const WEBFLOW_SIGNALS = [
  [/data-wf-(site|page|domain|status)/i, 'data-wf-* attribute'],
  [/window\.Webflow|\bWebflow\.(push|require|ready|env|destroy)/, 'Webflow runtime global'],
  [/<meta[^>]+name=["']generator["'][^>]+Webflow/i, 'Webflow generator meta'],
  [/(src|srcset)=["'][^"']*(website-files\.com|webflow\.com)|<link[^>]+href=["'][^"']*(website-files\.com|webflow\.com)|webflow\.com\/api/i, 'asset or API on a Webflow domain'],
  [/w-webflow-badge|webflow-badge/i, 'Webflow badge'],
  [/\bwf-(design-mode|page|form)\b/, 'Webflow wf-* hook'],
];

async function walk(folder) {
  const out = [];
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

const files = (await walk(dir)).filter((f) => /\.(html|js|css)$/.test(f));
const problems = [];
const warnings = new Set();
let pages = 0;

for (const file of files) {
  const text = await readFile(file, 'utf8');
  const rel = path.relative(dir, file);
  for (const [pattern, label] of WEBFLOW_SIGNALS) {
    if (pattern.test(text)) problems.push(`${rel}: ${label}`);
  }
  if (file.endsWith('.html')) {
    pages++;
    // Plain outbound links are not a detection signal, but are worth a look.
    for (const m of text.matchAll(/<a[^>]+href=["']([^"']*webflow\.com[^"']*)/gi)) warnings.add(m[1]);
    const generator = text.match(/<meta[^>]+name=["']generator["'][^>]*>/i)?.[0] ?? '';
    if (!/content=["']Astro v/i.test(generator)) problems.push(`${rel}: missing Astro generator meta`);
    if (!/<link[^>]+href=["']\/_astro\/[^"']+\.css["']/i.test(text)) problems.push(`${rel}: no external /_astro/*.css stylesheet`);
  }
}

if (warnings.size) console.warn(`Note: links to webflow.com found:\n  ${[...warnings].join('\n  ')}`);
if (problems.length) {
  console.error(`Fingerprint check failed (${problems.length}):\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`Fingerprint check passed: ${pages} pages, ${files.length} files, Astro only.`);
