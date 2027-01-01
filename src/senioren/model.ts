import { z } from 'zod';

// One model for the private editor, the public calculator and server-side quotes.
// Prices are euro surcharges including VAT and labour. null means a manual quote.
const id = z.string().regex(/^[a-z][A-Za-z0-9_-]{0,63}$/, 'Ongeldige code')
  .refine(key => !Object.hasOwn(Object.prototype, key), 'Gereserveerde code');
const name = z.string().trim().min(1).max(140);
const description = z.string().trim().max(2000);
const duration = z.string().trim().max(120);
const decimal = (min: number, max: number) => z.number().finite().min(min).max(max).multipleOf(0.01);
const price = decimal(0, 1_000_000).nullable();
const walls = z.enum(['corner', 'room']);
const roomSize = decimal(0.5, 20);
const height = decimal(1.5, 5);
const traySize = decimal(0.5, 4);
const quantities = z.record(id, z.number().int().min(1).max(20));
const image = z.string().trim().max(2048).refine(src => {
  if (!src || /^(badkamer|partoredjo)-[a-z0-9-]+$/.test(src)) return true;
  if (/[\\\s]/.test(src)) return false;
  if (src.startsWith('/')) return !src.startsWith('//');
  try {
    const url = new URL(src);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}, 'Kies een sitefoto, een lokaal pad of een beveiligde afbeeldingslink.');

const groupSchema = z.object({ id, name, mode: z.enum(['required', 'single', 'multi']) }).strict();
const itemSchema = z.object({
  id, name, group: id, image: image.optional(), unit: z.enum(['fixed', 'piece', 'wall', 'floor']), price,
  trayWidth: traySize.optional(), trayLength: traySize.optional(),
}).strict();
const packageSchema = z.object({
  id, name, description, duration, walls, price, includes: quantities,
  includedFloor: decimal(0, 400), includedWall: decimal(0, 400),
}).strict();
const configShape = z.object({
  intro: name, description, duration, promoLabel: z.string().trim().max(140), discountPercent: decimal(0, 100),
  pageCopy: z.record(id, z.object({ heading: name, body: description, question: name, answer: description }).strict()).optional(),
  panelWidth: decimal(0.1, 4), panelHeight: decimal(0.1, 5), defaultHeight: height,
  gallery: z.array(z.object({ id, name, images: z.array(image).length(4) }).strict()).length(6),
  sizes: z.array(z.object({ id, width: roomSize, length: roomSize }).strict()).min(1).max(30),
  groups: z.array(groupSchema).min(1).max(40),
  packages: z.array(packageSchema).length(3),
  items: z.array(itemSchema).min(1).max(300),
}).strict();

export const selectionSchema = z.object({
  packageId: id, width: roomSize, length: roomSize, height, walls,
  trayWidth: traySize, trayLength: traySize, quantities,
}).strict();

export type SeniorConfig = z.infer<typeof configShape>;
export type SeniorItem = z.infer<typeof itemSchema>;
export type SeniorPackage = z.infer<typeof packageSchema>;
export type SeniorGroup = z.infer<typeof groupSchema>;
export type Selection = z.infer<typeof selectionSchema>;

const groups: SeniorGroup[] = [
  { id: 'current', name: 'Huidige situatie', mode: 'required' },
  { id: 'demolition', name: 'Sloop en afvoer', mode: 'multi' },
  { id: 'panel', name: 'PVC-wandpanelen', mode: 'required' },
  { id: 'tray', name: 'Lage antislipdouchebak', mode: 'required' },
  { id: 'trayColor', name: 'Kleur douchebak', mode: 'required' },
  { id: 'screen', name: 'Douchescherm', mode: 'required' },
  { id: 'finish', name: 'Afwerking kranen en profielen', mode: 'required' },
  { id: 'safety', name: 'Veiligheid en steun', mode: 'multi' },
  { id: 'floor', name: 'Antislipvloer voor natte ruimtes', mode: 'single' },
  { id: 'floorExtras', name: 'Vloer voorbereiden', mode: 'multi' },
  { id: 'plumbing', name: 'Leidingwerk', mode: 'multi' },
  { id: 'sanitary', name: 'Badkamermeubel en sanitair', mode: 'multi' },
  { id: 'mirror', name: 'Spiegel', mode: 'single' },
  { id: 'toilet', name: 'Toilet', mode: 'single' },
  { id: 'shower', name: 'Douche', mode: 'single' },
  { id: 'ceiling', name: 'Plafond, verlichting en ventilatie', mode: 'multi' },
];

function options(group: string, unit: SeniorItem['unit'], labels: Record<string, string>): SeniorItem[] {
  return Object.entries(labels).map(([id, name]) => ({ id, group, name, unit, price: null }));
}
const items: SeniorItem[] = [
  ...options('current', 'fixed', {
    bath: 'Ligbad', tray: 'Douchebak', walkin: 'Inloopdouche', renovation: 'Complete renovatie',
  }),
  ...options('demolition', 'fixed', {
    'remove-bath': 'Ligbad verwijderen', 'remove-tray': 'Douchebak verwijderen',
    'remove-sanitary': 'Sanitair demonteren', 'strip-all': 'Badkamer volledig strippen',
    waste: 'Sloopafval afvoeren', container: 'Afvalcontainer',
  }),
  ...options('demolition', 'wall', { 'remove-walls': 'Wandtegels verwijderen' }),
  ...options('demolition', 'floor', { 'remove-floor': 'Vloertegels verwijderen' }),
  ...options('panel', 'wall', {
    'panel-white': 'Wit marmer', 'panel-black': 'Zwart marmer', 'panel-travertine': 'Travertin',
    'panel-concrete': 'Betonlook', 'panel-stone': 'Natuursteenlook', 'panel-wood': 'Houtlook',
    'panel-beige': 'Beige', 'panel-taupe': 'Taupe', 'panel-anthracite': 'Antraciet',
    'panel-luxury': 'Luxe design',
  }),
  ...[[80, 100], [90, 90], [90, 120], [90, 140], [90, 160], [90, 170], [90, 180]]
    .map(([w, l]): SeniorItem => ({
      id: `tray-${w}x${l}`, name: `${w} × ${l} cm`, group: 'tray', unit: 'fixed', price: null,
      trayWidth: w / 100, trayLength: l / 100,
    })),
  ...options('tray', 'fixed', { 'tray-custom': 'Douchebak op maat' }),
  ...options('trayColor', 'fixed', {
    'tray-white': 'Wit', 'tray-beige': 'Beige', 'tray-grey': 'Grijs',
    'tray-black': 'Zwart', 'tray-anthracite': 'Antraciet',
  }),
  ...options('screen', 'fixed', {
    'screen-glass': 'Vast glazen scherm', 'screen-door': 'Glazen deur', 'screen-slide': 'Schuifdeur',
    'screen-fold': 'Opvouwbaar scherm', 'screen-wide': 'Extra breed scherm',
  }),
  ...options('finish', 'fixed', {
    chrome: 'Chroom', matte: 'Mat zwart', steel: 'Geborsteld RVS', gold: 'Geborsteld goud', bronze: 'Brons',
  }),
  ...options('safety', 'piece', {
    'bar-straight': 'Rechte steunbeugel', 'bar-horizontal': 'Horizontale beugel',
    'bar-vertical': 'Verticale beugel', 'bar-angle': 'Hoekbeugel', 'bar-toilet': 'Opklapbare toiletbeugel',
    seat: 'Opklapbaar douchezitje',
  }),
  ...options('safety', 'fixed', { 'accessible-sink': 'Rolstoeltoegankelijke wastafel', thermostat: 'Thermostaatkraan', 'thermostat-upgrade': 'Upgrade thermostaatkraan' }),
  ...options('floor', 'floor', {
    'floor-pvc': 'Antislip PVC', 'floor-vinyl': 'Antislip vinyl', 'floor-tiles': 'Antisliptegels',
  }),
  ...options('floorExtras', 'floor', {
    level: 'Vloer egaliseren', waterproof: 'Waterdichting',
  }),
  ...options('floorExtras', 'fixed', { heating: 'Elektrische vloerverwarming' }),
  ...options('plumbing', 'fixed', {
    keep: 'Bestaande aansluitingen behouden', minor: 'Kleine aanpassingen leidingwerk',
    water: 'Waterleidingen aanpassen', drain: 'Afvoer aanpassen', 'move-shower': 'Douche verplaatsen',
    'move-toilet': 'Toilet verplaatsen', 'move-sink': 'Wastafel verplaatsen', renew: 'Leidingwerk volledig vernieuwen',
  }),
  ...options('sanitary', 'fixed', {
    vanity: 'Badkamermeubel', 'luxury-vanity': 'Luxe badkamermeubel', sink: 'Wastafel', 'luxury-tap': 'Luxe kraan',
  }),
  ...options('mirror', 'fixed', {
    mirror: 'Standaard spiegel', 'mirror-led': 'Spiegel met ledverlichting', 'mirror-cabinet': 'Spiegelkast',
  }),
  ...options('toilet', 'fixed', { 'toilet-hung': 'Hangend toilet', 'toilet-high': 'Verhoogd toilet' }),
  ...options('shower', 'fixed', { hand: 'Handdouche', rain: 'Regendouche' }),
  ...options('ceiling', 'fixed', { ceiling: 'Verlaagd vochtbestendig plafond', spot: 'Ledspots' }),
  ...options('ceiling', 'piece', { outlet: 'Stopcontact' }),
  ...options('ceiling', 'fixed', { indirect: 'Indirecte ledverlichting', ventilation: 'Mechanische ventilatie' }),
];

const shower = {
  'remove-bath': 1, 'panel-white': 1, 'tray-90x120': 1, 'tray-white': 1,
  'screen-glass': 1, chrome: 1, thermostat: 1, 'bar-straight': 1,
};
const comfort = {
  ...shower, 'bar-straight': 2, 'floor-pvc': 1, seat: 1, vanity: 1, mirror: 1, minor: 1,
};


export const defaultConfig: SeniorConfig = {
  intro: 'Uw badkamer, afgestemd op hoe u beweegt',
  description: 'Kies een pakket en pas de badkamer aan uw wensen aan. De indicatie is inclusief montage en btw. Na het inmeten ontvangt u een offerte.',
  duration: 'In overleg na het inmeten',
  promoLabel: '', discountPercent: 0,
  defaultHeight: 2.4, panelWidth: 1, panelHeight: 2.6,
  gallery: [
    ['modern', 'Modern'], ['classic', 'Klassiek'], ['minimal', 'Minimalistisch'],
    ['hotel', 'Luxe hotel'], ['natural', 'Warm en natuurlijk'], ['industrial', 'Industrieel'],
  ].map(([id, name]) => ({ id, name, images: ['', '', '', ''] })),
  sizes: [[1.5, 2], [2, 2], [2, 2.5], [2, 3], [2.5, 3], [3, 3]]
    .map(([width, length]) => ({ id: `size-${width * 100}x${length * 100}`, width, length })),
  groups: groups.map(group => ({ ...group })), items,
  packages: [
    {
      id: 'safe', name: 'DENRA SAFE', duration: '', price: null, walls: 'corner', includedFloor: 0, includedWall: 5.04,
      description: 'Van ligbad of oude douchebak naar een lage instap met antislip, glazen scherm, thermostaatkraan en steunbeugel. Inclusief PVC-panelen in de douchehoek, standaard aansluitingen en montage.',
      includes: { ...shower, keep: 1 },
    },
    {
      id: 'comfort', name: 'DENRA COMFORT', duration: '', price: null, walls: 'room', includedFloor: 4, includedWall: 19.2,
      description: 'De veilige douche met ruimere wandbekleding, antislipvloer, opklapbaar zitje en een tweede beugel. Inclusief badkamermeubel met spiegel, kleine aanpassingen aan leidingen en montage.',
      includes: comfort,
    },
    {
      id: 'premium', name: 'DENRA PREMIUM', duration: '', price: null, walls: 'room', includedFloor: 4, includedWall: 19.2,
      description: 'Een complete badkamer met luxe wandpanelen, lage douchebak, antislipvloer, steunbeugels en zitje. Met luxe meubel en kranen, nieuw toilet en een verlaagd plafond met spots. Inclusief sloop, afvoer en montage.',
      includes: {
        'strip-all': 1, waste: 1, 'panel-luxury': 1, 'tray-90x120': 1, 'tray-white': 1,
        'screen-glass': 1, chrome: 1, 'bar-straight': 2, seat: 1, thermostat: 1,
        'floor-pvc': 1, minor: 1, 'luxury-vanity': 1, 'luxury-tap': 1, 'mirror-led': 1,
        'toilet-hung': 1, ceiling: 1, spot: 1,
      },
    },
  ],
};

// These tasks replace other tasks, even inside a group that allows multiple options.
const removals = ['remove-bath', 'remove-tray', 'remove-sanitary', 'remove-walls', 'remove-floor'];
const adjustments = ['minor', 'water', 'drain', 'move-shower', 'move-toilet', 'move-sink'];
const replaces: Record<string, string[]> = {
  'strip-all': removals,
  keep: ['renew', ...adjustments],
  renew: adjustments,
  vanity: ['luxury-vanity'],
  sink: ['accessible-sink'],
};
function conflicts(a: string, b: string) {
  return (Object.hasOwn(replaces, a) && replaces[a].includes(b)) || (Object.hasOwn(replaces, b) && replaces[b].includes(a));
}

function checkChoices(config: SeniorConfig, quantities: Selection['quantities'], isPackage: boolean) {
  const selected = Object.keys(quantities);
  for (const key of selected) {
    const item = config.items.find(item => item.id === key);
    if (!item) return 'Onbekende optie.';
    if (item.unit !== 'piece' && quantities[key] !== 1) return 'Alleen stuksartikelen kunnen een aantal hebben.';
    if (isPackage && item.group === 'current') return 'De huidige situatie is geen pakketonderdeel.';
    if (selected.some(other => conflicts(key, other))) return 'Een van de gekozen werkzaamheden is dubbel opgenomen.';
  }
  for (const group of config.groups) {
    if (group.mode === 'multi' || (isPackage && group.id === 'current')) continue;
    const count = config.items.filter(i => i.group === group.id && quantities[i.id]).length;
    if (count > 1 || (group.mode === 'required' && !count)) return `Kies één optie voor ${group.name}.`;
  }
}

export const configSchema = configShape.superRefine((config, ctx) => {
  const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });
  for (const key of ['gallery', 'sizes', 'groups', 'items', 'packages'] as const) {
    const ids = config[key].map(entry => entry.id);
    if (new Set(ids).size !== ids.length) issue([key], 'Elke code moet uniek zijn.');
  }
  if (config.groups.length !== groups.length || groups.some(g => !config.groups.some(x => x.id === g.id && x.mode === g.mode))) {
    issue(['groups'], 'De vaste groepen en keuzesoorten moeten behouden blijven.');
  }
  if (new Set(config.sizes.map(size => [size.width, size.length].join('x'))).size !== config.sizes.length) {
    issue(['sizes'], 'Deze afmetingen staan al in de lijst.');
  }
  for (const group of config.groups) {
    if (group.mode === 'required' && !config.items.some(i => i.group === group.id)) {
      issue(['items'], `Voeg een optie toe voor ${group.name}.`);
    }
  }
  config.items.forEach((item, index) => {
    const fail = (message: string) => issue(['items', index], message);
    if (!config.groups.some(g => g.id === item.group)) fail('Onbekende groep.');
    if (config.packages.some(p => p.id === item.id)) fail('Deze code hoort al bij een pakket.');
    if (item.group === 'tray' && item.id !== 'tray-custom') {
      if (!item.trayWidth || !item.trayLength) fail('Vul de afmetingen van de douchebak in.');
    } else if (item.trayWidth || item.trayLength) fail('Afmetingen horen bij een vaste douchebak.');
  });
  config.packages.forEach((pkg, index) => {
    const error = checkChoices(config, pkg.includes, true);
    if (error) issue(['packages', index, 'includes'], error);
  });
});

// Quantities are totals including the package. A different variant may replace
// an included item, but omitting it silently would understate the chosen work.
function requiredMinimum(config: SeniorConfig, pkg: SeniorPackage, q: Selection['quantities'], item: SeniorItem) {
  const count = pkg.includes[item.id] ?? 0;
  if (!count) return 0;
  if ((item.id === 'remove-bath' || item.id === 'remove-tray') && (q.walkin || q.renovation)) return 0;
  const multi = config.groups.find(group => group.id === item.group)?.mode === 'multi';
  return config.items.some(other => other.id !== item.id && q[other.id] &&
    (conflicts(item.id, other.id) || (!multi && other.group === item.group) ||
      (item.id === 'remove-bath' && other.id === 'remove-tray') ||
      (item.id === 'remove-tray' && other.id === 'remove-bath'))) ? 0 : count;
}

export function selectionFor(config: SeniorConfig) {
  return selectionSchema.superRefine((selection, ctx) => {
    const pkg = config.packages.find(pkg => pkg.id === selection.packageId);
    if (!pkg) return ctx.addIssue({ code: 'custom', path: ['packageId'], message: 'Onbekend pakket.' });
    const q = selection.quantities;
    const error = checkChoices(config, q, false);
    if (error) return ctx.addIssue({ code: 'custom', path: ['quantities'], message: error });
    for (const item of config.items) {
      if ((q[item.id] ?? 0) < requiredMinimum(config, pkg, q, item)) {
        ctx.addIssue({ code: 'custom', path: ['quantities', item.id], message: `${item.name} hoort bij dit pakket.` });
      }
    }
  });
}

export function initialSelection(config: SeniorConfig, packageId = config.packages[0].id): Selection {
  const pkg = config.packages.find(pkg => pkg.id === packageId);
  if (!pkg) throw new RangeError('Onbekend pakket.');
  const size = config.sizes.find(s => s.width === 2 && s.length === 2) ?? config.sizes[0];
  const current = config.items.find(item => item.group === 'current')!;
  const tray = config.items.find(item => item.group === 'tray' && pkg.includes[item.id]);
  return {
    packageId, width: size.width, length: size.length, height: config.defaultHeight, walls: pkg.walls,
    trayWidth: tray?.trayWidth ?? 0.9, trayLength: tray?.trayLength ?? 1.2,
    quantities: { ...pkg.includes, [current.id]: 1 },
  };
}

export function changeItem(config: SeniorConfig, selection: Selection, id: string, qty: number): Selection {
  const item = config.items.find(item => item.id === id);
  const pkg = config.packages.find(pkg => pkg.id === selection.packageId);
  if (!item || !pkg) throw new RangeError('Onbekende optie of onbekend pakket.');
  const group = config.groups.find(group => group.id === item.group)!;
  const q = { ...selection.quantities };
  if (qty > 0) {
    for (const other of config.items) {
      if ((other.group === group.id && group.mode !== 'multi') || conflicts(id, other.id)) delete q[other.id];
    }
    q[id] = item.unit === 'piece' ? Math.max(1, Math.min(20, Math.round(qty))) : 1;
    if (group.id === 'current' && (pkg.includes['remove-bath'] || pkg.includes['remove-tray']) && !q['strip-all']) {
      delete q['remove-bath'];
      delete q['remove-tray'];
      const removal = id === 'bath' ? 'remove-bath' : id === 'tray' ? 'remove-tray' : null;
      if (removal && config.items.some(i => i.id === removal)) q[removal] = 1;
    }
  } else if (group.mode !== 'required') {
    delete q[id];
  }
  for (const included of config.items) {
    const min = requiredMinimum(config, pkg, q, included);
    if (min > (q[included.id] ?? 0)) q[included.id] = min;
  }
  return {
    ...selection, quantities: q,
    trayWidth: item.trayWidth ?? selection.trayWidth, trayLength: item.trayLength ?? selection.trayLength,
  };
}

const hundredths = (n: number) => Math.round(n * 100);
const money = (cents: number) => cents / 100;

// Use integer centimetres before rounding each wall up to complete panels.
// An opening or an offcut is not deducted before the on-site measurement.
function dimensions(config: SeniorConfig, selection: Selection) {
  const tray = config.items.find(item => item.group === 'tray' && selection.quantities[item.id])!;
  const tw = hundredths(tray.trayWidth ?? selection.trayWidth);
  const tl = hundredths(tray.trayLength ?? selection.trayLength);
  const w = hundredths(selection.width);
  const l = hundredths(selection.length);
  const h = hundredths(selection.height);
  const lengths = selection.walls === 'room' ? [w, l, w, l] : [tw, tl];
  const panelCount = lengths.reduce((n, side) => n + Math.ceil(side / hundredths(config.panelWidth)), 0)
    * Math.ceil(h / hundredths(config.panelHeight));
  return {
    trayWidth: tw / 100, trayLength: tl / 100, trayFits: (tw <= w && tl <= l) || (tw <= l && tl <= w),
    floorArea: Math.round(w * l / 100) / 100,
    wallArea: Math.round(lengths.reduce((sum, side) => sum + side * h, 0) / 100) / 100,
    panelCount,
  };
}

export interface QuoteLine {
  id: string;
  name: string;
  unit: SeniorItem['unit'];
  quantity: number;
  included: number;
  amount: number | null;
}

export type Quote = ReturnType<typeof dimensions> & {
  lines: QuoteLine[];
  subtotal: number | null;
  discount: number | null;
  total: number | null;
};

export function calculate(config: SeniorConfig, input: Selection): Quote {
  const selection = selectionFor(config).parse(input);
  const pkg = config.packages.find(pkg => pkg.id === selection.packageId)!;
  const q = selection.quantities;
  const area = dimensions(config, selection);
  const lines: QuoteLine[] = [
    { id: pkg.id, name: pkg.name, unit: 'fixed', quantity: 1, included: 0, amount: pkg.price },
  ];
  for (const item of config.items) {
    if (!q[item.id]) continue;
    const quantity = item.unit === 'wall' ? area.wallArea : item.unit === 'floor' ? area.floorArea : q[item.id];
    let allowance = pkg.includes[item.id] ?? 0;
    // The safe conversion covers removal of one bath OR one tray, once.
    if (item.id === 'remove-bath' && pkg.includes['remove-tray'] && !q['remove-tray']) allowance = 1;
    if (item.id === 'remove-tray' && pkg.includes['remove-bath'] && !q['remove-bath']) allowance = 1;
    if (allowance && item.unit === 'wall') allowance = pkg.includedWall;
    if (allowance && item.unit === 'floor') allowance = pkg.includedFloor;
    if (item.group === 'current' || (pkg.includes['strip-all'] && removals.includes(item.id))
      || (item.id === 'keep' && (pkg.includes.minor || pkg.includes.renew))) allowance = quantity;
    const included = Math.min(allowance, quantity);
    const extra = hundredths(quantity) - hundredths(included);
    const amount = !extra ? 0 : item.price === null ? null : money(Math.round(extra * hundredths(item.price) / 100));
    lines.push({ id: item.id, name: item.name, unit: item.unit, quantity, included, amount });
  }
  if (!area.trayFits || lines.some(line => line.amount === null)) {
    return { ...area, lines, subtotal: null, discount: null, total: null };
  }
  const subtotal = lines.reduce((sum, line) => sum + hundredths(line.amount!), 0);
  const discount = Math.round(subtotal * hundredths(config.discountPercent) / 10_000);
  return { ...area, lines, subtotal: money(subtotal), discount: money(discount), total: money(subtotal - discount) };
}
