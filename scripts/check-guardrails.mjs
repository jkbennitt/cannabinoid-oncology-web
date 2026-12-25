import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const indexPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexPath)) {
  console.error('Missing dist/index.html. Run `npm run build` first.');
  process.exit(1);
}

const html = fs.readFileSync(indexPath, 'utf8');
const astroDir = path.join(distDir, '_astro');
const astroFiles = fs.existsSync(astroDir) ? fs.readdirSync(astroDir) : [];

const wasmFiles = astroFiles.filter((f) => f.endsWith('.wasm'));
if (wasmFiles.length === 0) {
  console.error('No compiled .wasm artifact found in dist/_astro/.');
  process.exit(1);
}

if (/<link[^>]+rel=["'](?:module)?preload["'][^>]*\.wasm/i.test(html)) {
  console.error('WASM file must be lazy-loaded, not preloaded in dist/index.html.');
  process.exit(1);
}

const textOnly = html
  .replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/\s+/g, ' ');

const bannedPatterns = [
  /\bmg\/kg\b/i,
  /\bi\.p\.\b/i,
  /\bclinically proven\b/i,
  /\bcures?\s+(?:cancer|tumor|tumour|glioblastoma|breast|pancreatic)\b/i,
  /\btreats?\s+(?:cancer|tumor|tumour|glioblastoma|breast|pancreatic|patients?)\b/i,
  /\bmedical\s+treatment\b/i,
  /\bdosage\b/i,
];

for (const re of bannedPatterns) {
  const m = textOnly.match(re);
  if (m) {
    console.error(`Guardrail violation: banned medical/efficacy phrase matched: ${m[0]}`);
    process.exit(1);
  }
}

if (!textOnly.includes('in_silico')) {
  console.error('Guardrail violation: missing explicit `in_silico` labeling in built HTML.');
  process.exit(1);
}

if (!/not yet independently reproduced/i.test(textOnly)) {
  console.error('Guardrail violation: missing "not yet independently reproduced" caveat.');
  process.exit(1);
}

if (!/Green CI/i.test(textOnly)) {
  console.error('Guardrail violation: missing "Green CI ≠ independently reproduced" trust posture.');
  process.exit(1);
}

const jsFiles = astroFiles.filter((f) => f.endsWith('.js'));
for (const file of jsFiles) {
  const src = fs.readFileSync(path.join(astroDir, file), 'utf8');
  if (/fetch\s*\([^)]*(raw\.githubusercontent\.com|api\.github\.com|cannabinoid-oncology-research)/i.test(src)) {
    console.error(`Guardrail violation: runtime fetch to science repo found in ${file}`);
    process.exit(1);
  }
}

for (const wasmFile of wasmFiles) {
  const buf = fs.readFileSync(path.join(astroDir, wasmFile));
  if (buf.includes('.scratch')) {
    console.error(`Guardrail violation: local .scratch path embedded in ${wasmFile}`);
    process.exit(1);
  }
}

for (const reqFile of [
  'LICENSE',
  'NOTICE',
  path.join('LICENSES', 'index.html'),
  '404.html',
  'robots.txt',
  'sitemap.xml',
]) {
  if (!fs.existsSync(path.join(distDir, reqFile))) {
    console.error(`Guardrail violation: missing required static asset dist/${reqFile}`);
    process.exit(1);
  }
}

if (!/<link[^>]+rel=["']canonical["']/i.test(html) || !/<meta[^>]+property=["']og:image["']/i.test(html)) {
  console.error('Guardrail violation: missing canonical link or og:image in dist/index.html.');
  process.exit(1);
}

console.log(
  `GUARDRAILS_OK wasm=${wasmFiles.join(',')} html_bytes=${html.length} js_bundles=${jsFiles.length}`,
);
