// Application state. Everything lives in this browser: localStorage for data,
// IndexedDB (see media.js) for uploaded videos. There is no server.

import { buildSeed } from './seed.js';
import { setLanguage, lang } from './i18n.js';
import { todayISO, addDays, diffDays } from './core/dates.js';
import { scoreScreen } from './core/quality.js';
import { quote, clonePricing, validatePricing, fitsCapacity, DEFAULT_PRICING } from './core/pricing.js';
import { phaseOf, peakLoad, playsOn, scheduledPlays, airingScreenIds } from './core/schedule.js';
import { checkCreative, categoryAllowed, isCompliant, requiredAttestations, attestationsComplete, CATEGORIES } from './core/compliance.js';
import { segmentOf, exclusivityHolder } from './core/segments.js';
import { templateById, DEFAULT_MEDIA, defaultPackshot } from './core/templates.js';
import { hasVisual } from './core/coach.js';
import { buildAccounts, accountFor } from './core/auth.js';

const KEY = 'pharmaspot:v2';
const VERSION = 2;
const OLD_KEYS = ['pharmaspot:v1']; // earlier data shapes; removed on load

export let state = null;
let screenCache = null;
let storageOk = true;
let onStorageError = () => {};

export const setStorageErrorHandler = (fn) => { onStorageError = fn; };
export const today = () => todayISO();

/* ------------------------------------------------------------------ load / save */

/** Load saved data, or seed the demo on a first visit. Returns true when freshly seeded. */
export function loadState() {
  let fresh = false;
  try {
    for (const old of OLD_KEYS) localStorage.removeItem(old);
    const raw = localStorage.getItem(KEY);
    const saved = raw ? JSON.parse(raw) : null;
    if (saved && saved.version === VERSION && Array.isArray(saved.campaigns)) state = saved;
  } catch { /* unreadable or blocked storage: start from the demo data */ }
  if (!state) {
    state = buildSeed(today());
    fresh = true;
  }
  screenCache = null;
  // A saved session must point at an account that still exists.
  if (state.actor && !accountFor(buildAccounts(state), state.actor.role, state.actor.id)) state.actor = null;
  reanchorDemo();
  setLanguage(state.lang);
  save();
  return fresh;
}

/**
 * Seeded campaigns that the visitor has not touched move with the calendar, so the demo
 * looks the same next week as it does today: some campaigns are always on air.
 */
function reanchorDemo() {
  const delta = diffDays(state.anchor || today(), today());
  state.anchor = today();
  if (delta <= 0) return;
  const move = (iso) => (iso ? addDays(iso, delta) : iso);
  for (const c of state.campaigns) {
    if (!c.seed || c.touched) continue;
    for (const key of ['start', 'end', 'createdOn', 'submittedOn', 'paidOn']) c[key] = move(c[key]);
    if (c.review) c.review.on = move(c.review.on);
    for (const d of Object.values(c.decisions || {})) d.on = move(d.on);
  }
}

export function save() {
  if (!state) return false;
  collectImages();
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    storageOk = true;
    return true;
  } catch (error) {
    if (storageOk) onStorageError(error);
    storageOk = false;
    return false;
  }
}

/** Back to the demo data of a first visit. The language and the signed-in account are kept. */
export function resetDemo() {
  const keepLang = state?.lang || 'el';
  const keepActor = state?.actor || null;
  state = buildSeed(today());
  state.lang = keepLang;
  state.actor = keepActor;
  screenCache = null;
  setLanguage(state.lang);
  save();
}

export const nextId = (prefix) => `${prefix}-${++state.seq}`;

/* ------------------------------------------------------------------ session */

export function setLang(code) {
  state.lang = code === 'en' ? 'en' : 'el';
  setLanguage(state.lang);
  save();
}

/** Sign in as a company, a pharmacy or the administrator. core/auth.js checks the password. */
export function setActor(role, id) {
  state.actor = { role, id: role === 'admin' ? 'admin' : id };
  save();
}

export function signOut() {
  state.actor = null;
  save();
}

export const actor = () => state.actor;
export const signedIn = () => Boolean(state.actor);
/** 'advertiser', 'pharmacy', 'admin', or null when nobody is signed in. */
export const role = () => state.actor?.role || null;

/** The company or pharmacy that is signed in (null for the administrator and for guests). */
export function actorEntity() {
  if (state.actor?.role === 'advertiser') return company(state.actor.id);
  if (state.actor?.role === 'pharmacy') return pharmacy(state.actor.id);
  return null;
}

/** The demo accounts: one for the owner, one per company, one per pharmacy. */
export const accounts = () => buildAccounts(state);
export const accountOf = (roleName, id) => accountFor(accounts(), roleName, id);
export const currentAccount = () => (state.actor ? accountOf(state.actor.role, state.actor.id) : null);

/* ------------------------------------------------------------------ lookups */

export const company = (id) => state.companies.find((c) => c.id === id) || null;
export const pharmacy = (id) => state.pharmacies.find((p) => p.id === id) || null;
export const creative = (id) => state.creatives.find((c) => c.id === id) || null;
export const campaign = (id) => state.campaigns.find((c) => c.id === id) || null;

/** Every screen of the network with its pharmacy and its quality score. */
export function screens() {
  if (!screenCache) {
    screenCache = [];
    for (const p of state.pharmacies) {
      for (const s of p.screens) screenCache.push({ ...s, pharmacyId: p.id, pharmacy: p, quality: scoreScreen(s, p) });
    }
  }
  return screenCache;
}

export const screen = (id) => screens().find((s) => s.id === id) || null;
export const screensOf = (pharmacyId) => screens().filter((s) => s.pharmacyId === pharmacyId);
const pharmacyOfScreen = (screenId) => screen(screenId)?.pharmacyId;

export const creativesOf = (companyId) => state.creatives.filter((c) => c.companyId === companyId);
export const campaignsOf = (companyId) => state.campaigns.filter((c) => c.companyId === companyId);

/* ------------------------------------------------------------------ images */

export function addImage(dataUrl) {
  const id = nextId('img');
  state.images[id] = dataUrl;
  return id;
}

export const imageUrl = (id) => (id ? state.images[id] || null : null);

/** Drop stored images that no creative or approved spot uses any more. */
function collectImages() {
  const used = new Set();
  for (const c of state.creatives) if (c.media?.imageId) used.add(c.media.imageId);
  for (const c of state.campaigns) if (c.creative?.media?.imageId) used.add(c.creative.media.imageId);
  for (const id of Object.keys(state.images)) if (!used.has(id)) delete state.images[id];
}

/** Video keys still referenced by a creative or an approved spot. */
export function usedVideoKeys() {
  const used = new Set();
  for (const c of state.creatives) if (c.media?.videoKey) used.add(c.media.videoKey);
  for (const c of state.campaigns) if (c.creative?.media?.videoKey) used.add(c.creative.media.videoKey);
  return used;
}

/* ------------------------------------------------------------------ creatives */

const STARTER_TEXT = {
  'text-statement': { headline: ['Ένα καθαρό μήνυμα', 'One clear message'], body: ['Μία πρόταση που εξηγεί το όφελος.', 'One sentence that explains the benefit.'] },
  'text-points': { headline: ['Τρεις λόγοι', 'Three reasons'], p1: ['Πρώτο σημείο', 'First point'], p2: ['Δεύτερο σημείο', 'Second point'], p3: ['Τρίτο σημείο', 'Third point'] },
  'text-qa': { headline: ['Μια ερώτηση που ακούς συχνά;', 'A question you often hear?'], body: ['Μια σύντομη, χρήσιμη απάντηση.', 'A short, useful answer.'] },
  'image-split': { headline: ['Το προϊόν σου, καθαρά', 'Your product, clearly'], body: ['Μία πρόταση για το τι κάνει.', 'One sentence on what it does.'] },
  'image-full': { headline: ['Μια εικόνα, ένα μήνυμα', 'One picture, one message'], body: ['Λίγα λόγια πάνω στη λωρίδα.', 'A few words on the band.'] },
  'image-card': { headline: ['Γνώρισε το προϊόν', 'Meet the product'], body: ['Το βασικό του πλεονέκτημα.', 'Its main advantage.'] },
  'video-motion': { headline: ['Ξεκίνα με μια ερώτηση;', 'Start with a question?'], body: ['Συνέχισε με την απάντηση.', 'Follow with the answer.'] },
  'video-upload': { headline: ['Τίτλος του βίντεο', 'Title of the video'] },
};

/** Create a new, empty spot for a company. Refuses categories that may not be advertised. */
export function createCreative(companyId, category, templateId) {
  if (!categoryAllowed(category)) throw new Error('category-not-allowed');
  const template = templateById(templateId);
  if (!template) throw new Error('unknown-template');
  const pick = (pair) => (pair ? pair[lang() === 'el' ? 0 : 1] : '');
  const starter = STARTER_TEXT[templateId] || {};
  const fields = { headline: '', body: '', p1: '', p2: '', p3: '', cta: '', productName: '', inn: '', usage: '', eofNumber: '' };
  for (const key of Object.keys(starter)) fields[key] = pick(starter[key]);
  if (template.fields.includes('cta')) fields.cta = lang() === 'el' ? 'Ρώτησε τον φαρμακοποιό σου' : 'Ask your pharmacist';
  const c = {
    id: nextId('cr'),
    companyId,
    name: lang() === 'el' ? 'Νέο σποτ' : 'New spot',
    category,
    template: templateId,
    duration: Math.max(CATEGORIES[category].minDuration || 10, templateId.startsWith('video') ? 15 : 10),
    fields,
    style: { bg: '#F1F7F4', fg: '#12242B', accent: '#087A41', align: ['image-card', 'video-motion', 'text-statement'].includes(templateId) ? 'center' : 'left' },
    media: { ...DEFAULT_MEDIA, art: template.visual === 'image' ? defaultPackshot(category) : null },
    updatedOn: today(),
  };
  state.creatives.unshift(c);
  save();
  return c;
}

/** Replace a creative with a changed copy. The category can never become a banned one. */
export function saveCreative(next) {
  if (!categoryAllowed(next.category)) throw new Error('category-not-allowed');
  const i = state.creatives.findIndex((c) => c.id === next.id);
  if (i < 0) return null;
  state.creatives[i] = { ...next, updatedOn: today(), seed: false };
  save();
  return state.creatives[i];
}

export function duplicateCreative(id) {
  const source = creative(id);
  if (!source) return null;
  const copy = structuredClone(source);
  copy.id = nextId('cr');
  copy.seed = false;
  copy.gloss = undefined;
  const base = Array.isArray(source.name) ? source.name[lang() === 'el' ? 0 : 1] : source.name;
  copy.name = `${base} (${lang() === 'el' ? 'αντίγραφο' : 'copy'})`;
  copy.updatedOn = today();
  state.creatives.unshift(copy);
  save();
  return copy;
}

export function deleteCreative(id) {
  state.creatives = state.creatives.filter((c) => c.id !== id);
  for (const c of state.campaigns) if (c.status === 'draft' && c.creativeId === id) c.creativeId = null;
  if (state.wizard?.creativeId === id) state.wizard.creativeId = null;
  save();
}

/** Product names of a company, so an awareness spot can be checked for naming one of them. */
export function complianceContext(companyId) {
  const names = creativesOf(companyId)
    .filter((c) => c.category !== 'awareness')
    .map((c) => c.fields?.productName)
    .filter(Boolean);
  return { knownProducts: [...new Set(names)] };
}

export const checkOf = (c) => checkCreative(c, complianceContext(c.companyId));

/**
 * Can this creative be booked? Returns { ok, reason } where reason is
 * 'blocked', 'errors' or 'incomplete' (the template still misses its video).
 */
export function bookable(c) {
  const check = checkOf(c);
  if (check.status === 'blocked') return { ok: false, reason: 'blocked', check };
  if (check.status === 'errors') return { ok: false, reason: 'errors', check };
  if (templateById(c.template)?.visual === 'video' && !hasVisual(c)) return { ok: false, reason: 'incomplete', check };
  if (!String(c.fields?.headline || '').trim()) return { ok: false, reason: 'incomplete', check };
  return { ok: true, reason: null, check };
}

/* ------------------------------------------------------------------ campaigns */

export const phase = (c) => phaseOf(c, today());

/** Is the screen free for this plan? { ok, reason: 'category' | 'taken' | 'full' | null, load, until } */
export function screenAvailability(s, plan, excludeId = null) {
  if (plan.category && s.pharmacy.prefs.accept[plan.category] === false) return { ok: false, reason: 'category', load: 0 };
  const holder = exclusivityHolder(s.pharmacyId, plan, state.campaigns, pharmacyOfScreen, excludeId);
  if (holder) return { ok: false, reason: 'taken', load: 0, until: holder.end };
  const load = peakLoad(s.id, s.pharmacyId, plan.start, plan.end, state.campaigns, excludeId);
  if (!fitsCapacity(load, plan.freq, plan.duration, state.pricing)) return { ok: false, reason: 'full', load };
  return { ok: true, reason: null, load };
}

const planScreens = (ids) => ids.map(screen).filter(Boolean).map((s) => ({ id: s.id, pharmacyId: s.pharmacyId, tier: s.quality.tier, audience: s.quality.audience }));

/** Price a list of screens with today's parameters. */
export function quotePlan({ screenIds, freq, duration, start, end }) {
  return quote({ screens: planScreens(screenIds), freq, duration, start, end }, state.pricing);
}

/** Screens that still count for a campaign: all before review, not refused after it, accepted once paid. */
export function countedScreenIds(c) {
  if (c.status !== 'approved') return c.screenIds;
  return c.screenIds.filter((id) => {
    const status = c.decisions[pharmacyOfScreen(id)]?.status;
    return c.paid ? status === 'accepted' : status === 'accepted' || status === 'pending';
  });
}

export const acceptedScreenIds = (c) => airingScreenIds(c, pharmacyOfScreen);

/**
 * Price of a campaign. A paid campaign keeps the price it was paid at; anything else
 * is priced with today's parameters. `payable` prices only the screens that accepted.
 */
export function campaignQuote(c, { payable = false } = {}) {
  if (c.paid && c.quote) return c.quote;
  const ids = payable ? acceptedScreenIds(c) : countedScreenIds(c);
  return quotePlan({ screenIds: ids, freq: c.freq, duration: c.duration, start: c.start, end: c.end });
}

/** Save the wizard as a draft campaign (new or existing). */
export function saveDraft(data) {
  const existing = data.id ? campaign(data.id) : null;
  const c = existing || { id: nextId('ca'), createdOn: today(), seed: false };
  const source = creative(data.creativeId);
  Object.assign(c, {
    companyId: data.companyId,
    name: data.name,
    creativeId: data.creativeId,
    category: source?.category || c.category || null,
    duration: source?.duration || c.duration || 10,
    screenIds: [...data.screenIds],
    freq: data.freq, start: data.start, end: data.end,
    status: 'draft', paid: false, decisions: {}, attest: { ...(data.attest || {}) }, review: null, quote: null, creative: null,
    touched: true,
  });
  if (!existing) state.campaigns.unshift(c);
  save();
  return c;
}

/**
 * Submit a campaign for review. The spot is frozen as it is now: later edits in the
 * studio do not change what was submitted. Throws when the spot or the plan is not valid.
 */
export function submitCampaign(data) {
  const source = creative(data.creativeId);
  if (!source) throw new Error('no-creative');
  if (!bookable(source).ok) throw new Error('creative-not-compliant');
  if (!attestationsComplete(source.category, data.attest)) throw new Error('attestations-missing');
  if (!data.screenIds.length) throw new Error('no-screens');
  const draft = saveDraft(data);
  for (const id of draft.screenIds) {
    const s = screen(id);
    const ok = s && screenAvailability(s, { category: source.category, companyId: draft.companyId, segment: segmentOf(source), freq: draft.freq, duration: source.duration, start: draft.start, end: draft.end }, draft.id).ok;
    if (!ok) throw new Error('screen-unavailable');
  }
  draft.status = 'review';
  draft.creative = structuredClone(source);
  draft.category = source.category;
  draft.duration = source.duration;
  draft.submittedOn = today();
  draft.attest = Object.fromEntries(requiredAttestations(source.category).map((k) => [k, true]));
  save();
  return draft;
}

export function deleteCampaign(id) {
  state.campaigns = state.campaigns.filter((c) => c.id !== id);
  delete state.plays[id];
  if (state.wizard?.id === id) state.wizard = null;
  save();
}

/** Administrator decision. On approval every pharmacy of the plan gets a request. */
export function reviewCampaign(id, approved, note = '') {
  const c = campaign(id);
  if (!c || c.status !== 'review') return null;
  c.review = { approved, note: String(note || '').trim(), on: today() };
  c.touched = true;
  if (!approved) {
    c.status = 'rejected';
  } else {
    c.status = 'approved';
    c.decisions = {};
    for (const screenId of c.screenIds) {
      const p = screen(screenId)?.pharmacy;
      if (!p || c.decisions[p.id]) continue;
      if (p.prefs.accept[c.category] === false) c.decisions[p.id] = { status: 'declined', on: today(), auto: true, reason: 'category' };
      else if (p.prefs.auto[c.category]) c.decisions[p.id] = { status: 'accepted', on: today(), auto: true };
      else c.decisions[p.id] = { status: 'pending' };
    }
  }
  save();
  return c;
}

/** A pharmacy answers a request. */
export function decideRequest(campaignId, pharmacyId, accept, reason = '') {
  const c = campaign(campaignId);
  const d = c?.decisions?.[pharmacyId];
  if (!c || !d || c.paid) return null;
  c.decisions[pharmacyId] = accept
    ? { status: 'accepted', on: today() }
    : { status: 'declined', on: today(), reason: String(reason || '').trim() };
  c.touched = true;
  save();
  return c;
}

/**
 * Demo payment. Only screens whose pharmacy accepted are paid for; requests that were
 * not answered drop out of the plan. The price is fixed at this moment.
 */
export function payCampaign(id) {
  const c = campaign(id);
  if (!c || c.status !== 'approved' || c.paid) return null;
  if (!acceptedScreenIds(c).length) throw new Error('no-accepted-screens');
  for (const d of Object.values(c.decisions)) if (d.status === 'pending') Object.assign(d, { status: 'dropped', on: today() });
  c.quote = quotePlan({ screenIds: acceptedScreenIds(c), freq: c.freq, duration: c.duration, start: c.start, end: c.end });
  c.paid = true;
  c.paidOn = today();
  c.touched = true;
  save();
  return c;
}

/* ------------------------------------------------------------------ pharmacies */

export function setPreference(pharmacyId, kind, category, value) {
  const p = pharmacy(pharmacyId);
  if (!p || !(category in p.prefs.accept)) return;
  if (kind === 'accept') {
    p.prefs.accept[category] = Boolean(value);
    if (!value) p.prefs.auto[category] = false;
  } else if (kind === 'auto') {
    p.prefs.auto[category] = Boolean(value) && p.prefs.accept[category] !== false;
  }
  save();
}

export function setScreenRented(pharmacyId, screenId, rented) {
  const p = pharmacy(pharmacyId);
  if (!p || !screensOf(pharmacyId).some((s) => s.id === screenId)) return;
  p.rented = { ...p.rented, [screenId]: Boolean(rented) };
  save();
}

/** Campaigns that asked for this pharmacy's screens (approved by the administrator). */
export const requestsFor = (pharmacyId) =>
  state.campaigns.filter((c) => c.status === 'approved' && c.decisions?.[pharmacyId]);

export const pendingRequestCount = (pharmacyId) =>
  requestsFor(pharmacyId).filter((c) => c.decisions[pharmacyId].status === 'pending' && phase(c) !== 'ended').length;

/** Fixed space fee of one pharmacy for one campaign (EUR, net). */
export function pharmacyFee(c, pharmacyId) {
  if (c.paid && c.quote) return c.quote.fees[pharmacyId] || 0;
  const ids = c.screenIds.filter((id) => pharmacyOfScreen(id) === pharmacyId);
  const all = campaignQuote(c);
  if (all.fees[pharmacyId] != null) return all.fees[pharmacyId];
  // The pharmacy is not in the counted plan (it declined): show what its screens would have earned.
  return quotePlan({ screenIds: ids, freq: c.freq, duration: c.duration, start: c.start, end: c.end }).fees[pharmacyId] || 0;
}

/* ------------------------------------------------------------------ screens on air */

/** Campaigns playing on a screen today. */
export function liveCampaignsOn(screenId) {
  const pid = pharmacyOfScreen(screenId);
  return state.campaigns.filter((c) => playsOn(c, screenId, pid, today()));
}

/** Ad-seconds per hour on air on a screen today. */
export const loadToday = (screenId) => liveCampaignsOn(screenId).reduce((sum, c) => sum + c.freq * c.duration, 0);

/** Plays the schedule calls for so far, on one screen of a campaign. */
export function scheduledPlaysOn(c, screenId) {
  const s = screen(screenId);
  if (!s || c.decisions?.[s.pharmacyId]?.status !== 'accepted') return 0;
  return scheduledPlays(c, s.pharmacy.hoursPerWeek, today());
}

let playSaveTimer = null;

/** Count one play shown by the player in this browser. */
export function recordPlay(campaignId, screenId) {
  const byScreen = (state.plays[campaignId] ||= {});
  byScreen[screenId] = (byScreen[screenId] || 0) + 1;
  if (!playSaveTimer) playSaveTimer = setTimeout(() => { playSaveTimer = null; save(); }, 1500);
}

export const recordedPlays = (campaignId, screenId = null) => {
  const byScreen = state.plays[campaignId] || {};
  return screenId ? byScreen[screenId] || 0 : Object.values(byScreen).reduce((a, b) => a + b, 0);
};

export function flushPlays() {
  if (playSaveTimer) { clearTimeout(playSaveTimer); playSaveTimer = null; save(); }
}

/* ------------------------------------------------------------------ pricing parameters */

export function setPricing(next) {
  if (validatePricing(next).length) throw new Error('invalid-pricing');
  state.pricing = clonePricing(next);
  save();
}

export function resetPricing() {
  state.pricing = clonePricing(DEFAULT_PRICING);
  save();
}

export const pricingIsDefault = () => JSON.stringify(state.pricing) === JSON.stringify(clonePricing(DEFAULT_PRICING));

export { isCompliant };
