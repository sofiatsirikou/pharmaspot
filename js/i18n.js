// Language and formatting. Greek is the default; one button switches everything to English.
// Texts live next to the markup that uses them, as pairs: tr('Ελληνικά', 'English').

let current = 'el';

export const LANGUAGES = ['el', 'en'];

export function setLanguage(code) {
  current = code === 'en' ? 'en' : 'el';
  document.documentElement.lang = current;
}

export const lang = () => current;
export const isGreek = () => current === 'el';

/** Pick the text for the current language. */
export const tr = (el, en) => (current === 'el' ? el : en);

/** Pick from a [el, en] pair or an {el, en} object; plain strings pass through. */
export function L(value) {
  if (Array.isArray(value)) return value[current === 'el' ? 0 : 1];
  if (value && typeof value === 'object') return value[current] ?? value.el ?? '';
  return value ?? '';
}

const locale = () => (current === 'el' ? 'el-GR' : 'en-GB');

export const money = (amount, digits = 2) =>
  new Intl.NumberFormat(locale(), { style: 'currency', currency: 'EUR', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(Number(amount) || 0);

export const num = (n, digits = 0) =>
  new Intl.NumberFormat(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(Number(n) || 0);

export const pct = (n, digits = 0) => `${num(n, digits)}%`;

const asDate = (iso) => {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** 5 Μαρ 2026 / 5 Mar 2026 */
export const date = (iso) =>
  iso ? new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(asDate(iso)) : '';

/** 5 Μαρ / 5 Mar */
export const dateShort = (iso) =>
  iso ? new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short' }).format(asDate(iso)) : '';

/** "5 Μαρ – 1 Απρ 2026" */
export const dateRange = (start, end) => `${dateShort(start)} – ${date(end)}`;

/** Greek and English plural: plural(3, 'οθόνη', 'οθόνες', 'screen', 'screens') */
export const plural = (count, elOne, elMany, enOne, enMany) =>
  current === 'el' ? (count === 1 ? elOne : elMany) : count === 1 ? enOne : enMany;

/** "3 οθόνες" / "3 screens" */
export const count = (n, elOne, elMany, enOne, enMany) => `${num(n)} ${plural(n, elOne, elMany, enOne, enMany)}`;
