import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { track, trackOnce } from '../lib/analytics';
import {
  calculateEstimate,
  formatEuro,
  optionGroups,
  optionsForRoom,
  parseDecimal,
  toggleOption,
  validateDimension,
  type CalculatorOption,
  type DimensionError,
  type RoomType,
} from '../lib/calculator';
import { useSiteContent } from '../content/SiteContentProvider';
import { useSeniorVisibility, seniorPath } from '../senioren/visibility';
import { useLanguage } from '../i18n/useLanguage';
import { fill, useLocalized } from '../i18n/format';
import { loadCalculatorDraft, saveCalculatorDraft, saveQuoteConfiguration, type CalculatorDraft } from '../types/quote';
import { useHasMounted, useStartedOnClient } from '../lib/hydration';
import './configurator/configurator.css';

// three.js is only downloaded in the browser, once the calculator is on the page.
const RoomStage = lazy(() => import('./configurator/RoomStage'));

const totalSteps = 4;
// The size a room starts at, before the visitor changes it.
const startSize: Record<RoomType, [number, number]> = { badkamer: [3, 2.2], wc: [1.6, 0.9] };

interface ConfiguratorProps {
  /** Heading level of the title on the room; false hides it (when the page already has one). */
  title?: 'h1' | 'h2' | false;
  id?: string;
}

export default function Configurator({ title = 'h2', id = 'prijs' }: ConfiguratorProps) {
  const { language, t } = useLanguage();
  const seniors = useSeniorVisibility();
  const pick = useLocalized();
  const navigate = useNavigate();
  const { calculator } = useSiteContent();
  const rooms = calculator.rooms.filter((room) => room.isActive);
  const firstRoom = rooms[0]?.roomType ?? null;
  const decimal = useCallback((value: number, digits = 1) => new Intl.NumberFormat(language === 'en' ? 'en-GB' : 'nl-NL', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value), [language]);
  const freshDraft = useCallback((roomType: RoomType | null): CalculatorDraft => {
    const [l, w] = startSize[roomType ?? 'badkamer'];
    return { step: 1, roomType, length: decimal(l), width: decimal(w), optionIds: [] };
  }, [decimal]);

  // On a prerendered page the first render must match the HTML (a fresh
  // calculator); a saved draft is restored right after.
  const clientRender = useStartedOnClient();
  const mounted = useHasMounted();
  const [draft, setDraft] = useState<CalculatorDraft>(() => withDefaults((clientRender ? loadCalculatorDraft() : null), freshDraft(firstRoom)));
  const [restoreDraft] = useState(!clientRender);
  const [showErrors, setShowErrors] = useState(false);
  const [notice, setNotice] = useState('');
  const [view, setView] = useState<'3d' | 'plan'>('3d');
  const rootRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const restoredStep = useRef(false);

  useEffect(() => {
    const saved = restoreDraft ? loadCalculatorDraft() : null;
    if (!saved) return;
    // Returning to a saved step is not a step change by the visitor: no scrolling.
    if (saved.step !== 1) restoredStep.current = true;
    setDraft(withDefaults(saved, freshDraft(firstRoom)));
  }, [restoreDraft, freshDraft, firstRoom]);

  useEffect(() => saveCalculatorDraft(draft), [draft]);

  const room = rooms.find((candidate) => candidate.roomType === draft.roomType);
  const options = room ? optionsForRoom(calculator, room.roomType) : [];
  const lengthError = validateDimension(draft.length);
  const widthError = validateDimension(draft.width);
  const length = parseDecimal(draft.length);
  const width = parseDecimal(draft.width);
  const dimensionsValid = !lengthError && !widthError && length !== null && width !== null;
  // Drop choices that no longer exist (for example after a price-list change).
  const optionIds = draft.optionIds.filter((optionId) => options.some((option) => option.id === optionId));
  const optionKey = optionIds.join();
  const result = useMemo(
    () => (room && dimensionsValid ? calculateEstimate(calculator, { roomType: room.roomType, length: length as number, width: width as number, optionIds: optionKey ? optionKey.split(',') : [] }) : null),
    [calculator, room, dimensionsValid, length, width, optionKey],
  );
  const estimate = result?.ok ? result.estimate : null;

  // The room keeps its last valid size while a measurement is being typed.
  const lastSize = useRef<[number, number]>(startSize.badkamer);
  useEffect(() => {
    if (dimensionsValid) lastSize.current = [length as number, width as number];
  }, [dimensionsValid, length, width]);

  const update = (patch: Partial<CalculatorDraft>) => setDraft((current) => ({ ...current, ...patch }));
  const canEnter = (step: number) => step === 1 || (step === 2 && Boolean(room)) || (step >= 3 && Boolean(room) && dimensionsValid);
  const stepAllowed = canEnter(draft.step);

  // A saved draft can point at a step that is no longer reachable (for
  // example when a room was switched off in the admin); start over then.
  useEffect(() => {
    if (!stepAllowed) setDraft((current) => ({ ...current, step: current.roomType && rooms.some((candidate) => candidate.roomType === current.roomType) ? 2 : 1 }));
  }, [stepAllowed, rooms]);

  // A new step: back to the top of the panel, focus on its heading. On phones
  // the page scrolls back to the room, which stays pinned above the steps.
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    if (restoredStep.current) { restoredStep.current = false; return; }
    bodyRef.current?.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
    const root = rootRef.current;
    if (root && window.matchMedia('(max-width: 999px)').matches) {
      const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 74;
      const top = root.getBoundingClientRect().top + window.scrollY - header;
      if (window.scrollY > top + 4) window.scrollTo({ top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }, [draft.step]);

  const goTo = (step: number) => {
    if (step > draft.step && !canEnter(step)) {
      setShowErrors(true);
      return;
    }
    setShowErrors(false);
    setNotice('');
    update({ step });
    if (step === 2 && room) trackOnce('calculator_start', { room_type: room.roomType });
    if (step === 4 && estimate) track('calculator_complete', { room_type: estimate.roomType, value: estimate.total, currency: 'EUR' });
  };

  const stepNames = [t('site.stepRoom'), t('site.stepSize'), t('site.stepOptions'), t('site.stepSummary')];
  const errorText = (error: DimensionError | null) => (error ? t({ required: 'site.errRequired', invalid: 'site.errInvalid', tooSmall: 'site.errTooSmall', tooLarge: 'site.errTooLarge' }[error]) : '');
  const labelFor = (optionId: string) => {
    const option = calculator.options.find((candidate) => candidate.id === optionId);
    return option ? pick(option.labelNl, option.labelEn) : optionId;
  };

  const chooseRoom = (roomType: RoomType) => {
    if (roomType === draft.roomType) return;
    const [l, w] = startSize[roomType];
    setNotice('');
    update({ roomType, length: decimal(l), width: decimal(w), optionIds: [] });
  };
  const onToggle = (option: CalculatorOption) => {
    const next = toggleOption(calculator, optionIds, option.id);
    const removed = optionIds.filter((optionId) => !next.includes(optionId) && optionId !== option.id);
    setNotice(removed.length ? fill(t('site.replaces'), { options: removed.map(labelFor).join(', ') }) : '');
    update({ optionIds: next });
  };
  const nudge = (field: 'length' | 'width', delta: number) => {
    const current = parseDecimal(draft[field]) ?? (field === 'length' ? lastSize.current[0] : lastSize.current[1]);
    update({ [field]: decimal(Math.min(20, Math.max(0.5, Math.round((current + delta) * 10) / 10))) });
  };
  const onDrag = useCallback((l: number, w: number) => setDraft((current) => ({ ...current, length: decimal(l), width: decimal(w) })), [decimal]);
  const dimLabel = useCallback((metres: number) => `${decimal(metres, 2)} m`, [decimal]);

  const requestQuote = () => {
    if (!estimate || !room) return;
    track('calculator_quote_click', { room_type: room.roomType, value: estimate.total, currency: 'EUR' });
    saveQuoteConfiguration({ roomType: room.roomType, length: estimate.length, width: estimate.width, optionIds });
    navigate(`/contact?dienst=${room.roomType}`);
  };
  const next = () => (draft.step < totalSteps ? goTo(draft.step + 1) : requestQuote());

  const shownTotal = useCountUp(estimate?.total ?? room?.basePrice ?? 0);
  const [sizeL, sizeW] = dimensionsValid ? [length as number, width as number] : lastSize.current;
  const TitleTag = title || 'h2';
  const description = room ? fill(t('site.preview3dDescription'), {
    room: pick(room.labelNl, room.labelEn).toLowerCase(),
    length: decimal(sizeL),
    width: decimal(sizeW),
    options: optionIds.length ? `${t('site.preview3dWith')}${optionIds.map((optionId) => labelFor(optionId).toLowerCase()).join(', ')}` : '',
  }) : t('site.preview3dTitle');

  return (
    <section ref={rootRef} id={id} className="cfg" data-step={draft.step} aria-label={t('common.calculatePrice')}>
      <div className="cfg-stage">
        {mounted && room && (
          <Suspense fallback={null}>
            <RoomStage
              roomType={room.roomType}
              length={sizeL}
              width={sizeW}
              optionIds={optionIds}
              view={view}
              showDims={draft.step === 2 || draft.step === 4}
              showHandle={draft.step === 2}
              onResize={onDrag}
              label={dimLabel}
              handleLabel={t('site.dragCornerLabel')}
              handleHint={t('site.dragCorner')}
              description={description}
            />
          </Suspense>
        )}
        {title && (
          <div className="cfg-title">
            <TitleTag>{t('configuratorPage.title')}</TitleTag>
            <p>{t('marketing.estimateLabel')}</p>
          </div>
        )}
        <div className="cfg-views" role="group" aria-label={t('site.viewLabel')}>
          <button type="button" aria-pressed={view === '3d'} onClick={() => setView('3d')}>{t('site.view3d')}</button>
          <button type="button" aria-pressed={view === 'plan'} onClick={() => setView('plan')}>{t('site.viewPlan')}</button>
        </div>
        <p className="cfg-note3d">{t('site.calcStageNote')}</p>
      </div>

      <div className="cfg-panel">
        <nav className="cfg-head" aria-label={t('common.calculatePrice')}>
          <ol className="cfg-steps">
            {stepNames.map((name, index) => {
              const step = index + 1;
              const current = step === draft.step;
              return (
                <li key={name}>
                  <button
                    type="button"
                    onClick={() => goTo(step)}
                    disabled={!current && !canEnter(step)}
                    aria-current={current ? 'step' : undefined}
                    aria-label={`${fill(t('site.stepOf'), { step, total: totalSteps })}: ${name}`}
                    data-done={step < draft.step}
                  >
                    <span className="n">{step}</span><span className="t">{name}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="cfg-body" ref={bodyRef}>
          {draft.step === 1 && (
            <div className="cfg-pane" key="1">
              <h3 ref={headingRef} tabIndex={-1} className="sr-only-cfg">{t('configurator.chooseRoom')}</h3>
              <p className="cfg-lede">{t('configurator.chooseRoomDescription')}</p>
              <fieldset className="cfg-rooms">
                <legend className="sr-only-cfg">{t('configurator.chooseRoom')}</legend>
                {rooms.map((candidate) => {
                  const selected = draft.roomType === candidate.roomType;
                  return (
                    <label key={candidate.roomType} className="cfg-room" data-on={selected}>
                      <input type="radio" name={`${id}-room`} value={candidate.roomType} checked={selected} onChange={() => chooseRoom(candidate.roomType)} />
                      <span className="nm">{pick(candidate.labelNl, candidate.labelEn)}</span>
                      <span className="ds">{pick(candidate.descriptionNl, candidate.descriptionEn)}</span>
                      <span className="pr">
                        {capitalise(t('site.calcFrom'))} {formatEuro(candidate.basePrice, language)}
                        <em>{fill(t('site.calcUpTo'), { area: decimal(candidate.includedArea, 0) })}, {t('configurator.includingVat')}</em>
                      </span>
                    </label>
                  );
                })}
                {seniors && <Link to={seniorPath('samenstellen')} className="cfg-room" style={{gridColumn:'1 / -1', minHeight:0}}>
                  <span className="nm" style={{fontSize:'clamp(1.45rem, 3vw, 2rem)'}}>Seniorenbadkamers ↗</span>
                  <span className="ds">Stel uw veilige badkamer samen met een lage instap, steun en antislipvloer.</span>
                </Link>}
              </fieldset>
            </div>
          )}

          {draft.step === 2 && room && (
            <div className="cfg-pane" key="2">
              <h3 ref={headingRef} tabIndex={-1} className="sr-only-cfg">{t('configurator.dimensionsTitle')}</h3>
              <p className="cfg-lede">{t('configurator.dimensionsDescription')}</p>
              <div className="cfg-sizes">
                {([['length', t('site.sizeLength'), lengthError], ['width', t('site.sizeWidth'), widthError]] as const).map(([field, label, error]) => {
                  const invalid = Boolean(error) && (showErrors || draft[field] !== '');
                  return (
                    <div key={field} className="cfg-field" data-invalid={invalid}>
                      <label htmlFor={`${id}-${field}`} className="cfg-kk">{label}</label>
                      <div className="rw">
                        <button type="button" className="st" onClick={() => nudge(field, -0.1)} aria-label={fill(t('site.sizeSmaller'), { field: label })}>−</button>
                        <input
                          id={`${id}-${field}`}
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          enterKeyHint="next"
                          value={draft[field]}
                          onChange={(event) => update({ [field]: event.target.value })}
                          aria-invalid={invalid}
                          aria-describedby={invalid ? `${id}-${field}-error` : undefined}
                        />
                        <span className="u" aria-hidden="true">m</span>
                        <button type="button" className="st" onClick={() => nudge(field, 0.1)} aria-label={fill(t('site.sizeLarger'), { field: label })}>+</button>
                      </div>
                      {invalid && <p id={`${id}-${field}-error`} className="err">{errorText(error)}</p>}
                    </div>
                  );
                })}
              </div>
              <p className="cfg-area" aria-live="polite">
                <span className="cfg-kk">{t('site.areaResult')}</span>
                <span className="big">{dimensionsValid ? decimal(Math.round((length as number) * (width as number) * 100) / 100, 2) : '–'} m²</span>
              </p>
              <p className="cfg-tip">{fill(t('site.areaIncluded'), { area: decimal(room.includedArea, 0) })} {dimensionsValid && (length as number) * (width as number) > room.includedArea ? t('site.areaExtra') : ''}</p>
              <p className="cfg-tip">{t('site.dragTip')}</p>
            </div>
          )}

          {draft.step === 3 && room && (
            <div className="cfg-pane" key="3">
              <h3 ref={headingRef} tabIndex={-1} className="sr-only-cfg">{t('configurator.optionsTitle')}</h3>
              <p className="sr-only-cfg" aria-live="polite">{notice}</p>
              {notice && <p className="cfg-notice" aria-hidden="true">{notice}</p>}
              {optionGroups.map((group) => {
                const groupOptions = options.filter((option) => option.group === group.id);
                if (!groupOptions.length) return null;
                return (
                  <fieldset key={group.id} className="cfg-group">
                    <legend>{pick(group.labelNl, group.labelEn)}</legend>
                    {groupOptions.map((option) => {
                      const checked = optionIds.includes(option.id);
                      const conflicts = option.conflictsWith.filter((conflictId) => options.some((candidate) => candidate.id === conflictId));
                      const included = pick(option.includedNl, option.includedEn);
                      const note = pick(option.noteNl, option.noteEn);
                      return (
                        <label key={option.id} className="cfg-opt" data-on={checked}>
                          <input type="checkbox" checked={checked} onChange={() => onToggle(option)} aria-describedby={`${id}-opt-${option.id}`} />
                          <span className="row">
                            <span className="ck" aria-hidden="true" />
                            <span>{pick(option.labelNl, option.labelEn)}</span>
                            <span className="pr">+ {formatEuro(option.price, language)}</span>
                          </span>
                          <span className="info" id={`${id}-opt-${option.id}`}>
                            {included && <span>{t('site.included')}: {included}</span>}
                            {note && <span>{t('site.note')}: {note}</span>}
                            {conflicts.length > 0 && <span>{fill(t('site.cannotCombine'), { options: conflicts.map(labelFor).join(', ') })}</span>}
                          </span>
                        </label>
                      );
                    })}
                  </fieldset>
                );
              })}
            </div>
          )}

          {draft.step === 4 && estimate && room && (
            <div className="cfg-pane cfg-sum" key="4">
              <h3 ref={headingRef} tabIndex={-1} className="sr-only-cfg">{t('site.summaryTitle')}</h3>
              <dl>
                <div><dt>{t('form.room')}</dt><dd>{pick(room.labelNl, room.labelEn)}</dd></div>
                <div><dt>{t('form.dimensions')}</dt><dd>{decimal(estimate.length)} × {decimal(estimate.width)} m</dd></div>
                <div><dt>{t('form.area')}</dt><dd>{decimal(estimate.area, 2)} m²</dd></div>
              </dl>
              <ul>
                <li><span>{fill(t('site.basePrice'), { room: pick(room.labelNl, room.labelEn).toLowerCase(), area: decimal(estimate.includedArea, 0) })}</span><b>{formatEuro(estimate.basePrice, language)}</b></li>
                {estimate.areaLines.map((line) => (
                  <li key={line.fromArea}><span>{fill(t('site.extraArea'), { area: decimal(line.squareMetres, 2), rate: formatEuro(line.ratePerM2, language) })}</span><b>{formatEuro(Math.round(line.amount), language)}</b></li>
                ))}
                {estimate.options.length
                  ? [...estimate.options].sort((first, second) => first.sortOrder - second.sortOrder).map((option) => <li key={option.id}><span>{pick(option.labelNl, option.labelEn)}</span><b>{formatEuro(option.price, language)}</b></li>)
                  : <li className="none"><span>{t('site.noOptionsChosen')}</span></li>}
              </ul>
              <p className="tot"><span>{t('site.total')}, {t('configurator.includingVat')}</span><b>{formatEuro(estimate.total, language)}</b></p>
              <div className="cfg-legal">
                <p>{t('site.estimateNote')} {t('configurator.disclaimer')}</p>
                <p>{t('configurator.materialsIncluded')}</p>
              </div>
              <button type="button" className="cfg-restart" onClick={() => { setDraft(freshDraft(firstRoom)); saveQuoteConfiguration(null); }}>{t('site.startOver')}</button>
            </div>
          )}
        </div>

        <div className="cfg-foot">
          <p className="cfg-price">
            <span className="cfg-kk">{t('site.total')}, {t('configurator.includingVat')}</span>
            <strong aria-hidden="true">{formatEuro(shownTotal, language)}</strong>
            <span className="sr-only-cfg" aria-live="polite">{formatEuro(estimate?.total ?? room?.basePrice ?? 0, language)}</span>
          </p>
          <div className="cfg-nav">
            {draft.step > 1 && <button type="button" className="cfg-back" onClick={() => goTo(draft.step - 1)} aria-label={t('site.back')}>←</button>}
            <button type="button" className="cfg-next" onClick={next}>
              {draft.step < totalSteps
                ? fill(t('site.toStep'), { step: stepNames[draft.step].toLowerCase() })
                : <><span className="long">{t('configurator.requestQuote')}</span><span className="short">{t('site.requestQuoteShort')}</span></>}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function withDefaults(saved: CalculatorDraft | null, fresh: CalculatorDraft): CalculatorDraft {
  if (!saved) return fresh;
  // Drafts from the earlier calculator could be empty; fill in a starting room and size.
  return {
    step: saved.step,
    roomType: saved.roomType ?? fresh.roomType,
    length: saved.length || fresh.length,
    width: saved.width || fresh.width,
    optionIds: saved.optionIds ?? [],
  };
}

function capitalise(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Counts a number up or down to its new value, so a price change is easy to follow. */
function useCountUp(target: number) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current;
    if (start === target) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { from.current = target; setShown(target); return; }
    const began = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - began) / 700);
      const value = Math.round(start + (target - start) * (1 - Math.pow(1 - k, 3)));
      from.current = value;
      setShown(value);
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return shown;
}
