// Campaign life cycle, screen inventory and the play loop of a screen. Pure functions,
// covered by tests/schedule.test.js.

import { diffDays, daysInRange } from './dates.js';

export const PHASES = ['draft', 'review', 'rejected', 'awaiting_payment', 'scheduled', 'live', 'ended'];

/**
 * Phase a campaign is in, from its stored status, payment and dates.
 * Stored status is one of: draft, review, rejected, approved.
 */
export function phaseOf(campaign, today) {
  if (campaign.status === 'draft' || campaign.status === 'review' || campaign.status === 'rejected') return campaign.status;
  if (today > campaign.end) return 'ended';
  if (!campaign.paid) return 'awaiting_payment';
  return today < campaign.start ? 'scheduled' : 'live';
}

/** Step 1-5 of the progress bar: create, review, pharmacies, payment, on air. */
export function progressStep(campaign, today) {
  const phase = phaseOf(campaign, today);
  if (phase === 'draft') return 1;
  if (phase === 'review' || phase === 'rejected') return 2;
  if (phase === 'awaiting_payment') return decisionSummary(campaign).pending > 0 ? 3 : 4;
  return 5;
}

/** Count pharmacy answers. Decisions: pending, accepted, declined, dropped (not answered before payment). */
export function decisionSummary(campaign) {
  const summary = { pending: 0, accepted: 0, declined: 0, dropped: 0, total: 0 };
  for (const d of Object.values(campaign.decisions || {})) {
    summary[d.status] = (summary[d.status] || 0) + 1;
    summary.total += 1;
  }
  return summary;
}

const decisionOf = (campaign, pharmacyId) => campaign.decisions?.[pharmacyId]?.status;

/**
 * Screens a campaign really airs on: those whose pharmacy accepted.
 * @param screenIndex Map or object: screenId -> {id, pharmacyId}
 */
export function airingScreenIds(campaign, pharmacyOfScreen) {
  return (campaign.screenIds || []).filter((id) => decisionOf(campaign, pharmacyOfScreen(id)) === 'accepted');
}

/** Does the campaign occupy airtime on this screen (requested and not refused)? */
export function holdsScreen(campaign, screenId, pharmacyId) {
  if (campaign.status !== 'review' && campaign.status !== 'approved') return false;
  if (!(campaign.screenIds || []).includes(screenId)) return false;
  if (campaign.status === 'review') return true;
  const decision = decisionOf(campaign, pharmacyId);
  if (decision === 'declined' || decision === 'dropped') return false;
  return campaign.paid ? decision === 'accepted' : true;
}

/**
 * Highest ad-seconds per hour booked on a screen on any day of a date range.
 * A campaign needs {freq, duration, start, end} besides the fields above.
 */
export function peakLoad(screenId, pharmacyId, start, end, campaigns, excludeId = null) {
  const holders = campaigns.filter((c) =>
    c.id !== excludeId && holdsScreen(c, screenId, pharmacyId) && c.start <= end && start <= c.end);
  if (!holders.length) return 0;
  // The load only rises on the first day of the range or on a day a campaign starts.
  const days = new Set([start]);
  for (const c of holders) if (c.start > start) days.add(c.start);
  let peak = 0;
  for (const day of days) {
    let load = 0;
    for (const c of holders) if (c.start <= day && day <= c.end) load += c.freq * c.duration;
    if (load > peak) peak = load;
  }
  return peak;
}

/** Ad-seconds per hour airing on a screen on one day (paid, accepted, within dates). */
export function loadOn(screenId, pharmacyId, day, campaigns) {
  return peakLoad(screenId, pharmacyId, day, day, campaigns);
}

/** Does the campaign play on this screen on this day? */
export function playsOn(campaign, screenId, pharmacyId, today) {
  return phaseOf(campaign, today) === 'live'
    && (campaign.screenIds || []).includes(screenId)
    && decisionOf(campaign, pharmacyId) === 'accepted';
}

/**
 * One hour of a screen, as an ordered loop.
 * Each spot appears `freq` times, spread evenly; a health tip follows every few spots.
 * @param spots [{id, freq, duration}]
 * @returns [{type:'spot', id, duration} | {type:'tip', index, duration}]
 */
export function buildLoop(spots, tipCount = 0, { tipEvery = 3, tipDuration = 8 } = {}) {
  const plays = [];
  spots.forEach((spot, i) => {
    const freq = Math.max(0, Math.round(spot.freq));
    for (let k = 0; k < freq; k++) plays.push({ at: (k + 0.5) / freq + i * 1e-4, spot });
  });
  plays.sort((a, b) => a.at - b.at);

  const loop = [];
  let tip = 0;
  plays.forEach((play, n) => {
    loop.push({ type: 'spot', id: play.spot.id, duration: play.spot.duration });
    if (tipCount > 0 && (n + 1) % tipEvery === 0) loop.push({ type: 'tip', index: tip++ % tipCount, duration: tipDuration });
  });
  if (tipCount > 0 && !loop.some((item) => item.type === 'tip')) {
    const fill = plays.length ? 1 : Math.min(tipCount, 4);
    for (let i = 0; i < fill; i++) loop.push({ type: 'tip', index: i, duration: tipDuration });
  }
  return loop;
}

/** Total seconds of a loop. */
export const loopSeconds = (loop) => loop.reduce((sum, item) => sum + item.duration, 0);

/**
 * Plays the schedule calls for on one screen up to today. This is the plan, not a measurement.
 * @param hoursPerWeek opening hours of the pharmacy
 */
export function scheduledPlays(campaign, hoursPerWeek, today) {
  if (!campaign.paid || today < campaign.start) return 0;
  const until = today > campaign.end ? campaign.end : today;
  const days = daysInRange(campaign.start, until);
  return Math.round(days * (hoursPerWeek / 7) * campaign.freq);
}

/** Share of the campaign's days that have passed, from 0 to 1. */
export function elapsedShare(campaign, today) {
  if (today < campaign.start) return 0;
  if (today >= campaign.end) return 1;
  return (diffDays(campaign.start, today) + 1) / daysInRange(campaign.start, campaign.end);
}
