// SEO build check: internal landing links must use the canonical trailing-slash
// URL, so they never trigger Cloudflare's 307 slash redirect (e.g.
// /tutoring-software -> /tutoring-software/) or expose slashless duplicates.
//
// A "landing page" is any built directory that holds an index.html written by
// Astro (plus the landing home, moved to landing.html by assemble-app.mjs).
// Angular SPA routes (/login, /register/start, /sso, ...) have no such file and
// are not checked; neither are files, hash-only links, mailto:/tel: or external
// URLs. Runs after `astro build` (landing-only) and after the full assembly.
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const SITE_HOST = 'school-portal.app';

async function walk(dir) {
  const out = [];
  for (const name of await readdir(dir)) {
    const p = join(dir, name);
    if ((await stat(p)).isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

const files = await walk(DIST);
const landingPages = new Set(['/']);
const htmlToScan = [];
for (const f of files) {
  const rel = relative(DIST, f);
  if (rel === 'landing.html') htmlToScan.push(f);
  if (!rel.endsWith('index.html') || rel === 'index.html') continue; // index.html = SPA shell
  const html = await readFile(f, 'utf8');
  if (!html.includes('astro')) continue; // not a landing page
  landingPages.add('/' + rel.slice(0, -'index.html'.length));
  htmlToScan.push(f);
}
if (files.some((f) => relative(DIST, f) === 'index.html') && !files.some((f) => relative(DIST, f) === 'landing.html')) {
  // Landing-only build (before assembly): dist/index.html is the landing home.
  const home = join(DIST, 'index.html');
  if ((await readFile(home, 'utf8')).includes('astro')) {
    htmlToScan.push(home);
  }
}

const problems = [];
for (const f of htmlToScan) {
  const html = await readFile(f, 'utf8');
  for (const m of html.matchAll(/\shref=(["'])(.*?)\1/g)) {
    let href = m[2].replace(/&amp;/g, '&');
    if (/^https?:\/\//i.test(href)) {
      let u;
      try { u = new URL(href); } catch { continue; }
      if (u.host !== SITE_HOST) continue; // external
      href = u.pathname + u.hash;
    }
    if (!href.startsWith('/') || href.startsWith('//')) continue;
    const path = href.split(/[?#]/)[0];
    if (path === '/' || path.endsWith('/')) continue;
    if (landingPages.has(path + '/')) {
      problems.push(`${relative(DIST, f)}: href="${m[2]}" should be "${path}/${href.slice(path.length)}"`);
    }
  }
}

if (problems.length) {
  console.error('Trailing-slash check failed:\n  ' + problems.join('\n  '));
  process.exit(1);
}
console.log(`Trailing-slash check passed (${htmlToScan.length} landing pages, ${landingPages.size} landing routes).`);
