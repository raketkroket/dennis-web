import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { inflateSync } from 'node:zlib';
import { freshWeek, initialMonday, readWeek, revised, validMonday, type Week } from '../src/lib/contentWeek.js';

const bucket = 'denra-content-private';
const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };

function starter(monday: string): Week | null {
  const seed = process.env.DENRA_FIRST_WEEK;
  if (monday !== initialMonday || !seed) return null;
  const week = freshWeek(JSON.parse(inflateSync(Buffer.from(seed, 'base64'), { maxOutputLength: 65536 }).toString('utf8')));
  if (week.monday !== monday) throw Error('starter');
  return week;
}

async function ensurePrivate(db: SupabaseClient, write: boolean) {
  let result = await db.storage.getBucket(bucket);
  if (!result.data) {
    // A read must never provision resources. Only a verified admin can initialize this store.
    if (!write) {
      if (/not found|does not exist/i.test(result.error?.message ?? '')) return false;
      throw Error('storage');
    }
    await db.storage.createBucket(bucket, { public: false, allowedMimeTypes: ['application/json'], fileSizeLimit: 65536 });
    result = await db.storage.getBucket(bucket);
  }
  if (result.error || result.data?.public !== false) throw Error('private');
  return true;
}

async function latest(db: SupabaseClient, monday: string) {
  const store = db.storage.from(bucket);
  const files = await store.list(monday, { limit: 1, sortBy: { column: 'name', order: 'desc' } });
  if (files.error || !files.data) throw Error('storage');
  const name = files.data[0]?.name;
  if (!name) return starter(monday);
  if (!/^\d{8}\.json$/.test(name)) throw Error('name');
  const file = await store.download(monday + '/' + name);
  if (file.error || !file.data) throw Error('download');
  const week = readWeek(JSON.parse(await file.data.text()));
  if (week.monday !== monday || week.revision !== Number(name.slice(0, 8))) throw Error('revision');
  return week;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Vary', 'Authorization');
  const fail = (status: number, error: string) => res.status(status).json({ error });
  if (!['GET', 'POST'].includes(req.method ?? '')) { res.setHeader('Allow', 'GET, POST'); return fail(405, 'Methode niet toegestaan.'); }
  const token = /^Bearer ([^\s]+)$/i.exec(req.headers.authorization ?? '')?.[1];
  if (!token) return fail(401, 'Log opnieuw in.');
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return fail(503, 'Opslag is nog niet ingericht.');
  const monday = req.query.monday;
  if (!validMonday(monday)) return fail(400, 'Ongeldige maandag.');
  const write = req.method === 'POST';
  if (write && !/^application\/json\b/i.test(req.headers['content-type'] ?? '')) return fail(415, 'Stuur JSON.');
  if (write && Number(req.headers['content-length'] || 0) > 65536) return fail(413, 'Weekbestand te groot.');
  const conflict = () => fail(409, 'Iemand heeft deze week al gewijzigd. Download uw versie en laad de week opnieuw.');
  try {
    const db = createClient(url, key, options);
    const auth = await db.auth.getUser(token);
    if (auth.error || !auth.data.user?.id) return fail(401, 'Log opnieuw in.');
    const admin = await db.from('admin_users').select('user_id').eq('user_id', auth.data.user.id).maybeSingle();
    if (admin.error || !admin.data) return fail(403, 'Alleen voor DENRA-beheerders.');
    let draft: Week | null = null;
    if (write) {
      try { draft = readWeek(req.body); } catch { return fail(400, 'Controleer alle velden van de week.'); }
      if (draft.monday !== monday) return fail(400, 'De datum komt niet overeen.');
    }
    const ready = await ensurePrivate(db, write);
    const current = ready ? await latest(db, monday) : starter(monday);
    if (!draft) return res.status(200).json({ week: current });
    if (draft.revision !== (current?.revision ?? 0)) return conflict();
    const next = revised(current, draft);
    // Append only. Two administrators saving against the same revision cannot overwrite each other.
    const path = monday + '/' + String(next.revision).padStart(8, '0') + '.json';
    const bytes = Buffer.from(JSON.stringify(next), 'utf8');
    if (bytes.length > 65536) return fail(413, 'Weekbestand te groot.');
    const { error } = await db.storage.from(bucket).upload(path, bytes, { upsert: false, contentType: 'application/json', cacheControl: '0' });
    if (error) {
      if (/duplicate|exist|conflict/i.test(error.message)) return conflict();
      throw Error('save');
    }
    return res.status(200).json({ week: next });
  } catch {
    return fail(503, 'Het weekplan kon niet worden verwerkt. Probeer het opnieuw of download uw versie.');
  }
}
