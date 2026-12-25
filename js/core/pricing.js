// Airtime pricing. Pure functions, covered by tests/pricing.test.js.
//
// weekly price per screen = base x tier multiplier x (plays per hour / 4) x duration multiplier
// total = sum over screens x weeks, minus the volume discount, plus VAT
// pharmacy fee = a fixed share of the net price of that pharmacy's screens

import { weeksInRange } from './dates.js';
import { exposure } from './quality.js';

export const FREQUENCIES = [2, 4, 6, 12]; // plays per hour
export const DURATIONS = [10, 15, 20, 30]; // seconds
export const BASE_FREQUENCY = 4;

export const DEFAULT_PRICING = Object.freeze({
  base: 4.5, // EUR per screen per week: tier C, 4 plays an hour, 10-second spot
  tier: Object.freeze({ A: 1.8, B: 1.3, C: 1 }),
  duration: Object.freeze({ 10: 1, 15: 1.4, 20: 1.8, 30: 2.5 }),
  volume: Object.freeze([
    Object.freeze({ min: 10, pct: 5 }),
    Object.freeze({ min: 25, pct: 10 }),
    Object.freeze({ min: 50, pct: 15 }),
  ]),
  vatPct: 24,
  pharmacySharePct: 45,
  capacity: 1200, // ad-seconds per hour that one screen may carry
  screenRent: 15, // EUR a month for a screen a pharmacy rents from the platform
});

/** A deep, editable copy of the default parameters. */
export const clonePricing = (p = DEFAULT_PRICING) => ({
  base: p.base,
  tier: { ...p.tier },
  duration: { ...p.duration },
  volume: p.volume.map((v) => ({ ...v })),
  vatPct: p.vatPct,
  pharmacySharePct: p.pharmacySharePct,
  capacity: p.capacity,
  screenRent: p.screenRent ?? 15,
});

const roundHalfUp = (n) => Math.floor(n + 0.5);
const toCents = (eur) => Math.round(Number(eur) * 100);
const fromCents = (cents) => cents / 100;
const milli = (factor) => Math.round(Number(factor) * 1000);

/** Weekly price of one screen in cents. Integer arithmetic, so 12.285 becomes 12.29 and not 12.28. */
export function weeklyScreenCents(tier, playsPerHour, seconds, pricing = DEFAULT_PRICING) {
  const tierFactor = milli(pricing.tier[tier] ?? 1);
  const durationFactor = milli(pricing.duration[seconds] ?? seconds / 10);
  const numerator = toCents(pricing.base) * tierFactor * Number(playsPerHour) * durationFactor;
  return roundHalfUp(numerator / (BASE_FREQUENCY * 1e6));
}

/** Weekly price of one screen in EUR. */
export const weeklyScreenPrice = (tier, playsPerHour, seconds, pricing = DEFAULT_PRICING) =>
  fromCents(weeklyScreenCents(tier, playsPerHour, seconds, pricing));

/** Volume discount in percent for a number of screens. */
export function volumeDiscountPct(screenCount, pricing = DEFAULT_PRICING) {
  let pct = 0;
  for (const step of pricing.volume) if (screenCount >= step.min && step.pct > pct) pct = step.pct;
  return pct;
}

/** How many more screens reach the next discount step, or null when at the top. */
export function nextVolumeStep(screenCount, pricing = DEFAULT_PRICING) {
  const current = volumeDiscountPct(screenCount, pricing);
  const next = pricing.volume
    .filter((s) => s.min > screenCount && s.pct > current)
    .sort((a, b) => a.min - b.min)[0];
  return next ? { missing: next.min - screenCount, pct: next.pct, min: next.min } : null;
}

/**
 * Price a plan.
 * @param {{screens:{id:string,pharmacyId:string,tier:string,audience:number}[], freq:number, duration:number, start:string, end:string}} plan
 * @returns quote with every amount in EUR, rounded to cents
 */
export function quote(plan, pricing = DEFAULT_PRICING) {
  const weeks = weeksInRange(plan.start, plan.end);
  const lines = plan.screens.map((s) => {
    const weekly = weeklyScreenCents(s.tier, plan.freq, plan.duration, pricing);
    const views = Math.round((Number(s.audience) || 0) * exposure(plan.freq) * weeks);
    return { screenId: s.id, pharmacyId: s.pharmacyId, tier: s.tier, weeklyCents: weekly, totalCents: weekly * weeks, views };
  });
  const grossCents = lines.reduce((sum, l) => sum + l.totalCents, 0);
  const discountPct = volumeDiscountPct(lines.length, pricing);
  const discountCents = roundHalfUp((grossCents * discountPct) / 100);
  const netCents = grossCents - discountCents;
  const vatCents = roundHalfUp((netCents * pricing.vatPct) / 100);
  const totalCents = netCents + vatCents;

  // Pharmacy fee: a share of the net price of that pharmacy's own screens.
  const grossByPharmacy = {};
  for (const l of lines) grossByPharmacy[l.pharmacyId] = (grossByPharmacy[l.pharmacyId] || 0) + l.totalCents;
  const fees = {};
  let feeCents = 0;
  for (const [pharmacyId, gross] of Object.entries(grossByPharmacy)) {
    const net = gross - roundHalfUp((gross * discountPct) / 100);
    const fee = roundHalfUp((net * pricing.pharmacySharePct) / 100);
    fees[pharmacyId] = fromCents(fee);
    feeCents += fee;
  }

  const views = lines.reduce((sum, l) => sum + l.views, 0);
  const byTier = { A: 0, B: 0, C: 0 };
  for (const l of lines) byTier[l.tier] = (byTier[l.tier] || 0) + 1;

  return {
    weeks,
    screenCount: lines.length,
    byTier,
    lines: lines.map((l) => ({
      screenId: l.screenId,
      pharmacyId: l.pharmacyId,
      tier: l.tier,
      weekly: fromCents(l.weeklyCents),
      total: fromCents(l.totalCents),
      views: l.views,
    })),
    gross: fromCents(grossCents),
    discountPct,
    discount: fromCents(discountCents),
    net: fromCents(netCents),
    vatPct: pricing.vatPct,
    vat: fromCents(vatCents),
    total: fromCents(totalCents),
    fees,
    feeTotal: fromCents(feeCents),
    platformNet: fromCents(netCents - feeCents),
    views,
    cpm: views > 0 ? fromCents(roundHalfUp((netCents * 1000) / views)) : 0,
  };
}

/** Check edited parameters. Returns a list of problem codes; empty means valid. */
export function validatePricing(p) {
  const problems = [];
  const positive = (n) => Number.isFinite(Number(n)) && Number(n) > 0;
  if (!positive(p.base)) problems.push('base');
  for (const t of ['A', 'B', 'C']) if (!positive(p.tier?.[t])) problems.push('tier.' + t);
  for (const d of DURATIONS) if (!positive(p.duration?.[d])) problems.push('duration.' + d);
  if (!Array.isArray(p.volume)) problems.push('volume');
  else {
    p.volume.forEach((v, i) => {
      if (!Number.isInteger(Number(v.min)) || Number(v.min) < 1) problems.push(`volume.${i}.min`);
      if (!(Number(v.pct) >= 0 && Number(v.pct) < 100)) problems.push(`volume.${i}.pct`);
      if (i > 0 && Number(v.min) <= Number(p.volume[i - 1].min)) problems.push(`volume.${i}.min`);
    });
  }
  if (!(Number(p.vatPct) >= 0 && Number(p.vatPct) <= 100)) problems.push('vatPct');
  if (!(Number(p.pharmacySharePct) >= 0 && Number(p.pharmacySharePct) <= 100)) problems.push('pharmacySharePct');
  if (!(Number(p.screenRent ?? 15) >= 0)) problems.push('screenRent');
  if (!Number.isInteger(Number(p.capacity)) || Number(p.capacity) < 60 || Number(p.capacity) > 3600) problems.push('capacity');
  return [...new Set(problems)];
}

/** Ad-seconds per hour that one booking takes on a screen. */
export const bookingLoad = (playsPerHour, seconds) => Number(playsPerHour) * Number(seconds);

/** Would a booking still fit on a screen that already carries `load` ad-seconds an hour? */
export const fitsCapacity = (load, playsPerHour, seconds, pricing = DEFAULT_PRICING) =>
  load + bookingLoad(playsPerHour, seconds) <= pricing.capacity;
