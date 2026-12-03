// ═══════════════════════════════════════════════════════
// FinMatrix Web — write the prerendered public pages into dist/
// ═══════════════════════════════════════════════════════
// Runs after `vite build` (the client) and `vite build --ssr` (the renderer in
// dist-ssr/). For each public page it takes the built index.html, puts the
// page's markup inside <div id="root"> and sets the page's own title,
// description, canonical and Open Graph URL, then writes:
//
//   dist/index.html               the landing page (/)
//   dist/privacy/index.html       /privacy
//   dist/terms/index.html         /terms
//   dist/data-deletion/index.html /data-deletion
//   dist/app.html                 the untouched shell — vercel.json sends every
//                                 other route here, so an app route never shows
//                                 the landing page's markup before React boots.
//
// Fails the build if anything it expects in the template is missing, rather
// than shipping a page with the wrong title or no text.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const dist = path.join(root, 'dist');
const ssrDir = path.join(root, 'dist-ssr');

const { PAGES, SITE, render } = await import(
  pathToFileURL(path.join(ssrDir, 'entry-server.js')).href
);

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
fs.writeFileSync(path.join(dist, 'app.html'), template);

const attr = (s) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const text = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Replace exactly one match, or fail the build. */
function swap(html, pattern, replacement, what, page) {
  if (!pattern.test(html)) throw new Error(`prerender: no ${what} in index.html (page ${page})`);
  return html.replace(pattern, replacement);
}

for (const page of PAGES) {
  const url = page.path === '/' ? `${SITE}/` : `${SITE}${page.path}`;
  const markup = render(page);
  if (!markup || markup.length < 500) throw new Error(`prerender: ${page.path} rendered almost nothing`);

  let html = template;
  html = swap(html, /<div id="root"><\/div>/, () => `<div id="root">${markup}</div>`, 'root div', page.path);
  html = swap(html, /<title>[\s\S]*?<\/title>/, `<title>${text(page.title)}</title>`, 'title', page.path);
  html = swap(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${attr(page.description)}" />`,
    'meta description',
    page.path,
  );
  html = swap(html, /<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${url}" />`, 'canonical', page.path);
  html = swap(html, /<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${url}" />`, 'og:url', page.path);
  html = swap(
    html,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:title" content="${attr(page.title)}" />`,
    'og:title',
    page.path,
  );
  html = swap(
    html,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:title" content="${attr(page.title)}" />`,
    'twitter:title',
    page.path,
  );

  const out = path.join(dist, page.file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  console.log(`prerendered ${page.path.padEnd(15)} → dist/${page.file} (${Math.round(markup.length / 1024)} KB)`);
}

fs.rmSync(ssrDir, { recursive: true, force: true });
