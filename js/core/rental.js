// Screen rental: a pharmacy may rent a screen from the platform. The rent is taken out of
// what the pharmacy earns and never exceeds it, so the pharmacy owes nothing.
// Pure functions, covered by tests/rental.test.js.

import { addDays, diffDays } from './dates.js';

const cents = (v) => Math.round(v * 100);

/** Share of a campaign fee that falls in the 30 days starting on `from`. */
export function feeInMonth(fee, start, end, from) {
  const to = addDays(from, 29);
  const first = start > from ? start : from;
  const last = end < to ? end : to;
  if (first > last) return 0;
  return cents((fee * (diffDays(first, last) + 1)) / (diffDays(start, end) + 1)) / 100;
}

export function rentalSummary(income, rentedScreens, rentPerScreen) {
  const rent = cents(rentedScreens * rentPerScreen);
  const earned = cents(income);
  const charged = Math.min(rent, earned);
  return { rent: rent / 100, charged: charged / 100, payout: (earned - charged) / 100 };
}
