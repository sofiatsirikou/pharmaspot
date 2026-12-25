// Demo sign-in.
//
// PharmScreen is a static site: there is no server that could keep a secret. Signing in
// therefore separates the three sides of the marketplace (the platform owner, the companies
// that buy airtime, the pharmacies) but it protects nothing. The accounts and their shared
// password are printed on the sign-in page, and the README says the same.

export const DEMO_PASSWORD = 'demo2026';
export const ADMIN_EMAIL = 'admin@pharmscreen.example';

/** E-mail addresses are compared without case and without surrounding spaces. */
export const normaliseEmail = (value) => String(value ?? '').trim().toLowerCase();

/**
 * One account for the platform owner, one per company and one per pharmacy.
 * Every address ends in ".example", a top-level domain reserved for examples.
 */
export function buildAccounts({ companies = [], pharmacies = [] } = {}) {
  return [
    { email: ADMIN_EMAIL, role: 'admin', id: 'admin' },
    ...companies.map((c) => ({ email: `marketing@${c.id}.example`, role: 'advertiser', id: c.id })),
    ...pharmacies.map((p) => ({ email: `${p.id}@farmakeia.example`, role: 'pharmacy', id: p.id })),
  ];
}

/** The account of a company, a pharmacy or the administrator. */
export function accountFor(accounts, role, id) {
  return accounts.find((a) => a.role === role && (role === 'admin' || a.id === id)) || null;
}

export const accountByEmail = (accounts, email) =>
  accounts.find((a) => a.email === normaliseEmail(email)) || null;

/**
 * Check an e-mail and a password against the demo accounts.
 * @returns {{ok: true, account: object} | {ok: false, reason: 'email-missing'|'password-missing'|'no-match'}}
 * A wrong e-mail and a wrong password give the same answer, as a real sign-in would.
 */
export function authenticate(accounts, email, password) {
  if (!normaliseEmail(email)) return { ok: false, reason: 'email-missing' };
  if (!password) return { ok: false, reason: 'password-missing' };
  const account = accountByEmail(accounts, email);
  if (!account || String(password) !== DEMO_PASSWORD) return { ok: false, reason: 'no-match' };
  return { ok: true, account };
}
