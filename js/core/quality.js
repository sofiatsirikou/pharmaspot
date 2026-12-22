// Quality score of a display point (one screen in one pharmacy). Pure functions.
//
// score (0-100) = footfall (up to 45) + position (up to 20) + size (up to 10)
//               + area type (up to 15) + opening hours (up to 10)
// Tier A from 72 points, tier B from 52, otherwise C. The tier drives the price.

export const POSITIONS = ['counter', 'waiting', 'window'];
export const AREAS = ['hospital', 'centre', 'commercial', 'tourist', 'residential'];
export const TIERS = ['A', 'B', 'C'];

export const QUALITY = {
  footfallMax: 45,
  footfallFull: 400, // visitors a day that earn the full footfall points
  position: { counter: 20, waiting: 16, window: 12 },
  positionMax: 20,
  sizeMax: 10,
  area: { hospital: 15, centre: 13, commercial: 12, tourist: 10, residential: 8 },
  areaMax: 15,
  hoursMax: 10,
  hoursFull: 84, // opening hours a week that earn the full hours points
  tierA: 72,
  tierB: 52,
};

// Share of visitors who get a clear look at the screen, by where it hangs.
const VIEW_RATE = { counter: 0.9, waiting: 0.75, window: 0.6 };
// Average minutes a visitor spends inside the pharmacy.
export const DWELL_MINUTES = 6;

export function sizePoints(inches) {
  const size = Number(inches) || 0;
  if (size >= 55) return 10;
  if (size >= 50) return 9;
  if (size >= 43) return 8;
  if (size >= 32) return 6;
  if (size >= 24) return 4;
  return 3;
}

export const footfallPoints = (visitorsPerDay) =>
  Math.round(Math.min(Math.max(Number(visitorsPerDay) || 0, 0) / QUALITY.footfallFull, 1) * QUALITY.footfallMax);

export const hoursPoints = (hoursPerWeek) =>
  Math.round(Math.min(Math.max(Number(hoursPerWeek) || 0, 0) / QUALITY.hoursFull, 1) * QUALITY.hoursMax);

export const tierOf = (score) => (score >= QUALITY.tierA ? 'A' : score >= QUALITY.tierB ? 'B' : 'C');

/** Days a week the pharmacy is open, estimated from its weekly opening hours. */
export const openDays = (hoursPerWeek) => Math.min(7, Math.max(5, Math.floor((Number(hoursPerWeek) || 0) / 9.5)));

/** People a week who get a clear look at this screen. */
export function weeklyAudience(screen, pharmacy) {
  const rate = VIEW_RATE[screen.position] ?? VIEW_RATE.window;
  return Math.round((Number(pharmacy.visitors) || 0) * openDays(pharmacy.hoursPerWeek) * rate);
}

/**
 * Share of the audience that sees a spot at least once during a visit,
 * for a spot that plays `playsPerHour` times an hour.
 */
export const exposure = (playsPerHour) => 1 - Math.exp(-(Number(playsPerHour) || 0) * (DWELL_MINUTES / 60));

/** Estimated views a week for one spot on one screen. */
export const weeklyViews = (audience, playsPerHour) => Math.round(audience * exposure(playsPerHour));

/**
 * Score one screen.
 * @returns {{score:number, tier:'A'|'B'|'C', parts:{footfall,position,size,area,hours}, audience:number}}
 */
export function scoreScreen(screen, pharmacy) {
  const parts = {
    footfall: footfallPoints(pharmacy.visitors),
    position: QUALITY.position[screen.position] ?? QUALITY.position.window,
    size: sizePoints(screen.size),
    area: QUALITY.area[pharmacy.area] ?? QUALITY.area.residential,
    hours: hoursPoints(pharmacy.hoursPerWeek),
  };
  const score = parts.footfall + parts.position + parts.size + parts.area + parts.hours;
  return { score, tier: tierOf(score), parts, audience: weeklyAudience(screen, pharmacy) };
}

export const PART_MAX = {
  footfall: QUALITY.footfallMax,
  position: QUALITY.positionMax,
  size: QUALITY.sizeMax,
  area: QUALITY.areaMax,
  hours: QUALITY.hoursMax,
};
