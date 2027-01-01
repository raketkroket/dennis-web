import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { deflateSync, inflateSync } from 'node:zlib';
import { configSchema, defaultConfig, type SeniorConfig } from '../src/senioren/model.js';
import { submitSeniorQuote } from '../src/server/seniorenQuotes.js';

const bucket = 'denra-content-private';
const folder = 'senioren';
const maxFileSize = 65536;
const revision = z.number().int().min(0).max(99999999);
const publishable = configSchema.refine(config =>
  config.packages.length === 3 && config.packages.every(pkg => pkg.price !== null && pkg.price > 0),
);
const currentState = z.object({
  revision, publishedRevision: revision, draft: configSchema.nullable(), published: publishable.nullable(),
}).strict();
type State = z.infer<typeof currentState>;
const change = z.discriminatedUnion('action', [
  z.object({ action: z.literal('save'), revision, config: configSchema }).strict(),
  z.object({ action: z.literal('publish'), revision }).strict(),
  z.object({ action: z.literal('unpublish'), revision }).strict(),
]);
const empty: State = { revision: 0, publishedRevision: 0, draft: null, published: null };
const adminView = ({ revision, draft, published }: State) => ({ revision, draft, published });

// Never provision this draft on reads, and never publish from the environment.
function editorView(state: State) {
  const raw = process.env.DENRA_SENIOR_RATES;
  if (state.revision || state.draft || !raw) return adminView(state);
  const rates = z.record(z.number().finite().nonnegative()).parse(JSON.parse(raw));
  const applyRate = <T extends { id: string; price: number | null }>(entry: T) =>
    ({ ...entry, price: rates[entry.id] ?? entry.price });
  const draft = configSchema.parse({
    ...defaultConfig, packages: defaultConfig.packages.map(applyRate), items: defaultConfig.items.map(applyRate),
  });
  return { ...adminView(state), draft, seeded: true };
}

async function readState(db: SupabaseClient, initialize: boolean): Promise<State> {
  let result = await db.storage.getBucket(bucket);
  if (!result.data && /not found|does not exist/i.test(result.error?.message ?? '')) {
    if (!initialize) return empty;
    await db.storage.createBucket(bucket, { public: false, allowedMimeTypes: ['application/json'], fileSizeLimit: maxFileSize });
    result = await db.storage.getBucket(bucket);
  }
  if (result.error || result.data?.public !== false) throw Error('private');
  const storage = db.storage.from(bucket);
  const files = await storage.list(folder, { limit: 1, sortBy: { column: 'name', order: 'desc' } });
  if (files.error || !files.data) throw Error('storage');
  const name = files.data[0]?.name;
  if (!name) return empty;
  if (!/^\d{8}\.json$/.test(name)) throw Error('file');
  const file = await storage.download(folder + '/' + name);
  if (file.error || !file.data || file.data.size > maxFileSize) throw Error('download');
  const data = JSON.parse(await file.data.text());
  const json = inflateSync(Buffer.from(data.snapshot, 'base64'), { maxOutputLength: maxFileSize * 2 });
  const state = currentState.parse(JSON.parse(json.toString('utf8')));
  if (state.revision !== Number(name.slice(0, 8)) || state.publishedRevision > state.revision ||
    Boolean(state.publishedRevision) !== Boolean(state.published)) throw Error('revision');
  return state;
}

function allowedOrigin(origin?: string) {
  const origins = new Set(['https://denrabadkamers.nl', 'https://www.denrabadkamers.nl']);
  if (process.env.PUBLIC_SITE_URL) origins.add(new URL(process.env.PUBLIC_SITE_URL).origin);
  if (process.env.VERCEL_URL) origins.add('https://' + process.env.VERCEL_URL);
  return Boolean(origin && origins.has(origin));
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Vary', 'Authorization');
  const fail = (status: number, error: string) => res.status(status).json({ error });
  const conflict = () => fail(409, 'Het beheer is intussen gewijzigd. Laad de pagina opnieuw en controleer de gegevens.');
  const admin = req.query.admin === '1';
  const write = req.method === 'POST';
  if (!write && req.method !== 'GET') {
    res.setHeader('Allow', 'GET, POST');
    return fail(405, 'Methode niet toegestaan.');
  }
  if (req.query.admin !== undefined && !admin) return fail(400, 'Ongeldige aanvraag.');
  const token = /^Bearer ([^\s]+)$/i.exec(req.headers.authorization ?? '')?.[1];
  if (admin && !token) return fail(401, 'Log opnieuw in.');
  if (write && !/^application\/json(?:;|$)/i.test(req.headers['content-type'] ?? '')) return fail(415, 'Stuur JSON.');
  if (write && Number(req.headers['content-length'] || 0) > (admin ? maxFileSize : 2_800_000)) return fail(413, 'Aanvraag te groot.');
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return fail(503, 'Opslag is nog niet ingericht.');
  try {
    if (write && !admin && !allowedOrigin(req.headers.origin)) return fail(403, 'Verstuur uw aanvraag via de DENRA-website.');
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    if (admin) {
      const auth = await db.auth.getUser(token);
      if (auth.error || !auth.data.user?.id) return fail(401, 'Log opnieuw in.');
      const access = await db.from('admin_users').select('user_id').eq('user_id', auth.data.user.id).maybeSingle();
      if (access.error) throw Error('admin');
      if (!access.data) return fail(403, 'Alleen voor DENRA-beheerders.');
    }
    const current = await readState(db, admin && write);
    if (!admin) {
      // The public revision changes only on publication. Never return the private draft.
      if (!write && req.query.status === '1') return res.status(200).json({ active: Boolean(current.published) });
      if (!write) return res.status(200).json({ config: current.published, revision: current.publishedRevision });
      if (!current.published || req.body?.revision !== current.publishedRevision) {
        return fail(409, 'De calculator is gewijzigd of niet meer beschikbaar. Controleer uw keuzes na het opnieuw laden.');
      }
      return await submitSeniorQuote(db, current.published, req.body, res);
    }
    if (!write) return res.status(200).json(editorView(current));
    const input = change.safeParse(req.body);
    if (!input.success) return fail(400, 'Controleer de instellingen van de seniorenbadkamer.');
    const action = input.data;
    if (action.revision !== current.revision) return conflict();
    const next = { ...current, revision: current.revision + 1 };
    if (action.action === 'save') {
      next.draft = action.config;
    } else if (action.action === 'publish') {
      if (!current.draft || !publishable.safeParse(current.draft).success) {
        return fail(422, 'Sla eerst alle drie de pakketten op met een prijs hoger dan nul.');
      }
      next.published = current.draft;
      next.publishedRevision = next.revision;
    } else {
      next.published = null;
      next.publishedRevision = 0;
    }
    // Reserve room for a different published version in the same atomic snapshot.
    const size = (config: SeniorConfig | null) => Buffer.byteLength(JSON.stringify(config));
    if (size(next.draft) > maxFileSize - 256) return fail(413, 'Instellingen te groot. Gebruik kortere teksten of fotolinks.');
    const snapshot = deflateSync(JSON.stringify(next)).toString('base64');
    const bytes = Buffer.from(JSON.stringify({ published: Boolean(next.published), snapshot }));
    if (bytes.length > maxFileSize) return fail(413, 'Instellingen te groot. Gebruik kortere teksten of fotolinks.');
    // Parallel saves target the same new object. Supabase accepts only the first.
    const path = folder + '/' + String(next.revision).padStart(8, '0') + '.json';
    const { error } = await db.storage.from(bucket).upload(path, bytes, {
      upsert: false, contentType: 'application/json', cacheControl: '0',
    });
    if (error) {
      if (/duplicate|exist|conflict/i.test(error.message)) return conflict();
      throw Error('storage');
    }
    return res.status(200).json(adminView(next));
  } catch {
    return fail(503, 'De aanvraag kon niet worden verwerkt. Probeer het later opnieuw of neem contact op met DENRA.');
  }
}
