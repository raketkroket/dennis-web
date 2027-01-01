import type { VercelResponse } from '@vercel/node';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Resend } from 'resend';
import sharp from 'sharp';
import { z } from 'zod';
import { calculate, selectionFor, type Quote, type Selection, type SeniorConfig } from '../senioren/model.js';

const recipient = 'info@denrabadkamers.nl';
const oneLine = (min: number, max: number) => z.string().trim().min(min).max(max).regex(/^[^\r\n\0]+$/);
const inquiry = z.object({
  name: oneLine(2, 120),
  phone: z.string().trim().max(35).regex(/^\+?[0-9 ()-]+$/).transform(s => s.replace(/[ ()-]/g, ''))
    .refine(s => /^\+?\d{10,15}$/.test(s)),
  email: z.string().trim().max(254).email().toLowerCase(),
  postcode: z.string().trim().regex(/^[1-9]\d{3} ?[a-z]{2}$/i).toUpperCase(),
  period: oneLine(1, 100),
  remarks: z.string().trim().max(2000).regex(/^[^\0]*$/).optional().default(''),
  website: z.literal('').optional(),
  photos: z.array(z.string().max(2_700_000)).max(3)
    .refine(images => images.reduce((n, value) => n + value.length, 0) <= 2_700_000).optional().default([]),
  revision: z.number().int().positive(),
  selection: z.unknown(),
}).strict();

async function preparePhotos(photos: string[]) {
  const files: { filename:string; content:Buffer; contentType:string }[] = [];
  for (const uri of photos) {
    const prefix = /^data:image\/(jpeg|png);base64,/.exec(uri);
    if (!prefix) throw Error('format');
    const base64 = uri.slice(prefix[0].length);
    const bytes = Buffer.from(base64, 'base64');
    if (!bytes.length || bytes.toString('base64') !== base64) throw Error('encoding');
    // Reject non-photo data before decoding. Never forward original bytes or metadata.
    const jpeg = prefix[1] === 'jpeg';
    if (jpeg ? bytes.readUIntBE(0, 3) !== 0xffd8ff : bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
      throw Error('type');
    }
    const image = sharp(bytes, { limitInputPixels: 24_000_000, failOn: 'warning' });
    const metadata = await image.metadata();
    if (metadata.format !== prefix[1] || (metadata.pages ?? 1) !== 1) throw Error('image');
    const content = await image.rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' }).jpeg({ quality: 85 }).toBuffer();
    files.push({ filename: 'badkamer-' + (files.length + 1) + '.jpg', content, contentType: 'image/jpeg' });
  }
  return files;
}

const money = (value: number | null) => value === null ? 'op aanvraag' :
  value.toLocaleString('nl-NL', { style: 'currency', currency: 'EUR' });
const number = (value: number) => value.toLocaleString('nl-NL', { maximumFractionDigits: 2 });

function summary(config: SeniorConfig, selection: Selection, quote: Quote) {
  const pkg = config.packages.find(pkg => pkg.id === selection.packageId)!;
  const lines = [
    'Seniorenbadkamer · ' + pkg.name,
    'Badkamer (b × l × h): ' + [selection.width, selection.length, selection.height].map(number).join(' × ') + ' m',
    'Douchebak: ' + number(quote.trayWidth) + ' × ' + number(quote.trayLength) + ' m',
    'Vloer: ' + number(quote.floorArea) + ' m²',
    (selection.walls === 'room' ? 'Alle wanden' : 'Douchehoek') + ': ' + number(quote.wallArea) + ' m² · ' +
      quote.panelCount + ' panelen',
    'Uitvoering: ' + (pkg.duration || config.duration || 'in overleg'),
    '',
  ];
  for (const line of quote.lines) {
    const item = config.items.find(item => item.id === line.id);
    const category = config.groups.find(group => group.id === item?.group)?.name ?? 'Pakket';
    const unit = line.unit === 'wall' || line.unit === 'floor' ? ' m²' : ' st.';
    const quantity = line.unit === 'fixed' ? '' : ' · ' + number(line.quantity) + unit;
    const included = line.included === line.quantity ? 'inbegrepen' :
      (line.included ? number(line.included) + unit + ' inbegrepen, extra ' : '') + money(line.amount);
    lines.push(category + ': ' + line.name + quantity + (item?.group === 'current' ? '' : ' · ' + included));
  }
  if (!quote.trayFits) lines.push('De maten van de douchebak moeten worden gecontroleerd.');
  if (config.discountPercent) {
    lines.push('Subtotaal: ' + money(quote.subtotal),
      (config.promoLabel || 'Korting') + ' (' + number(config.discountPercent) + '%): ' + money(quote.discount));
  }
  lines.push('Totaalindicatie incl. montage en btw: ' + money(quote.total),
    'Dit is een vrijblijvende indicatie. Na het inmeten ontvangt u een offerte.');
  return lines.join('\n');
}

export async function submitSeniorQuote(db: SupabaseClient, config: SeniorConfig, body: unknown, res: VercelResponse) {
  const fail = (status: number, error: string) => res.status(status).json({ error });
  const result = inquiry.safeParse(body);
  if (!result.success) return fail(400, 'Controleer uw gegevens en kies maximaal drie foto’s.');
  const data = result.data;
  const checked = selectionFor(config).safeParse(data.selection);
  if (!checked.success) return fail(422, 'Controleer het pakket, de afmetingen en de gekozen opties.');
  const selection = checked.data;
  const quote = calculate(config, selection);
  const details = summary(config, selection, quote);

  // Count across service types and instances. Fail closed if abuse checks are unavailable.
  const since = new Date(Date.now() - 3_600_000).toISOString();
  const recent = await Promise.all((['email', 'phone'] as const).map(field =>
    db.from('quote_requests').select('id', { count: 'exact', head: true }).eq(field, data[field]).gte('created_at', since)));
  if (recent.some(row => row.error || row.count === null)) throw Error('rate limit');
  if (recent.some(row => (row.count ?? 0) >= 3)) {
    return fail(429, 'Er zijn al meerdere aanvragen ontvangen. Probeer het over een uur of bel DENRA.');
  }
  let attachments;
  try {
    attachments = await preparePhotos(data.photos);
  } catch {
    return fail(400, 'Een foto kon niet worden verwerkt. Kies een andere foto of verstuur de aanvraag zonder foto’s.');
  }
  const message = [
    details, '', 'Postcode: ' + data.postcode, 'Gewenste periode: ' + data.period,
    ...(attachments.length ? ['Foto’s voor de e-mail aan DENRA: ' + attachments.length] : []),
    ...(data.remarks ? ['', 'Opmerkingen:', data.remarks] : []),
  ].join('\n');

  // Record the full exact breakdown. The legacy estimate_total column stores whole euros only.
  if (message.length > 5000) return fail(422, 'De aanvraag bevat te veel tekst. Kort uw opmerkingen in of neem contact op met DENRA.');
  const { data: row, error } = await db.from('quote_requests').insert({
    name: data.name, email: data.email, phone: data.phone, service: 'Seniorenbadkamer', message,
    room_type: 'badkamer', length_m: selection.length, width_m: selection.width, area_m2: quote.floorArea,
    estimate_total: quote.total !== null && Number.isInteger(quote.total) && quote.total <= 2147483647 ? quote.total : null,
  }).select('id').single();
  if (error || !row?.id) throw Error('record');

  const key = process.env.RESEND_API_KEY, from = process.env.RESEND_FROM_EMAIL;
  let notified = false, confirmed = false;
  if (key && from) {
    const sender = new Resend(key);
    // Customer copy contains only trusted calculator output. Free text and photos go to DENRA alone.
    const [admin, customer] = await Promise.allSettled([
      sender.emails.send({
        from, to: recipient, replyTo: data.email, subject: 'Offerteaanvraag seniorenbadkamer',
        text: ['Nieuwe aanvraag in DENRA-beheer', data.name, data.email, data.phone, '', message].join('\n'),
        attachments,
      }, { idempotencyKey: 'senioren-admin-' + row.id }),
      sender.emails.send({
        from, to: data.email, replyTo: recipient, subject: 'Uw aanvraag voor een seniorenbadkamer | DENRA',
        text: ['Bedankt voor uw aanvraag bij DENRA Badkamers.', 'We nemen contact met u op om uw wensen te bespreken.',
          '', details, '', 'Met vriendelijke groet,', 'DENRA Badkamers', recipient].join('\n'),
      }, { idempotencyKey: 'senioren-klant-' + row.id }),
    ]);
    notified = admin.status === 'fulfilled' && !admin.value.error && Boolean(admin.value.data?.id);
    confirmed = customer.status === 'fulfilled' && !customer.value.error && Boolean(customer.value.data?.id);
  }
  const status = !key || !from ? 'not_configured' : notified && confirmed ? 'sent' :
    notified || confirmed ? 'partly_sent' : 'failed';
  // A stored request must not be sent twice just because updating its mail status failed.
  try {
    const updated = await db.from('quote_requests').update({ email_status: status }).eq('id', row.id);
    if (updated.error) throw Error('mail status');
  } catch {
    console.error('E-mailstatus van de aanvraag voor een seniorenbadkamer kon niet worden opgeslagen.');
  }
  return res.status(200).json({ success: true, total: quote.total,
    confirmationSent: confirmed, photosSent: attachments.length > 0 && notified });
}

