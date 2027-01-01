// Offline integration tests. Replace both network clients before importing the route.
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createServer, type ViteDevServer } from 'vite';
import { calculate, defaultConfig, initialSelection } from '../src/senioren/model.ts';

const config = structuredClone(defaultConfig);
config.packages.forEach((pkg, i) => { pkg.price = i + 1; }); // clearly synthetic amounts
const origin = 'https://denrabadkamers.nl';
const mock = {
  files: new Map<string, Buffer>(), rows: [] as any[], mail: [] as any[],
  recent: 0, private: true, rejectMail: '', mailStatus: '', rejectInsert: false, conflict: false,
};
const client = {
  auth: { getUser: (id: string) => ({ data: { user: { id } } }) },
  storage: {
    getBucket: () => ({ data: { public: !mock.private } }),
    from: (bucket: string) => {
      assert.equal(bucket, 'denra-content-private');
      return {
        list: () => ({ data: [...mock.files.keys()].sort().reverse().map(path => ({ name: path.split('/')[1] })) }),
        upload: (path: string, value: Buffer, options: { upsert: boolean }) => {
          assert.equal(options.upsert, false);
          if (mock.conflict || mock.files.has(path)) return { error: { message: 'Conflict' } };
          mock.files.set(path, value);
          return {};
        },
        download: (path: string) => ({ data: { text: () => mock.files.get(path)!.toString() } }),
      };
    },
  },
  from: (table: string) => table === 'admin_users'
    ? { select: () => ({ eq: (_: string, id: string) => ({ maybeSingle: () => ({ data: id === 'admin' ? {} : null }) }) }) }
    : {
      select: () => ({ eq: () => ({ gte: () => ({ count: mock.recent }) }) }),
      insert: (row: unknown) => ({ select: () => ({ single: () => mock.rejectInsert ? { error: true } :
        { data: { id: mock.rows.push(row) } } }) }),
      update: (data: { email_status: string }) => ({ eq: () => { mock.mailStatus = data.email_status; return {}; } }),
    },
};
const send = async (mail: any) => {
  mock.mail.push(mail);
  if (mail.to === mock.rejectMail) throw Error('Simulated mail failure');
  return { data: { id: 'mock' } };
};

let server: ViteDevServer, handler: (request: unknown, response: unknown) => Promise<unknown>;
before(async () => {
  Object.assign(globalThis, { __seniorMocks: { client, send } });
  Object.assign(process.env, {
    SUPABASE_URL: 'https://example.invalid', SUPABASE_SERVICE_ROLE_KEY: 'offline',
    RESEND_API_KEY: 'offline', RESEND_FROM_EMAIL: 'test@example.invalid',
    DENRA_SENIOR_RATES: JSON.stringify(Object.fromEntries(config.packages.map(pkg => [pkg.id, pkg.price]))),
  });
  server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)), configFile: false, envFile: false,
    cacheDir: 'node_modules/.vite-senior-test', appType: 'custom', logLevel: 'error',
    server: { middlewareMode: true, ws: false, watch: null, hmr: false },
    optimizeDeps: { noDiscovery: true },
    plugins: [{
      name: 'offline-clients',
      enforce: 'pre',
      transform(code, id) {
        if (!/\/(senioren|seniorenQuotes)\.ts$/.test(id)) return;
        return code.replace(/import \{ createClient, type SupabaseClient \} from '@supabase\/supabase-js';/,
          'const createClient = () => globalThis.__seniorMocks.client;')
          .replace("import { Resend } from 'resend';", 'class Resend { emails = {send: globalThis.__seniorMocks.send} }');
      },
    }],
  });
  handler = (await server.ssrLoadModule('/api/senioren.ts')).default;
});
beforeEach(() => {
  mock.files.clear(); mock.rows.length = 0; mock.mail.length = 0;
  Object.assign(mock, { recent: 0, private: true, rejectMail: '', mailStatus: '', rejectInsert: false, conflict: false });
});
after(async () => {
  await server?.close();
  Reflect.deleteProperty(globalThis, '__seniorMocks');
});

async function request(query: Record<string, string>, body?: unknown, token = '', site = origin) {
  const result = { status: 0, body: undefined as any };
  await handler({
    method: body === undefined ? 'GET' : 'POST', query, body,
    headers: { authorization: token ? 'Bearer ' + token : '', origin: site, 'content-type': 'application/json' },
  }, {
    setHeader() {},
    status(status: number) { result.status = status; return { json: (body: unknown) => { result.body = body; } }; },
  });
  return result;
}
const admin = (body?: unknown) => request({ admin: '1' }, body, 'admin');
async function publish() {
  assert.equal((await admin({ action: 'save', revision: 0, config })).status, 200);
  assert.equal((await admin({ action: 'publish', revision: 1 })).status, 200);
}
const inquiry = {
  name: 'Test klant', email: 'klant@example.invalid', phone: '+31 6 1234 5678', postcode: '1234 AB',
  period: 'In overleg', remarks: 'Privé-opmerking', selection: initialSelection(config), revision: 2,
};

test('seed is admin-only and publishing requires a saved and priced draft', async () => {
  assert.deepEqual((await request({})).body, { config: null, revision: 0 });
  assert.deepEqual((await request({ status: '1' })).body, { active: false });
  assert.equal((await request({ admin: '1' })).status, 401);
  assert.equal((await request({ admin: '1' }, undefined, 'customer')).status, 403);
  const draft = (await admin()).body;
  assert.equal(draft.seeded, true);
  assert.deepEqual(draft.draft.packages, config.packages);
  assert.equal(mock.files.size, 0);
  assert.equal((await admin({ action: 'publish', revision: 0 })).status, 422);
  assert.equal((await admin({ action: 'save', revision: 0, config: defaultConfig })).status, 200);
  assert.equal((await admin({ action: 'publish', revision: 1 })).status, 422);
  assert.equal((await request({}, inquiry)).status, 409);
  mock.private = false;
  assert.equal((await request({})).status, 503);
});

test('published snapshot stays stable on draft edits, concurrent writes fail and withdrawal is immediate', async () => {
  await publish();
  const next = { ...config, intro: 'Privéwijziging' };
  const save = { action: 'save', revision: 2, config: next };
  assert.equal((await admin(save)).status, 200);
  assert.equal((await admin(save)).status, 409);
  mock.conflict = true;
  assert.equal((await admin({ ...save, revision: 3 })).status, 409);
  mock.conflict = false;
  assert.deepEqual((await request({ status: '1' })).body, { active: true });
  assert.deepEqual((await request({})).body, { config, revision: 2 });
  assert.deepEqual((await admin()).body, { draft: next, published: config, revision: 3 });
  assert.equal((await admin({ action: 'unpublish', revision: 3 })).status, 200);
  assert.deepEqual((await request({})).body, { config: null, revision: 0 });
  assert.equal((await request({}, inquiry)).status, 409);
});

test('invalid submissions and counterfeit attachments never store data or trigger mail', async () => {
  await publish();
  assert.equal((await request({}, inquiry, '', 'https://wrong.invalid')).status, 403);
  assert.equal((await request({}, { ...inquiry, revision: 1 })).status, 409);
  assert.equal((await request({}, { ...inquiry, selection: { ...inquiry.selection, packageId: 'missing' } })).status, 422);
  for (const change of [
    { website: 'bot' }, { name: 'x' }, { period: '' }, { phone: 'tel' }, { postcode: '123' }, { email: 'bad' },
    { total: 0 }, { photos: ['a','b','c','d'] }, { photos: ['x'.repeat(2_700_001)] },
    { photos: ['data:image/jpeg;base64,/9j/AAAA'] }, { photos: ['data:image/png;base64,SGVsbG8='] },
  ]) assert.equal((await request({}, { ...inquiry, ...change })).status, 400);
  mock.recent = 3;
  assert.equal((await request({}, inquiry)).status, 429);
  mock.recent = 0; mock.rejectInsert = true;
  assert.equal((await request({}, inquiry)).status, 503);
  assert.equal(mock.rows.length, 0);
  assert.equal(mock.mail.length, 0);
});

test('recalculates from publication, strips image metadata, sends personal details only to DENRA', async () => {
  await publish();
  const next = structuredClone(config);
  next.packages[0].price = null;
  await admin({ action: 'save', revision: 2, config: next });
  const image = sharp({ create: { width: 3, height: 2, channels: 3, background: '#ffeeaa' } }).withMetadata();
  const photos = [
    'data:image/png;base64,' + (await image.png().toBuffer()).toString('base64'),
    'data:image/jpeg;base64,' + (await image.jpeg().toBuffer()).toString('base64'),
  ];
  const res = await request({}, { ...inquiry, photos });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { success: true, confirmationSent: true, photosSent: true,
    total: calculate(config, inquiry.selection).total });
  assert.equal(mock.rows.length, 1);
  assert.equal(mock.mailStatus, 'sent');
  const [office, customer] = mock.mail;
  assert.equal(office.to, 'info@denrabadkamers.nl');
  assert.match(office.text, /Privé-opmerking/);
  assert.equal(office.attachments.length, 2);
  for (const file of office.attachments) assert.equal((await sharp(file.content).metadata()).exif, undefined);
  assert.equal(customer.to, inquiry.email);
  assert.match(customer.text, /Totaalindicatie/);
  assert.doesNotMatch(customer.text, /Privé-opmerking/);
  assert.equal(customer.attachments, undefined);
});

test('partial mail failure is reported without duplicating an already saved lead', async () => {
  await publish();
  mock.rejectMail = inquiry.email;
  const optional = { ...inquiry.selection, quantities: { ...inquiry.selection.quantities, seat: 1 } };
  const res = await request({}, { ...inquiry, selection: optional });
  assert.equal(res.status, 200);
  assert.equal(res.body.confirmationSent, false);
  assert.equal(res.body.total, null);
  assert.match(mock.rows[0].message, /op aanvraag/);
  assert.equal(mock.mailStatus, 'partly_sent');
});

