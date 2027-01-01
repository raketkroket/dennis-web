import { useState } from 'react';
import { type SeniorConfig, type SeniorPackage, type SeniorItem } from '../senioren/model';
import { Panel, TextField } from './ui';
import { NumberField } from './SeniorPrice';

export type EditorProps = { config: SeniorConfig; update: (patch: Partial<SeniorConfig>) => void };
const grid = 'grid items-end gap-4 md:grid-cols-2';
const control = 'min-h-12 w-full border border-denra-line bg-white px-3 text-base';
export function Packages({ config, update }: EditorProps) {
  const [index, select] = useState(0);
  const pkg = config.packages[index];
  const change = (patch: Partial<SeniorPackage>) =>
    update({ packages: config.packages.map((p) => (p.id === pkg.id ? { ...p, ...patch } : p)) });
  function include(item: SeniorItem, count: number) {
    const includes = { ...pkg.includes };
    if (config.groups.find((g) => g.id === item.group)?.mode !== 'multi') {
      config.items.filter((i) => i.group === item.group).forEach((i) => delete includes[i.id]);
    }
    if (count) includes[item.id] = count;
    else delete includes[item.id];
    change({ includes });
  }
  return (
    <div className="space-y-5">
      <div className="grid gap-3 md:grid-cols-3">
        {config.packages.map((p, i) => (
          <button
            type="button"
            key={p.id}
            onClick={() => select(i)}
            aria-pressed={i === index}
            className={
              'flex min-w-0 flex-col gap-2 border border-denra-line p-5 text-left ' +
              (i === index ? 'bg-denra-night text-white' : 'bg-white')
            }
          >
            <span className="break-all text-sm font-medium tracking-wide">{p.name || 'Pakket ' + (i + 1)}</span>
            <span className="font-serif text-3xl">
              {p.price == null || !Number.isFinite(p.price)
                ? 'Op aanvraag'
                : p.price.toLocaleString('nl-NL', { style: 'currency', currency: 'EUR' })}
            </span>
          </button>
        ))}
      </div>
      <Panel
        title="Pakket en werkduur"
        description="Vul de vanafprijs inclusief arbeid en btw in. Controleer of de omschrijving overeenkomt met de aangevinkte onderdelen."
      >
        <div className="space-y-5" key={pkg.id}>
          <div className={grid}>
            <TextField label="Naam" maxLength={140} value={pkg.name} onChange={(name) => change({ name })} />
            <NumberField label="Vanafprijs" price value={pkg.price} onChange={(price) => change({ price })} />
          </div>
          <TextField
            label="Omschrijving"
            multiline
            value={pkg.description}
            onChange={(description) => change({ description })}
            maxLength={2000}
          />
          <div className={grid}>
            <TextField
              label="Uitvoeringsduur"
              value={pkg.duration}
              placeholder={config.duration}
              onChange={(duration) => change({ duration })}
              maxLength={120}
            />
            <label>
              Wandafwerking
              <select
                className={control + ' mt-2'}
                value={pkg.walls}
                onChange={(e) => change({ walls: e.target.value as SeniorPackage['walls'] })}
              >
                <option value="corner">Alleen douchehoek</option>
                <option value="room">Alle wanden</option>
              </select>
            </label>
            <NumberField
              label="Wand inbegrepen"
              value={pkg.includedWall}
              suffix="m²"
              onChange={(includedWall) => change({ includedWall })}
            />
            <NumberField
              label="Vloer inbegrepen"
              value={pkg.includedFloor}
              suffix="m²"
              onChange={(includedFloor) => change({ includedFloor })}
            />
          </div>
        </div>
      </Panel>
      <Panel
        title="Inbegrepen in dit pakket"
        description="Voor aangevinkte onderdelen berekenen we alleen extra aantallen of extra m². Zet bij wijzigingen ook de juiste aantallen en oppervlakken hierboven."
      >
        {config.groups
          .filter((group) => group.id !== 'current')
          .map((group) => {
            const choices = config.items.filter((item) => item.group === group.id);
            const summary = choices
              .filter((i) => pkg.includes[i.id])
              .map((i) => (pkg.includes[i.id] > 1 ? pkg.includes[i.id] + ' × ' : '') + i.name)
              .join(', ');
            return (
              <details key={pkg.id + group.id} className="border-t border-denra-line py-2">
                <summary className="cursor-pointer py-3 font-medium">
                  {group.name} <span className="ml-1 font-normal text-denra-muted">{summary || 'Geen'}</span>
                </summary>
                <div className="grid gap-3 pb-3 sm:grid-cols-2">
                  {choices.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 border border-denra-line p-2"
                    >
                      <label className="flex min-h-11 flex-1 items-center gap-3 break-words">
                        <input
                          type={group.mode === 'required' ? 'radio' : 'checkbox'}
                          className="h-5 w-5 shrink-0"
                          name={'items-' + group.id}
                          checked={Boolean(pkg.includes[item.id])}
                          onChange={(e) => include(item, e.target.checked ? 1 : 0)}
                        />
                        {item.name}
                      </label>
                      {item.unit === 'piece' && !!pkg.includes[item.id] && (
                        <select
                          className="min-h-11 border border-denra-line bg-white p-2"
                          aria-label={'Aantal ' + item.name}
                          value={pkg.includes[item.id]}
                          onChange={(e) => include(item, Number(e.target.value))}
                        >
                          {Array.from({ length: 20 }, (_, i) => (
                            <option key={i}>{i + 1}</option>
                          ))}
                        </select>
                      )}
                    </div>
                  ))}
                </div>
              </details>
            );
          })}
      </Panel>
    </div>
  );
}

export function Measurements({ config, update }: EditorProps) {
  return (
    <div className="space-y-6">
      <Panel
        title="Hoogte en paneelmaten"
        description="Vul maten in meters in. Deze maten bepalen de berekende hoeveelheid panelen."
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <NumberField
            label="Plafondhoogte"
            suffix="m"
            value={config.defaultHeight}
            onChange={(defaultHeight) => update({ defaultHeight })}
          />
          <NumberField
            label="Paneelbreedte"
            suffix="m"
            value={config.panelWidth}
            onChange={(panelWidth) => update({ panelWidth })}
          />
          <NumberField
            label="Paneelhoogte"
            suffix="m"
            value={config.panelHeight}
            onChange={(panelHeight) => update({ panelHeight })}
          />
        </div>
      </Panel>
      <Panel title="Standaardmaten" description="Klanten kunnen ook hun eigen afmetingen opgeven.">
        {config.sizes.map((s, i) => {
          const edit = (patch: Partial<typeof s>) =>
            update({ sizes: config.sizes.map((row) => (row === s ? { ...s, ...patch } : row)) });
          return (
            <div
              key={s.id}
              className="mb-4 grid grid-cols-2 items-end gap-3 border-b border-denra-line pb-4 sm:grid-cols-[1fr_1fr_auto]"
            >
              <NumberField
                label={'Breedte ' + (i + 1)}
                value={s.width}
                onChange={(width) => edit({ width })}
                suffix="m"
              />
              <NumberField
                label={'Lengte ' + (i + 1)}
                value={s.length}
                onChange={(length) => edit({ length })}
                suffix="m"
              />
              <button
                className="min-h-12 underline disabled:opacity-40"
                disabled={config.sizes.length < 2}
                onClick={() => update({ sizes: config.sizes.filter((row) => row !== s) })}
              >
                Maat verwijderen
              </button>
            </div>
          );
        })}
        <button
          className="btn-secondary"
          disabled={config.sizes.length >= 30}
          onClick={() => {
            let length = 200;
            while (config.sizes.some((s) => s.width === 2 && s.length === length / 100)) length += 25;
            update({
              sizes: [...config.sizes, { id: 's-' + crypto.randomUUID(), width: 2, length: length / 100 }],
            });
          }}
        >
          Maat toevoegen
        </button>
      </Panel>
    </div>
  );
}
