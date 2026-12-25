import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildSeed } from '../js/seed.js';
import {
  DEMO_PASSWORD, ADMIN_EMAIL, buildAccounts, accountFor, accountByEmail, authenticate, normaliseEmail,
} from '../js/core/auth.js';

const seed = buildSeed('2026-12-22');
const accounts = buildAccounts(seed);

test('there is one account for the owner, one per company and one per pharmacy', () => {
  assert.equal(accounts.length, 1 + seed.companies.length + seed.pharmacies.length);
  assert.equal(accounts.filter((a) => a.role === 'admin').length, 1);
  assert.equal(accounts.filter((a) => a.role === 'advertiser').length, seed.companies.length);
  assert.equal(accounts.filter((a) => a.role === 'pharmacy').length, seed.pharmacies.length);
});

test('every address is unique, plain ASCII and under the reserved .example domain', () => {
  const emails = accounts.map((a) => a.email);
  assert.equal(new Set(emails).size, emails.length);
  for (const email of emails) assert.match(email, /^[a-z0-9-]+@[a-z0-9-]+\.example$/);
});

test('every account points at a company or pharmacy that exists', () => {
  for (const a of accounts) {
    if (a.role === 'advertiser') assert.ok(seed.companies.some((c) => c.id === a.id), a.email);
    if (a.role === 'pharmacy') assert.ok(seed.pharmacies.some((p) => p.id === a.id), a.email);
    if (a.role === 'admin') assert.equal(a.id, 'admin');
  }
});

test('the right e-mail and password sign in to the right side', () => {
  const admin = authenticate(accounts, ADMIN_EMAIL, DEMO_PASSWORD);
  assert.equal(admin.ok, true);
  assert.equal(admin.account.role, 'admin');

  const buyer = authenticate(accounts, 'marketing@kyklos.example', DEMO_PASSWORD);
  assert.deepEqual(buyer.account, { email: 'marketing@kyklos.example', role: 'advertiser', id: 'kyklos' });

  const pharmacy = authenticate(accounts, 'volos@farmakeia.example', DEMO_PASSWORD);
  assert.deepEqual(pharmacy.account, { email: 'volos@farmakeia.example', role: 'pharmacy', id: 'volos' });
});

test('a buyer account never opens the administrator side', () => {
  for (const a of accounts.filter((x) => x.role !== 'admin')) {
    assert.notEqual(authenticate(accounts, a.email, DEMO_PASSWORD).account.role, 'admin');
  }
});

test('the e-mail ignores case and surrounding spaces; the password does not', () => {
  assert.equal(authenticate(accounts, '  Marketing@Kyklos.Example ', DEMO_PASSWORD).ok, true);
  assert.equal(authenticate(accounts, ADMIN_EMAIL, DEMO_PASSWORD.toUpperCase()).ok, false);
  assert.equal(authenticate(accounts, ADMIN_EMAIL, ` ${DEMO_PASSWORD}`).ok, false);
  assert.equal(normaliseEmail('  A@B.Example '), 'a@b.example');
});

test('a wrong password and an unknown e-mail give the same answer', () => {
  const wrongPassword = authenticate(accounts, ADMIN_EMAIL, 'letmein');
  const unknownEmail = authenticate(accounts, 'nobody@pharmscreen.example', DEMO_PASSWORD);
  assert.deepEqual(wrongPassword, { ok: false, reason: 'no-match' });
  assert.deepEqual(unknownEmail, wrongPassword);
});

test('missing fields are reported before anything is compared', () => {
  assert.equal(authenticate(accounts, '', DEMO_PASSWORD).reason, 'email-missing');
  assert.equal(authenticate(accounts, '   ', DEMO_PASSWORD).reason, 'email-missing');
  assert.equal(authenticate(accounts, ADMIN_EMAIL, '').reason, 'password-missing');
  assert.equal(authenticate(accounts, null, null).reason, 'email-missing');
});

test('accounts can be found by role and by e-mail', () => {
  assert.equal(accountFor(accounts, 'admin').email, ADMIN_EMAIL);
  assert.equal(accountFor(accounts, 'advertiser', 'elaia').email, 'marketing@elaia.example');
  assert.equal(accountFor(accounts, 'pharmacy', 'rodos').email, 'rodos@farmakeia.example');
  assert.equal(accountFor(accounts, 'pharmacy', 'nowhere'), null);
  assert.equal(accountByEmail(accounts, 'VOLOS@farmakeia.example').id, 'volos');
  assert.equal(accountByEmail(accounts, 'x@y.example'), null);
});

test('with no data there is still the owner account', () => {
  assert.deepEqual(buildAccounts(), [{ email: ADMIN_EMAIL, role: 'admin', id: 'admin' }]);
});
