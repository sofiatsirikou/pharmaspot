import test from 'node:test';
import assert from 'node:assert/strict';
import { segmentOf, exclusivityHolder } from '../js/core/segments.js';

const of = (id) => id.split('-')[0];
const campaign = { id: 'a', companyId: 'x', status: 'review', start: '2026-01-01', end: '2026-01-31', screenIds: ['p-1'], decisions: {}, creative: { category: 'cosmetic', segment: 'suncare' } };
const plan = { companyId: 'y', segment: 'suncare', start: '2026-01-15', end: '2026-02-10' };

test('another company cannot take the same product type in a pharmacy', () => {
  assert.equal(exclusivityHolder('p', plan, [campaign], of)?.id, 'a');
});

test('the place is free for other types, other dates, the same company or a rejected campaign', () => {
  assert.equal(exclusivityHolder('p', { ...plan, segment: 'oral' }, [campaign], of), null);
  assert.equal(exclusivityHolder('p', { ...plan, start: '2026-02-01' }, [campaign], of), null);
  assert.equal(exclusivityHolder('p', { ...plan, companyId: 'x' }, [campaign], of), null);
  assert.equal(exclusivityHolder('p', plan, [{ ...campaign, status: 'rejected' }], of), null);
  assert.equal(exclusivityHolder('q', plan, [campaign], of), null);
});

test('awareness spots have no product type', () => {
  assert.equal(segmentOf({ category: 'awareness' }), null);
  assert.equal(segmentOf({ category: 'otc' }), 'pain');
});
