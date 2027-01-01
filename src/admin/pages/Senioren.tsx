import { useEffect, useRef, useState } from 'react';
import { Check, Eye, ImagePlus, Save } from 'lucide-react';
import { useAdminClient } from '../auth';
import { PageHeader, LoadingBlock, Panel, Notice, TextField, useUnsavedChanges } from '../ui';
import { type SeniorConfig, configSchema, defaultConfig } from '../../senioren/model';
import { seniorTopics } from '../../senioren/topics';
import { SeniorContent } from '../../senioren/PublicPage';
import { photoLibrary } from '../../content/photoLibrary';
import PhotoPicker from '../PhotoPicker';
import { Packages, Measurements, type EditorProps } from '../SeniorPackages';
import SeniorProducts from '../SeniorProducts';
import { NumberField } from '../SeniorPrice';

type Store = { draft: SeniorConfig | null; published: SeniorConfig | null; revision: number; seeded?: boolean };
type Action = 'save' | 'publish' | 'unpublish';
const tabs = ['Pakketten', 'Producten en prijzen', 'Afmetingen', 'Teksten en acties', 'Foto’s', 'Voorbeeld'];
const selectStyle = 'block min-h-12 w-full border border-denra-line bg-white px-3 text-base';
const control =
  'inline-flex min-h-12 items-center justify-center gap-2 border border-denra-line bg-white px-4 font-medium hover:bg-denra-limestone disabled:opacity-50';
function Texts({ config, update }: EditorProps) {
  const [index, pick] = useState(0);
  const topic = seniorTopics[index];
  const key = topic.slug || 'home';
  const { heading, body, question, answer } = topic;
  const current = config.pageCopy?.[key] ?? { heading, body, question, answer };
  const edit = (change: Partial<typeof current>) =>
    update({ pageCopy: { ...config.pageCopy, [key]: { ...current, ...change } } });
  return (
    <div className="space-y-5">
      <Panel title="Pakketten vergelijken">
        <div className="space-y-4">
          <TextField
            label="Kop boven de pakketten"
            value={config.intro}
            onChange={(intro) => update({ intro })}
            maxLength={140}
          />
          <TextField
            label="Inleiding"
            multiline
            value={config.description}
            onChange={(description) => update({ description })}
            maxLength={2000}
          />
          <TextField
            label="Uitvoeringsduur als er bij een pakket geen duur staat"
            value={config.duration}
            onChange={(duration) => update({ duration })}
            maxLength={120}
          />
        </div>
      </Panel>
      <Panel
        title="Actie"
        description="Het percentage geldt voor de hele berekende prijs inclusief opties. Vul 0 in om de actie uit te zetten."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <TextField
            label="Actienaam"
            value={config.promoLabel}
            onChange={(promoLabel) => update({ promoLabel })}
            maxLength={140}
          />
          <NumberField
            label="Korting"
            suffix="%"
            value={config.discountPercent}
            onChange={(discountPercent) => update({ discountPercent })}
          />
        </div>
      </Panel>
      <Panel title="Dienstpagina’s">
        <div className="space-y-5">
          <label className="block">
            Pagina
            <select className={selectStyle + ' mt-2'} value={index} onChange={(e) => pick(Number(e.target.value))}>
              {seniorTopics.map(({ name }, i) => (
                <option value={i} key={i}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <TextField
            label="Paginakop"
            value={current.heading}
            onChange={(heading) => edit({ heading })}
            maxLength={140}
          />
          <TextField
            label="Tekst"
            multiline
            rows={6}
            value={current.body}
            onChange={(body) => edit({ body })}
            maxLength={1600}
          />
          <TextField
            label="Veelgestelde vraag"
            value={current.question}
            onChange={(question) => edit({ question })}
            maxLength={140}
          />
          <TextField
            label="Antwoord"
            multiline
            value={current.answer}
            onChange={(answer) => edit({ answer })}
            maxLength={1200}
          />
        </div>
      </Panel>
    </div>
  );
}

function Photos({ config, update }: EditorProps) {
  const [slot, pick] = useState<[number, number] | null>(null);
  function setImage(row: number, column: number, value: string) {
    update({
      gallery: config.gallery.map((g, i) =>
        i === row ? { ...g, images: g.images.map((img, j) => (j === column ? value : img)) } : g,
      ),
    });
  }
  return (
    <div className="space-y-5">
      <Notice>
        Gebruik per badkamer vier aanzichten van hetzelfde ontwerp. De website vermeldt dat het ontwerpimpressies
        zijn. Een leeg vak blijft verborgen. De fotobibliotheek gebruikt openbare fotolinks, dus kies alleen beelden
        die gedeeld mogen worden.
      </Notice>
      {config.gallery.map((g, i) => (
        <Panel key={g.id}>
          <TextField
            label={'Ontwerp ' + (i + 1)}
            value={g.name}
            onChange={(name) => update({ gallery: config.gallery.map((d) => (d === g ? { ...g, name } : d)) })}
            maxLength={140}
          />
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            {g.images.map((src, j) => (
              <div key={j}>
                <button
                  type="button"
                  onClick={() => pick([i, j])}
                  aria-label={g.name + ' · foto ' + (j + 1) + ' kiezen'}
                  className="group flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 border border-dashed border-denra-ink/40 bg-denra-ivory hover:bg-denra-limestone"
                >
                  {src ? (
                    <img
                      src={photoLibrary[src]?.src ?? src}
                      alt={g.name + ', aanzicht ' + (j + 1)}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <>
                      <ImagePlus size={22} aria-hidden />
                      Foto {j + 1}
                    </>
                  )}
                </button>
                {src && (
                  <button className="min-h-11 underline" onClick={() => setImage(i, j, '')}>
                    Loskoppelen
                  </button>
                )}
              </div>
            ))}
          </div>
        </Panel>
      ))}
      <PhotoPicker
        open={!!slot}
        single
        exclude={[]}
        title="Kies een ontwerpimpressie"
        actionLabel="Deze foto kiezen"
        onClose={() => pick(null)}
        onPick={(photos) => {
          const p = photos[0];
          if (slot && p?.image)
            setImage(
              slot[0],
              slot[1],
              p.static_key && /^(badkamer|partoredjo)-[a-z0-9-]+$/.test(p.static_key) ? p.static_key : p.image.src,
            );
          pick(null);
        }}
      />
    </div>
  );
}

export default function Senioren() {
  const client = useAdminClient();
  const [store, setStore] = useState<Store | null>(null);
  const [config, setConfig] = useState<SeniorConfig>(defaultConfig);
  const [tab, setTab] = useState(0);
  const [slug, go] = useState('samenstellen');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, refresh] = useState(0);
  const preview = useRef<HTMLDivElement>(null);
  const saved = store?.draft ?? defaultConfig;
  const dirty = JSON.stringify(config, (_, v) => (Number.isNaN(v) ? 'invalid' : v)) !== JSON.stringify(saved);
  const same = !!store?.published && JSON.stringify(store.published) === JSON.stringify(config);
  const valid = configSchema.safeParse(config);
  const issue = valid.success ? null : valid.error.issues[0];
  const canPublish =
    !!store?.draft &&
    store.revision > 0 &&
    !dirty &&
    !same &&
    valid.success &&
    config.packages.every((p) => (p.price ?? 0) > 0);
  useUnsavedChanges(dirty);

  useEffect(() => {
    let live = true;
    async function read() {
      const { data } = await client.auth.getSession();
      if (!data.session) throw Error('Log opnieuw in om de pakketten te openen.');
      const res = await fetch('/api/senioren?admin=1', {
        cache: 'no-store',
        headers: { Authorization: 'Bearer ' + data.session.access_token },
      });
      const state = await res.json();
      if (!res.ok || !Number.isInteger(state.revision)) throw Error(state.error || 'Kon de pakketten niet openen.');
      const parsed = state.draft ? configSchema.parse(state.draft) : defaultConfig;
      if (live) {
        setStore(state);
        setConfig(parsed);
      }
    }
    setError('');
    read().catch((e) => {
      if (live) setError(e.message || 'Het laden is niet gelukt.');
    });
    return () => {
      live = false;
    };
  }, [client, attempt]);

  const update = (patch: Partial<SeniorConfig>) => {
    setConfig((c) => ({ ...c, ...patch }));
    setError('');
    setNotice('');
  };
  async function submit(action: Action) {
    if (!store || busy || (action === 'save' && !valid.success) || (action === 'publish' && !canPublish)) return;
    if (
      action === 'publish' &&
      !window.confirm(
        'Ik keur deze prijzen en teksten goed. De pakketten, opties en beelden uit het opgeslagen concept worden nu openbaar op denrabadkamers.nl. Publiceren?',
      )
    )
      return;
    if (
      action === 'unpublish' &&
      !window.confirm('De seniorenpagina’s en de calculator offline halen? Uw opgeslagen concept blijft bewaard.')
    )
      return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const { data } = await client.auth.getSession();
      if (!data.session) throw Error('Log opnieuw in.');
      const headers = { Authorization: 'Bearer ' + data.session.access_token, 'Content-Type': 'application/json' };
      const response = await fetch('/api/senioren?admin=1', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action,
          revision: store.revision,
          config: action === 'save' ? valid.data : undefined,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.revision)
        throw Error(
          result?.error || 'Controleer de verbinding en laad deze pagina opnieuw om de opslag te controleren.',
        );
      setStore(result);
      setConfig(result.draft ?? defaultConfig);
      if (action === 'save') setNotice('Concept opgeslagen. De publieksversie is ongewijzigd.');
      else {
        const message =
          action === 'publish'
            ? 'De seniorenbadkamers zijn gepubliceerd.'
            : 'De seniorenbadkamers zijn offline gehaald.';
        const build = await fetch('/api/publish', { method: 'POST', headers })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null);
        setNotice(
          message +
            (build?.success && !build.alreadyRunning
              ? ' De zoekpagina’s worden bijgewerkt.'
              : ' Klik over enkele minuten op ‘Website bijwerken’ om ook de zoekpagina’s te vernieuwen.'),
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Het opslaan is niet gelukt.');
    } finally {
      setBusy(false);
    }
  }
  if (!store)
    return error ? (
      <div className="space-y-5">
        <Notice tone="error">{error}</Notice>
        <button className={control} onClick={() => refresh(attempt + 1)}>
          Opnieuw proberen
        </button>
      </div>
    ) : (
      <LoadingBlock />
    );
  const props = { config, update };
  const slots = config.gallery.flatMap((g) => g.images).filter(Boolean).length;
  const navigate = (value: string) => {
    go(value);
    requestAnimationFrame(() => preview.current?.scrollIntoView({ block: 'start' }));
  };
  return (
    <div className="min-w-0 space-y-6">
      <PageHeader
        title="Seniorenbadkamers"
        description="Bepaal wat er in elk pakket zit, bekijk de prijs als klant en keur de publicatie apart goed."
      />
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-denra-line pb-5">
        <div>
          <p className="flex items-center gap-2 font-medium">
            <span className={'h-2 w-2 rounded-full ' + (store.published ? 'bg-emerald-700' : 'bg-amber-700')} />
            {store.published ? (same ? 'Deze versie staat online' : 'Oudere versie online') : 'Alleen in beheer'}
          </p>
          <p className="mt-1 text-[15px] text-denra-muted">
            {config.packages.length} pakketten · {config.items.length} keuzes · {slots} van 24 foto’s
          </p>
        </div>
        {store.published && (
          <a href="/seniorenbadkamers" target="_blank" rel="noreferrer" className="underline underline-offset-4">
            Bekijk de website ↗
          </a>
        )}
      </div>
      {store.seeded && (
        <Notice tone="warning">
          De bedragen zijn voorlopig. Controleer vooral de inbegrepen m², paneelmaten en meerprijzen vóór u het
          concept opslaat. Een leeg prijsveld betekent ‘op aanvraag’.
        </Notice>
      )}
      <nav aria-label="Onderdelen van seniorenbadkamers" className="flex flex-wrap gap-2">
        {tabs.map((name, i) => (
          <button
            type="button"
            key={name}
            onClick={() => setTab(i)}
            aria-pressed={tab === i}
            disabled={busy}
            className={
              'inline-flex min-h-12 items-center gap-2 border border-denra-line px-4 font-medium ' +
              (i === tab ? 'bg-denra-night text-white' : 'bg-white hover:bg-denra-limestone')
            }
          >
            {i === 5 && <Eye size={16} aria-hidden />}
            {name}
          </button>
        ))}
      </nav>
      <fieldset disabled={busy} className="min-w-0">
        <legend className="sr-only">{tabs[tab]}</legend>
        {tab === 0 && <Packages {...props} />}
        {tab === 1 && <SeniorProducts {...props} />}
        {tab === 2 && <Measurements {...props} />}
        {tab === 3 && <Texts {...props} />}
        {tab === 4 && <Photos {...props} />}
        {tab === 5 && valid.success && (
          <div ref={preview} className="space-y-4 scroll-mt-24">
            <label className="block font-medium">
              Voorbeeld zonder verzending
              <select className={selectStyle + ' mt-2'} value={slug} onChange={(e) => navigate(e.target.value)}>
                {seniorTopics.map((t) => (
                  <option value={t.slug} key={t.slug}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <SeniorContent slug={slug} preview config={valid.data} onNavigate={navigate} />
          </div>
        )}
      </fieldset>
      <div className="sticky bottom-0 z-10 space-y-3 border-t border-denra-line bg-denra-ivory py-4">
        {issue && (
          <Notice tone="warning">
            {issue.path[0] === 'packages'
              ? 'Pakket ' + (Number(issue.path[1]) + 1)
              : issue.path[0] === 'items'
                ? 'Product ' + (Number(issue.path[1]) + 1)
                : 'Controleer uw invoer'}{' '}
            · {issue.code === 'custom' ? issue.message : 'Controleer de naam, maten, aantallen en bedragen.'}
          </Notice>
        )}
        {error && <Notice tone="error">{error}</Notice>}
        {notice && (
          <div role="status">
            <Notice tone="success">{notice}</Notice>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button
            className="btn-primary min-h-12 disabled:opacity-40"
            disabled={busy || !valid.success || (!dirty && store.revision > 0)}
            onClick={() => submit('save')}
          >
            <Save size={17} aria-hidden />
            {busy ? 'Even geduld…' : 'Concept opslaan'}
          </button>
          <button className={control} disabled={busy || !canPublish} onClick={() => submit('publish')}>
            <Check size={18} aria-hidden />
            Goedkeuren en publiceren
          </button>
          {store.published && (
            <button
              className="min-h-11 underline disabled:opacity-40"
              disabled={busy || dirty}
              onClick={() => submit('unpublish')}
            >
              Offline halen
            </button>
          )}
          {dirty && (
            <button
              className="min-h-11 underline"
              disabled={busy}
              onClick={() => {
                if (window.confirm('Niet-opgeslagen wijzigingen wissen?')) {
                  setConfig(saved);
                  setNotice('');
                  setError('');
                }
              }}
            >
              Herstellen
            </button>
          )}
        </div>
        {!canPublish && !same && (
          <p className="text-sm text-denra-muted">
            Vul drie positieve pakketprijzen in en sla het concept op om te kunnen publiceren.
          </p>
        )}
      </div>
    </div>
  );
}
