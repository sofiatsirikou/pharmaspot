import test from 'node:test';
import assert from 'node:assert/strict';
import { feeInMonth, rentalSummary } from '../js/core/rental.js';

test('rent is taken from the income and never exceeds it', () => {
  assert.deepEqual(rentalSummary(60, 1, 15), { rent: 15, charged: 15, payout: 45 });
  assert.deepEqual(rentalSummary(10, 1, 15), { rent: 15, charged: 10, payout: 0 });
  assert.deepEqual(rentalSummary(60, 0, 15), { rent: 0, charged: 0, payout: 60 });
});

test('a fee is spread over the days of its campaign', () => {
  assert.equal(feeInMonth(60, '2026-01-01', '2026-02-29', '2026-01-01'), 30);
  assert.equal(feeInMonth(60, '2026-03-01', '2026-03-10', '2026-01-01'), 0);
});
