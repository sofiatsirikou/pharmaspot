import test from 'node:test';
import assert from 'node:assert/strict';
import {
  phaseOf, progressStep, decisionSummary, airingScreenIds, holdsScreen, peakLoad, playsOn,
  buildLoop, loopSeconds, scheduledPlays, elapsedShare,
} from '../js/core/schedule.js';

const today = '2026-06-15';
const camp = (over = {}) => ({
  id: 'c1', status: 'approved', paid: true, start: '2026-06-10', end: '2026-06-30', freq: 4, duration: 15,
  screenIds: ['s1', 's2', 's3'],
  decisions: { p1: { status: 'accepted' }, p2: { status: 'declined' }, p3: { status: 'pending' } },
  ...over,
});
const pharmacyOf = (screenId) => ({ s1: 'p1', s2: 'p2', s3: 'p3' }[screenId]);

test('phases follow status, payment and dates', () => {
  assert.equal(phaseOf(camp({ status: 'draft' }), today), 'draft');
  assert.equal(phaseOf(camp({ status: 'review' }), today), 'review');
  assert.equal(phaseOf(camp({ status: 'rejected' }), today), 'rejected');
  assert.equal(phaseOf(camp({ paid: false }), today), 'awaiting_payment');
  assert.equal(phaseOf(camp({ start: '2026-06-20' }), today), 'scheduled');
  assert.equal(phaseOf(camp(), today), 'live');
  assert.equal(phaseOf(camp({ start: today, end: today }), today), 'live');
  assert.equal(phaseOf(camp({ start: '2026-05-01', end: '2026-06-14' }), today), 'ended');
});

test('progress bar has five steps', () => {
  assert.equal(progressStep(camp({ status: 'draft' }), today), 1);
  assert.equal(progressStep(camp({ status: 'review' }), today), 2);
  assert.equal(progressStep(camp({ paid: false }), today), 3, 'a pharmacy has not answered yet');
  assert.equal(progressStep(camp({ paid: false, decisions: { p1: { status: 'accepted' } } }), today), 4);
  assert.equal(progressStep(camp(), today), 5);
});

test('decisions are counted', () => {
  assert.deepEqual(decisionSummary(camp()), { pending: 1, accepted: 1, declined: 1, dropped: 0, total: 3 });
});

test('a campaign airs only where the pharmacy accepted', () => {
  assert.deepEqual(airingScreenIds(camp(), pharmacyOf), ['s1']);
  assert.equal(playsOn(camp(), 's1', 'p1', today), true);
  assert.equal(playsOn(camp(), 's2', 'p2', today), false);
  assert.equal(playsOn(camp(), 's3', 'p3', today), false);
  assert.equal(playsOn(camp({ paid: false }), 's1', 'p1', today), false);
  assert.equal(playsOn(camp(), 's1', 'p1', '2026-07-01'), false);
});

test('inventory: who holds airtime on a screen', () => {
  assert.equal(holdsScreen(camp({ status: 'draft' }), 's1', 'p1'), false);
  assert.equal(holdsScreen(camp({ status: 'rejected' }), 's1', 'p1'), false);
  assert.equal(holdsScreen(camp({ status: 'review', decisions: {} }), 's1', 'p1'), true);
  assert.equal(holdsScreen(camp({ paid: false }), 's3', 'p3'), true, 'approved, waiting for the pharmacy');
  assert.equal(holdsScreen(camp({ paid: false }), 's2', 'p2'), false, 'declined');
  assert.equal(holdsScreen(camp(), 's3', 'p3'), false, 'paid without this pharmacy');
  assert.equal(holdsScreen(camp(), 's9', 'p1'), false);
});

test('peak load is the busiest day of the range', () => {
  const all = { p1: { status: 'accepted' } };
  const campaigns = [
    { id: 'a', status: 'approved', paid: true, start: '2026-06-01', end: '2026-06-10', freq: 12, duration: 30, screenIds: ['s1'], decisions: all },
    { id: 'b', status: 'approved', paid: true, start: '2026-06-08', end: '2026-06-20', freq: 12, duration: 20, screenIds: ['s1'], decisions: all },
    { id: 'c', status: 'review', paid: false, start: '2026-06-15', end: '2026-06-25', freq: 4, duration: 10, screenIds: ['s1'], decisions: {} },
  ];
  assert.equal(peakLoad('s1', 'p1', '2026-06-01', '2026-06-07', campaigns), 360);
  assert.equal(peakLoad('s1', 'p1', '2026-06-01', '2026-06-30', campaigns), 600, 'a and b overlap on 8-10 June');
  assert.equal(peakLoad('s1', 'p1', '2026-06-12', '2026-06-30', campaigns), 280, 'b and c overlap');
  assert.equal(peakLoad('s1', 'p1', '2026-06-21', '2026-06-30', campaigns), 40);
  assert.equal(peakLoad('s1', 'p1', '2026-07-01', '2026-07-30', campaigns), 0);
  assert.equal(peakLoad('s1', 'p1', '2026-06-01', '2026-06-30', campaigns, 'a'), 280, 'a campaign does not block itself');
  assert.equal(peakLoad('s2', 'p1', '2026-06-01', '2026-06-30', campaigns), 0);
});

test('play loop: each spot appears as often as its frequency, spread out', () => {
  const loop = buildLoop([{ id: 'x', freq: 6, duration: 15 }, { id: 'y', freq: 2, duration: 10 }], 5);
  const spots = loop.filter((i) => i.type === 'spot');
  assert.equal(spots.filter((i) => i.id === 'x').length, 6);
  assert.equal(spots.filter((i) => i.id === 'y').length, 2);
  const order = spots.map((i) => i.id).join('');
  assert.equal(order, 'xxyxxxyx', 'the rarer spot is spread through the hour');
  assert.equal(loop.filter((i) => i.type === 'tip').length, 2, 'a health tip after every three spots');
  assert.equal(loopSeconds(loop), 6 * 15 + 2 * 10 + 2 * 8);
});

test('play loop: equal frequencies alternate, empty screens show tips', () => {
  const loop = buildLoop([{ id: 'a', freq: 4, duration: 10 }, { id: 'b', freq: 4, duration: 10 }], 0);
  assert.equal(loop.map((i) => i.id).join(''), 'abababab');
  const idle = buildLoop([], 6);
  assert.equal(idle.length, 4);
  assert.ok(idle.every((i) => i.type === 'tip'));
  assert.deepEqual(buildLoop([], 0), []);
  const single = buildLoop([{ id: 'a', freq: 2, duration: 10 }], 3);
  assert.equal(single.filter((i) => i.type === 'tip').length, 1, 'even a short loop gets one tip');
});

test('scheduled plays are the plan up to today', () => {
  // 6 days on air x 10 opening hours a day x 4 plays an hour
  assert.equal(scheduledPlays(camp(), 70, today), 240);
  assert.equal(scheduledPlays(camp({ start: '2026-06-20' }), 70, today), 0);
  assert.equal(scheduledPlays(camp({ paid: false }), 70, today), 0);
  assert.equal(scheduledPlays(camp({ start: '2026-06-01', end: '2026-06-07' }), 70, today), 280, 'stops at the end date');
});

test('elapsed share of a campaign', () => {
  assert.equal(elapsedShare(camp({ start: '2026-06-20' }), today), 0);
  assert.equal(elapsedShare(camp({ start: '2026-06-01', end: '2026-06-10' }), today), 1);
  assert.equal(elapsedShare(camp({ start: '2026-06-15', end: '2026-06-24' }), today), 0.1);
});
