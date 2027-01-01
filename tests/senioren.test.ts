import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculate, changeItem, configSchema, defaultConfig, initialSelection,
  selectionFor, selectionSchema, type SeniorConfig,
} from '../src/senioren/model.ts';

// Synthetic numbers keep real DENRA rates out of the public code.
function fixture(rates: Record<string, number> = {}) {
  const config = structuredClone(defaultConfig);
  config.packages.forEach(pkg => { pkg.price = 100; });
  config.items.forEach(item => { item.price = rates[item.id] ?? null; });
  return configSchema.parse(config);
}

test('the serializable draft has no prices or example photos and all three packages start valid', () => {
  const config = configSchema.parse(JSON.parse(JSON.stringify(defaultConfig)));
  assert.deepEqual(config, defaultConfig);
  assert.deepEqual(config.packages.map(p => p.name), ['DENRA SAFE', 'DENRA COMFORT', 'DENRA PREMIUM']);
  assert.ok([...config.packages, ...config.items].every(item => item.price === null));
  assert.equal(config.gallery.length, 6);
  assert.deepEqual(config.gallery.flatMap(style => style.images), Array(24).fill(''));
  assert.deepEqual(config.sizes.map(s => [s.width, s.length]), [[1.5, 2], [2, 2], [2, 2.5], [2, 3], [2.5, 3], [3, 3]]);
  for (const pkg of config.packages) {
    const selection = initialSelection(config, pkg.id);
    assert.equal(calculate(config, selection).total, null);
    assert.equal(calculate(fixture(), selection).total, 100);
  }
});

test('reject incorrect prices, invalid links, bad dimensions, dangling references and ambiguous choices', () => {
  function rejects(change: (config: SeniorConfig) => void) {
    const config = fixture();
    change(config);
    assert.equal(configSchema.safeParse(config).success, false);
  }
  rejects(c => { c.packages.pop(); });
  rejects(c => { c.packages[0].includes.unknown = 1; });
  rejects(c => { c.packages[0].includes.chrome = 2; });
  rejects(c => { c.packages[0].includes.bronze = 1; });
  rejects(c => { c.packages[1].includes.renew = 1; });
  rejects(c => { c.items.push(c.items[0]); });
  rejects(c => { c.groups[0].mode = 'multi'; });
  rejects(c => { c.items[0].group = 'unknown'; });
  rejects(c => { delete c.items.find(i => i.id === 'tray-90x90')!.trayLength; });
  rejects(c => { c.gallery[0].images[0] = 'javascript:alert(1)'; });
  rejects(c => { c.items[0].image = '//example.org/x.jpg'; });
  rejects(c => { c.gallery[0].images.pop(); });
  rejects(c => { c.discountPercent = 100.01; });
  rejects(c => { c.items[0].price = 0.001; });
  rejects(c => { c.packages[0].price = -1; });
  rejects(c => { c.panelWidth = 0; });
  rejects(c => { c.sizes[0].width = Infinity; });
  rejects(c => { c.sizes[0].width = 2; });
  const config = fixture();
  config.gallery[0].images = ['', '/media/room.webp', 'https://example.org/a.jpg', 'badkamer-2'];
  assert.equal(configSchema.safeParse(config).success, true);
});

test('a submitted quote cannot add fields, lower included quantities, mix incompatible choices or override rates', () => {
  const config = fixture();
  const s = initialSelection(config, 'comfort');
  const validate = selectionFor(config);
  for (const override of [
    { packageId: 'other' }, { price: 1 }, { total: 0 }, { width: '2' }, { width: NaN }, { height: 7 }, { length: 1.333 },
    { trayLength: -1 }, { walls: 'back' }, { quantities: {} },
  ]) assert.equal(validate.safeParse({ ...s, ...override }).success, false);
  for (const override of [
    { 'bar-straight': 1 }, { 'bar-straight': 21 }, { 'bar-straight': 2.5 }, { 'bar-angle': -1 },
    { 'not-an-item': 1 }, { 'tray-90x90': 1 }, { 'floor-tiles': 1 }, { 'strip-all': 1 }, { chrome: 2 },
    JSON.parse('{"__proto__":1}'), JSON.parse('{"constructor":1}'),
  ]) {
    const input = { ...s, quantities: { ...s.quantities, ...override } };
    assert.equal(validate.safeParse(input).success, false);
    assert.throws(() => calculate(config, input));
  }
  assert.equal(selectionSchema.safeParse(s).success, true);
});

test('corner dimensions follow the actual selected tray, and sheet counts round up per wall and height', () => {
  const config = fixture();
  const s = initialSelection(config);
  const a = calculate(config, { ...s, trayWidth: 3, trayLength: 4 });
  assert.deepEqual([a.floorArea, a.wallArea, a.panelCount], [4, 5.04, 3]);
  const b = calculate(config, { ...s, width: 2.5, length: 3, height: 2.8, walls: 'room' });
  assert.deepEqual([b.floorArea, b.wallArea, b.panelCount], [7.5, 30.8, 24]);
  const c = calculate(config, changeItem(config, s, 'tray-80x100', 1));
  assert.deepEqual([c.trayWidth, c.trayLength, c.wallArea, c.panelCount], [0.8, 1, 4.32, 2]);
  const custom = changeItem(config, s, 'tray-custom', 1);
  const d = calculate(config, { ...custom, trayWidth: 1.01, trayLength: 1.55, height: 2.5 });
  assert.deepEqual([d.wallArea, d.panelCount, d.total], [6.4, 4, null]);
  assert.equal(calculate(config, { ...s, width: 1.2, length: 0.9 }).trayFits, true);
  const small = calculate(config, { ...s, width: 0.8 });
  assert.equal(small.trayFits, false);
  assert.equal(small.total, null);
});

test('only extra m² and extra pieces are charged, with a single discount on the VAT-inclusive subtotal', () => {
  const config = fixture({ 'panel-white': 10, 'floor-pvc': 5, 'bar-straight': 3.25, heating: 2, seat: 30 });
  config.discountPercent = 12.5;
  const s = initialSelection(config, 'comfort');
  const more = changeItem(config, s, 'bar-straight', 4);
  const extras = changeItem(config, more, 'heating', 1);
  const q = calculate(config, { ...extras, length: 2.5 });
  assert.equal(q.lines.find(l => l.id === 'panel-white')?.amount, 24);
  assert.equal(q.lines.find(l => l.id === 'floor-pvc')?.amount, 5);
  assert.equal(q.lines.find(l => l.id === 'bar-straight')?.amount, 6.5);
  assert.equal(q.lines.find(l => l.id === 'seat')?.amount, 0);
  assert.equal(q.lines.find(l => l.id === 'heating')?.amount, 2);
  assert.deepEqual([q.subtotal, q.discount, q.total], [137.5, 17.19, 120.31]);
  assert.deepEqual(s, initialSelection(config, 'comfort'));
  assert.equal(changeItem(config, more, 'bar-straight', 0).quantities['bar-straight'], 2);
});

test('a manual surcharge never silently becomes zero, while a deliberate zero is allowed', () => {
  const config = fixture({ 'panel-taupe': 0 });
  const s = initialSelection(config);
  const more = changeItem(config, s, 'panel-taupe', 1);
  assert.equal(more.quantities['panel-white'], undefined);
  assert.equal(calculate(config, more).total, 100);
  assert.equal(calculate(config, { ...s, walls: 'room' }).total, null);
  const unpriced = calculate(config, changeItem(config, s, 'seat', 1));
  assert.equal(unpriced.lines.find(l => l.id === 'seat')?.amount, null);
  assert.deepEqual([unpriced.subtotal, unpriced.discount, unpriced.total], [null, null, null]);
});

test('related demolition and plumbing work is not billed twice', () => {
  const config = fixture({ 'remove-bath': 5, 'remove-tray': 5, 'strip-all': 8, minor: 2, renew: 9 });
  const s = initialSelection(config);
  const tray = changeItem(config, s, 'tray', 1);
  assert.equal(tray.quantities['remove-bath'], undefined);
  assert.equal(tray.quantities['remove-tray'], 1);
  assert.equal(calculate(config, tray).total, 100);
  assert.equal(calculate(config, changeItem(config, tray, 'remove-bath', 1)).total, 105);
  const strip = changeItem(config, tray, 'strip-all', 1);
  assert.equal(strip.quantities['remove-tray'], undefined);
  assert.equal(calculate(config, strip).total, 108);
  const premium = initialSelection(config, 'premium');
  assert.equal(calculate(config, changeItem(config, premium, 'remove-bath', 1)).total, 100);
  const plumbing = changeItem(config, changeItem(config, s, 'minor', 1), 'renew', 1);
  assert.equal(plumbing.quantities.keep, undefined);
  assert.equal(plumbing.quantities.minor, undefined);
  assert.equal(calculate(config, plumbing).total, 109);
});

test('all offered options can be selected and removed without invalidating the quote', () => {
  const config = fixture();
  const validate = selectionFor(config);
  for (const pkg of config.packages) {
    let s = initialSelection(config, pkg.id);
    for (const item of config.items) {
      s = changeItem(config, s, item.id, 1);
      validate.parse(s);
      validate.parse(changeItem(config, s, item.id, 0));
    }
  }
});
