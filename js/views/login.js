// "#/login": the sign-in page. The administrator (who owns the platform and sells the
// airtime), the advertisers (who buy it) and the pharmacies each sign in to their own side.
// It is a demo sign-in: see core/auth.js for what it does and does not do.

import { route, go, setRegion, currentRoute } from '../router.js';
import { state, accounts, accountOf, setActor, company, pharmacy, screens, liveCampaignsOn } from '../store.js';
import { on, onChange, onInput, onSubmit, esc, icon, toast, screenSpec } from '../ui.js';
import { tr, L } from '../i18n.js';
import { bezel } from '../spot.js';
import { mountMiniPlayers } from '../player.js';
import { REGIONS } from '../seed.js';
import { authenticate, accountByEmail, DEMO_PASSWORD, ADMIN_EMAIL } from '../core/auth.js';

const TAGLINE = ['Κάθε φαρμακείο, μια οθόνη. Κάθε οθόνη, μια ευκαιρία.', 'Every pharmacy, a screen. Every screen, an opportunity.'];

// What the visitor has typed. It lives here, not in the saved state: nothing typed into the
// password box is ever written to storage.
const draft = { email: '', password: '', show: false, error: '', filled: null, picked: { advertiser: 'kyklos', pharmacy: 'volos' } };
let prefilledFor = null;

const nameOf = (account) => {
  if (account.role === 'advertiser') return company(account.id)?.name || account.id;
  if (account.role === 'pharmacy') return L(pharmacy(account.id)?.name || [account.id, account.id]);
  return tr('Διαχειριστής δικτύου', 'Network administrator');
};

/** A landscape screen that is on air right now, for the picture next to the form. */
function liveScreen() {
  return screens()
    .filter((s) => s.orientation === 'landscape' && liveCampaignsOn(s.id).length)
    .sort((a, b) => liveCampaignsOn(b.id).length - liveCampaignsOn(a.id).length || b.quality.score - a.quality.score)[0] || null;
}

const ERRORS = {
  'email-missing': ['Γράψε το email του λογαριασμού.', 'Enter the e-mail of the account.'],
  'password-missing': ['Γράψε τον κωδικό.', 'Enter the password.'],
  'no-match': ['Το email ή ο κωδικός δεν ταιριάζουν με λογαριασμό. Οι λογαριασμοί demo και ο κωδικός τους είναι από κάτω.', 'The e-mail or the password does not match an account. The demo accounts and their password are listed below.'],
};

const errorHtml = () => (draft.error
  ? `<p class="note note--error login__error">${icon('alert')}<span>${esc(L(ERRORS[draft.error]))}</span></p>`
  : '');

const filledHtml = () => (draft.filled
  ? `<p class="login__filled">${icon('check')}<span>${esc(tr('Συμπληρώθηκε ο λογαριασμός', 'Filled in the account of'))}: <b>${esc(nameOf(draft.filled))}</b>. ${esc(tr('Πάτησε «Σύνδεση».', 'Press "Sign in".'))}</span></p>`
  : '');

function demoRow({ role, ico, title, text, control }) {
  return `<li class="demoacct">
    <span class="demoacct__icon">${icon(ico)}</span>
    <div class="demoacct__body">
      <b>${esc(title)}</b>
      <span>${esc(text)}</span>
    </div>
    <div class="demoacct__pick">
      ${control}
      <button type="button" class="btn btn--small" data-action="fill-account" data-role="${role}">${esc(tr('Συμπλήρωσε', 'Fill in'))}</button>
    </div>
  </li>`;
}

function demoAccounts() {
  const companies = state.companies.map((c) =>
    `<option value="${esc(c.id)}" ${draft.picked.advertiser === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  const pharmacies = Object.keys(REGIONS).map((regionId) => {
    const options = state.pharmacies.filter((p) => p.region === regionId).map((p) =>
      `<option value="${esc(p.id)}" ${draft.picked.pharmacy === p.id ? 'selected' : ''}>${esc(L(p.name))}, ${esc(L(p.city))}</option>`).join('');
    return options ? `<optgroup label="${esc(L(REGIONS[regionId]))}">${options}</optgroup>` : '';
  }).join('');

  return `<section class="login__demo" aria-labelledby="demo-accounts">
    <h3 id="demo-accounts">${esc(tr('Λογαριασμοί demo', 'Demo accounts'))}</h3>
    <p>${esc(tr('Δεν γίνεται εγγραφή: το demo έχει έτοιμους λογαριασμούς. Διάλεξε έναν και η φόρμα συμπληρώνεται.', 'There is no sign-up: the demo comes with ready-made accounts. Pick one and the form fills itself.'))}
      ${esc(tr('Κωδικός για όλους', 'Password for all of them'))}: <code class="login__pass">${esc(DEMO_PASSWORD)}</code></p>
    <ul class="demoaccts">
      ${demoRow({
        role: 'admin', ico: 'shield', title: tr('Διαχειριστής δικτύου', 'Network administrator'),
        text: tr('Έχει την πλατφόρμα και πουλά τον χρόνο προβολής: ελέγχει κάθε σποτ και ορίζει τις τιμές.', 'Owns the platform and sells the airtime: reviews every spot and sets the prices.'),
        control: `<span class="demoacct__mail">${esc(ADMIN_EMAIL)}</span>`,
      })}
      ${demoRow({
        role: 'advertiser', ico: 'megaphone', title: tr('Διαφημιζόμενος', 'Advertiser'),
        text: tr('Αγοράζει χρόνο προβολής: φτιάχνει σποτ, κλείνει οθόνες και πληρώνει.', 'Buys airtime: makes spots, books screens and pays.'),
        control: `<select class="select" data-change="demo-pick" data-role="advertiser" aria-label="${esc(tr('Εταιρεία', 'Company'))}">${companies}</select>`,
      })}
      ${demoRow({
        role: 'pharmacy', ico: 'store', title: tr('Φαρμακείο', 'Pharmacy'),
        text: tr('Εγκρίνει τι παίζει στις οθόνες του και εισπράττει αμοιβή χώρου.', 'Approves what plays on its screens and earns a space fee.'),
        control: `<select class="select" data-change="demo-pick" data-role="pharmacy" aria-label="${esc(tr('Φαρμακείο', 'Pharmacy'))}">${pharmacies}</select>`,
      })}
    </ul>
  </section>`;
}

function render(params, query) {
  // "#/login?as=<e-mail>" arrives from the "sign in as ..." shortcuts inside the app.
  if (query.as && query.as !== prefilledFor) {
    prefilledFor = query.as;
    const account = accountByEmail(accounts(), query.as);
    if (account) {
      Object.assign(draft, { email: account.email, password: DEMO_PASSWORD, filled: account, error: '' });
      if (account.role !== 'admin') draft.picked[account.role] = account.id;
    }
  }

  const s = liveScreen();
  const caption = s ? `<b>${esc(tr('Παίζει τώρα', 'Playing now'))}:</b> ${esc(L(s.pharmacy.name))}, ${esc(screenSpec(s).toLowerCase())}.
    <a href="#/player/${esc(s.id)}">${esc(tr('Άνοιξε ολόκληρη την οθόνη', 'Open the full screen'))}</a>` : '';

  return `<div class="login">
    <div class="login__intro">
      <h1 class="login__title">${L(TAGLINE).split(/(?<=\.) /).map((part) => `<span>${esc(part)}</span>`).join(' ')}</h1>
      <p class="login__lede">${esc(tr(
        'Το PharmScreen είναι αγορά διαφήμισης για τις ψηφιακές οθόνες των φαρμακείων. Οι εταιρείες φτιάχνουν σποτ από πρότυπα, διαλέγουν οθόνες και πληρώνουν χρόνο προβολής. Κάθε σποτ ελέγχεται με τους κανόνες διαφήμισης προϊόντων φαρμακείου πριν παιχτεί.',
        'PharmScreen is an advertising marketplace for the digital screens inside pharmacies. Companies make spots from templates, choose screens and pay for airtime. Every spot is checked against the advertising rules for pharmacy products before it airs.'))}</p>
      ${s ? `<div class="login__screen">${bezel(`<div data-miniplayer data-screen="${esc(s.id)}" class="miniplayer"></div>`, { orientation: 'landscape', live: true, caption })}</div>` : ''}
    </div>

    <div class="login__panel">
      <h2 id="login-heading">${esc(tr('Σύνδεση', 'Sign in'))}</h2>
      <form class="login__form" data-submit="sign-in" aria-labelledby="login-heading" novalidate>
        <div class="field" id="login-email-field">
          <label class="field__label" for="login-email">Email</label>
          <input class="input" type="email" id="login-email" name="email" value="${esc(draft.email)}" data-input="login-field"
            autocomplete="username" inputmode="email" autocapitalize="none" spellcheck="false" placeholder="${esc(tr('π.χ.', 'e.g.'))} ${esc(ADMIN_EMAIL)}">
        </div>
        <div class="field" id="login-password-field">
          <label class="field__label" for="login-password">${esc(tr('Κωδικός', 'Password'))}</label>
          <div class="pwfield">
            <input class="input" type="${draft.show ? 'text' : 'password'}" id="login-password" name="password" value="${esc(draft.password)}" data-input="login-field"
              autocomplete="current-password" autocapitalize="none" spellcheck="false">
            <button type="button" class="pwfield__toggle" data-action="toggle-password" aria-pressed="${draft.show}" aria-controls="login-password">${esc(draft.show ? tr('Απόκρυψη', 'Hide') : tr('Εμφάνιση', 'Show'))}</button>
          </div>
        </div>
        <div data-region="login-error" role="alert">${errorHtml()}</div>
        <div data-region="login-filled" aria-live="polite">${filledHtml()}</div>
        <button type="submit" class="btn btn--primary btn--block" id="login-submit">${icon('login')}${esc(tr('Σύνδεση', 'Sign in'))}</button>
      </form>
      ${demoAccounts()}
      <p class="login__small">${esc(tr('Η σύνδεση είναι demo: όλα μένουν σε αυτόν τον browser και δεν στέλνεται τίποτα πουθενά. Όλες οι εταιρείες και τα φαρμακεία είναι φανταστικά.', 'Sign-in is a demo: everything stays in this browser and nothing is sent anywhere. Every company and pharmacy is fictional.'))}</p>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ actions */

function markFields() {
  const email = document.getElementById('login-email');
  const password = document.getElementById('login-password');
  if (!email || !password) return;
  const badEmail = draft.error === 'email-missing' || draft.error === 'no-match';
  const badPassword = draft.error === 'password-missing' || draft.error === 'no-match';
  document.getElementById('login-email-field').classList.toggle('field--error', badEmail);
  document.getElementById('login-password-field').classList.toggle('field--error', badPassword);
  email.setAttribute('aria-invalid', String(badEmail));
  password.setAttribute('aria-invalid', String(badPassword));
}

function showError(reason) {
  draft.error = reason;
  setRegion('login-error', errorHtml());
  markFields();
}

function fill(account) {
  if (!account) return;
  Object.assign(draft, { email: account.email, password: DEMO_PASSWORD, filled: account });
  const email = document.getElementById('login-email');
  const password = document.getElementById('login-password');
  if (email) email.value = draft.email;
  if (password) password.value = draft.password;
  showError('');
  setRegion('login-filled', filledHtml());
  document.getElementById('login-submit')?.focus();
}

onInput('login-field', (el) => {
  draft[el.name] = el.value;
  if (draft.filled) { draft.filled = null; setRegion('login-filled', ''); }
  if (draft.error) showError('');
});

on('toggle-password', (el) => {
  draft.show = !draft.show;
  const input = document.getElementById('login-password');
  input.type = draft.show ? 'text' : 'password';
  el.setAttribute('aria-pressed', String(draft.show));
  el.textContent = draft.show ? tr('Απόκρυψη', 'Hide') : tr('Εμφάνιση', 'Show');
});

onChange('demo-pick', (el) => {
  draft.picked[el.dataset.role] = el.value;
  fill(accountOf(el.dataset.role, el.value));
});

on('fill-account', (el) => {
  const role = el.dataset.role;
  fill(accountOf(role, role === 'admin' ? 'admin' : draft.picked[role]));
});

onSubmit('sign-in', (form) => {
  // Read the boxes themselves: a password manager can fill them without an input event.
  draft.email = form.elements.email.value;
  draft.password = form.elements.password.value;
  const result = authenticate(accounts(), draft.email, draft.password);
  if (!result.ok) {
    showError(result.reason);
    (result.reason === 'password-missing' ? form.elements.password : form.elements.email).focus();
    return;
  }
  const { account } = result;
  const next = currentRoute().query.next;
  setActor(account.role, account.id);
  Object.assign(draft, { email: '', password: '', show: false, error: '', filled: null });
  prefilledFor = null;
  toast(tr(`Συνδέθηκες ως ${nameOf(account)}.`, `Signed in as ${nameOf(account)}.`));
  go(next || 'home');
});

route('login', {
  public: true,
  view: {
    title: () => tr('Σύνδεση', 'Sign in'),
    render,
    mount: (root) => mountMiniPlayers(root),
  },
});
