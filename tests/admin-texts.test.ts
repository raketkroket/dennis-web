// Every text the admin offers (Teksten) has to show on the page the admin names for it, and every business
// detail (Bedrijfsgegevens) on the site. Each one gets a mark of its own, the pages are rendered the way the
// build does it, and then we look for the marks in what a visitor reads. Searching the code is not enough: a
// text can still be mentioned in a part that no page shows.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createServer, type Plugin, type ViteDevServer } from 'vite';
import { contentFields, contentSections } from '../src/admin/contentFields.ts';
import { defaultBusiness, type BusinessSettings } from '../src/content/defaults.ts';
import { translations } from '../src/i18n/translations.ts';

const keys = contentFields.map((field) => field.key);
const mark = (key: string) => `⟦${keys.indexOf(key)}⟧`;
const builtIn = (language: 'nl' | 'en', key: string): string | undefined => {
  const [group, name] = key.split('.');
  return (translations[language] as Record<string, Record<string, string>>)[group]?.[name];
};

// Photos and styles do not matter here, and preparing them would take most of the time.
const withoutLooks: Plugin = {
  name: 'without-looks',
  enforce: 'pre',
  resolveId: (id) => (id.endsWith('.css') ? '\0no-styles' : null),
  load(id) {
    if (id === '\0no-styles') return '';
    if (!/\.(jpe?g|png|webp|avif)(\?|$)/.test(id)) return null;
    return `export default ${id.includes('as=picture') ? "{ img: { src: '/x', w: 4, h: 3 }, sources: { webp: '/x 4w' } }" : "'/x'"}`;
  },
};

// Changes one line of a component, for this test only.
const swap = (file: string, line: string, instead: string): Plugin => ({
  name: `swap-in-${file}`,
  enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith(`/${file}`)) return null;
    assert.ok(code.includes(line), `${file} no longer has "${line}": change this test with it`);
    return code.replace(line, instead);
  },
});
// A rendered page has the calculator at its first step; two of its texts are only in the last one.
const atLastStep = swap('Configurator.tsx', 'return { step: 1,', 'return { step: 4,');
// A rendered page is Dutch; the English address and opening hours only show to an English visitor.
const inEnglish = swap('LanguageProvider.tsx', "typeof window !== 'undefined' && window.localStorage.getItem(storageKey) === 'en'", 'process.env.TEST_IN_ENGLISH');

let server: ViteDevServer;
let render: (page: string, managed: object) => Promise<string>;

before(async () => {
  server = await createServer({
    configFile: false,
    root: fileURLToPath(new URL('..', import.meta.url)),
    cacheDir: 'node_modules/.vite-tests', // apart from the one the development server uses
    plugins: [withoutLooks, atLastStep, inEnglish],
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    appType: 'custom',
    logLevel: 'error',
    optimizeDeps: { noDiscovery: true },
  });
  const site = await server.ssrLoadModule('/src/entry-server.tsx');
  const { defaultSiteContent } = await server.ssrLoadModule('/src/content/load.ts');
  render = (page, managed) => site.render(page, { ...defaultSiteContent(), ...managed });
});
after(() => server.close());

test('every text in the admin has built-in wording in Dutch and English', () => {
  assert.deepEqual(keys.filter((key) => !builtIn('nl', key) || !builtIn('en', key)), []);
});

test('one save never holds the same text twice', () => {
  assert.equal(new Set(keys).size, keys.length);
});

test('every text in the admin shows on the page the admin names for it', async () => {
  const texts = Object.fromEntries(keys.map((key) => [key, { nl: mark(key) + builtIn('nl', key), en: mark(key) + builtIn('en', key) }]));
  const words = new Map<string, string>();
  for (const { page } of contentSections) words.set(page, (await render(page, { texts })).replace(/<[^>]*>/g, ' '));
  const missing = contentSections.flatMap((section) => section.fields
    .filter(({ key }) => !words.get(section.page)?.includes(mark(key)))
    .map(({ key, label }) => `${section.title} > ${label} (${key}) is not on ${section.page}`));
  assert.deepEqual(missing, []);
});

test('every business detail in the admin shows on the site', async () => {
  const form = await readFile(new URL('../src/admin/pages/Business.tsx', import.meta.url), 'utf8');
  const offered = [...form.matchAll(/ (?:value|nl|en|items)=\{draft\.(\w+)/g)].map(([, name]) => name as keyof BusinessSettings);
  const boxes = (form.match(/<(?:TextField|ListEditor|BilingualField) /g) ?? []).length + (form.match(/<BilingualField /g) ?? []).length;
  assert.equal(offered.length, boxes, 'the form in Business.tsx is written differently now: change this test with it');
  const business = Object.fromEntries(offered.map((name) => [name, Array.isArray(defaultBusiness[name]) ? [`⟦${name}⟧`] : `⟦${name}⟧`]));
  // The contact page has them all: some in its own text, the others in the header, the footer or a link.
  const contact = () => render('/contact', { business: { ...defaultBusiness, ...business } });
  const dutch = await contact();
  process.env.TEST_IN_ENGLISH = 'yes';
  const english = await contact();
  delete process.env.TEST_IN_ENGLISH;
  assert.deepEqual(offered.filter((name) => !(dutch + english).includes(`⟦${name}⟧`)), []);
});
