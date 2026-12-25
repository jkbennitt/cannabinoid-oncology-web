import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const licensesSrc = path.join(root, 'LICENSES');
const licensesDest = path.join(distDir, 'LICENSES');

fs.copyFileSync(path.join(root, 'LICENSE'), path.join(distDir, 'LICENSE'));
fs.copyFileSync(path.join(root, 'NOTICE'), path.join(distDir, 'NOTICE'));

fs.mkdirSync(licensesDest, { recursive: true });
const txtFiles = fs
  .readdirSync(licensesSrc)
  .filter((f) => f.endsWith('.txt'))
  .sort();

for (const file of txtFiles) {
  fs.copyFileSync(path.join(licensesSrc, file), path.join(licensesDest, file));
}

const linksHtml = txtFiles
  .map((file) => `<li><a href="/LICENSES/${file}">${file}</a></li>`)
  .join('\n        ');

const indexHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Licenses &amp; Notices | Cannabinoid–Oncology Discovery</title>
    <link rel="canonical" href="https://cannabinoid-oncology-web.pages.dev/LICENSES/" />
    <style>
      body { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; background: #f5f4ef; color: #111214; margin: 2.5rem auto; max-width: 780px; padding: 0 1.25rem; line-height: 1.6; }
      h1 { font-family: system-ui, sans-serif; font-size: 1.75rem; margin-bottom: 0.5rem; }
      a { color: #1d4ed8; }
      ul { padding-left: 1.25rem; }
      li { margin: 0.35rem 0; }
      .meta { color: #52555c; font-size: 0.875rem; margin-bottom: 1.5rem; }
    </style>
  </head>
  <body>
    <h1>Licenses &amp; Third-Party Notices</h1>
    <p class="meta">Standalone open-science volunteer-compute landing site (<code>Apache-2.0</code> / <code>CC-BY 4.0</code> / <code>CC0 1.0</code>). <a href="/">← Back to site</a></p>
    <h2>Primary Files</h2>
    <ul>
      <li><a href="/LICENSE">LICENSE (Apache License 2.0)</a></li>
      <li><a href="/NOTICE">NOTICE (Attribution &amp; Structure Provenance)</a></li>
    </ul>
    <h2>Third-Party License Texts</h2>
    <ul>
      ${linksHtml}
    </ul>
  </body>
</html>
`;

fs.writeFileSync(path.join(licensesDest, 'index.html'), indexHtml, 'utf8');
console.log(`LEGAL_ASSETS_COPIED files=${txtFiles.length + 3}`);
