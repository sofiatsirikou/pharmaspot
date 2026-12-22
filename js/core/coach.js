// "Ad coach": rule-based readability checks for a spot that people see from a few metres
// away, for a few seconds. These are fixed rules with weights, not a language model.
// Pure functions, covered by tests/coach.test.js.

import { countWords, filled } from './text.js';
import { isProductCategory } from './compliance.js';
import { templateById, templateFields, defaultPackshot } from './templates.js';

export const COACH_RULES = Object.freeze({
  headlineMaxWords: 7,
  wordsPerSecond: 2,
  minContrast: 4.5,
});

export const DARK_TEXT = '#12242B';
export const LIGHT_TEXT = '#FFFFFF';
const SPOT_DURATIONS = [10, 15, 20, 30];

function hexToRgb(hex) {
  let h = String(hex || '').trim().replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return [0, 0, 0];
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two hex colours, from 1 to 21. */
export function contrastRatio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Dark or light text, whichever reads better on the background. */
export const bestTextColour = (background) =>
  contrastRatio(DARK_TEXT, background) >= contrastRatio(LIGHT_TEXT, background) ? DARK_TEXT : LIGHT_TEXT;

/** Words of the message a viewer has to read (legal lines are not counted). */
export function messageWords(creative) {
  const fields = creative.fields || {};
  return templateFields(creative.template).reduce((sum, key) => sum + countWords(fields[key]), 0);
}

const isShouting = (value) => {
  const text = String(value || '');
  const letters = text.replace(/[^\p{L}]/gu, '');
  return letters.length >= 12 && text === text.toUpperCase() && text !== text.toLowerCase();
};

/** Does the spot have the picture or video its template needs? null when it needs none. */
export function hasVisual(creative) {
  const template = templateById(creative.template);
  const media = creative.media || {};
  if (!template || !template.visual) return null;
  if (template.visual === 'video') return Boolean(media.videoKey);
  return Boolean(media.imageId || media.art);
}

/**
 * Run the coach.
 * @returns {{score:number, checks:{id:string, ok:boolean, weight:number, msg:string[], fix:string|null, field:string|null}[]}}
 */
export function coach(creative) {
  const fields = creative.fields || {};
  const style = creative.style || {};
  const shown = templateFields(creative.template);
  const duration = Number(creative.duration) || 10;
  const checks = [];
  const add = (id, weight, ok, msg, fix = null, field = null) =>
    checks.push({ id, weight, ok, msg, fix: ok ? null : fix, field: ok ? null : field });

  const headlineWords = countWords(fields.headline);
  const max = COACH_RULES.headlineMaxWords;
  add('headline', 20, headlineWords > 0 && headlineWords <= max,
    headlineWords === 0
      ? ['Γράψε έναν τίτλο.', 'Write a headline.']
      : headlineWords <= max
        ? [`Τίτλος ${headlineWords} λέξεων: διαβάζεται με μια ματιά.`, `${headlineWords}-word headline: reads at a glance.`]
        : [`Ο τίτλος έχει ${headlineWords} λέξεις. Έως ${max} διαβάζονται από απόσταση.`, `The headline has ${headlineWords} words. Up to ${max} read well from a distance.`],
    headlineWords > max ? 'shorten-headline' : null, 'headline');

  const words = messageWords(creative);
  const budget = Math.round(duration * COACH_RULES.wordsPerSecond);
  const neededDuration = SPOT_DURATIONS.find((d) => d * COACH_RULES.wordsPerSecond >= words);
  add('pace', 20, words <= budget,
    words <= budget
      ? [`${words} λέξεις σε ${duration} δευτερόλεπτα: προλαβαίνουν να διαβαστούν.`, `${words} words in ${duration} seconds: enough time to read.`]
      : [`${words} λέξεις σε ${duration} δευτερόλεπτα είναι πολλές. Χωρούν περίπου ${budget}.`, `${words} words in ${duration} seconds is too many. About ${budget} fit.`],
    neededDuration ? 'extend-duration' : null, neededDuration ? null : 'body');

  const ratio = contrastRatio(style.fg || DARK_TEXT, style.bg || '#FFFFFF');
  const ratioText = ratio.toFixed(1);
  add('contrast', 20, ratio >= COACH_RULES.minContrast,
    ratio >= COACH_RULES.minContrast
      ? [`Αντίθεση κειμένου ${ratioText.replace('.', ',')}:1, ευανάγνωστο.`, `Text contrast ${ratioText}:1, legible.`]
      : [`Χαμηλή αντίθεση κειμένου, ${ratioText.replace('.', ',')}:1. Χρειάζεται τουλάχιστον 4,5:1.`, `Low text contrast, ${ratioText}:1. At least 4.5:1 is needed.`],
    'fix-contrast');

  if (shown.includes('cta')) {
    add('cta', 10, filled(fields.cta),
      filled(fields.cta)
        ? ['Υπάρχει σαφής προτροπή.', 'There is a clear call to action.']
        : ['Λείπει η προτροπή, π.χ. «Ρώτησε τον φαρμακοποιό σου».', 'The call to action is missing, e.g. "Ask your pharmacist".'],
      'add-cta', 'cta');
  }

  if (isProductCategory(creative.category)) {
    add('product', 10, filled(fields.productName),
      filled(fields.productName)
        ? ['Το προϊόν έχει ονομασία.', 'The product is named.']
        : ['Δώσε την ονομασία του προϊόντος.', 'Give the product name.'],
      null, 'productName');
  }

  const shownText = shown.map((key) => fields[key] || '');
  const shouting = shownText.some(isShouting) || /[!;?]{2,}|!\s*!/.test(shownText.join(' '));
  add('tone', 10, !shouting,
    shouting
      ? ['Κεφαλαία ή πολλά θαυμαστικά κουράζουν. Κράτησε ήρεμο τόνο.', 'Capitals or repeated exclamation marks tire the eye. Keep a calm tone.']
      : ['Ήρεμος τόνος, ταιριάζει σε χώρο υγείας.', 'Calm tone, right for a health setting.'],
    'calm-tone');

  const visual = hasVisual(creative);
  if (visual !== null) {
    const video = templateById(creative.template)?.visual === 'video';
    add('visual', 10, visual,
      visual
        ? video ? ['Υπάρχει βίντεο.', 'There is a video.'] : ['Υπάρχει εικόνα προϊόντος.', 'There is a product picture.']
        : video ? ['Ανέβασε το βίντεο του σποτ.', 'Upload the video for the spot.'] : ['Λείπει η εικόνα. Πρόσθεσε φωτογραφία ή έτοιμο σχέδιο συσκευασίας.', 'The picture is missing. Add a photo or a built-in pack-shot.'],
      video ? null : 'add-packshot', video ? 'video' : null);
  }

  const total = checks.reduce((sum, c) => sum + c.weight, 0);
  const earned = checks.reduce((sum, c) => sum + (c.ok ? c.weight : 0), 0);
  return { score: Math.round((earned / total) * 100), checks };
}

export const FIX_LABELS = {
  'shorten-headline': ['Κράτησε 7 λέξεις', 'Keep 7 words'],
  'extend-duration': ['Αύξησε τη διάρκεια', 'Lengthen the spot'],
  'fix-contrast': ['Διόρθωσε το χρώμα κειμένου', 'Fix the text colour'],
  'add-cta': ['Πρόσθεσε προτροπή', 'Add a call to action'],
  'calm-tone': ['Ηρέμησε τον τόνο', 'Calm the tone'],
  'add-packshot': ['Πρόσθεσε σχέδιο συσκευασίας', 'Add a pack-shot'],
};

const sentenceCase = (text) => {
  const lower = text.toLowerCase();
  return lower.replace(/(^|[.!;?]\s+)(\p{L})/gu, (m, lead, ch) => lead + ch.toUpperCase());
};

/**
 * Apply a one-click fix. Returns a changed copy; the original is left alone.
 * @param language 'el' or 'en', used for the suggested call to action
 */
export function applyFix(creative, fixId, language = 'el') {
  const next = structuredClone(creative);
  next.fields = next.fields || {};
  next.style = next.style || {};
  next.media = next.media || {};
  const shown = templateFields(next.template);

  if (fixId === 'shorten-headline') {
    const parts = String(next.fields.headline || '').trim().split(/\s+/);
    const keep = parts.slice(0, COACH_RULES.headlineMaxWords).join(' ').replace(/[,·:–-]+$/, '');
    const rest = parts.slice(COACH_RULES.headlineMaxWords).join(' ');
    next.fields.headline = keep;
    if (rest && shown.includes('body')) {
      const capital = rest.charAt(0).toUpperCase() + rest.slice(1);
      next.fields.body = filled(next.fields.body) ? `${capital} ${next.fields.body}` : capital;
    }
  } else if (fixId === 'extend-duration') {
    const words = messageWords(next);
    next.duration = SPOT_DURATIONS.find((d) => d * COACH_RULES.wordsPerSecond >= words) || 30;
  } else if (fixId === 'fix-contrast') {
    next.style.fg = bestTextColour(next.style.bg || '#FFFFFF');
  } else if (fixId === 'add-cta') {
    next.fields.cta = language === 'en' ? 'Ask your pharmacist' : 'Ρώτησε τον φαρμακοποιό σου';
  } else if (fixId === 'calm-tone') {
    for (const key of shown) {
      let value = String(next.fields[key] || '');
      if (isShouting(value)) value = sentenceCase(value);
      value = value.replace(/!(\s*!)+/g, '!').replace(/([;?])\1+/g, '$1');
      next.fields[key] = value;
    }
  } else if (fixId === 'add-packshot') {
    next.media.art = defaultPackshot(next.category);
  }
  return next;
}
