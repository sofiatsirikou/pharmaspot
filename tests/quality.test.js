import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreScreen, tierOf, sizePoints, footfallPoints, hoursPoints, weeklyAudience, exposure, openDays, PART_MAX } from '../js/core/quality.js';

test('score is the sum of its five parts and never above 100', () => {
  const best = scoreScreen({ position: 'counter', size: 55 }, { visitors: 900, area: 'hospital', hoursPerWeek: 168 });
  assert.deepEqual(best.parts, { footfall: 45, position: 20, size: 10, area: 15, hours: 10 });
  assert.equal(best.score, 100);
  assert.equal(best.tier, 'A');
  assert.equal(Object.values(PART_MAX).reduce((a, b) => a + b, 0), 100);
});

test('position points: counter 20, waiting 16, window 12', () => {
  const ph = { visitors: 200, area: 'commercial', hoursPerWeek: 48 };
  assert.equal(scoreScreen({ position: 'counter', size: 32 }, ph).parts.position, 20);
  assert.equal(scoreScreen({ position: 'waiting', size: 32 }, ph).parts.position, 16);
  assert.equal(scoreScreen({ position: 'window', size: 32 }, ph).parts.position, 12);
});

test('tiers: A from 72, B from 52, otherwise C', () => {
  assert.equal(tierOf(100), 'A');
  assert.equal(tierOf(72), 'A');
  assert.equal(tierOf(71), 'B');
  assert.equal(tierOf(52), 'B');
  assert.equal(tierOf(51), 'C');
  assert.equal(tierOf(0), 'C');
});

test('part scales', () => {
  assert.equal(footfallPoints(0), 0);
  assert.equal(footfallPoints(200), 23); // 22.5 rounds up
  assert.equal(footfallPoints(400), 45);
  assert.equal(footfallPoints(4000), 45);
  assert.equal(sizePoints(22), 3);
  assert.equal(sizePoints(32), 6);
  assert.equal(sizePoints(43), 8);
  assert.equal(sizePoints(55), 10);
  assert.equal(hoursPoints(42), 5);
  assert.equal(hoursPoints(84), 10);
  assert.equal(hoursPoints(168), 10);
});

test('a small neighbourhood screen lands in tier C, a mid one in B', () => {
  const small = scoreScreen({ position: 'window', size: 32 }, { visitors: 120, area: 'residential', hoursPerWeek: 44 });
  assert.equal(small.score, 14 + 12 + 6 + 8 + 5);
  assert.equal(small.tier, 'C');
  const mid = scoreScreen({ position: 'waiting', size: 43 }, { visitors: 220, area: 'commercial', hoursPerWeek: 50 });
  assert.equal(mid.score, 25 + 16 + 8 + 12 + 6);
  assert.equal(mid.tier, 'B');
});

test('audience and exposure', () => {
  assert.equal(openDays(40), 5);
  assert.equal(openDays(60), 6);
  assert.equal(openDays(168), 7);
  assert.equal(weeklyAudience({ position: 'counter' }, { visitors: 300, hoursPerWeek: 60 }), 1620); // 300 x 6 x 0.9
  assert.equal(weeklyAudience({ position: 'window' }, { visitors: 300, hoursPerWeek: 60 }), 1080);
  assert.ok(exposure(2) < exposure(4) && exposure(4) < exposure(12));
  assert.ok(exposure(12) < 1);
  assert.equal(exposure(0), 0);
});
