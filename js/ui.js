// Small UI kit: escaping, icons, toasts, in-page dialogs and shared fragments.
// The app never uses alert, confirm or prompt.

import { tr, L, num } from './i18n.js';
import { PART_MAX, QUALITY } from './core/quality.js';
import { CATEGORIES } from './core/compliance.js';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for use in HTML text or in an attribute. */
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ESCAPES[ch]);

/* ------------------------------------------------------------------ icons */

const ICONS = {
  cross: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  screen: '<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M9 21h6M12 17v4"/>',
  megaphone: '<path d="M4 10v4a1 1 0 0 0 1 1h2l5 4V5L7 9H5a1 1 0 0 0-1 1zM16 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>',
  pencil: '<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  euro: '<path d="M17.5 6.5a6.5 6.5 0 1 0 0 11M4 10.5h9M4 13.5h8"/>',
  scale: '<path d="M12 4v16M7 20h10M5 8l7-2 7 2M5 8l-2.5 6a3 3 0 0 0 5 0L5 8zM19 8l-2.5 6a3 3 0 0 0 5 0L19 8z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  alert: '<path d="M12 4l9 16H3L12 4zM12 10v4.5M12 17.5v.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
  'chevron-down': '<path d="M6 9l6 6 6-6"/>',
  'chevron-right': '<path d="M9 6l6 6-6 6"/>',
  'chevron-left': '<path d="M15 6l-6 6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<path d="M8 5.5v13l11-6.5-11-6.5z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
  upload: '<path d="M12 16V5M7.5 9.5L12 5l4.5 4.5M5 19h14"/>',
  trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v6M14 11v6"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  building: '<path d="M5 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16M15 10h3a1 1 0 0 1 1 1v10M3 21h18M8.5 8h3M8.5 12h3M8.5 16h3"/>',
  shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.1 8-7.5 9.5-4.4-1.5-7.5-4.9-7.5-9.5V6L12 3z"/><path d="M9 12l2.2 2.2L15 10.3"/>',
  store: '<path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9.5 20v-6h5v6"/>',
  inbox: '<path d="M4 13l2.5-8h11L20 13v6H4v-6zM4 13h4.5l1 2.5h5l1-2.5H20"/>',
  wallet: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H17v3M4 7.5V17a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1H6.5A2.5 2.5 0 0 1 4 7.5zM16.5 13.5h.01"/>',
  sliders: '<path d="M5 7h9M18 7h1M5 12h2M11 12h8M5 17h11M20 17h-.01"/><circle cx="16" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="18" cy="17" r="2"/>',
  external: '<path d="M14 5h5v5M19 5l-8 8M11 7H6a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-5"/>',
  refresh: '<path d="M5 12a7 7 0 0 1 12.2-4.7L19 9M19 4.5V9h-4.5M19 12a7 7 0 0 1-12.2 4.7L5 15M5 19.5V15h4.5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"/>',
  image: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 16l4.5-4.5 4 4 2.5-2.5 5 5"/><circle cx="9" cy="9.5" r="1.3"/>',
  video: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="M15 10.5l6-3.5v10l-6-3.5"/>',
  text: '<path d="M5 6h14M12 6v13M9 19h6"/>',
  home: '<path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6"/>',
  chart: '<path d="M5 20V11M10 20V4M15 20v-7M20 20V8"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2v.1h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  back: '<path d="M11 6l-6 6 6 6M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  swap: '<path d="M7 7h13M16.5 3.5L20 7l-3.5 3.5M17 17H4M7.5 13.5L4 17l3.5 3.5"/>',
  landscape: '<rect x="3" y="7" width="18" height="10" rx="1.5"/>',
  portrait: '<rect x="7" y="3" width="10" height="18" rx="1.5"/>',
  sound: '<path d="M5 10v4h3l4 3.5v-11L8 10H5zM16 9.5a3.5 3.5 0 0 1 0 5"/>',
  mute: '<path d="M5 10v4h3l4 3.5v-11L8 10H5zM16 10l4 4M20 10l-4 4"/>',
  send: '<path d="M4 12l16-7-6 15-3-6-7-2z"/>',
  card: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10.5h18M7 15h4"/>',
  dots: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  list: '<path d="M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01"/>',
  logout: '<path d="M10 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h4M15 8l4 4-4 4M19 12H9"/>',
  login: '<path d="M14 5h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-4M10 8l4 4-4 4M14 12H4"/>',
  mail: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3.5 7.5l8.5 6 8.5-6"/>',
};

/** Inline SVG icon. Decorative by default; pass a label to make it meaningful. */
export function icon(name, label = '') {
  const body = ICONS[name] || ICONS.info;
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"';
  const filled = name === 'cross' || name === 'play' ? ' icon--filled' : '';
  return `<svg class="icon${filled}" viewBox="0 0 24 24" ${a11y} focusable="false">${body}</svg>`;
}

/* ------------------------------------------------------------------ actions */

const handlers = { click: {}, change: {}, input: {}, submit: {} };

/** Register a handler for <button data-action="name">. The handler gets (element, event). */
export const on = (name, fn) => { handlers.click[name] = fn; };
/** Register a handler for <input data-change="name">, fired on change. */
export const onChange = (name, fn) => { handlers.change[name] = fn; };
/** Register a handler for <input data-input="name">, fired on every keystroke. */
export const onInput = (name, fn) => { handlers.input[name] = fn; };
/** Register a handler for <form data-submit="name">. */
export const onSubmit = (name, fn) => { handlers.submit[name] = fn; };

/** Wire the registered handlers to the document, once. */
export function bindActions(root = document) {
  root.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    const fn = handlers.click[el.dataset.action];
    if (fn) {
      if (el.tagName === 'A') event.preventDefault();
      fn(el, event);
    }
  });
  root.addEventListener('change', (event) => {
    const el = event.target.closest('[data-change]');
    const fn = el && handlers.change[el.dataset.change];
    if (fn) fn(el, event);
  });
  root.addEventListener('input', (event) => {
    const el = event.target.closest('[data-input]');
    const fn = el && handlers.input[el.dataset.input];
    if (fn) fn(el, event);
  });
  root.addEventListener('submit', (event) => {
    const el = event.target.closest('[data-submit]');
    const fn = el && handlers.submit[el.dataset.submit];
    if (fn) {
      event.preventDefault();
      fn(el, event);
    }
  });
}

/* ------------------------------------------------------------------ toasts */

function toastHost() {
  let host = document.querySelector('.toasts');
  if (!host) {
    host = document.createElement('div');
    host.className = 'toasts';
    host.setAttribute('role', 'status');
    host.setAttribute('aria-live', 'polite');
    document.body.append(host);
  }
  return host;
}

/** Show a short message. kind: 'ok' | 'error' | 'info'. */
export function toast(message, kind = 'ok') {
  const host = toastHost();
  const el = document.createElement('div');
  el.className = `toast toast--${kind}`;
  el.innerHTML = `${icon(kind === 'error' ? 'alert' : kind === 'info' ? 'info' : 'check')}<span>${esc(message)}</span>`;
  host.append(el);
  while (host.children.length > 3) host.firstElementChild.remove();
  const remove = () => {
    el.classList.add('is-leaving');
    setTimeout(() => el.remove(), 220);
  };
  setTimeout(remove, kind === 'error' ? 6000 : 3600);
  el.addEventListener('click', remove);
}

/* ------------------------------------------------------------------ dialogs */

/**
 * Open an in-page dialog. Resolves with { value, data } for the button pressed
 * (data holds the named form fields), or null when it is dismissed.
 * @param options {title, body: html, actions:[{label, value, kind?, close?}], size?: 'wide'|'narrow', onOpen?: (dialog)=>void, dismissable?: boolean}
 */
export function openDialog({ title, body, actions = [], size = '', onOpen, dismissable = true }) {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = `dialog ${size ? 'dialog--' + size : ''}`;
    const titleId = 'dlg-' + Math.random().toString(36).slice(2, 8);
    dialog.setAttribute('aria-labelledby', titleId);
    dialog.innerHTML = `
      <form method="dialog" class="dialog__form" novalidate>
        <header class="dialog__head">
          <h2 id="${titleId}">${esc(title)}</h2>
          ${dismissable ? `<button type="button" class="iconbtn" data-dialog-close aria-label="${esc(tr('Κλείσιμο', 'Close'))}">${icon('x')}</button>` : ''}
        </header>
        <div class="dialog__body">${body}</div>
        ${actions.length ? `<footer class="dialog__foot">${actions.map((a, i) =>
          `<button type="${a.value === null ? 'button' : 'submit'}" class="btn ${a.kind ? 'btn--' + a.kind : ''}" value="${esc(a.value ?? '')}" ${a.value === null ? 'data-dialog-close' : ''} data-index="${i}">${esc(a.label)}</button>`).join('')}</footer>` : ''}
      </form>`;
    document.body.append(dialog);

    let result = null;
    const form = dialog.querySelector('form');
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const button = event.submitter;
      const action = actions[Number(button?.dataset.index)];
      const data = Object.fromEntries(new FormData(form).entries());
      if (action?.validate) {
        const problem = action.validate(data, dialog);
        if (problem) {
          const note = dialog.querySelector('[data-dialog-error]');
          if (note) { note.textContent = problem; note.hidden = false; }
          return;
        }
      }
      result = { value: button?.value ?? '', data };
      dialog.close();
    });
    dialog.addEventListener('click', (event) => {
      if (event.target.closest('[data-dialog-close]')) dialog.close();
      else if (event.target === dialog && dismissable) dialog.close();
    });
    dialog.addEventListener('cancel', (event) => { if (!dismissable) event.preventDefault(); });
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(result);
    });
    dialog.showModal();
    if (onOpen) onOpen(dialog);
  });
}

/** Ask for confirmation in a dialog. Resolves to true or false. */
export async function confirmDialog({ title, text, confirm, cancel, danger = false }) {
  const answer = await openDialog({
    title,
    size: 'narrow',
    body: `<p>${esc(text)}</p>`,
    actions: [
      { label: cancel || tr('Άκυρο', 'Cancel'), value: null },
      { label: confirm, value: 'yes', kind: danger ? 'danger' : 'primary' },
    ],
  });
  return answer?.value === 'yes';
}

/* ------------------------------------------------------------------ shared fragments */

export const POSITION_NAMES = {
  counter: ['Ταμείο', 'Counter'],
  waiting: ['Χώρος αναμονής', 'Waiting area'],
  window: ['Βιτρίνα', 'Window'],
};

export const AREA_NAMES = {
  hospital: ['Κοντά σε νοσοκομείο', 'Near a hospital'],
  centre: ['Κέντρο πόλης', 'City centre'],
  commercial: ['Εμπορικός δρόμος', 'Shopping street'],
  tourist: ['Τουριστική περιοχή', 'Tourist area'],
  residential: ['Γειτονιά', 'Residential'],
};

export const ORIENTATION_NAMES = { landscape: ['Οριζόντια', 'Landscape'], portrait: ['Κάθετη', 'Portrait'] };

export const PHASE_NAMES = {
  draft: ['Πρόχειρο', 'Draft'],
  review: ['Σε έλεγχο', 'In review'],
  rejected: ['Απορρίφθηκε', 'Rejected'],
  awaiting_payment: ['Αναμονή πληρωμής', 'Awaiting payment'],
  scheduled: ['Προγραμματισμένη', 'Scheduled'],
  live: ['Στον αέρα', 'Live'],
  ended: ['Ολοκληρώθηκε', 'Ended'],
};

export const DECISION_NAMES = {
  pending: ['Αναμένεται απάντηση', 'Awaiting answer'],
  accepted: ['Αποδέχτηκε', 'Accepted'],
  declined: ['Αρνήθηκε', 'Declined'],
  dropped: ['Δεν απάντησε', 'No answer'],
};

export const PART_NAMES = {
  footfall: ['Επισκεψιμότητα', 'Footfall'],
  position: ['Θέση', 'Position'],
  size: ['Μέγεθος', 'Size'],
  area: ['Περιοχή', 'Area'],
  hours: ['Ωράριο', 'Hours'],
};

export const TIER_NAMES = {
  A: ['Κορυφαία οθόνη', 'Top screen'],
  B: ['Μεσαία οθόνη', 'Mid-range screen'],
  C: ['Βασική οθόνη', 'Basic screen'],
};

/** The score range of a tier, in words, from the thresholds in core/quality.js. */
const tierRange = (tier) => ({
  A: tr(`${QUALITY.tierA} βαθμοί και πάνω`, `${QUALITY.tierA} points and above`),
  B: tr(`${QUALITY.tierB} έως ${QUALITY.tierA - 1} βαθμοί`, `${QUALITY.tierB} to ${QUALITY.tierA - 1} points`),
  C: tr(`κάτω από ${QUALITY.tierB} βαθμούς`, `under ${QUALITY.tierB} points`),
}[tier] || '');

export const tierBadge = (tier) =>
  `<span class="tier tier--${esc(tier)}" title="${esc(tr('Βαθμίδα', 'Tier'))} ${esc(tier)}: ${esc(L(TIER_NAMES[tier] || ['', '']).toLowerCase())}, ${esc(tierRange(tier))}">${esc(tier)}</span>`;

/**
 * What the letters A, B and C mean, for places that show them without the score next to them.
 * @param multipliers optional {A, B, C} price multipliers, shown when given
 */
export function tierLegend(multipliers) {
  const items = ['A', 'B', 'C'].map((t) => `<div>
      <dt>${tierBadge(t)}</dt>
      <dd><b>${esc(L(TIER_NAMES[t]))}</b> ${esc(tierRange(t))}${multipliers ? `, ${esc(tr('τιμή', 'price'))} ×${esc(num(multipliers[t], Number.isInteger(Number(multipliers[t])) ? 0 : 1))}` : ''}</dd>
    </div>`).join('');
  return `<div class="tierkey">
    <dl class="tierkey__list">${items}</dl>
    <p>${esc(tr(
      'Το γράμμα είναι η βαθμίδα ποιότητας της οθόνης. Βγαίνει από τη βαθμολογία της (0 έως 100): επισκέπτες την ημέρα, θέση της οθόνης, τύπος περιοχής, μέγεθος και ώρες λειτουργίας. Όσο καλύτερη η βαθμίδα, τόσο υψηλότερη η τιμή.',
      'The letter is the quality tier of the screen. It comes from its score (0 to 100): visitors a day, position of the screen, type of area, size and opening hours. The better the tier, the higher the price.'))}
      <a href="#/pricing">${esc(tr('Πώς βαθμολογείται μια οθόνη', 'How a screen is scored'))}</a></p>
  </div>`;
}

export const phaseChip = (phase) =>
  `<span class="chip chip--${esc(phase)}">${phase === 'live' ? '<span class="chip__dot"></span>' : ''}${esc(L(PHASE_NAMES[phase]))}</span>`;

export const categoryChip = (categoryId) => {
  const cat = CATEGORIES[categoryId];
  return cat ? `<span class="chip chip--category">${esc(L(cat.short))}</span>` : '';
};

/**
 * The five parts of a quality score as a stacked bar with numbers.
 * Shown wherever a screen is listed.
 */
export function scoreBreakdown(quality, { compact = false } = {}) {
  const parts = Object.keys(PART_MAX);
  const bar = parts.map((key) =>
    `<span class="score__seg score__seg--${key}" style="flex:${quality.parts[key]} 0 0"></span>`).join('');
  const rest = 100 - quality.score;
  const legend = parts.map((key) =>
    `<span class="score__part"><i class="score__key score__key--${key}"></i>${esc(L(PART_NAMES[key]))} <b>${quality.parts[key]}</b><span class="score__max">/${PART_MAX[key]}</span></span>`).join('');
  const label = parts.map((key) => `${L(PART_NAMES[key])} ${quality.parts[key]}/${PART_MAX[key]}`).join(', ');
  return `<div class="score ${compact ? 'score--compact' : ''}" role="group" aria-label="${esc(tr('Βαθμολογία ποιότητας', 'Quality score'))} ${quality.score}: ${esc(label)}">
    <div class="score__head"><b class="score__total">${quality.score}</b><span class="score__of">/100</span></div>
    <div class="score__bar" aria-hidden="true">${bar}<span class="score__rest" style="flex:${rest} 0 0"></span></div>
    <div class="score__legend">${legend}</div>
  </div>`;
}

/** The score in one line, for tight places: number, small stacked bar, the five parts as text. */
export function scoreMini(quality) {
  const parts = Object.keys(PART_MAX);
  const label = parts.map((key) => `${L(PART_NAMES[key])} ${quality.parts[key]}/${PART_MAX[key]}`).join(', ');
  const bar = parts.map((key) => `<span class="score__seg score__seg--${key}" style="flex:${quality.parts[key]} 0 0"></span>`).join('');
  return `<span class="scoremini" title="${esc(label)}"><b>${quality.score}</b><span class="scoremini__bar" aria-hidden="true">${bar}<span style="flex:${100 - quality.score} 0 0"></span></span><span class="scoremini__parts">${parts.map((key) => quality.parts[key]).join(' + ')}</span><span class="sr-only">${esc(label)}</span></span>`;
}

/** One-line description of a screen: "Ταμείο, 43″, οριζόντια". */
export const screenSpec = (s) =>
  `${L(POSITION_NAMES[s.position])}, ${s.size}″, ${L(ORIENTATION_NAMES[s.orientation]).toLowerCase()}`;

/** Round badge with the initials of a company, or an icon for a pharmacy or the administrator. */
export function avatar(kind, entity) {
  if (kind === 'advertiser') return `<span class="avatar" style="--avatar:${esc(entity.colour)}">${esc(entity.initials)}</span>`;
  if (kind === 'pharmacy') return `<span class="avatar avatar--pharmacy">${icon('cross')}</span>`;
  return `<span class="avatar avatar--admin">${icon('shield')}</span>`;
}

export const emptyState = (title, text, action = '') =>
  `<div class="empty"><h3>${esc(title)}</h3><p>${esc(text)}</p>${action}</div>`;

/** A labelled figure, used in summaries. */
export const figure = (label, value, note = '') =>
  `<div class="figure"><dt>${esc(label)}</dt><dd>${value}${note ? `<small>${esc(note)}</small>` : ''}</dd></div>`;

/** Compact number of views: 12.400 -> "12,4 χιλ." */
export function compactNumber(n) {
  if (n >= 1e6) return `${num(n / 1e6, 1)} ${tr('εκ.', 'M')}`;
  if (n >= 10000) return `${num(n / 1000, 1)} ${tr('χιλ.', 'k')}`;
  return num(n);
}
