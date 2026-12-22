// PharmaSpot: start-up, the page frame (header, role switcher, language) and rendering.

import {
  loadState, state, setLang, setActor, markWelcomed, resetDemo, actorEntity, role, pendingRequestCount,
  setStorageErrorHandler, usedVideoKeys, flushPlays, phase, campaignsOf, creativesOf, screensOf,
} from './store.js';
import { parseHash, match, setRenderer, setCurrent, currentRoute, go, replace } from './router.js';
import { bindActions, on, onInput, toast, openDialog, confirmDialog, esc, icon, avatar } from './ui.js';
import { tr, L, lang, count } from './i18n.js';
import { clearVideos, removeUnusedVideos } from './media.js';
import { REGIONS } from './seed.js';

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

const TAGLINE = ['Διαφήμιση στο φαρμακείο, με κανόνες.', 'Pharmacy advertising, by the rules.'];

const ROLE_NAMES = {
  advertiser: ['Διαφημιζόμενος', 'Advertiser'],
  pharmacy: ['Φαρμακείο', 'Pharmacy'],
  admin: ['Διαχειριστής δικτύου', 'Network administrator'],
};

const ROLE_SHORT = {
  advertiser: ['διαφημιζόμενος', 'advertiser'],
  pharmacy: ['φαρμακείο', 'pharmacy'],
  admin: ['διαχειριστής', 'administrator'],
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
    ['preferences', 'sliders', ['Προτιμήσεις', 'Preferences']],
    ['pricing', 'euro', ['Τιμολόγηση', 'Pricing']],
    ['legal', 'scale', ['Νομικά', 'Legal']],
  ],
  admin: [
    ['home', 'chart', ['Επισκόπηση', 'Overview']],
    ['review', 'shield', ['Ουρά ελέγχου', 'Review queue']],
    ['network', 'pin', ['Δίκτυο', 'Network']],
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
  const name = r === 'admin' ? 'PharmaSpot' : L(entity.name);
  const links = NAV[r].map(([key, ico, label]) => {
    const n = navCount(key);
    return `<a class="nav__link" href="#/${key}" ${navKey === key ? 'aria-current="page"' : ''}>${icon(ico)}${esc(L(label))}${n ? `<span class="nav__count" aria-label="${esc(tr('εκκρεμούν', 'pending'))}">${n}</span>` : ''}</a>`;
  }).join('');
  return `
  <a class="skip" href="#main">${esc(tr('Μετάβαση στο περιεχόμενο', 'Skip to content'))}</a>
  <header class="top">
    <div class="top__row">
      <a class="brand" href="#/home" aria-label="PharmaSpot">
        <span class="brand__mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/></svg></span>
        <span class="brand__name">PharmaSpot</span>
      </a>
      <nav class="nav" aria-label="${esc(tr('Ενότητες', 'Sections'))}">${links}</nav>
      <div class="top__tools">
        <button type="button" class="who" data-action="switch-role" aria-haspopup="dialog" title="${esc(tr('Αλλαγή ρόλου', 'Switch role'))}">
          ${avatar(r, entity)}
          <span class="who__text"><span class="who__role">${esc(tr('Βλέπεις ως', 'Viewing as'))} ${esc(L(ROLE_SHORT[r]))}</span><span class="who__name">${esc(name)}</span></span>
          <span class="who__swap">${icon('swap')}<span>${esc(tr('Αλλαγή', 'Switch'))}</span></span>
        </button>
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
      <p><b>PharmaSpot.</b> ${esc(L(TAGLINE))} ${esc(tr('Demo πανεπιστημιακής εργασίας: όλες οι εταιρείες, τα φαρμακεία και τα προϊόντα είναι φανταστικά. Ο έλεγχος συμμόρφωσης είναι βοήθημα προελέγχου, όχι νομική συμβουλή.', 'University project demo: every company, pharmacy and product is fictional. The compliance check is a screening aid, not legal advice.'))}</p>
      <p><button type="button" class="linkbtn" data-action="reset-demo">${esc(tr('Επαναφορά δεδομένων demo', 'Reset demo data'))}</button></p>
    </div>
  </footer>`;

/* ------------------------------------------------------------------ render */

function render({ keep = false } = {}) {
  const { path, query } = parseHash();
  let found = match(path);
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
  document.body.dataset.role = role();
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
  document.title = `${view.title ? view.title(params) + ' – ' : ''}PharmaSpot`;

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

/* ------------------------------------------------------------------ role switcher */

function roleSwitcherBody() {
  const active = state.actor;
  const isActive = (r, id) => active.role === r && (r === 'admin' || active.id === id);
  const companies = state.companies.map((c) => {
    const live = campaignsOf(c.id).filter((x) => phase(x) === 'live').length;
    return `<button type="button" class="pick ${isActive('advertiser', c.id) ? 'is-active' : ''}" data-action="pick-role" data-role="advertiser" data-id="${esc(c.id)}">
      ${avatar('advertiser', c)}
      <span class="pick__text"><b>${esc(c.name)}</b><small>${esc(L(c.sector))}</small></span>
      <span class="pick__meta">${esc(count(creativesOf(c.id).length, 'σποτ', 'σποτ', 'spot', 'spots'))}${live ? `, ${live} ${esc(tr('στον αέρα', 'live'))}` : ''}</span>
    </button>`;
  }).join('');

  const byRegion = Object.keys(REGIONS).map((regionId) => {
    const list = state.pharmacies.filter((p) => p.region === regionId).map((p) => {
      const pending = pendingRequestCount(p.id);
      return `<button type="button" class="pick pick--slim ${isActive('pharmacy', p.id) ? 'is-active' : ''}" data-action="pick-role" data-role="pharmacy" data-id="${esc(p.id)}" data-search="${esc((p.name.join(' ') + ' ' + p.city.join(' ')).toLowerCase())}">
        <span class="pick__text"><b>${esc(L(p.name))}</b><small>${esc(L(p.city))}, ${esc(count(screensOf(p.id).length, 'οθόνη', 'οθόνες', 'screen', 'screens'))}</small></span>
        ${pending ? `<span class="chip chip--pending">${esc(count(pending, 'αίτημα', 'αιτήματα', 'request', 'requests'))}</span>` : ''}
      </button>`;
    }).join('');
    return `<div class="pickgroup" data-group><h4>${esc(L(REGIONS[regionId]))}</h4>${list}</div>`;
  }).join('');

  return `<div class="roles">
    <section class="roles__col">
      <h3>${icon('megaphone')}${esc(tr('Διαφημιζόμενοι', 'Advertisers'))}</h3>
      <p>${esc(tr('Φτιάχνουν σποτ, διαλέγουν οθόνες και πληρώνουν χρόνο προβολής.', 'They make spots, choose screens and pay for airtime.'))}</p>
      <div class="picklist">${companies}</div>
      <h3 class="roles__admin">${icon('shield')}${esc(tr('Διαχειριστής δικτύου', 'Network administrator'))}</h3>
      <p>${esc(tr('Ελέγχει κάθε σποτ πριν παιχτεί και ορίζει τις τιμές.', 'Reviews every spot before it airs and sets the prices.'))}</p>
      <div class="picklist">
        <button type="button" class="pick ${isActive('admin') ? 'is-active' : ''}" data-action="pick-role" data-role="admin" data-id="admin">
          ${avatar('admin')}<span class="pick__text"><b>PharmaSpot</b><small>${esc(tr('Ουρά ελέγχου, δίκτυο, παράμετροι τιμών', 'Review queue, network, pricing parameters'))}</small></span>
        </button>
      </div>
    </section>
    <section class="roles__col">
      <h3>${icon('store')}${esc(tr('Φαρμακεία', 'Pharmacies'))}</h3>
      <p>${esc(tr('Εγκρίνουν τι παίζει στις οθόνες τους και εισπράττουν αμοιβή χώρου.', 'They approve what plays on their screens and earn a space fee.'))}</p>
      <label class="field"><span class="sr-only">${esc(tr('Αναζήτηση φαρμακείου', 'Search pharmacies'))}</span>
        <input class="input" type="search" data-input="filter-pharmacies" placeholder="${esc(tr('Αναζήτηση: όνομα ή πόλη', 'Search: name or city'))}" autocomplete="off"></label>
      <div class="picklist picklist--scroll" data-pharmacy-list>${byRegion}</div>
    </section>
  </div>`;
}

let roleDialogOpen = false;
on('switch-role', async () => {
  if (roleDialogOpen) return;
  roleDialogOpen = true;
  await openDialog({ title: tr('Ποιος θέλεις να είσαι;', 'Who do you want to be?'), body: roleSwitcherBody(), size: 'wide' });
  roleDialogOpen = false;
});

on('pick-role', (el) => {
  setActor(el.dataset.role, el.dataset.id);
  el.closest('dialog')?.close();
  const entity = actorEntity();
  toast(tr(`Βλέπεις πλέον ως: ${entity ? L(entity.name) : 'Διαχειριστής δικτύου'}`, `You are now viewing as: ${entity ? L(entity.name) : 'Network administrator'}`), 'info');
  go(el.dataset.go || 'home');
});

onInput('filter-pharmacies', (el) => {
  const q = el.value.trim().toLowerCase();
  const list = el.closest('dialog').querySelector('[data-pharmacy-list]');
  for (const item of list.querySelectorAll('.pick')) item.hidden = Boolean(q) && !item.dataset.search.includes(q);
  for (const group of list.querySelectorAll('[data-group]')) group.hidden = !group.querySelector('.pick:not([hidden])');
});

/* ------------------------------------------------------------------ welcome */

function showWelcome() {
  const body = `
    <p class="welcome__lede">${esc(tr(
      'Το PharmaSpot είναι αγορά διαφήμισης για τις ψηφιακές οθόνες των φαρμακείων. Οι εταιρείες φτιάχνουν σποτ από πρότυπα, διαλέγουν οθόνες και πληρώνουν χρόνο προβολής. Κάθε σποτ ελέγχεται με τους κανόνες διαφήμισης προϊόντων φαρμακείου πριν παιχτεί.',
      'PharmaSpot is an advertising marketplace for the digital screens inside pharmacies. Companies make spots from templates, choose screens and pay for airtime. Every spot is checked against the advertising rules for pharmacy products before it airs.'))}</p>
    <p class="welcome__how">${esc(tr('Δεν υπάρχει σύνδεση. Διάλεξε έναν από τους τρεις ρόλους· αλλάζεις όποτε θέλεις από το κουμπί πάνω δεξιά.', 'There is no login. Pick one of the three roles; you can switch at any time with the button at the top right.'))}</p>
    <div class="welcome__roles">
      <button type="button" class="rolecard" data-action="pick-role" data-role="advertiser" data-id="kyklos">
        <span class="rolecard__icon">${icon('megaphone')}</span>
        <b>${esc(tr('Διαφημιζόμενος', 'Advertiser'))}</b>
        <span>${esc(tr('Φτιάξε σποτ στο στούντιο, κλείσε οθόνες, δες την τιμή ζωντανά.', 'Make a spot in the studio, book screens, watch the price update live.'))}</span>
        <em>${esc(tr('Μπες ως Kyklos Labs', 'Enter as Kyklos Labs'))}</em>
      </button>
      <button type="button" class="rolecard" data-action="pick-role" data-role="pharmacy" data-id="volos" data-go="requests">
        <span class="rolecard__icon">${icon('store')}</span>
        <b>${esc(tr('Φαρμακείο', 'Pharmacy'))}</b>
        <span>${esc(tr('Δες τι παίζει στις οθόνες σου, απάντησε σε αιτήματα, δες έσοδα.', 'See what plays on your screens, answer requests, check earnings.'))}</span>
        <em>${esc(tr('Μπες ως Φαρμακείο Βόλου', 'Enter as Volos Pharmacy'))}</em>
      </button>
      <button type="button" class="rolecard" data-action="pick-role" data-role="admin" data-id="admin" data-go="review">
        <span class="rolecard__icon">${icon('shield')}</span>
        <b>${esc(tr('Διαχειριστής δικτύου', 'Network administrator'))}</b>
        <span>${esc(tr('Έλεγξε τα σποτ που περιμένουν και όρισε τις παραμέτρους τιμών.', 'Review the spots that are waiting and set the pricing parameters.'))}</span>
        <em>${esc(tr('Μπες ως διαχειριστής', 'Enter as administrator'))}</em>
      </button>
    </div>
    <p class="welcome__small">${esc(tr('Όλα τα δεδομένα είναι φανταστικά και μένουν μόνο σε αυτόν τον browser. Η «Επαναφορά δεδομένων demo» τα φέρνει στην αρχική κατάσταση.', 'All data is fictional and stays in this browser only. "Reset demo data" brings it back to the starting state.'))}
      <button type="button" class="linkbtn" data-action="toggle-lang" data-reopen="welcome" lang="${lang() === 'el' ? 'en' : 'el'}">${lang() === 'el' ? 'English' : 'Ελληνικά'}</button></p>`;
  markWelcomed();
  return openDialog({ title: tr('Καλώς ήρθες στο PharmaSpot', 'Welcome to PharmaSpot'), body, size: 'wide' });
}

on('show-welcome', () => { closeMenus(); showWelcome(); });

/* ------------------------------------------------------------------ language, menu, reset */

on('toggle-lang', (el) => {
  const reopen = el.dataset.reopen;
  el.closest('dialog')?.close();
  setLang(lang() === 'el' ? 'en' : 'el');
  render({ keep: true });
  if (reopen === 'welcome') showWelcome();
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
  if (location.hash === '#/home') render();
  else location.hash = '#/home';
});

/* ------------------------------------------------------------------ start */

setRenderer(render);
bindActions(document);
setStorageErrorHandler(() => toast(tr('Ο χώρος αποθήκευσης του browser γέμισε. Σβήσε μια εικόνα ή κάνε επαναφορά δεδομένων.', 'Browser storage is full. Remove a picture or reset the demo data.'), 'error'));

const fresh = loadState();
window.addEventListener('hashchange', () => render());
window.addEventListener('pagehide', flushPlays);
if (!location.hash) history.replaceState(null, '', '#/home');
render();
removeUnusedVideos(usedVideoKeys());
if (fresh || !state.welcomed) {
  if (!parseHash().path.startsWith('player')) showWelcome();
}
