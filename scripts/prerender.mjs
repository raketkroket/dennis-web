// Writes a ready HTML file for every public page after `vite build`, so
// search engines and link previews get the page text, title and description
// without running JavaScript. In the browser React takes this markup over
// (index.tsx). Also writes 404.html, sitemap.xml and an empty shell for the
// admin (see vercel.json).
import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');
const ssrDir = join(root, 'dist-ssr');
const server = await import(pathToFileURL(join(ssrDir, 'entry-server.js')).href);
const { pages: allPages, notFound, canonicalUrl, siteUrl, render, loadPublishedContent, packContent } = server;

// Dennis's texts, photos, colours and projects from the admin. Rendered into
// every page, and saved once as a cacheable file the browser loads before it
// takes over the page (index.tsx), so both start from the same content.
const content = await loadPublishedContent();
// Never bake rates or private drafts into the client. A build before the first
// publication must not expose the new section in navigation or the sitemap.
async function seniorsPublished() {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return false;
  const { createClient } = await import('@supabase/supabase-js');
  const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {auth:{persistSession:false}});
  const bucket = 'denra-content-private';
  const info = await db.storage.getBucket(bucket);
  if (info.data?.public !== false) return false;
  const store = db.storage.from(bucket);
  const files = await store.list('senioren', {limit:1, sortBy:{column:'name',order:'desc'}});
  const name = files.data?.[0]?.name;
  if (!name || !/^\d{8}\.json$/.test(name)) return false;
  const file = await store.download('senioren/' + name);
  return file.data && file.data.size <= 65536 && JSON.parse(await file.data.text()).published === true;
}
const active = Boolean(await seniorsPublished().catch(() => false));
const pages = allPages.filter(page => active || !page.path.startsWith('/seniorenbadkamers'));
let contentTags = '';
if (content) {
  const packed = packContent(content);
  const file = `/assets/content-${createHash('sha256').update(packed).digest('hex').slice(0, 12)}.json`;
  await writeFile(join(dist, file), packed);
  contentTags = `<meta name="denra-content" content="${file}"><link rel="preload" href="${file}" as="fetch" crossorigin="anonymous">`;
}
console.log(content ? 'Using the content from the admin' : 'No database configured: using the built-in content');

// The stylesheet goes straight into each page: one round trip less before
// the first paint, which matters most on a phone's first visit.
const builtTemplate = await readFile(join(dist, 'index.html'), 'utf8');
const stylesheet = builtTemplate.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/);
if (!stylesheet) throw new Error('index.html has no stylesheet link');
const css = await readFile(join(dist, stylesheet[1]), 'utf8');
const template = builtTemplate.replace(stylesheet[0], () => `<style>${css}</style>`);

const escapeHtml = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function withMeta(html, page) {
  const url = canonicalUrl(page);
  const replacements = [
    [/<title>[^<]*<\/title>/, `<title>${escapeHtml(page.title)}</title>`],
    [/(<meta name="description" content=")[^"]*(")/, `$1${escapeHtml(page.description)}$2`],
    [/(<meta property="og:title" content=")[^"]*(")/, `$1${escapeHtml(page.title)}$2`],
    [/(<meta property="og:description" content=")[^"]*(")/, `$1${escapeHtml(page.description)}$2`],
    [/(<meta name="twitter:title" content=")[^"]*(")/, `$1${escapeHtml(page.title)}$2`],
    [/(<meta name="twitter:description" content=")[^"]*(")/, `$1${escapeHtml(page.description)}$2`],
    [/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`],
    [/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`],
    [/(<meta name="robots" content=")[^"]*(")/, `$1${page.noindex ? 'noindex, follow' : 'index, follow'}$2`],
  ];
  const result = replacements.reduce((current, [pattern, value]) => {
    if (!pattern.test(current)) throw new Error(`index.html is missing ${pattern}`);
    return current.replace(pattern, value);
  }, html);
  // Pages that are not indexed have no canonical address.
  return page.noindex ? result.replace(/\s*<link rel="canonical"[^>]*>/, '') : result;
}

const jsonLd = (data) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c')}</script>`;

// Home › (parent ›) page, for every page below the homepage.
function breadcrumbs(page) {
  if (page.path === '/' || page.noindex) return '';
  const trail = [page];
  while (trail[0].parent) trail.unshift(pages.find((candidate) => candidate.path === trail[0].parent));
  return jsonLd({
    '@type': 'BreadcrumbList',
    itemListElement: [{ path: '/', name: 'Home' }, ...trail].map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name ?? item.title.split(/ \| |: /)[0],
      item: item.path === '/' ? `${siteUrl}/` : canonicalUrl(item),
    })),
  });
}

// The service a page offers, provided by the business described in index.html.
function service(page) {
  if (!page.service) return '';
  const { name, place } = page.service;
  return jsonLd({
    '@type': 'Service',
    name: place ? `${name} ${place}` : name,
    serviceType: name,
    url: canonicalUrl(page),
    description: page.description,
    provider: { '@id': `${siteUrl}/#business` },
    areaServed: place
      ? { '@type': 'City', name: place }
      : [{ '@type': 'AdministrativeArea', name: 'Flevoland' }, { '@type': 'AdministrativeArea', name: 'Noord-Holland' }],
  });
}

// /projecten is served from projecten.html (cleanUrls in vercel.json).
const target = (path) => (path === '/' ? join(dist, 'index.html') : join(dist, `${path.slice(1)}.html`));

async function writePage(page, url, file) {
  const rendered = await render(url, content, active);
  if (!rendered.includes('<main')) throw new Error(`Prerendered ${page.path} has no <main>`);
  // React puts image preload hints in front of the markup; they belong in <head>.
  // Only the high-priority hint (the hero photo) is kept, so it is not held
  // up by photos further down the page.
  const allHints = rendered.match(/^(?:<link [^>]*\/?>)*/)[0];
  const markup = rendered.slice(allHints.length);
  const hints = (allHints.match(/<link [^>]*\/?>/g) ?? []).filter((hint) => hint.includes('fetchPriority="high"')).join('');
  const html = withMeta(template, page)
    .replace('</head>', `${active ? '<meta name="denra-senioren" content="1">' : ''}${hints}${contentTags}${breadcrumbs(page)}${service(page)}</head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${markup}</div>`);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}

for (const page of pages) await writePage(page, page.path, target(page.path));

// Vercel answers unknown addresses with this page and a real 404 status.
await writePage(notFound, '/404', join(dist, '404.html'));

// The admin: the plain app, not indexed.
const shell = withMeta(template, { path: '/', title: 'Denra Badkamers', description: pages[0].description, noindex: true });
await writeFile(join(dist, 'app.html'), shell);

// No lastmod: a build date on every page would tell Google that all pages
// changed on every deploy.
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.filter((page) => !page.noindex).map((page) => `  <url><loc>${siteUrl}${page.path}</loc></url>`).join('\n')}
</urlset>
`;
await writeFile(join(dist, 'sitemap.xml'), sitemap);
await rm(ssrDir, { recursive: true, force: true });
console.log(`Prerendered ${pages.length} pages and wrote sitemap.xml`);
