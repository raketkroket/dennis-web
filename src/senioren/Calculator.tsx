import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, Minus, Plus, Printer, X } from 'lucide-react';
import { photoLibrary } from '../content/photoLibrary';
import {
  calculate,
  changeItem,
  initialSelection,
  type SeniorConfig,
  type SeniorGroup,
  type SeniorItem,
  type Selection,
} from './model';
import './calculator.css';

type Props = { config: SeniorConfig; preview?: boolean; revision?: number };
type Quote = ReturnType<typeof calculate>;
const formatEuro = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0 });
const formatNumber = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 2 });
const euro = (n: number | null) => (n === null ? 'Op aanvraag' : formatEuro.format(n));
const num = (n: number) => formatNumber.format(n);
const steps = ['Pakket', 'Ruimte', 'Douche', 'Extra’s', 'Offerte'];
const titles = [
  'Kies uw pakket',
  'Hoe ziet uw badkamer er nu uit?',
  'Stel uw douche samen',
  'Wat wilt u nog aanpassen?',
  'Vraag uw offerte aan',
];
const order = [
  [],
  ['current', 'demolition'],
  ['tray', 'trayColor', 'screen', 'finish', 'panel'],
  ['safety', 'floor', 'floorExtras', 'plumbing', 'sanitary', 'mirror', 'toilet', 'shower', 'ceiling'],
];
const area = (n: number) => num(n) + ' m²';
const panelStyles: Record<string, string> = {
  'panel-white': 'linear-gradient(116deg,#f3f3ee 33%,#c4bfbb 34%,#fdfdfa 38%,#e0dfda 60%,#fcfbf7 67%)',
  'panel-black': 'linear-gradient(72deg,#232327 35%,#807e7b 36%,#2d2c2d 40%,#17191a 64%,#494746 68%)',
  'panel-travertine': 'repeating-linear-gradient(176deg,#d9c6a9,#e7d6bf 8px,#c7b499 9px,#e6d4ba 15px)',
  'panel-concrete': '#aca9a3',
  'panel-stone': 'linear-gradient(52deg,#b2a69b,#dfd8cc,#a59f94)',
  'panel-wood': 'repeating-linear-gradient(88deg,#be976a,#b2875b 3px,#cca67e 8px,#bf976a 15px)',
  'panel-beige': '#dfd1bd',
  'panel-taupe': '#97867a',
  'panel-anthracite': '#454749',
  'panel-luxury': 'linear-gradient(130deg,#d4cdc0 33%,#ac8960 34%,#e4dbcc 36%,#c0aa8e 70%,#e1d6c6 73%)',
};

function Sample({ item }: { item: SeniorItem }) {
  if (item.image) {
    const photo = photoLibrary[item.image];
    return (
      <img
        alt=""
        className="sc-sample"
        loading="lazy"
        decoding="async"
        src={photo?.src ?? item.image}
        srcSet={photo?.srcSet}
        sizes="260px"
      />
    );
  }
  return panelStyles[item.id] ? <span className="sc-sample" style={{ background: panelStyles[item.id] }} /> : null;
}

function unitPrice(item: SeniorItem) {
  if (item.group === 'current') return '';
  if (item.price === null) return 'Prijs op aanvraag';
  if (!item.price) return 'Geen meerprijs';
  return '+ ' + euro(item.price) + { fixed: '', piece: ' per stuk', wall: ' per m²', floor: ' per m²' }[item.unit];
}

function Options({
  group,
  config,
  selection,
  quote,
  update,
  children,
}: {
  group: SeniorGroup;
  config: SeniorConfig;
  selection: Selection;
  quote: Quote;
  update: (next: Selection) => void;
  children?: ReactNode;
}) {
  const name = useId();
  const items = config.items.filter((i) => i.group === group.id);
  if (!items.length) return null;
  const multi = group.mode === 'multi';
  const selected = items.filter((i) => selection.quantities[i.id]);
  const choose = (item: SeniorItem, quantity: number) => changeItem(config, selection, item.id, quantity);
  const none = selected.length === 0;
  const pkg = config.packages.find((p) => p.id === selection.packageId)!;
  const removable = group.mode === 'single' && !items.some((i) => pkg.includes[i.id]);
  return (
    <details className="sc-group" open={['current', 'tray', 'safety'].includes(group.id)}>
      <summary>
        <span>
          {group.name}
          <small>
            {selected
              .map((i) => i.name + (selection.quantities[i.id] > 1 ? ' × ' + selection.quantities[i.id] : ''))
              .join(' · ') || 'Geen extra’s gekozen'}
          </small>
        </span>
        <ChevronDown aria-hidden="true" size={24} />
      </summary>
      {group.id === 'panel' && (
        <p>De kleurstalen geven een indruk van het materiaal. De uiteindelijke tint en tekening kunnen afwijken.</p>
      )}
      <fieldset className="sc-grid">
        <legend className="sr-only">{group.name}</legend>
        {removable && (
          <label className="sc-choice">
            <input
              type="radio"
              name={name}
              checked={none}
              onChange={() => {
                if (!none) update(choose(selected[0], 0));
              }}
            />
            Geen extra
          </label>
        )}
        {items.map((item) => {
          const qty = selection.quantities[item.id] || 0;
          const line = quote.lines.find((l) => l.id === item.id);
          const fixed = !!qty && multi && !!choose(item, 0).quantities[item.id];
          const description = !line
            ? pkg.includes[item.id]
              ? 'Standaard in pakket'
              : unitPrice(item)
            : item.group === 'current'
              ? ''
              : line.amount === 0
                ? 'Inbegrepen'
                : line.amount === null
                  ? 'Prijs op aanvraag'
                  : '+ ' + euro(line.amount);
          return (
            <div key={item.id} className="sc-option">
              <label className="sc-choice">
                <Sample item={item} />
                <input
                  name={name}
                  type={multi ? 'checkbox' : 'radio'}
                  checked={!!qty}
                  disabled={fixed}
                  onChange={() => update(choose(item, qty && multi ? 0 : 1))}
                />
                <span>
                  {item.name}
                  {description && <small>{description}</small>}
                </span>
              </label>
              {item.unit === 'piece' && qty > 0 && (
                <div className="sc-count">
                  <button
                    type="button"
                    aria-label={item.name + ' minder'}
                    disabled={qty <= 1 || choose(item, qty - 1).quantities[item.id] === qty}
                    onClick={() => update(choose(item, qty - 1))}
                  >
                    <Minus aria-hidden="true" size={19} />
                  </button>
                  <span>{qty} st.</span>
                  <button
                    type="button"
                    aria-label={item.name + ' meer'}
                    disabled={qty >= 20}
                    onClick={() => update(choose(item, qty + 1))}
                  >
                    <Plus aria-hidden="true" size={19} />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </fieldset>
      {children}
    </details>
  );
}

function Summary({ config, selection: s, quote: q }: { config: SeniorConfig; selection: Selection; quote: Quote }) {
  const selected = config.packages.find((p) => p.id === s.packageId)!;
  return (
    <>
      <h3>Uw overzicht</h3>
      <p>
        {num(s.width)} × {num(s.length)} m · {area(q.floorArea)}
        <br />
        Plafondhoogte {num(s.height)} m<br />
        {s.walls === 'room' ? 'Alle wanden' : 'Douchehoek'} · {area(q.wallArea)}
        <br />
        Circa {q.panelCount} {q.panelCount === 1 ? 'wandpaneel' : 'wandpanelen'}
        {s.quantities['tray-custom'] && (
          <>
            <br />
            Douchebak op maat · {num(s.trayWidth)} × {num(s.trayLength)} m
          </>
        )}
      </p>
      {(selected.duration || config.duration) && <p>Verwachte duur · {selected.duration || config.duration}</p>}
      <dl>
        {q.lines.map((line) => {
          const item = config.items.find((i) => i.id === line.id);
          const current = item?.group === 'current';
          const byArea = line.unit === 'wall' || line.unit === 'floor';
          const unit = byArea ? area : (n: number) => num(n) + ' st.';
          return (
            <div key={line.id}>
              <dt>
                {line.name}
                {item && ['trayColor', 'finish'].includes(item.group) && (
                  <small>{config.groups.find((g) => g.id === item.group)?.name}</small>
                )}
                {(byArea || line.unit === 'piece') && (
                  <small>
                    {unit(line.quantity)}
                    {line.included > 0 && line.included < line.quantity
                      ? ', waarvan ' + unit(line.included) + ' inbegrepen'
                      : ''}
                  </small>
                )}
              </dt>
              <dd>{current ? 'Huidige situatie' : line.amount === 0 ? 'Inbegrepen' : euro(line.amount)}</dd>
            </div>
          );
        })}
        {config.discountPercent > 0 && (
          <>
            <div>
              <dt>Subtotaal</dt>
              <dd>{euro(q.subtotal)}</dd>
            </div>
            <div>
              <dt>
                {config.promoLabel || 'Korting'} ({num(config.discountPercent)}%)
              </dt>
              <dd>{q.discount === null ? 'Op aanvraag' : '− ' + euro(q.discount)}</dd>
            </div>
          </>
        )}
      </dl>
      {!q.trayFits && (
        <p className="sc-error">
          De gekozen douchebak past niet in de opgegeven ruimte. Pas de maten aan of vraag DENRA om advies.
        </p>
      )}
      <p>
        <strong>{q.total === null ? 'Totaal op aanvraag' : 'Vanaf ' + euro(q.total)}</strong> inclusief btw en
        montage.
      </p>
      <p>
        Alleen de gekozen onderdelen zijn meegerekend. Extra werkzaamheden bespreken we vooraf. Na het inmeten
        ontvangt u een offerte.
      </p>
    </>
  );
}

// Resizing also strips location data from the original photos. Keep each data
// URL within a third of the limit enforced by /api/senioren.
async function shrink(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 20_000_000) throw Error();
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx || !image.naturalWidth || !image.naturalHeight) throw Error();
    for (const bound of [1600, 1200, 850]) {
      const scale = Math.min(1, bound / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/jpeg', 0.82);
      if (data.startsWith('data:image/jpeg;base64,') && data.length <= 900_000) return data;
    }
    throw Error();
  } finally {
    URL.revokeObjectURL(url);
  }
}

function RequestForm({
  preview,
  revision,
  selection,
  busy,
  onBusy,
  onDone,
}: {
  preview?: boolean;
  revision?: number;
  selection: Selection;
  busy: boolean;
  onBusy: (busy: boolean) => void;
  onDone: (message: string) => void;
}) {
  const [images, setImages] = useState<string[]>([]);
  const [processing, setProcessing] = useState(false);
  const [imageError, setImageError] = useState('');
  const [error, setError] = useState('');
  const sending = useRef(false);

  async function addFiles(files: File[]) {
    setImageError('');
    if (files.length + images.length > 3) return setImageError('Kies maximaal drie foto’s in totaal.');
    setProcessing(true);
    try {
      const next = [...images];
      for (const file of files) next.push(await shrink(file));
      setImages(next);
    } catch {
      setImageError('Deze foto’s konden niet worden toegevoegd. Kies jpg, png of webp tot 20 MB per foto.');
    } finally {
      setProcessing(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (preview || !revision || busy || processing || sending.current || event.currentTarget.closest('[hidden]'))
      return;
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    if (String(data.name).trim().length < 2) return setError('Vul uw naam in.');
    if (!/^\+?\d{10,15}$/.test(String(data.phone).replace(/[ ()-]/g, '')))
      return setError('Vul een telefoonnummer in met 10 tot 15 cijfers.');
    if (!String(data.period).trim()) return setError('Vul de gewenste periode in of schrijf “in overleg”.');
    sending.current = true;
    setError('');
    onBusy(true);
    try {
      const res = await fetch('/api/senioren', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, selection, revision, photos: images }),
      });
      const result = await res.json();
      if (!res.ok || !result?.success) {
        setError(
          res.status === 409
            ? 'De opties zijn gewijzigd. Vernieuw de pagina en controleer uw keuzes opnieuw.'
            : result?.error || 'De aanvraag is niet verstuurd. Probeer het opnieuw of neem contact op met DENRA.',
        );
        return;
      }
      onDone(
        (result.confirmationSent
          ? 'We hebben een bevestiging naar uw e-mailadres gestuurd.'
          : 'De bevestigingsmail kon niet worden verzonden. Uw aanvraag is wel ontvangen.') +
          (images.length && !result.photosSent
            ? ' We konden de foto’s niet meesturen. Neem hiervoor apart contact op met DENRA.'
            : ''),
      );
    } catch {
      setError(
        'We kunnen de verzending niet bevestigen. Controleer uw e-mail of neem contact op met DENRA voordat u opnieuw probeert.',
      );
    } finally {
      sending.current = false;
      onBusy(false);
    }
  }

  return (
    <form onSubmit={submit} aria-busy={busy} method="post">
      <fieldset disabled={busy}>
        <legend className="sr-only">Gegevens voor uw offerte</legend>
        <p>Controleer uw overzicht. Vul alle velden in, behalve waar “optioneel” staat.</p>
        <div className="sc-grid">
          <label>
            Naam
            <input name="name" autoComplete="name" minLength={2} maxLength={120} required />
          </label>
          <label>
            Telefoonnummer
            <input
              type="tel"
              name="phone"
              autoComplete="tel"
              maxLength={35}
              pattern="[0-9+ \(\)\-]{10,35}"
              required
            />
          </label>
          <label>
            E-mailadres
            <input type="email" name="email" autoComplete="email" maxLength={254} required />
          </label>
          <label>
            Postcode
            <input
              name="postcode"
              autoComplete="postal-code"
              placeholder="1234 AB"
              pattern="[1-9][0-9]{3} ?[A-Za-z]{2}"
              title="Vul vier cijfers en twee letters in"
              required
            />
          </label>
        </div>
        <label>
          Wanneer wilt u beginnen?
          <input name="period" placeholder="Bijvoorbeeld in mei of in overleg" maxLength={100} required />
        </label>
        <label>
          Opmerkingen (optioneel)
          <textarea name="remarks" rows={3} maxLength={2000} />
        </label>
        <input
          name="website"
          type="text"
          className="sr-only"
          autoComplete="off"
          tabIndex={-1}
          aria-hidden="true"
          defaultValue=""
        />
        <label>
          Foto’s van uw badkamer (optioneel)
          <small>
            Maximaal drie foto’s van elk 20 MB in jpg, png of webp. Zorg dat er geen personen of documenten in beeld
            zijn.
          </small>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={processing || images.length >= 3}
            onChange={(event) => {
              const files = Array.from(event.target.files || []);
              event.target.value = '';
              void addFiles(files);
            }}
          />
        </label>
        {processing && <p role="status">Uw foto’s worden verkleind…</p>}
        {imageError && (
          <p className="sc-error" role="alert">
            {imageError}
          </p>
        )}
        <div className="sc-images">
          {images.map((src, i) => (
            <button
              type="button"
              disabled={processing}
              key={i}
              onClick={() => {
                setImages(images.filter((_, n) => n !== i));
                setImageError('');
              }}
              aria-label={'Foto ' + (i + 1) + ' verwijderen'}
            >
              <img alt="" src={src} />
              <X size={20} aria-hidden="true" />
            </button>
          ))}
        </div>
        <p>
          DENRA ontvangt uw keuzes, contactgegevens en eventuele foto’s voor uw offerte. U ontvangt een kopie van uw
          keuzes per e-mail.
        </p>
        {preview && (
          <p>
            <strong>Voorbeeld voor beheer.</strong> Verzenden is hier uitgeschakeld.
          </p>
        )}
        {error && (
          <p className="sc-error" role="alert">
            {error}
          </p>
        )}
        <button className="sc-primary" type="submit" disabled={processing || preview || !revision || busy}>
          {busy ? 'Bezig met versturen…' : 'Vrijblijvende offerte aanvragen'}
          <ArrowRight size={20} aria-hidden="true" />
        </button>
      </fieldset>
    </form>
  );
}

type Dimension = 'width' | 'length' | 'height' | 'trayWidth' | 'trayLength';
function Meter({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  const hint = useId();
  const [text, setText] = useState(num(value));
  const valid =
    /^\d{1,2}([.,]\d{1,2})?$/.test(text) &&
    Number(text.replace(',', '.')) >= min &&
    Number(text.replace(',', '.')) <= max;
  return (
    <label>
      {label} (m)
      <input
        required
        inputMode="decimal"
        value={text}
        aria-invalid={!valid}
        aria-describedby={valid ? undefined : hint}
        onChange={(event) => {
          const input = event.target.value;
          setText(input);
          const n = Number(input.replace(',', '.'));
          if (/^\d{1,2}([.,]\d{1,2})?$/.test(input) && n >= min && n <= max) onChange(n);
        }}
      />
      {!valid && (
        <small className="sc-error" id={hint}>
          Vul {num(min)} tot {num(max)} meter in met maximaal twee decimalen.
        </small>
      )}
    </label>
  );
}

export default function Calculator(props: Props) {
  return <Builder key={props.preview ? JSON.stringify(props.config) : props.revision} {...props} />;
}

function Builder({ config, preview, revision }: Props) {
  const id = useId();
  const [step, setStep] = useState(0);
  const [s, set] = useState(() => initialSelection(config));
  const [custom, setCustom] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const top = useRef<HTMLDivElement>(null);
  const overview = useRef<HTMLElement>(null);
  const q = calculate(config, s);
  const selected = config.packages.find((p) => p.id === s.packageId)!;
  const price = q.total === null ? 'Op aanvraag' : 'Vanaf ' + euro(q.total);
  const meter = (field: Dimension, label: string, min = 0.5, max = 20) => (
    <Meter label={label} value={s[field]} min={min} max={max} onChange={(n) => set({ ...s, [field]: n })} />
  );
  function go(next: number) {
    const invalid = top.current?.querySelector<HTMLInputElement>('input[aria-invalid="true"]');
    if (invalid) {
      const parent = invalid.closest('details');
      if (parent) parent.open = true;
      return invalid.focus();
    }
    setStep(next);
    requestAnimationFrame(() => {
      top.current?.querySelector('h2')?.focus({ preventScroll: true });
      top.current?.scrollIntoView({ block: 'start' });
    });
  }
  function changePackage(packageId: string) {
    const base = initialSelection(config, packageId);
    const current = config.items.find((item) => item.group === 'current' && s.quantities[item.id])!;
    const next = changeItem(config, base, current.id, 1);
    set({ ...next, width: s.width, length: s.length, height: s.height });
  }

  return (
    <div ref={top} className="sc st" lang="nl">
      {!done && (
        <nav aria-label="Stappen voor uw seniorenbadkamer">
          <ol>
            {steps.map((label, index) => (
              <li key={label}>
                <button
                  type="button"
                  disabled={busy}
                  aria-current={index === step ? 'step' : undefined}
                  onClick={() => go(index)}
                >
                  <span>{index + 1}</span> {label}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="sc-layout" data-final={step === 4}>
        <div className="sc-editor">
          <h2 className="st-h2" tabIndex={-1}>
            {done ? 'Uw aanvraag is ontvangen' : titles[step]}
          </h2>
          {done ? (
            <p role="status">{done}</p>
          ) : (
            <>
              {step !== 4 && (
                <button
                  type="button"
                  className="sc-mobile"
                  onClick={() => {
                    overview.current?.focus();
                    overview.current?.scrollIntoView({ block: 'start' });
                  }}
                >
                  Overzicht · {price} ↓
                </button>
              )}
              {step === 0 && (
                <>
                  <p>
                    De prijzen zijn inclusief montage en btw. Bij ieder pakket kunt u de afmetingen en uitvoering
                    zelf aanpassen.
                  </p>
                  {config.discountPercent > 0 && (
                    <p>
                      <strong>
                        {config.promoLabel || 'Actie'} · {num(config.discountPercent)}% korting
                      </strong>
                    </p>
                  )}
                  <fieldset className="sc-packages">
                    <legend className="sr-only">Pakket</legend>
                    {config.packages.map((pkg) => (
                      <label key={pkg.id} className="sc-choice">
                        <input
                          type="radio"
                          name={id + 'package'}
                          checked={s.packageId === pkg.id}
                          onChange={() => changePackage(pkg.id)}
                        />
                        <span>
                          <strong>{pkg.name}</strong> ·{' '}
                          {pkg.price === null ? 'Prijs op aanvraag' : 'Vanaf ' + euro(pkg.price)}
                          <span>{pkg.description}</span>
                          <small>
                            {[
                              pkg.duration,
                              pkg.includedWall && area(pkg.includedWall) + ' wand',
                              pkg.includedFloor && area(pkg.includedFloor) + ' vloer',
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </small>
                        </span>
                      </label>
                    ))}
                  </fieldset>
                  <p>
                    Als u van pakket wisselt, blijven de afmetingen van de ruimte bewaard. De opties gaan terug naar
                    de standaardkeuzes van het nieuwe pakket.
                  </p>
                </>
              )}
              {step === 1 && (
                <>
                  <fieldset>
                    <legend>Breedte × lengte</legend>
                    <div className="sc-grid">
                      {config.sizes.map((size) => (
                        <label key={size.id} className="sc-choice">
                          <input
                            type="radio"
                            name={id + 'size'}
                            checked={!custom && size.width === s.width && size.length === s.length}
                            onChange={() => {
                              setCustom(false);
                              set({ ...s, width: size.width, length: size.length });
                            }}
                          />
                          <span>
                            {num(size.width)} × {num(size.length)} m<small>{area(size.width * size.length)}</small>
                          </span>
                        </label>
                      ))}
                      <label className="sc-choice">
                        <input type="radio" name={id + 'size'} checked={custom} onChange={() => setCustom(true)} />
                        Eigen afmetingen
                      </label>
                    </div>
                  </fieldset>
                  <div className="sc-grid">
                    {custom && meter('width', 'Breedte')}
                    {custom && meter('length', 'Lengte')}
                    {meter('height', 'Plafondhoogte', 1.5, 5)}
                  </div>
                </>
              )}
              {step === 2 && (
                <p>We gaan uit van een lage antislipdouchebak. De PVC-panelen zijn alleen voor de wanden.</p>
              )}
              {step === 3 && (
                <p>
                  Open een onderdeel om uw keuzes te bekijken. Inbegrepen onderdelen staan al aangevinkt. Een
                  alternatief kan de standaardkeuze vervangen.
                </p>
              )}
              {order[step]?.map((groupId) => {
                const group = config.groups.find((g) => g.id === groupId)!;
                return (
                  <Options key={group.id} group={group} config={config} selection={s} quote={q} update={set}>
                    {group.id === 'tray' && (
                      <>
                        {s.quantities['tray-custom'] && (
                          <div className="sc-grid">
                            {meter('trayWidth', 'Breedte douchebak', 0.5, 4)}
                            {meter('trayLength', 'Lengte douchebak', 0.5, 4)}
                          </div>
                        )}
                        {!q.trayFits && (
                          <p className="sc-error" role="alert">
                            Deze douchebak past niet in de opgegeven ruimte. Kies een kleiner formaat of vraag
                            advies.
                          </p>
                        )}
                      </>
                    )}
                    {group.id === 'panel' && (
                      <>
                        <fieldset>
                          <legend>Welke wanden wilt u bekleden?</legend>
                          <div className="sc-grid">
                            {(['corner', 'room'] as const).map((walls) => (
                              <label key={walls} className="sc-choice">
                                <input
                                  type="radio"
                                  name={id + 'walls'}
                                  checked={s.walls === walls}
                                  onChange={() => set({ ...s, walls })}
                                />
                                {walls === 'corner' ? 'Alleen de douchehoek' : 'Alle wanden'}
                              </label>
                            ))}
                          </div>
                        </fieldset>
                        <p>
                          {area(q.wallArea)} · circa {q.panelCount} panelen van {num(config.panelWidth)} ×{' '}
                          {num(config.panelHeight)} m. De exacte hoeveelheid bepalen we bij het inmeten.
                        </p>
                      </>
                    )}
                  </Options>
                );
              })}
              <div hidden={step !== 4}>
                <RequestForm
                  preview={preview}
                  revision={revision}
                  selection={s}
                  busy={busy}
                  onBusy={setBusy}
                  onDone={(message) => {
                    setDone(message);
                    requestAnimationFrame(() => top.current?.querySelector('h2')?.focus());
                  }}
                />
              </div>
              <div className="sc-next">
                {step > 0 && (
                  <button type="button" disabled={busy} onClick={() => go(step - 1)}>
                    <ArrowLeft size={20} aria-hidden="true" /> Terug
                  </button>
                )}
                {step < 4 && (
                  <button type="button" className="sc-primary" onClick={() => go(step + 1)}>
                    Verder naar {steps[step + 1].toLowerCase()} <ArrowRight size={20} aria-hidden="true" />
                  </button>
                )}
              </div>
            </>
          )}
        </div>
        <aside className="sc-summary" aria-label="Uw prijsindicatie" ref={overview} tabIndex={-1}>
          <div className="sc-price" aria-live="polite" aria-atomic="true">
            <span>{selected.name} · incl. btw</span>
            <strong>{price}</strong>
          </div>
          <Summary config={config} selection={s} quote={q} />
          <div className="sc-tools">
            {!done && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const heading = top.current?.querySelector('h2');
                  heading?.focus({ preventScroll: true });
                  heading?.scrollIntoView({ block: 'start' });
                }}
              >
                {step === 4 ? 'Naar formulier' : 'Terug naar keuzes'}
              </button>
            )}
            <button type="button" onClick={() => window.print()}>
              <Printer aria-hidden="true" size={19} /> Afdrukken
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
