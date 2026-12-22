import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PRICING, clonePricing, weeklyScreenPrice, volumeDiscountPct, nextVolumeStep,
  quote, validatePricing, fitsCapacity, bookingLoad, FREQUENCIES, DURATIONS,
} from '../js/core/pricing.js';
import { weeksInRange, daysInRange, addDays, isISODate } from '../js/core/dates.js';

const screens = (n, tier = 'C', audience = 1000) =>
  Array.from({ length: n }, (_, i) => ({ id: 's' + i, pharmacyId: 'p' + Math.floor(i / 2), tier, audience }));

test('weekly price follows base x tier x frequency x duration', () => {
  assert.equal(weeklyScreenPrice('C', 4, 10), 4.5);
  assert.equal(weeklyScreenPrice('A', 4, 10), 8.1);
  assert.equal(weeklyScreenPrice('B', 4, 10), 5.85);
  assert.equal(weeklyScreenPrice('C', 2, 10), 2.25);
  assert.equal(weeklyScreenPrice('C', 12, 10), 13.5);
  assert.equal(weeklyScreenPrice('C', 4, 15), 6.3);
  assert.equal(weeklyScreenPrice('C', 4, 20), 8.1);
  assert.equal(weeklyScreenPrice('C', 4, 30), 11.25);
  assert.equal(weeklyScreenPrice('A', 12, 30), 60.75);
});

test('half cents round up, never down', () => {
  // 4.5 x 1.3 x 1.5 x 1.4 = 12.285
  assert.equal(weeklyScreenPrice('B', 6, 15), 12.29);
  // 4.5 x 1 x 0.5 x 2.5 = 5.625
  assert.equal(weeklyScreenPrice('C', 2, 30), 5.63);
});

test('every frequency and duration option has a price', () => {
  for (const f of FREQUENCIES) for (const d of DURATIONS) for (const t of ['A', 'B', 'C']) {
    assert.ok(weeklyScreenPrice(t, f, d) > 0, `${t} ${f} ${d}`);
  }
});

test('weeks: every started week is billed', () => {
  assert.equal(daysInRange('2026-01-01', '2026-01-01'), 1);
  assert.equal(weeksInRange('2026-01-01', '2026-01-01'), 1);
  assert.equal(weeksInRange('2026-01-01', '2026-01-07'), 1);
  assert.equal(weeksInRange('2026-01-01', '2026-01-08'), 2);
  assert.equal(weeksInRange('2026-01-01', '2026-01-28'), 4);
  assert.equal(addDays('2026-02-27', 3), '2026-03-02');
  assert.ok(isISODate('2028-02-29'));
  assert.ok(!isISODate('2026-02-30'));
});

test('volume discount steps: 10+ 5%, 25+ 10%, 50+ 15%', () => {
  assert.equal(volumeDiscountPct(1), 0);
  assert.equal(volumeDiscountPct(9), 0);
  assert.equal(volumeDiscountPct(10), 5);
  assert.equal(volumeDiscountPct(24), 5);
  assert.equal(volumeDiscountPct(25), 10);
  assert.equal(volumeDiscountPct(49), 10);
  assert.equal(volumeDiscountPct(50), 15);
  assert.equal(volumeDiscountPct(500), 15);
  assert.deepEqual(nextVolumeStep(7), { missing: 3, pct: 5, min: 10 });
  assert.equal(nextVolumeStep(50), null);
});

test('quote: screens x weeks, discount, VAT', () => {
  const q = quote({ screens: screens(12, 'A'), freq: 4, duration: 10, start: '2026-03-02', end: '2026-03-29' });
  assert.equal(q.weeks, 4);
  assert.equal(q.screenCount, 12);
  assert.equal(q.gross, 388.8); // 12 x 8.10 x 4
  assert.equal(q.discountPct, 5);
  assert.equal(q.discount, 19.44);
  assert.equal(q.net, 369.36);
  assert.equal(q.vat, 88.65); // 24% of 369.36 = 88.6464
  assert.equal(q.total, 458.01);
  assert.equal(q.lines.length, 12);
  assert.equal(q.lines[0].weekly, 8.1);
  assert.equal(q.lines[0].total, 32.4);
});

test('quote: mixed tiers and no discount under 10 screens', () => {
  const plan = {
    screens: [
      { id: 'a', pharmacyId: 'p1', tier: 'A', audience: 2000 },
      { id: 'b', pharmacyId: 'p1', tier: 'B', audience: 1000 },
      { id: 'c', pharmacyId: 'p2', tier: 'C', audience: 500 },
    ],
    freq: 6, duration: 15, start: '2026-05-01', end: '2026-05-14',
  };
  const q = quote(plan);
  // weekly: A 4.5x1.8x1.5x1.4 = 17.01, B 12.285 -> 12.29, C 9.45
  assert.equal(q.lines[0].weekly, 17.01);
  assert.equal(q.lines[1].weekly, 12.29);
  assert.equal(q.lines[2].weekly, 9.45);
  assert.equal(q.weeks, 2);
  assert.equal(q.gross, 77.5);
  assert.equal(q.discount, 0);
  assert.equal(q.net, 77.5);
  assert.equal(q.vat, 18.6);
  assert.equal(q.total, 96.1);
  assert.deepEqual(q.byTier, { A: 1, B: 1, C: 1 });
});

test('pharmacy fee is 45% of the net price of its own screens', () => {
  const q = quote({ screens: screens(12, 'A'), freq: 4, duration: 10, start: '2026-03-02', end: '2026-03-29' });
  // each pharmacy has 2 screens: gross 64.80, net of 5% = 61.56, fee 27.70 (27.702)
  assert.equal(Object.keys(q.fees).length, 6);
  assert.equal(q.fees.p0, 27.7);
  assert.equal(q.feeTotal, 166.2);
  assert.equal(q.platformNet, 203.16);
  assert.ok(Math.abs(q.feeTotal + q.platformNet - q.net) < 1e-9);
});

test('pharmacy fee does not depend on anything but the booked airtime', () => {
  const plan = { screens: screens(2, 'B'), freq: 4, duration: 10, start: '2026-03-02', end: '2026-03-08' };
  const a = quote(plan);
  const b = quote({ ...plan, screens: plan.screens.map((s) => ({ ...s, audience: 99999 })) });
  assert.equal(a.fees.p0, b.fees.p0);
  assert.equal(a.fees.p0, 5.27); // 2 x 5.85 = 11.70 -> 45% = 5.265
});

test('views and cost per thousand views', () => {
  const q = quote({ screens: screens(1, 'C', 1000), freq: 4, duration: 10, start: '2026-03-02', end: '2026-03-08' });
  // exposure at 4 plays an hour with a 6-minute visit: 1 - e^-0.4 = 0.3297
  assert.equal(q.views, 330);
  assert.equal(q.cpm, 13.64); // 4.50 / 330 x 1000
  const none = quote({ screens: screens(1, 'C', 0), freq: 4, duration: 10, start: '2026-03-02', end: '2026-03-08' });
  assert.equal(none.cpm, 0);
});

test('more plays cost more and reach more', () => {
  const base = { screens: screens(3, 'C'), duration: 10, start: '2026-03-02', end: '2026-03-15' };
  const low = quote({ ...base, freq: 2 });
  const high = quote({ ...base, freq: 12 });
  assert.equal(high.gross, low.gross * 6);
  assert.ok(high.views > low.views);
});

test('empty plan costs nothing', () => {
  const q = quote({ screens: [], freq: 4, duration: 10, start: '2026-03-02', end: '2026-03-08' });
  assert.equal(q.total, 0);
  assert.equal(q.screenCount, 0);
});

test('edited parameters change every price', () => {
  const p = clonePricing();
  p.base = 6;
  p.tier.A = 2;
  p.vatPct = 13;
  p.volume = [{ min: 2, pct: 20 }];
  p.pharmacySharePct = 50;
  assert.equal(weeklyScreenPrice('A', 4, 10, p), 12);
  const q = quote({ screens: screens(2, 'A'), freq: 4, duration: 10, start: '2026-03-02', end: '2026-03-08' }, p);
  assert.equal(q.gross, 24);
  assert.equal(q.discount, 4.8);
  assert.equal(q.net, 19.2);
  assert.equal(q.vat, 2.5); // 2.496
  assert.equal(q.fees.p0, 9.6);
  assert.equal(DEFAULT_PRICING.base, 4.5, 'defaults are not touched');
});

test('parameter validation', () => {
  assert.deepEqual(validatePricing(clonePricing()), []);
  const bad = clonePricing();
  bad.base = 0;
  bad.tier.B = -1;
  bad.vatPct = 140;
  bad.capacity = 10;
  bad.volume[1].min = 5; // not ascending
  const problems = validatePricing(bad);
  for (const key of ['base', 'tier.B', 'vatPct', 'capacity', 'volume.1.min']) assert.ok(problems.includes(key), key);
});

test('screen capacity: 1200 ad-seconds per hour', () => {
  assert.equal(bookingLoad(12, 30), 360);
  assert.ok(fitsCapacity(0, 12, 30));
  assert.ok(fitsCapacity(840, 12, 30)); // exactly full
  assert.ok(!fitsCapacity(841, 12, 30));
  assert.ok(!fitsCapacity(1190, 2, 10));
});
