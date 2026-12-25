// PharmScreen: start-up, the page frame (header, account, language) and rendering.

import {
  loadState, state, setLang, signOut, resetDemo, actorEntity, role, signedIn, pendingRequestCount,
  setStorageErrorHandler, usedVideoKeys, flushPlays, accountOf, currentAccount,
} from './store.js';
import { parseHash, match, setRenderer, setCurrent, currentRoute, go, replace } from './router.js';
import { bindActions, on, toast, openDialog, confirmDialog, esc, icon, avatar } from './ui.js';
import { tr, L, lang } from './i18n.js';
import { clearVideos, removeUnusedVideos } from './media.js';
import { DEMO_PASSWORD } from './core/auth.js';

import './views/login.js';
import './views/home.js';
import './views/advertiser.js';
import './views/wizard.js';
import './views/studio.js';
import './views/network.js';
import './views/pricing.js';
import './views/legal.js';
import './views/pharmacy.js';
import './views/admin.js';
import './views/playerview.js';

const TAGLINE = ['Κάθε φαρμακείο, μια οθόνη. Κάθε οθόνη, μια ευκαιρία.', 'Every pharmacy, a screen. Every screen, an opportunity.'];

const ROLE_NAMES = {
  advertiser: ['Διαφημιζόμενος', 'Advertiser'],
  pharmacy: ['Φαρμακείο', 'Pharmacy'],
  admin: ['Διαχειριστής δικτύου', 'Network administrator'],
};


const NAV = {
  advertiser: [
    ['home', 'home', ['Επισκόπηση', 'Overview']],
    ['campaigns', 'megaphone', ['Καμπάνιες', 'Campaigns']],
    ['studio', 'pencil', ['Στούντιο', 'Studio']],
    ['network', 'pin', ['Δίκτυο', 'Network']],
    ['pricing', 'euro', ['Τιμολόγηση', 'Pricing']],
    ['legal', 'scale', ['Νομικά', 'Legal']],
  ],
  pharmacy: [
    ['home', 'screen', ['Οι οθόνες μου', 'My screens']],
    ['requests', 'inbox', ['Αιτήματα', 'Requests']],
    ['earnings', 'wallet', ['Έσοδα', 'Earnings']],
    ['rental', 'screen', ['Ενοικίαση', 'Rental']],
    ['preferences', 'sliders', ['Προτιμήσεις', 'Preferences']],
    ['pricing', 'euro', ['Τιμολόγηση', 'Pricing']],
    ['legal', 'scale', ['Νομικά', 'Legal']],
  ],
  admin: [
    ['home', 'chart', ['Επισκόπηση', 'Overview']],
    ['review', 'shield', ['Ουρά ελέγχου', 'Review queue']],
    ['network', 'pin', ['Δίκτυο', 'Network']],
    ['rentals', 'screen', ['Ενοικίαση', 'Rental']],
    ['pricing', 'euro', ['Τιμολόγηση', 'Pricing']],
    ['legal', 'scale', ['Νομικά', 'Legal']],
  ],
};

const app = document.getElementById('app');
let cleanup = null;

/* ------------------------------------------------------------------ frame */

function navCount(key) {
  if (key === 'requests') return pendingRequestCount(state.actor.id);
  if (key === 'review') return state.campaigns.filter((c) => c.status === 'review').length;
  return 0;
}

function header(navKey) {
  const r = role();
  const entity = actorEntity();
  const account = currentAccount();
  const links = r ? NAV[r].map(([key, ico, label]) => {
    const n = navCount(key);
    return `<a class="nav__link" href="#/${key}" ${navKey === key ? 'aria-current="page"' : ''}>${icon(ico)}${esc(L(label))}${n ? `<span class="nav__count" aria-label="${esc(tr('εκκρεμούν', 'pending'))}">${n}</span>` : ''}</a>`;
  }).join('') : '';
  const who = r ? `
        <div class="who" title="${esc(account?.email || '')}">
          ${avatar(r, entity)}
          <span class="who__text"><span class="who__role">${esc(L(ROLE_NAMES[r]))}</span><span class="who__name">${esc(r === 'admin' ? 'PharmScreen' : L(entity.name))}</span></span>
          <button type="button" class="who__out" data-action="sign-out" aria-label="${esc(tr('Αποσύνδεση', 'Sign out'))}" title="${esc(tr('Αποσύνδεση', 'Sign out'))}">${icon('logout')}<span>${esc(tr('Αποσύνδεση', 'Sign out'))}</span></button>
        </div>` : '';
  return `
  <a class="skip" href="#main">${esc(tr('Μετάβαση στο περιεχόμενο', 'Skip to content'))}</a>
  <header class="top ${r ? '' : 'top--guest'}">
    <div class="top__row">
      <a class="brand" href="#/${r ? 'home' : 'login'}" aria-label="PharmScreen">
        <span class="brand__mark" aria-hidden="true"><img src="favicon.svg" alt=""></span>
        <span class="brand__name">Pharm<span>Screen</span></span>
      </a>
      ${r ? `<nav class="nav" aria-label="${esc(tr('Ενότητες', 'Sections'))}">${links}</nav>` : ''}
      <div class="top__tools">${who}
        <button type="button" class="langbtn" data-action="toggle-lang" lang="${lang() === 'el' ? 'en' : 'el'}" aria-label="${lang() === 'el' ? 'Switch to English' : 'Αλλαγή σε Ελληνικά'}">${icon('globe')}<span class="langbtn__long">${lang() === 'el' ? 'English' : 'Ελληνικά'}</span><span class="langbtn__short" aria-hidden="true">${lang() === 'el' ? 'EN' : 'ΕΛ'}</span></button>
        <div class="menu">
          <button type="button" class="iconbtn iconbtn--line" data-action="toggle-menu" aria-expanded="false" aria-label="${esc(tr('Περισσότερα', 'More'))}">${icon('dots')}</button>
          <div class="menu__list" hidden>
            <button type="button" class="menu__item" data-action="show-welcome">${icon('info')}${esc(tr('Πώς δουλεύει το demo', 'How the demo works'))}</button>
            <button type="button" class="menu__item" data-action="reset-demo">${icon('refresh')}${esc(tr('Επαναφορά δεδομένων demo', 'Reset demo data'))}</button>
          </div>
        </div>
      </div>
    </div>
  </header>`;
}

const footer = () => `
  <footer class="foot">
    <div class="foot__row">
      <p><b>PharmScreen.</b> ${esc(L(TAGLINE))} ${esc(tr('Demo πανεπιστημιακής εργασίας: όλες οι εταιρείες, τα φαρμακεία και τα προϊόντα είναι φανταστικά. Ο έλεγχος συμμόρφωσης είναι βοήθημα προελέγχου, όχι νομική συμβουλή.', 'University project demo: every company, pharmacy and product is fictional. The compliance check is a screening aid, not legal advice.'))}</p>
      <p><button type="button" class="linkbtn" data-action="reset-demo">${esc(tr('Επαναφορά δεδομένων demo', 'Reset demo data'))}</button></p>
    </div>
  </footer>`;

/* ------------------------------------------------------------------ render */

function render({ keep = false } = {}) {
  const { path, query } = parseHash();
  let found = match(path);
  // Nobody signed in: only the sign-in page and the screen player are open.
  if (!signedIn() && !(found && found.route.public)) {
    const wanted = found && path !== 'home' ? `?next=${encodeURIComponent(path)}` : '';
    return replace(`login${wanted}`);
  }
  if (signedIn() && path === 'login') return replace('home');
  if (!found || (found.route.roles && !found.route.roles.includes(role()))) {
    if (path !== 'home') return replace('home');
    found = match('home');
  }
  const { route, params } = found;
  const previous = currentRoute();
  const samePage = keep && previous.path === path;
  setCurrent({ path, params, route, query });

  const scrollY = window.scrollY;
  const active = document.activeElement;
  const focusId = samePage && active && active.id ? active.id : null;
  const selection = focusId && 'selectionStart' in active ? [safe(() => active.selectionStart), safe(() => active.selectionEnd)] : null;

  if (cleanup) { try { cleanup(); } catch { /* a view failed to clean up; carry on */ } cleanup = null; }
  flushPlays();

  const view = route.view;
  const chrome = route.chrome !== false;
  document.body.dataset.role = role() || 'guest';
  document.body.classList.toggle('is-player', !chrome);
  let html;
  try {
    html = view.render(params, query);
  } catch (error) {
    console.error(error);
    html = `<div class="note note--error">${icon('alert')}<div><b>${esc(tr('Κάτι πήγε στραβά σε αυτή τη σελίδα.', 'Something went wrong on this page.'))}</b><br>${esc(tr('Δοκίμασε «Επαναφορά δεδομένων demo» από το μενού.', 'Try "Reset demo data" from the menu.'))}</div></div>`;
  }
  app.innerHTML = chrome
    ? `${header(route.nav || path.split('/')[0])}<main class="page ${route.narrow ? 'page--narrow' : ''}" id="main" tabindex="-1">${html}</main>${footer()}`
    : html;
  document.title = `${view.title ? view.title(params) + ' – ' : ''}PharmScreen`;

  if (view.mount) {
    try { cleanup = view.mount(app, params, query) || null; } catch (error) { console.error(error); }
  }

  if (samePage) {
    window.scrollTo(0, scrollY);
    if (focusId) {
      const el = document.getElementById(focusId);
      if (el) {
        el.focus({ preventScroll: true });
        if (selection && selection[0] != null) safe(() => el.setSelectionRange(selection[0], selection[1]));
      }
    }
  } else {
    window.scrollTo(0, 0);
  }
}

function safe(fn) {
  try { return fn(); } catch { return null; }
}

/* ------------------------------------------------------------------ account */

const accountName = (account) => {
  if (account.role === 'admin') return L(ROLE_NAMES.admin);
  const entity = account.role === 'advertiser' ? state.companies.find((c) => c.id === account.id) : state.pharmacies.find((p) => p.id === account.id);
  return entity ? L(entity.name) : account.id;
};

on('sign-out', () => {
  closeMenus();
  signOut();
  toast(tr('Αποσυνδέθηκες.', 'You are signed out.'), 'info');
  go('login');
});

/**
 * "Sign in as ..." shortcuts inside the app (for example on a campaign that waits for the
 * administrator). They sign the current account out and open the sign-in form with the other
 * demo account filled in; the visitor still presses "Sign in".
 */
on('switch-account', (el) => {
  const account = accountOf(el.dataset.role, el.dataset.id || 'admin');
  if (!account) return;
  el.closest('dialog')?.close();
  closeMenus();
  if (signedIn()) signOut();
  const next = el.dataset.go ? `&next=${encodeURIComponent(el.dataset.go)}` : '';
  go(`login?as=${encodeURIComponent(account.email)}${next}`);
});

/* ------------------------------------------------------------------ how the demo works */

function showWelcome() {
  const card = ({ role: r, id, goTo, ico, title, text }) => {
    const account = accountOf(r, id);
    return `<button type="button" class="rolecard" data-action="switch-account" data-role="${r}" data-id="${esc(id)}" ${goTo ? `data-go="${goTo}"` : ''}>
        <span class="rolecard__icon">${icon(ico)}</span>
        <b>${esc(title)}</b>
        <span>${esc(text)}</span>
        <em>${esc(tr('Σύνδεση ως', 'Sign in as'))} ${esc(accountName(account))}</em>
      </button>`;
  };
  const body = `
    <p class="welcome__lede">${esc(tr(
      'Το PharmScreen είναι αγορά διαφήμισης για τις ψηφιακές οθόνες των φαρμακείων. Οι εταιρείες φτιάχνουν σποτ από πρότυπα, διαλέγουν οθόνες και πληρώνουν χρόνο προβολής. Κάθε σποτ ελέγχεται με τους κανόνες διαφήμισης προϊόντων φαρμακείου πριν παιχτεί.',
      'PharmScreen is an advertising marketplace for the digital screens inside pharmacies. Companies make spots from templates, choose screens and pay for airtime. Every spot is checked against the advertising rules for pharmacy products before it airs.'))}</p>
    <p class="welcome__how">${esc(tr(
      `Κάθε πλευρά συνδέεται με τον δικό της λογαριασμό και βλέπει μόνο τα δικά της. Οι λογαριασμοί είναι έτοιμοι, με κοινό κωδικό ${DEMO_PASSWORD}· για να αλλάξεις πλευρά, αποσυνδέσου και συνδέσου με άλλον.`,
      `Each side signs in with its own account and sees only its own pages. The accounts are ready-made and share the password ${DEMO_PASSWORD}; to change side, sign out and sign in with another one.`))}</p>
    <div class="welcome__roles">
      ${card({ role: 'advertiser', id: 'kyklos', ico: 'megaphone', title: tr('Διαφημιζόμενος', 'Advertiser'),
        text: tr('Φτιάξε σποτ στο στούντιο, κλείσε οθόνες, δες την τιμή ζωντανά.', 'Make a spot in the studio, book screens, watch the price update live.') })}
      ${card({ role: 'pharmacy', id: 'volos', goTo: 'requests', ico: 'store', title: tr('Φαρμακείο', 'Pharmacy'),
        text: tr('Δες τι παίζει στις οθόνες σου, απάντησε σε αιτήματα, δες έσοδα.', 'See what plays on your screens, answer requests, check earnings.') })}
      ${card({ role: 'admin', id: 'admin', goTo: 'review', ico: 'shield', title: tr('Διαχειριστής δικτύου', 'Network administrator'),
        text: tr('Έλεγξε τα σποτ που περιμένουν και όρισε τις παραμέτρους τιμών.', 'Review the spots that are waiting and set the pricing parameters.') })}
    </div>
    <p class="welcome__small">${esc(tr('Όλα τα δεδομένα είναι φανταστικά και μένουν μόνο σε αυτόν τον browser. Η «Επαναφορά δεδομένων demo» τα φέρνει στην αρχική κατάσταση.', 'All data is fictional and stays in this browser only. "Reset demo data" brings it back to the starting state.'))}</p>`;
  return openDialog({ title: tr('Πώς δουλεύει το demo', 'How the demo works'), body, size: 'wide' });
}

on('show-welcome', () => { closeMenus(); showWelcome(); });

/* ------------------------------------------------------------------ language, menu, reset */

on('toggle-lang', (el) => {
  el.closest('dialog')?.close();
  setLang(lang() === 'el' ? 'en' : 'el');
  render({ keep: true });
});

function closeMenus() {
  for (const list of document.querySelectorAll('.menu__list')) list.hidden = true;
  for (const btn of document.querySelectorAll('[data-action="toggle-menu"]')) btn.setAttribute('aria-expanded', 'false');
}

on('toggle-menu', (el) => {
  const list = el.parentElement.querySelector('.menu__list');
  const open = list.hidden;
  closeMenus();
  list.hidden = !open;
  el.setAttribute('aria-expanded', String(open));
});

document.addEventListener('click', (event) => { if (!event.target.closest('.menu')) closeMenus(); });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeMenus(); });

on('reset-demo', async () => {
  closeMenus();
  const ok = await confirmDialog({
    title: tr('Επαναφορά δεδομένων demo;', 'Reset demo data?'),
    text: tr('Θα σβηστούν τα σποτ, οι καμπάνιες, οι εικόνες και τα βίντεο που πρόσθεσες, και οι τιμές θα γυρίσουν στις αρχικές.', 'The spots, campaigns, pictures and videos you added will be deleted, and prices go back to the defaults.'),
    confirm: tr('Επαναφορά', 'Reset'),
    danger: true,
  });
  if (!ok) return;
  await clearVideos();
  resetDemo();
  toast(tr('Τα δεδομένα demo επανήλθαν.', 'Demo data has been reset.'));
  const start = signedIn() ? '#/home' : '#/login';
  if (location.hash === start) render();
  else location.hash = start;
});

/* ------------------------------------------------------------------ start */

setRenderer(render);
bindActions(document);
setStorageErrorHandler(() => toast(tr('Ο χώρος αποθήκευσης του browser γέμισε. Σβήσε μια εικόνα ή κάνε επαναφορά δεδομένων.', 'Browser storage is full. Remove a picture or reset the demo data.'), 'error'));

loadState();
window.addEventListener('hashchange', () => render());
window.addEventListener('pagehide', flushPlays);
if (!location.hash) history.replaceState(null, '', signedIn() ? '#/home' : '#/login');
render();
removeUnusedVideos(usedVideoKeys());
