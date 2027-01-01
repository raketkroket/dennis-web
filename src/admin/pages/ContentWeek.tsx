import BufferExport from '../BufferExport';
import { useState, useEffect, useRef } from 'react';
import { Check, ChevronLeft, ChevronRight, Copy, Download, FileUp, Film, LockKeyhole } from 'lucide-react';
import { photoLibrary } from '../../content/photoLibrary';
import { photoAlt } from '../../content/photoAlt';
import { currentMonday, plusDays, freshWeek, initialMonday, readWeek, type Week, type Post } from '../../lib/contentWeek';
import { useAdminClient } from '../auth';
import { GuardedLink, useUnsavedChanges, PageHeader, Notice, LoadingBlock, TextField, Panel } from '../ui';

const times = ['Instagram · Facebook', 'Instagram · Facebook', 'Instagram Reels · TikTok', 'Instagram · Facebook', 'Instagram · Facebook', 'Instagram · Facebook', 'Google Bedrijfsprofiel', 'Website · artikel'];
const photos = [['partoredjo-4', 'partoredjo-3'], ['badkamer-48'], [], ['badkamer-dennis-4'], ['natalie-diemen-2'], ['badkamer-dennis-1'], ['badkamer-77'], ['badkamer-77']];
const button = 'inline-flex min-h-11 items-center justify-center gap-2 border border-denra-line bg-white px-4 py-2 text-sm font-medium hover:bg-denra-limestone disabled:opacity-50';
const primary = 'inline-flex min-h-11 items-center justify-center gap-2 bg-denra-ink px-5 py-3 text-white text-sm font-medium disabled:opacity-50';
const nlDay = (iso: string, short = false) => new Date(iso + 'T12:00:00Z').toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', ...short ? { weekday: 'short' } : { year: 'numeric' }, timeZone:'Europe/Amsterdam' });
const message = (e: unknown) => e instanceof Error ? e.message : 'Er ging iets mis.';
function saveFile(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export default function ContentWeek() {
  const client = useAdminClient();
  const file = useRef<HTMLInputElement>(null);
  const [monday, setMonday] = useState(() => currentMonday());
  const [selected, setSelected] = useState(0);
  const [server, setServer] = useState<Week | null>(null);
  const [draft, setDraft] = useState<Week | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'saving' | 'error'>('loading');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [paste, setPaste] = useState('');
  const dirty = draft !== server;
  const busy = status === 'saving' || status === 'loading';
  useUnsavedChanges(dirty);

  async function request(date: string, save?: Week): Promise<Week | null> {
    const { data } = await client.auth.getSession();
    if (!data.session) throw Error('Log opnieuw in om het weekplan te openen.');
    const result = await fetch('/api/content-week?monday=' + date, {
      method: save ? 'POST' : 'GET', cache: 'no-store',
      headers: { Authorization: 'Bearer ' + data.session.access_token, ...(save ? { 'Content-Type': 'application/json' } : {}) },
      body: save ? JSON.stringify(save) : undefined,
    });
    const dataOut = await result.json().catch(() => null);
    if (!result.ok || !dataOut || !('week' in dataOut)) throw Error(dataOut?.error || 'Geen verbinding met de weekplanning.');
    if (dataOut.week === null && !save) return null;
    const week = readWeek(dataOut.week);
    if (week.monday !== date) throw Error('Verkeerde week ontvangen.');
    return week;
  }

  useEffect(() => {
    let active = true;
    setStatus('loading'); setError(''); setNotice('');
    setDraft(null); setServer(null); setSelected(0); setPaste('');
    request(monday).then((week) => {
      if (!active) return;
      setDraft(week); setServer(week); setStatus('ready');
    }).catch((e) => {
      if (active) { setError(message(e)); setStatus('error'); }
    });
    return () => { active = false; };
    // A refreshed auth token must never discard unsaved changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monday, reload, client]);

  function open(date: string) {
    if (busy || (dirty && !window.confirm('Uw wijzigingen zijn nog niet opgeslagen. Wilt u ze weggooien?'))) return;
    if (date === monday) setReload((n) => n + 1);
    else setMonday(date);
  }
  function importText(text: string) {
    try {
      if (text.length > 65536) throw Error('Bestand te groot.');
      const incoming = freshWeek(JSON.parse(text.replace(/^\uFEFF/, '')));
      if (incoming.monday !== monday) throw Error('Dit bestand begint op ' + nlDay(incoming.monday) + '. Open eerst die week met de pijltjes.');
      if (draft && !window.confirm('De geïmporteerde teksten komen in de plaats van de huidige week. Alle goedkeuringen vervallen. Doorgaan?')) return;
      setDraft({ ...incoming, revision: server?.revision ?? 0 });
      setSelected(0); setError(''); setPaste('');
      setNotice('Ingelezen als concept. Kies ‘Week opslaan’ om de teksten te delen met DENRA-beheerders.');
    } catch (e) { setError(e instanceof SyntaxError ? 'Dit is geen geldig JSON-weekbestand.' : message(e)); }
  }
  function edit(changes: Partial<Post>, article?: string) {
    if (!draft) return;
    setError(''); setNotice('');
    setDraft({ ...draft, blog: article ?? draft.blog,
      posts: draft.posts.map((p, index) => selected === index ? { ...p, ...changes } : p),
      approved: draft.approved.map((ok, index) => selected === index ? false : ok) });
  }
  async function save(approval = false) {
    if (!draft || busy) return;
    setError(''); setNotice('');
    try {
      const next = readWeek(draft);
      if (approval) next.approved[selected] = !next.approved[selected];
      setStatus('saving');
      const saved = await request(monday, next);
      if (!saved) throw Error('Opslaan mislukt.');
      setServer(saved); setDraft(saved);
      setNotice(!approval ? 'Week opgeslagen.' : saved.approved[selected] ? 'Goedgekeurd voor gebruik. Er is niets gepubliceerd.' : 'Teruggezet naar concept.');
    } catch (e) { setError(message(e)); }
    finally { setStatus('ready'); }
  }

  const post = draft?.posts[selected];
  const count = draft?.approved.filter(Boolean).length ?? 0;
  const isArticle = selected === 7;
  const keys = monday === initialMonday ? photos[selected] : [];
  function approvedExport() {
    if (!draft || dirty || !count) return;
    const posts = draft.posts.flatMap((p, i) => draft.approved[i] ? [{
      date: plusDays(monday, i), channels: times[i], ...p,
      suggestedImages: monday === initialMonday ? photos[i].map((k) => new URL(photoLibrary[k].src, 'https://denrabadkamers.nl').href) : [],
    }] : []);
    saveFile('DENRA-goedgekeurd-' + monday + '.json', { posts, ...(draft.approved[7] ? {blog: draft.blog} : {}) });
  }
  return <div className="space-y-6">
    <PageHeader title="Contentweek" description="Bekijk de teksten, controleer de beelden en keur elk onderdeel apart goed. Goedkeuren publiceert niets." />
    <div className="flex flex-wrap items-center justify-between gap-3 border-y border-denra-line py-3">
      <div className="flex flex-wrap items-center gap-2">
        <button className={button} disabled={busy} aria-label="Vorige week" onClick={() => open(plusDays(monday,-7))}><ChevronLeft size={17} /></button>
        <span className="text-sm font-medium">{nlDay(monday, true)} – {nlDay(plusDays(monday, 6))}</span>
        <button className={button} disabled={busy} aria-label="Volgende week" onClick={() => open(plusDays(monday,7))}><ChevronRight size={17} /></button>
      </div>
      <button className="min-h-11 text-sm underline underline-offset-4" disabled={busy} onClick={() => open(monday)}>Week opnieuw laden</button>
    </div>
    {status === 'loading' && <LoadingBlock label="Weekplan ophalen…" />}
    {status === 'ready' && <details className="border border-denra-line bg-white px-4 py-3" open={!draft || undefined}>
      <summary className="cursor-pointer py-1 font-medium">Week uit ChatGPT laden</summary>
      <p className="mt-2 text-sm leading-6 text-denra-muted">Controleer de zeven berichten en het artikel in ChatGPT. Open de juiste week en laad het JSON-bestand. De teksten worden pas gedeeld als u de week opslaat. Gebruik geen privégegevens.</p>
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={async (e) => {
        const input = e.target.files?.[0]; e.target.value = '';
        if (!input) return;
        if (input.size > 65536) { setError('Bestand te groot.'); return; }
        try { importText(await input.text()); } catch { setError('Bestand kon niet worden geopend.'); }
      }} />
      <button className={button + ' mt-3'} onClick={() => file.current?.click()}><FileUp size={16}/>Bestand kiezen</button>
      <details className="mt-3"><summary className="cursor-pointer text-sm underline underline-offset-4">Of plak de weekcode</summary>
        <textarea className="my-3 block w-full border p-3" rows={4} maxLength={65536} value={paste} aria-label="Weekcode uit ChatGPT" onChange={e => setPaste(e.target.value)}/>
        <button className={button} disabled={!paste.trim()} onClick={() => importText(paste)}>Code inlezen</button>
      </details>
    </details>}
    {error && <Notice tone="error">{error}</Notice>}
    {notice && <div role="status"><Notice tone="success">{notice}</Notice></div>}
    {!draft && status === 'ready' && <p>Er staan nog geen teksten voor deze week klaar.</p>}
    {draft && <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-sm font-medium">{count} van 8 goedgekeurd</p>
        <div className="mt-2 flex gap-1" aria-hidden>{draft.approved.map((yes,i) => <span key={i} className={'h-1 w-5 '+(yes?'bg-emerald-700':'bg-denra-line')} />)}</div></div>
        <span className="flex items-center gap-2 text-sm text-denra-muted"><LockKeyhole size={15}/>{dirty ? 'Wijzigingen nog niet opgeslagen' : 'Alleen in beheer'}</span>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(230px,0.8fr)_2fr]">
        <nav className="grid min-w-0 grid-cols-2 gap-1 sm:grid-cols-4 xl:grid-cols-1" aria-label="Dagen en artikel">
          {times.map((label, index) => <button key={index} aria-pressed={selected === index} disabled={busy} onClick={() => {setSelected(index); setNotice('');}} className={'min-w-0 border border-denra-line p-3 text-left '+(selected===index?'bg-denra-ink text-white':'bg-white hover:bg-denra-limestone')}>
            <span className="flex items-center justify-between gap-1 text-xs font-medium uppercase tracking-wide">{index===7?'Artikel':nlDay(plusDays(monday,index), true)}{draft.approved[index] && <Check size={16} aria-label="Goedgekeurd" />}</span>
            <span className="mt-1 block truncate text-sm">{draft.posts[index]?.title ?? label}</span>
          </button>)}
        </nav>
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{times[selected]}</h2>
            <span className={'px-3 py-1 text-sm '+ (draft.approved[selected] ? 'bg-green-100 text-green-900':'bg-denra-limestone')}>{draft.approved[selected] ? 'Goedgekeurd':'Concept'}</span>
          </div>
          {keys.length > 0 && <div className={'grid gap-3 ' + (keys.length > 1 ? 'grid-cols-2':'grid-cols-1')}>{keys.map((key,i) => <a key={key} href={photoLibrary[key].src} rel="noreferrer" target="_blank" className="group min-w-0 bg-denra-limestone">
            <img className="h-52 w-full object-contain sm:h-72" src={photoLibrary[key].src} alt={photoAlt[key].nl} />
            <span className="block bg-white px-3 py-2 text-sm underline underline-offset-4">{keys.length===2 ? i===0 ? '1 · Tijdens' : '2 · Na' : 'Beeldsuggestie openen'} ↗</span>
          </a>)}</div>}
          {selected === 2 && <p className="flex items-center gap-3 bg-denra-limestone p-4 text-sm"><Film className="shrink-0" size={20}/>{monday === initialMonday ? 'DENRA-Reel.mp4 · 12 seconden · 9∶16. Voeg de video uit ChatGPT apart toe bij het inplannen.' : 'Voeg de eigen video apart toe bij het inplannen.'}</p>}
          <fieldset disabled={busy} className="min-w-0 space-y-4">
            {isArticle ? <TextField label="SEO-artikel" value={draft.blog} multiline rows={19} maxLength={4200} onChange={(v)=>edit({}, v)} /> :
              post && <>
                <TextField label="Titel in het weekplan" maxLength={62} value={post.title} onChange={(title)=>edit({title})}/>
                <TextField label="Bericht" multiline rows={8} maxLength={850} value={post.caption} onChange={(caption)=>edit({caption})}/>
                <TextField label="Beeldadvies voor ons team" multiline rows={4} maxLength={300} value={post.visual} onChange={(visual)=>edit({visual})}/>
              </>}
          </fieldset>
          <div className="flex flex-wrap gap-2">
            {dirty ? <>
              <button className={primary} disabled={busy} onClick={() => save()}>Week opslaan</button>
              <button className={button} disabled={busy} onClick={() => {if (window.confirm('Alle wijzigingen sinds de laatste keer opslaan weggooien?')) {setDraft(server); setError(''); setNotice('');}}}>Wijzigingen wissen</button>
            </> : <button className={primary} disabled={busy} onClick={() => save(true)}><Check size={16}/>{draft.approved[selected] ? 'Terug naar concept' : isArticle ? 'Artikel goedkeuren' : 'Bericht goedkeuren'}</button>}
            <button className={button} disabled={busy} onClick={async () => {
              try {
                const text = isArticle ? draft.blog : post?.caption;
                if (!text) throw Error('Geen bericht geselecteerd.');
                await navigator.clipboard.writeText(text);
                setNotice('Tekst gekopieerd.');
              }
              catch {setError('Selecteer en kopieer de tekst handmatig.');}
            }}><Copy size={16}/>Kopiëren</button>
          </div>
          <p className="text-sm text-denra-muted">Controleer locatie, beeld en toestemming voor gebruik. Als u iets wijzigt, vervalt de goedkeuring van dat onderdeel.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3 border-t border-denra-line pt-5">
        <button className={button} onClick={() => saveFile('DENRA-' + monday + '.json', {monday, posts: draft.posts, blog: draft.blog})}><Download size={16}/>Hele week bewaren</button>
        <button className={button} disabled={!count || dirty || busy} onClick={approvedExport}><Download size={16}/>Alleen goedgekeurd ({count})</button>
      </div>
    </>}
    {draft && !dirty && status === "ready" && <BufferExport week={draft} key={monday + "-" + draft.revision}/>}
    <Panel title="Verder met de aanvragen">
      <p className="text-sm leading-6">Open een <GuardedLink to="/admin/aanvragen" className="underline underline-offset-4">offerteaanvraag</GuardedLink> voor een WhatsApp-antwoord en een conceptofferte voor Jortt. Controleer de inhoud voordat u deze gebruikt.</p>
    </Panel>
  </div>;
}
