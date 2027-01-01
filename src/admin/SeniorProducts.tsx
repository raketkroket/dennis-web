import { useRef, useState } from 'react';
import { ImagePlus, Plus, Trash2 } from 'lucide-react';
import { photoLibrary } from '../content/photoLibrary';
import type { SeniorConfig, SeniorItem } from '../senioren/model';
import PhotoPicker from './PhotoPicker';
import { NumberField } from './SeniorPrice';
import { Panel, TextField } from './ui';

const modes = {
  required: 'De klant kiest één optie.',
  single: 'De klant kan één optie kiezen.',
  multi: 'De klant kan meerdere opties kiezen.',
};
const units = { fixed: 'Vast bedrag', piece: 'Per stuk', wall: 'Per m² wand', floor: 'Per m² vloer' };
const field = 'mt-2 block w-full min-w-0 border border-denra-ink/25 bg-white px-3 py-3 text-base';
const button =
  'inline-flex min-h-11 items-center justify-center gap-2 border border-denra-ink/25 px-3 py-2 text-[15px] disabled:opacity-50';
const euros = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' });

export default function SeniorProducts({
  config,
  update,
}: {
  config: SeniorConfig;
  update: (patch: Partial<SeniorConfig>) => void;
}) {
  const [groupId, setGroupId] = useState(config.groups[0].id);
  const [itemId, setItemId] = useState('');
  const [picker, setPicker] = useState(false);
  const details = useRef<HTMLDivElement>(null);
  const group = config.groups.find((g) => g.id === groupId) ?? config.groups[0];
  const items = config.items.filter((i) => i.group === group.id);
  const item = items.find((i) => i.id === itemId) ?? items[0];
  const packages = item ? config.packages.filter((pkg) => pkg.includes[item.id]) : [];
  const multiple = packages.some((pkg) => pkg.includes[item.id] > 1);
  const current = group.id === 'current';
  const tray = group.id === 'tray';
  const removable = !packages.length && (items.length > 1 || group.mode !== 'required');

  function add(customTray = false) {
    const id = customTray ? 'tray-custom' : 'product-' + crypto.randomUUID();
    const next: SeniorItem = {
      id,
      group: group.id,
      name: customTray ? 'Douchebak op maat' : '',
      price: null,
      unit: group.id === 'panel' ? 'wall' : group.id === 'floor' ? 'floor' : 'fixed',
      ...(tray && !customTray ? { trayWidth: 0.9, trayLength: 1.2 } : {}),
    };
    update({ items: [...config.items, next] });
    setItemId(id);
    requestAnimationFrame(() => details.current?.querySelector('input')?.focus());
  }
  function edit(changes: Partial<SeniorItem>) {
    update({ items: config.items.map((i) => (i.id === item.id ? { ...i, ...changes } : i)) });
  }
  function remove() {
    if (!removable || !window.confirm('“' + (item.name || 'Nieuwe optie') + '” uit de calculator verwijderen?'))
      return;
    update({ items: config.items.filter((i) => i.id !== item.id) });
    setItemId('');
  }

  return (
    <Panel
      title="Producten en werkzaamheden"
      description="Kies een groep om de opties te bewerken. De prijzen gelden voor extra werk boven op het pakket en zijn inclusief montage en btw."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <label className="min-w-0 text-[15px] font-medium">
          Productgroep
          <select
            className={field}
            value={group.id}
            onChange={(event) => {
              setGroupId(event.target.value);
              setItemId('');
            }}
          >
            {config.groups.map((g) => (
              <option value={g.id} key={g.id}>
                {g.name.trim() || 'Naam ontbreekt'} ({config.items.filter((i) => i.group === g.id).length})
              </option>
            ))}
          </select>
        </label>
        <TextField
          label="Groepsnaam op de website"
          required
          maxLength={140}
          value={group.name}
          help={modes[group.mode]}
          error={!group.name.trim() ? 'Geef de groep een naam.' : undefined}
          onChange={(name) =>
            update({ groups: config.groups.map((g) => (g.id === group.id ? { ...g, name } : g)) })
          }
        />
      </div>
      <div className="mt-5 grid items-start gap-5 border-t border-denra-line pt-5 lg:grid-cols-[minmax(190px,1fr)_2fr]">
        <div className="min-w-0 space-y-3">
          <div
            className="max-h-72 overflow-y-auto border-denra-line lg:max-h-[32rem]"
            role="group"
            aria-label="Opties in deze groep"
          >
            {items.map((i) => (
              <button
                key={i.id}
                type="button"
                aria-pressed={i.id === item.id}
                onClick={() => setItemId(i.id)}
                className="block min-h-12 w-full break-words border-b border-denra-line bg-white px-3 py-2 text-left text-[15px] aria-pressed:bg-denra-ink aria-pressed:text-white"
              >
                {i.name.trim() || 'Naam ontbreekt'}
                {!current && (
                  <span className="block text-sm opacity-80">
                    {i.price === null
                      ? 'Op aanvraag'
                      : Number.isFinite(i.price)
                        ? euros.format(i.price)
                        : 'Controleer de prijs'}
                  </span>
                )}
              </button>
            ))}
            {!items.length && <p className="text-sm text-denra-muted">Er zijn nog geen opties in deze groep.</p>}
          </div>
          <button type="button" className={button} disabled={config.items.length >= 300} onClick={() => add()}>
            <Plus aria-hidden size={17} />
            Optie toevoegen
          </button>
          {tray && !items.some((i) => i.id === 'tray-custom') && (
            <button
              type="button"
              className={button}
              disabled={config.items.length >= 300}
              onClick={() => add(true)}
            >
              Maatwerk toevoegen
            </button>
          )}
          {config.items.length >= 300 && <p className="text-sm">U heeft het maximum van 300 opties bereikt.</p>}
        </div>
        {item && (
          <div key={item.id} ref={details} className="min-w-0 space-y-4">
            <TextField
              label="Naam van de optie"
              value={item.name}
              required
              maxLength={140}
              error={!item.name.trim() ? 'Vul de naam van deze optie in.' : undefined}
              onChange={(name) => edit({ name })}
            />
            {current ? (
              <p className="text-sm text-denra-muted">
                Deze keuze geeft de huidige situatie aan en heeft geen meerprijs.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="min-w-0 text-[15px] font-medium">
                  Bereken de prijs
                  <select
                    className={field}
                    value={item.unit}
                    disabled={multiple}
                    onChange={(event) => edit({ unit: event.target.value as SeniorItem['unit'] })}
                  >
                    {Object.entries(units).map(([key, title]) => (
                      <option key={key} value={key}>
                        {title}
                      </option>
                    ))}
                  </select>
                  {multiple && (
                    <span className="mt-2 block text-sm font-normal text-denra-muted">
                      Er zitten meerdere stuks in een pakket. Verlaag daar eerst het aantal.
                    </span>
                  )}
                </label>
                <NumberField price label="Meerprijs" value={item.price} onChange={(price) => edit({ price })} />
              </div>
            )}
            {tray &&
              (item.id === 'tray-custom' ? (
                <p className="text-sm">De klant vult zelf de maten in.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <NumberField
                    label="Breedte douchebak"
                    suffix="m"
                    value={item.trayWidth ?? null}
                    onChange={(trayWidth) => edit({ trayWidth })}
                  />
                  <NumberField
                    label="Lengte douchebak"
                    suffix="m"
                    value={item.trayLength ?? null}
                    onChange={(trayLength) => edit({ trayLength })}
                  />
                  <p className="text-sm text-denra-muted sm:col-span-2">
                    Vul per maat 0,5 tot 4 meter in. Controleer ook de maten in de naam.
                  </p>
                </div>
              ))}
            <div className="flex flex-wrap items-center gap-3">
              {item.image && (
                <img
                  className="h-20 w-20 border border-denra-line object-cover"
                  alt={item.name}
                  src={photoLibrary[item.image]?.src ?? item.image}
                />
              )}
              <button type="button" className={button} onClick={() => setPicker(true)}>
                <ImagePlus aria-hidden size={17} />
                {item.image ? 'Foto vervangen' : 'Foto kiezen'}
              </button>
              {item.image && (
                <button type="button" className="min-h-11 text-sm underline" onClick={() => edit({ image: '' })}>
                  Foto loskoppelen
                </button>
              )}
            </div>
            <PhotoPicker
              single
              open={picker}
              onClose={() => setPicker(false)}
              exclude={[]}
              title="Productfoto kiezen"
              actionLabel="Foto gebruiken"
              onPick={([photo]) => {
                if (!photo?.image) return;
                // Keep stable library keys where the model supports them, otherwise use the resolved URL.
                const key = photo.static_key;
                edit({ image: key && /^(badkamer|partoredjo)-[a-z0-9-]+$/.test(key) ? key : photo.image.src });
              }}
            />
            <div className="border-t border-denra-line pt-4">
              {packages.length > 0 ? (
                <p className="text-sm text-denra-muted">
                  Inbegrepen bij {packages.map((pkg) => pkg.name).join(', ')}. Haal deze optie eerst uit die
                  pakketten om haar te verwijderen.
                </p>
              ) : !removable ? (
                <p className="text-sm text-denra-muted">
                  Deze groep heeft minstens één optie nodig. Voeg eerst een andere toe.
                </p>
              ) : (
                <button type="button" className={button + ' text-[#963d33]'} onClick={remove}>
                  <Trash2 aria-hidden size={16} />
                  Optie verwijderen
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}
