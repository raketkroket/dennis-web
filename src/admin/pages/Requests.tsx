import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowLeft, Mail, MessageCircle, Phone } from 'lucide-react';
import { formatEuro, formatNumber } from '../../lib/calculator';
import { useAdminClient } from '../auth';
import { formatDate, friendlyError, GuardedLink, LoadingBlock, Notice, PageHeader, Panel, SaveBar, StatusBadge, TextField, useSaveState, useUnsavedChanges } from '../ui';

interface QuoteRequestRow {
  id: string;
  created_at: string;
  status: string;
  language: 'nl' | 'en';
  name: string;
  email: string;
  phone: string;
  city: string;
  service: string;
  message: string;
  room_type: 'badkamer' | 'wc' | null;
  length_m: number | null;
  width_m: number | null;
  area_m2: number | null;
  selected_options: { id: string; label: string; price: number }[];
  estimate_total: number | null;
  client_total: number | null;
  email_status: string;
  admin_notes: string;
}

const statuses = [
  { value: 'nieuw', label: 'Nieuw' },
  { value: 'in_behandeling', label: 'In behandeling' },
  { value: 'offerte_verstuurd', label: 'Offerte verstuurd' },
  { value: 'afgerond', label: 'Afgerond' },
  { value: 'gearchiveerd', label: 'Gearchiveerd' },
];
const serviceLabels: Record<string, string> = { badkamer: 'Badkamerrenovatie', wc: 'WC-renovatie', binnen: 'Binnenrenovatie', stucwerk: 'Stucwerk', schilderwerk: 'Schilderwerk', vloeren: 'Vloeren leggen', plafond: 'Verlaagd plafond & spotjes' };
const emailStatus: Record<string, string> = { sent: 'Beide e-mails verstuurd', partly_sent: 'Niet alle e-mails zijn aangekomen', failed: 'E-mails konden niet worden verstuurd', not_configured: 'E-mail is niet ingesteld; alleen hier opgeslagen', pending: 'Nog niet verstuurd' };
const whatsappNumber = (phone: string) => phone.replace(/[^0-9+]/g, '').replace(/^\+/, '').replace(/^06/, '316').replace(/^0/, '31');

export function RequestsList() {
  const client = useAdminClient();
  const [rows, setRows] = useState<QuoteRequestRow[] | null>(null);
  const [filter, setFilter] = useState<'open' | 'all' | 'gearchiveerd'>('open');
  const [error, setError] = useState('');

  useEffect(() => {
    client.from('quote_requests').select('*').order('created_at', { ascending: false }).limit(500).then(({ data, error: loadError }) => {
      if (loadError) setError(friendlyError(loadError));
      else setRows(data as QuoteRequestRow[]);
    });
  }, [client]);

  const visible = (rows ?? []).filter((row) => (filter === 'all' ? true : filter === 'open' ? !['afgerond', 'gearchiveerd'].includes(row.status) : row.status === 'gearchiveerd'));
  return (
    <div className="space-y-6">
      <PageHeader title="Aanvragen" description="Offerteaanvragen die via de website zijn verstuurd. U ontvangt ze ook per e-mail." />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Welke aanvragen tonen">
        {([['open', 'Open'], ['all', 'Alle'], ['gearchiveerd', 'Archief']] as const).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className={`min-h-11 px-4 text-[15px] ${filter === value ? 'bg-denra-ink text-denra-ivory' : 'border border-denra-ink/20'}`}>{label}</button>
        ))}
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      {!rows && !error ? <LoadingBlock /> : visible.length === 0 ? <p className="text-denra-muted">Geen aanvragen in deze lijst.</p> : (
        <ul className="divide-y divide-denra-line border-y border-denra-line">
          {visible.map((row) => (
            <li key={row.id}>
              <GuardedLink to={`/admin/aanvragen/${row.id}`} className="flex min-h-[4.5rem] flex-wrap items-center justify-between gap-3 py-3 hover:bg-white/60">
                <span className="min-w-0">
                  <span className="block text-[17px] font-medium">{row.name}{row.city ? <span className="font-normal text-denra-muted"> · {row.city}</span> : null}</span>
                  <span className="block text-[14px] text-denra-muted">{formatDate(row.created_at)} · {serviceLabels[row.service] ?? row.service}{row.estimate_total !== null ? ` · indicatie ${formatEuro(row.estimate_total)}` : ''}</span>
                </span>
                <StatusBadge status={row.status} />
              </GuardedLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Local drafts only. The request message helps detect details already provided,
// but is never copied into the quotation or sent to a service for analysis.
function intakeText(row: QuoteRequestRow, language: QuoteRequestRow['language']) {
  const en = language === 'en';
  const message = row.message || '';
  const pair = /\d+(?:[.,]\d+)?\s*(?:cm|m|meter|metre)?\s*(?:x|×|bij|by)\s*\d/i.test(message);
  const length = pair || !!row.length_m || /\b(?:lengte|length)\s*[:=]?\s*\d|\d\s*(?:cm|m|meter)?\s*(?:lang|long)\b/i.test(message);
  const width = pair || !!row.width_m || /\b(?:breedte|width)\s*[:=]?\s*\d|\d\s*(?:cm|m|meter)?\s*(?:breed|wide)\b/i.test(message);
  const questions: string[] = [];
  if (!length || !width) {
    const size = !length && !width ? (en ? 'length and width' : 'lengte en breedte') : !width ? (en ? 'width' : 'breedte') : (en ? 'length' : 'lengte');
    questions.push(en ? 'The approximate ' + size + ' of the space' : 'De geschatte ' + size + ' van de ruimte');
  }
  if (!row.city?.trim() && !/\b(?:woonplaats|plaats|city|town|locatie|location)\s*:\s*\p{L}/iu.test(message)) {
    questions.push(en ? 'The town where the work is needed' : 'De plaats waar het werk uitgevoerd wordt');
  }
  if (!/\b(?:foto|photo|picture|image|bijlage|attachment)/i.test(message)) {
    questions.push(en ? 'A few photos of the space as it is now' : 'Een paar foto’s van de huidige situatie');
  }
  if (!/\b(?:jan(?:uari|uary)?|feb(?:ruari|ruary)?|maart|march|apr(?:il)?|mei|may|jun[ie]?|jul[iy]?|aug(?:ustus|ust)?|sep(?:tember)?|okt(?:ober)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|20\d{2}|zsm|asap|zo snel mogelijk|as soon as possible|volgende (?:week|maand)|next (?:week|month)|voorjaar|zomer|najaar|winter|spring|summer|autumn|flexibel|flexible)\b|\b\d{1,2}[/-]\d{1,2}\b/i.test(message)) {
    questions.push(en ? 'When you would like the work done' : 'Wanneer u het werk graag wilt laten uitvoeren');
  }
  if (!/\b(?:budget|begroting|richtbedrag|euro|eur)\b|€/i.test(message)) {
    questions.push(en ? 'Your budget range, if you have one (optional)' : 'Een richtbedrag, als u dat al weet (optioneel)');
  }
  const firstName = row.name.trim().split(/\s+/)[0];
  const greeting = (en ? 'Hello' : 'Hallo') + (firstName ? ' ' + firstName : '') + ',';
  const thanks = en ? 'Thank you for contacting Denra Badkamers.' : 'Bedankt voor uw aanvraag bij Denra Badkamers.';
  const reply = questions.length
    ? [en ? 'Could you send us the following?' : 'Zou u ons het volgende kunnen sturen?', ...questions.map((question) => '• ' + question)].join('\n')
    : en ? 'We’ll review the details and get back to you.' : 'We bekijken de gegevens en komen bij u terug.';
  return [greeting, thanks, reply, en ? 'Kind regards,\nDenra Badkamers' : 'Met vriendelijke groet,\nDenra Badkamers'].join('\n\n');
}

function quoteText(row: QuoteRequestRow) {
  if (row.service === 'Seniorenbadkamer') {
    // Stop before postcode, period and the free-text customer's message.
    const end = row.message.indexOf('\n\nPostcode: ');
    const details = end > 0 ? row.message.slice(0, end) : 'Controleer de berekening in het klantbericht.';
    return ['Conceptofferte – Denra Badkamers', details].join('\n');
  }
  const lines = ['Conceptofferte – Denra Badkamers', serviceLabels[row.service] ?? 'Renovatie'];
  if (row.room_type) lines.push('Ruimte: ' + (row.room_type === 'wc' ? 'WC' : 'Badkamer'));
  if (row.length_m) lines.push('Lengte: ' + formatNumber(row.length_m) + ' m');
  if (row.width_m) lines.push('Breedte: ' + formatNumber(row.width_m) + ' m');
  if (row.area_m2) lines.push('Oppervlakte: ' + formatNumber(row.area_m2) + ' m²');
  for (const option of row.selected_options ?? []) lines.push('• ' + option.label + ' (' + formatEuro(option.price) + ')');
  lines.push(row.estimate_total == null ? 'Prijs nog te bepalen.' : 'Totaalindicatie inclusief gekozen opties: ' + formatEuro(row.estimate_total));
  lines.push('Indicatief. Werkzaamheden, maten en prijzen moeten nog worden gecontroleerd.');
  return lines.join('\n');
}

function DraftActions({ text, phone }: { text: string; phone?: string }) {
  const [feedback, setFeedback] = useState({ value: '', message: '' });
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback({ value: text, message: 'Gekopieerd.' });
    } catch {
      setFeedback({ value: text, message: 'Selecteer en kopieer de tekst handmatig.' });
    }
  }
  return (
    <div className="mt-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <button type="button" className="btn-secondary min-h-12" disabled={!text.trim()} onClick={copy}>
          {phone !== undefined ? 'Bericht kopiëren' : 'Kopiëren voor Jortt'}
        </button>
        {phone && /^\d{8,15}$/.test(phone) && (
          <button type="button" className="btn-primary min-h-12" disabled={!text.trim()}
            onClick={() => window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(text), '_blank', 'noopener,noreferrer')}>
            Open in WhatsApp
          </button>
        )}
      </div>
      <p role="status" className="mt-2 text-[15px] text-denra-muted">{feedback.value === text ? feedback.message : ''}</p>
    </div>
  );
}

function RequestDrafts({ row }: { row: QuoteRequestRow }) {
  const [language, setLanguage] = useState<QuoteRequestRow['language']>(row.language === 'en' ? 'en' : 'nl');
  const [drafts, setDrafts] = useState(() => ({ nl: intakeText(row, 'nl'), en: intakeText(row, 'en') }));
  const [quote, setQuote] = useState(() => quoteText(row));
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="WhatsApp" className="min-w-0" description="Controleer de vragen aan de hand van het klantbericht. U verstuurt het bericht zelf in WhatsApp.">
        <div role="group" aria-label="Taal van het bericht" className="mb-4 flex flex-wrap gap-2">
          {(['nl', 'en'] as const).map((lang) => (
            <button type="button" key={lang} aria-pressed={language === lang} onClick={() => setLanguage(lang)}
              className={'min-h-11 px-4 text-[15px] ' + (language === lang ? 'bg-denra-ink text-denra-ivory' : 'border border-denra-ink/20')}>
              {lang === 'nl' ? 'Nederlands' : 'Engels'}
            </button>
          ))}
        </div>
        <TextField label="Conceptbericht" multiline rows={9} value={drafts[language]} onChange={(value) => setDrafts((current) => ({ ...current, [language]: value }))} />
        <DraftActions text={drafts[language]} phone={whatsappNumber(row.phone)} />
      </Panel>
      <Panel title="Conceptofferte voor Jortt" className="min-w-0" description="Controleer het bedrag, de btw en de werkzaamheden. Plak de tekst zelf in Jortt. Er wordt niets geboekt of verstuurd.">
        {row.client_total !== null && row.estimate_total !== null && row.client_total !== row.estimate_total && (
          <div className="mb-4"><Notice tone="warning">De klant zag een ander bedrag. Het concept gebruikt de serverberekening.</Notice></div>
        )}
        <TextField label="Offertetekst" multiline rows={9} value={quote} onChange={setQuote} help="Bewerkingen in beide concepten blijven alleen op deze pagina." />
        <DraftActions text={quote} />
      </Panel>
    </div>
  );
}

export function RequestDetail() {
  const { id } = useParams();
  const client = useAdminClient();
  const [row, setRow] = useState<QuoteRequestRow | null>(null);
  const [saved, setSaved] = useState({ status: '', notes: '' });
  const [form, setForm] = useState({ status: '', notes: '' });
  const [error, setError] = useState('');
  const { state, run } = useSaveState();

  const load = useCallback(async () => {
    const { data, error: loadError } = await client.from('quote_requests').select('*').eq('id', id).maybeSingle();
    if (loadError) return setError(friendlyError(loadError));
    if (!data) return setError('Deze aanvraag bestaat niet (meer).');
    const next = data as QuoteRequestRow;
    setRow(next);
    setSaved({ status: next.status, notes: next.admin_notes });
    setForm({ status: next.status, notes: next.admin_notes });
  }, [client, id]);
  useEffect(() => { void load(); }, [load]);

  const dirty = form.status !== saved.status || form.notes !== saved.notes;
  useUnsavedChanges(dirty);

  if (error) return <div className="space-y-6"><PageHeader title="Aanvraag" /><Notice tone="error">{error}</Notice></div>;
  if (!row) return <LoadingBlock />;

  const save = () => run(async () => {
    const { error: saveError } = await client.from('quote_requests').update({ status: form.status, admin_notes: form.notes }).eq('id', row.id);
    if (saveError) throw saveError;
    setSaved(form);
  });
  const mismatch = row.client_total !== null && row.estimate_total !== null && row.client_total !== row.estimate_total;

  return (
    <div className="space-y-8">
      <GuardedLink to="/admin/aanvragen" className="inline-flex min-h-11 items-center gap-2 text-[15px] underline underline-offset-4"><ArrowLeft size={16} aria-hidden="true" />Alle aanvragen</GuardedLink>
      <PageHeader title={row.name} description={`${formatDate(row.created_at)} · ${serviceLabels[row.service] ?? row.service}${row.language === 'en' ? ' · stuurde de aanvraag in het Engels' : ''}`} actions={<StatusBadge status={saved.status} />} />

      <div className="flex flex-col gap-3 sm:flex-row">
        <a href={`tel:${row.phone}`} className="btn-primary min-h-14 text-[16px]"><Phone size={18} aria-hidden="true" />Bellen: {row.phone}</a>
        <a href={`https://wa.me/${whatsappNumber(row.phone)}`} target="_blank" rel="noopener noreferrer" className="btn-secondary min-h-14 text-[16px]"><MessageCircle size={18} aria-hidden="true" />WhatsApp</a>
        <a href={`mailto:${row.email}?subject=${encodeURIComponent('Uw aanvraag bij Denra Badkamers')}`} className="btn-secondary min-h-14 text-[16px]"><Mail size={18} aria-hidden="true" />E-mail</a>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Bericht van de klant">
          <p className="whitespace-pre-line break-words text-[17px] leading-relaxed">{row.message}</p>
          <dl className="mt-5 space-y-1 border-t border-denra-line pt-4 text-[15px]">
            <div><dt className="inline text-denra-muted">E-mail: </dt><dd className="inline break-all">{row.email}</dd></div>
            <div><dt className="inline text-denra-muted">Telefoon: </dt><dd className="inline">{row.phone}</dd></div>
            {row.city && <div><dt className="inline text-denra-muted">Plaats: </dt><dd className="inline">{row.city}</dd></div>}
            <div><dt className="inline text-denra-muted">E-mailmeldingen: </dt><dd className="inline">{emailStatus[row.email_status] ?? row.email_status}</dd></div>
          </dl>
        </Panel>
        <Panel title="Prijsberekening van de klant">
          {row.service === 'Seniorenbadkamer' ? <p>De volledige berekening met de gekozen opties en eventuele posten op aanvraag staat in het klantbericht. De prijs is bij ontvangst op de server berekend.</p> : row.room_type ? (
            <>
              <dl className="space-y-1 text-[15px]">
                <div className="flex justify-between gap-4"><dt className="text-denra-muted">Ruimte</dt><dd>{row.room_type === 'wc' ? 'WC' : 'Badkamer'}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-denra-muted">Afmetingen</dt><dd>{formatNumber(Number(row.length_m))} × {formatNumber(Number(row.width_m))} m ({formatNumber(Number(row.area_m2))} m²)</dd></div>
              </dl>
              <ul className="mt-4 space-y-1 border-t border-denra-line pt-3 text-[15px]">
                {row.selected_options.length ? row.selected_options.map((option) => <li key={option.id} className="flex justify-between gap-4"><span>{option.label}</span><span>+ {formatEuro(option.price)}</span></li>) : <li className="text-denra-muted">Geen extra opties gekozen</li>}
              </ul>
              <p className="mt-4 flex items-baseline justify-between border-t border-denra-line pt-3"><span className="text-denra-muted">Indicatie (door de server berekend)</span><span className="font-serif text-3xl">{formatEuro(row.estimate_total ?? 0)}</span></p>
              {mismatch && <div className="mt-3"><Notice tone="warning">In de browser van de klant stond {formatEuro(row.client_total ?? 0)}. Mogelijk had de klant de pagina open tijdens een prijswijziging. Het bedrag hierboven is met de prijzen van dat moment berekend.</Notice></div>}
            </>
          ) : <p className="text-denra-muted">De klant heeft geen prijsberekening meegestuurd.</p>}
        </Panel>
      </div>

      <RequestDrafts key={row.id} row={row} />

      <Panel title="Afhandeling">
        <div className="space-y-5">
          <label className="block">
            <span className="mb-2 block text-[15px] font-medium">Status</span>
            <select value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))} className="block min-h-12 w-full border border-denra-ink/25 bg-white px-4 text-[17px] sm:max-w-sm">
              {statuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
            </select>
          </label>
          <TextField label="Eigen notities (alleen voor u zichtbaar)" multiline rows={5} value={form.notes} onChange={(notes) => setForm((current) => ({ ...current, notes }))} maxLength={5000} />
        </div>
      </Panel>
      <SaveBar state={state} dirty={dirty} onSave={save} onReset={() => setForm(saved)} />
    </div>
  );
}
