// Campaign wizard: 1. pick a compliant spot, 2. pick screens, frequency and dates with a
// live price, 3. automatic check, attestations and submit. Drafts can be saved and resumed.

import { SEGMENTS, segmentOf } from '../core/segments.js';
import { route, go, refresh } from '../router.js';
import { on, onChange, onInput, esc, icon, toast, confirmDialog, tierBadge, scoreBreakdown, screenSpec, categoryChip, AREA_NAMES, POSITION_NAMES, emptyState } from '../ui.js';
import { tr, L, money, num, pct, count, date } from '../i18n.js';
import {
  state, save, today, creative, creativesOf, campaign, screens, screenAvailability, quotePlan, bookable,
  saveDraft, submitCampaign, checkOf,
} from '../store.js';
import { renderSpot, bezel } from '../spot.js';
import { addDays, isISODate, weeksInRange, daysInRange } from '../core/dates.js';
import { FREQUENCIES, weeklyScreenPrice, nextVolumeStep } from '../core/pricing.js';
import { weeklyViews } from '../core/quality.js';
import { CATEGORIES, ATTESTATIONS, requiredAttestations, attestationsComplete } from '../core/compliance.js';
import { templateById } from '../core/templates.js';
import { REGIONS } from '../seed.js';
import { nameOf, findingsList, mandatoryList, complianceChip, priceBreakdown, reachFigures } from './parts.js';

const MAX_WEEKS = 26;
const companyId = () => state.actor.id;

/** Start the wizard, fresh or from an existing draft or rejected campaign, and open it. */
export function startWizard({ creativeId = null, campaignId = null } = {}) {
  const existing = campaignId ? campaign(campaignId) : null;
  const start = today();
  if (existing) {
    state.wizard = {
      id: existing.id, companyId: existing.companyId, step: existing.creativeId && creative(existing.creativeId) ? 2 : 1,
      creativeId: creative(existing.creativeId) ? existing.creativeId : null,
      screenIds: [...existing.screenIds], freq: existing.freq,
      start: existing.start < today() ? start : existing.start,
      end: existing.start < today() ? addDays(start, daysInRange(existing.start, existing.end) - 1) : existing.end,
      name: nameOf(existing), attest: {}, filters: { region: 'all', tier: 'all', position: 'all', freeOnly: false },
    };
  } else {
    const c = creativeId ? creative(creativeId) : null;
    state.wizard = {
      id: null, companyId: companyId(), step: c ? 2 : 1, creativeId: c ? c.id : null,
      screenIds: [], freq: 4, start, end: addDays(start, 27),
      name: c ? nameOf(c) : '', attest: {}, filters: { region: 'all', tier: 'all', position: 'all', freeOnly: false },
    };
  }
  save();
  go('campaigns/new');
}

const wiz = () => state.wizard;
const spot = () => (wiz().creativeId ? creative(wiz().creativeId) : null);

function plan() {
  const c = spot();
  return { category: c?.category, companyId: wiz().companyId, segment: segmentOf(c), freq: wiz().freq, duration: c?.duration || 10, start: wiz().start, end: wiz().end };
}

const datesValid = () => {
  const w = wiz();
  return isISODate(w.start) && isISODate(w.end) && w.start >= today() && w.end >= w.start && weeksInRange(w.start, w.end) <= MAX_WEEKS;
};

/** Every screen with its availability for the current plan. */
function screenRows() {
  const p = plan();
  const usable = datesValid();
  return screens().map((s) => ({ s, availability: usable ? screenAvailability(s, p, wiz().id) : { ok: true, reason: null, load: 0 } }));
}

/** Drop selected screens that can no longer be booked; tell the user how many and why. */
function pruneSelection() {
  const rows = new Map(screenRows().map((r) => [r.s.id, r]));
  const before = wiz().screenIds.length;
  const full = wiz().screenIds.filter((id) => rows.get(id)?.availability.reason === 'full').length;
  const taken = wiz().screenIds.filter((id) => rows.get(id)?.availability.reason === 'taken').length;
  wiz().screenIds = wiz().screenIds.filter((id) => rows.get(id)?.availability.ok);
  const dropped = before - wiz().screenIds.length;
  if (dropped && taken) {
    toast(tr('Βγήκαν οθόνες από την επιλογή: σε αυτά τα φαρμακεία το είδος είναι εξαντλημένο.', 'Screens were removed from the selection: the product type is sold out in those pharmacies.'), 'info');
  } else if (dropped) {
    toast(tr(
      `${dropped === 1 ? 'Μία οθόνη βγήκε' : dropped + ' οθόνες βγήκαν'} από την επιλογή: ${full ? 'δεν έχουν ελεύθερο χρόνο για αυτό το πρόγραμμα' : 'το φαρμακείο δεν δέχεται αυτή την κατηγορία'}.`,
      `${dropped === 1 ? 'One screen was' : dropped + ' screens were'} removed from the selection: ${full ? 'no free airtime for this schedule' : 'the pharmacy does not accept this category'}.`), 'info');
  }
}

/* ------------------------------------------------------------------ step 1 */

function stepCreative() {
  const mine = creativesOf(companyId());
  if (!mine.length) {
    return emptyState(tr('Δεν έχεις σποτ ακόμη', 'You have no spots yet'), tr('Φτιάξε πρώτα ένα σποτ στο στούντιο.', 'Make a spot in the studio first.'),
      `<a class="btn btn--primary" href="#/studio/new">${icon('plus')}${esc(tr('Νέο σποτ', 'New spot'))}</a>`);
  }
  const cards = mine.map((c) => {
    const ready = bookable(c);
    const reason = { errors: tr('Δεν περνά τον έλεγχο κανόνων.', 'It does not pass the rule check.'), incomplete: tr('Λείπει τίτλος ή βίντεο.', 'The headline or the video is missing.'), blocked: tr('Η κατηγορία απαγορεύεται.', 'The category is not allowed.') }[ready.reason];
    return `<div class="choice ${ready.ok ? '' : 'choice--off'}">
      <input type="radio" class="choice__input" name="wiz-creative" id="wiz-c-${esc(c.id)}" value="${esc(c.id)}" ${wiz().creativeId === c.id ? 'checked' : ''} ${ready.ok ? '' : 'disabled'} data-change="wiz-creative">
      <label class="choice__label" for="wiz-c-${esc(c.id)}">
        ${bezel(renderSpot(c))}
        <span class="choice__name">${esc(nameOf(c))}</span>
        <span class="choice__meta">${esc(L(templateById(c.template)?.name))}, ${c.duration}″</span>
        <span class="taglist">${categoryChip(c.category)}${complianceChip(ready.check)}</span>
      </label>
      ${ready.ok ? '' : `<p class="choice__why">${icon('alert')}<span>${esc(reason)} <a href="#/studio/${esc(c.id)}">${esc(tr('Διόρθωσέ το στο στούντιο', 'Fix it in the studio'))}</a></span></p>`}
    </div>`;
  }).join('');
  const chosen = spot();
  return `
    <p class="section__note">${esc(tr('Μόνο σποτ που περνούν τον έλεγχο κανόνων μπορούν να κλείσουν οθόνες.', 'Only spots that pass the rule check can book screens.'))}</p>
    <div class="choicegrid">${cards}</div>
    <div class="wizbar">
      <button type="button" class="btn btn--quiet" data-action="wiz-cancel">${esc(tr('Άκυρο', 'Cancel'))}</button>
      <button type="button" class="btn btn--primary" data-action="wiz-step" data-step="2" ${chosen && bookable(chosen).ok ? '' : 'disabled'}>${esc(tr('Συνέχεια: οθόνες', 'Continue: screens'))}</button>
    </div>`;
}

/* ------------------------------------------------------------------ step 2 */

function pricePanel(rows) {
  const w = wiz();
  const c = spot();
  const q = quotePlan({ screenIds: w.screenIds, freq: w.freq, duration: c.duration, start: w.start, end: w.end });
  const next = nextVolumeStep(q.screenCount, state.pricing);
  const problems = [];
  if (!datesValid()) problems.push(tr(`Οι ημερομηνίες δεν είναι έγκυρες: έναρξη από σήμερα, έως ${MAX_WEEKS} εβδομάδες.`, `The dates are not valid: start from today, up to ${MAX_WEEKS} weeks.`));
  if (!w.screenIds.length) problems.push(tr('Διάλεξε τουλάχιστον μία οθόνη.', 'Choose at least one screen.'));
  if (!String(w.name).trim()) problems.push(tr('Δώσε όνομα στην καμπάνια.', 'Give the campaign a name.'));
  const ok = !problems.length;
  const free = rows.filter((r) => r.availability.ok).length;
  return `<aside class="pricepanel" aria-label="${esc(tr('Τιμή', 'Price'))}">
    <h3>${esc(tr('Τιμή καμπάνιας', 'Campaign price'))}</h3>
    <p class="pricepanel__plan">${esc(tr(`Σποτ ${c.duration}″, ${w.freq} φορές την ώρα`, `${c.duration}″ spot, ${w.freq} plays an hour`))}</p>
    ${priceBreakdown(q)}
    ${next && q.screenCount ? `<p class="pricepanel__hint">${icon('info')}<span>${esc(tr(`Με ${next.missing === 1 ? 'μία ακόμη οθόνη' : next.missing + ' ακόμη οθόνες'} η έκπτωση όγκου γίνεται ${pct(next.pct)}.`, `${next.missing === 1 ? 'One more screen takes' : next.missing + ' more screens take'} the volume discount to ${pct(next.pct)}.`))}</span></p>` : ''}
    ${reachFigures(q)}
    <p class="pricepanel__fee">${esc(tr(`Τα φαρμακεία παίρνουν το ${pct(state.pricing.pharmacySharePct)} της καθαρής αξίας των οθονών τους, ${money(q.feeTotal)} εδώ. Είναι σταθερή αμοιβή χώρου και δεν εξαρτάται ποτέ από πωλήσεις προϊόντων.`, `Pharmacies receive ${pct(state.pricing.pharmacySharePct)} of the net price of their screens, ${money(q.feeTotal)} here. It is a fixed space fee and never depends on product sales.`))}</p>
    ${problems.length ? `<ul class="pricepanel__todo">${problems.map((p) => `<li>${icon('alert')}<span>${esc(p)}</span></li>`).join('')}</ul>` : ''}
    <button type="button" class="btn btn--primary btn--block" data-action="wiz-step" data-step="3" ${ok ? '' : 'disabled'}>${esc(tr('Συνέχεια: έλεγχος', 'Continue: check'))}</button>
    <button type="button" class="btn btn--block" data-action="wiz-draft" ${String(w.name).trim() ? '' : 'disabled'}>${esc(tr('Αποθήκευση προχείρου', 'Save draft'))}</button>
    <p class="pricepanel__small">${esc(tr(`${free} από ${rows.length} οθόνες είναι διαθέσιμες για αυτό το πρόγραμμα.`, `${free} of ${rows.length} screens are available for this schedule.`))} <a href="#/pricing">${esc(tr('Πώς βγαίνει η τιμή', 'How pricing works'))}</a></p>
  </aside>`;
}

function stepScreens() {
  const w = wiz();
  const c = spot();
  if (!c) { w.step = 1; return stepCreative(); }
  const rows = screenRows();
  const f = w.filters;
  const shown = rows.filter(({ s, availability }) =>
    (f.region === 'all' || s.pharmacy.region === f.region)
    && (f.tier === 'all' || s.quality.tier === f.tier)
    && (f.position === 'all' || s.position === f.position)
    && (!f.freeOnly || availability.ok));
  const selectable = shown.filter((r) => r.availability.ok);
  const selected = new Set(w.screenIds);
  const allShownSelected = selectable.length > 0 && selectable.every((r) => selected.has(r.s.id));
  const weeks = datesValid() ? weeksInRange(w.start, w.end) : 0;

  const list = shown.map(({ s, availability }) => {
    const off = !availability.ok;
    const reason = availability.reason === 'taken'
      ? tr(`Εξαντλημένο: άλλη εταιρεία διαφημίζει «${L(SEGMENTS[c.category][segmentOf(c)])}» έως ${date(availability.until)}`, `Sold out: another company advertises "${L(SEGMENTS[c.category][segmentOf(c)])}" until ${date(availability.until)}`)
      : availability.reason === 'full'
      ? tr('Γεμάτη αυτές τις ημερομηνίες', 'Full on these dates')
      : availability.reason === 'category' ? tr(`Το φαρμακείο δεν δέχεται: ${L(CATEGORIES[c.category].short)}`, `The pharmacy does not accept: ${L(CATEGORIES[c.category].short)}`) : '';
    const price = weeklyScreenPrice(s.quality.tier, w.freq, c.duration, state.pricing);
    return `<li class="pickrow ${off ? 'pickrow--off' : ''} ${selected.has(s.id) ? 'is-selected' : ''}">
      <input type="checkbox" class="pickrow__box" id="wiz-s-${esc(s.id)}" data-change="wiz-toggle" data-id="${esc(s.id)}" ${selected.has(s.id) ? 'checked' : ''} ${off ? 'disabled' : ''} aria-describedby="${off ? `wiz-r-${esc(s.id)}` : ''}">
      <label class="pickrow__main" for="wiz-s-${esc(s.id)}">
        <b>${esc(L(s.pharmacy.name))}</b>
        <span>${esc(L(s.pharmacy.city))}, ${esc(L(AREA_NAMES[s.pharmacy.area]).toLowerCase())}</span>
        <span>${esc(screenSpec(s))}</span>
      </label>
      <div class="pickrow__tier">${tierBadge(s.quality.tier)}</div>
      <div class="pickrow__score">${scoreBreakdown(s.quality, { compact: true })}</div>
      <div class="pickrow__num"><b>${num(weeklyViews(s.quality.audience, w.freq))}</b><span>${esc(tr('προβολές/εβδ.', 'views/week'))}</span></div>
      <div class="pickrow__num"><b>${money(price)}</b><span>${esc(tr('την εβδομάδα', 'a week'))}</span></div>
      ${off ? `<p class="pickrow__why" id="wiz-r-${esc(s.id)}">${icon('ban')}${esc(reason)}</p>` : ''}
    </li>`;
  }).join('');

  const regionOptions = [`<option value="all">${esc(tr('Όλες οι περιοχές', 'All regions'))}</option>`]
    .concat(Object.entries(REGIONS).map(([id, name]) => `<option value="${id}" ${f.region === id ? 'selected' : ''}>${esc(L(name))}</option>`)).join('');
  const positionOptions = [`<option value="all">${esc(tr('Όλες οι θέσεις', 'All positions'))}</option>`]
    .concat(Object.entries(POSITION_NAMES).map(([id, name]) => `<option value="${id}" ${f.position === id ? 'selected' : ''}>${esc(L(name))}</option>`)).join('');
  const tierSeg = ['all', 'A', 'B', 'C'].map((t) => `<label class="seg__item"><input type="radio" name="wiz-tier" value="${t}" ${f.tier === t ? 'checked' : ''} data-change="wiz-filter" data-key="tier"><span>${t === 'all' ? esc(tr('Όλες', 'All')) : t}</span></label>`).join('');
  const freqSeg = FREQUENCIES.map((n) => `<label class="seg__item"><input type="radio" name="wiz-freq" id="wiz-freq-${n}" value="${n}" ${w.freq === n ? 'checked' : ''} data-change="wiz-freq"><span>${n}</span></label>`).join('');

  return `
    <div class="wizgrid">
      <div class="wizgrid__main">
        <div class="wizspot">
          <div class="wizspot__screen">${bezel(renderSpot(c))}</div>
          <div><b>${esc(nameOf(c))}</b><br><span class="muted">${esc(L(CATEGORIES[c.category].short))}, ${c.duration}″</span><br>
            <button type="button" class="linkbtn" data-action="wiz-step" data-step="1">${esc(tr('Άλλο σποτ', 'Another spot'))}</button></div>
        </div>

        <fieldset class="wizset">
          <legend>${esc(tr('Πρόγραμμα', 'Schedule'))}</legend>
          <div class="field"><label class="field__label" for="wiz-name">${esc(tr('Όνομα καμπάνιας', 'Campaign name'))}</label>
            <input class="input" id="wiz-name" type="text" maxlength="80" value="${esc(w.name)}" data-input="wiz-name" autocomplete="off"></div>
          <div class="formgrid formgrid--2">
            <div class="field ${isISODate(w.start) && w.start >= today() ? '' : 'field--error'}"><label class="field__label" for="wiz-start">${esc(tr('Έναρξη', 'Start'))}</label>
              <input class="input" id="wiz-start" type="date" min="${today()}" value="${esc(w.start)}" data-change="wiz-date" data-key="start"></div>
            <div class="field ${isISODate(w.end) && w.end >= w.start ? '' : 'field--error'}"><label class="field__label" for="wiz-end">${esc(tr('Λήξη', 'End'))}</label>
              <input class="input" id="wiz-end" type="date" min="${esc(w.start)}" value="${esc(w.end)}" data-change="wiz-date" data-key="end"></div>
          </div>
          <div class="row"><span class="field__hint">${esc(tr('Γρήγορη επιλογή:', 'Quick pick:'))}</span>
            ${[1, 2, 4, 8].map((n) => `<button type="button" class="btn btn--small" data-action="wiz-weeks" data-weeks="${n}" aria-pressed="${weeks === n && daysInRange(w.start, w.end) === n * 7}">${esc(count(n, 'εβδομάδα', 'εβδομάδες', 'week', 'weeks'))}</button>`).join('')}
            ${weeks ? `<span class="field__hint">${esc(tr(`Χρεώνονται ${weeks} ${weeks === 1 ? 'εβδομάδα' : 'εβδομάδες'}: κάθε εβδομάδα που ξεκινά μετράει ολόκληρη.`, `${weeks} ${weeks === 1 ? 'week is' : 'weeks are'} billed: every started week counts in full.`))}</span>` : ''}</div>
          <div class="field"><span class="field__label" id="wiz-freq-label">${esc(tr('Συχνότητα: προβολές την ώρα', 'Frequency: plays an hour'))}</span>
            <div class="seg" role="radiogroup" aria-labelledby="wiz-freq-label">${freqSeg}</div>
            <span class="field__hint">${esc(tr(`Το σποτ θα πιάνει ${num(w.freq * c.duration)} από τα ${num(state.pricing.capacity)} δευτερόλεπτα διαφήμισης που χωρά κάθε οθόνη την ώρα.`, `The spot takes ${num(w.freq * c.duration)} of the ${num(state.pricing.capacity)} ad-seconds each screen carries per hour.`))}</span></div>
        </fieldset>

        <fieldset class="wizset">
          <legend>${esc(tr('Οθόνες', 'Screens'))}</legend>
          <div class="filters">
            <div class="field"><label class="field__label" for="wiz-region">${esc(tr('Περιοχή', 'Region'))}</label><select class="select" id="wiz-region" data-change="wiz-filter" data-key="region">${regionOptions}</select></div>
            <div class="field"><span class="field__label" id="wiz-tier-label">${esc(tr('Βαθμίδα', 'Tier'))}</span><div class="seg" role="radiogroup" aria-labelledby="wiz-tier-label">${tierSeg}</div></div>
            <div class="field"><label class="field__label" for="wiz-position">${esc(tr('Θέση οθόνης', 'Screen position'))}</label><select class="select" id="wiz-position" data-change="wiz-filter" data-key="position">${positionOptions}</select></div>
            <label class="check filters__free"><input type="checkbox" id="wiz-free" ${f.freeOnly ? 'checked' : ''} data-change="wiz-filter" data-key="freeOnly"><span>${esc(tr('Μόνο διαθέσιμες', 'Available only'))}</span></label>
          </div>
          <div class="listbar">
            <p><b>${esc(count(w.screenIds.length, 'οθόνη επιλεγμένη', 'οθόνες επιλεγμένες', 'screen selected', 'screens selected'))}</b>, ${esc(tr(`φαίνονται ${shown.length}`, `${shown.length} shown`))}</p>
            <div class="row">
              <button type="button" class="btn btn--small" data-action="wiz-select-all" ${selectable.length && !allShownSelected ? '' : 'disabled'}>${esc(tr(`Επιλογή όσων φαίνονται (${selectable.length})`, `Select all shown (${selectable.length})`))}</button>
              <button type="button" class="btn btn--small" data-action="wiz-clear" ${w.screenIds.length ? '' : 'disabled'}>${esc(tr('Καθαρισμός', 'Clear'))}</button>
            </div>
          </div>
          ${shown.length ? `<ul class="picklist2">${list}</ul>` : `<p class="muted">${esc(tr('Καμία οθόνη με αυτά τα φίλτρα.', 'No screens match these filters.'))}</p>`}
        </fieldset>
      </div>
      ${pricePanel(rows)}
    </div>`;
}

/* ------------------------------------------------------------------ step 3 */

function stepCheck() {
  const w = wiz();
  const c = spot();
  if (!c || !w.screenIds.length || !datesValid()) { w.step = 2; return stepScreens(); }
  const check = checkOf(c);
  const ready = bookable(c);
  const q = quotePlan({ screenIds: w.screenIds, freq: w.freq, duration: c.duration, start: w.start, end: w.end });
  const keys = requiredAttestations(c.category);
  const complete = attestationsComplete(c.category, w.attest);
  const pharmacies = new Set(w.screenIds.map((id) => screens().find((s) => s.id === id)?.pharmacyId)).size;
  const boxes = keys.map((k) => `<label class="check"><input type="checkbox" id="wiz-a-${k}" ${w.attest[k] ? 'checked' : ''} data-change="wiz-attest" data-key="${k}"><span>${esc(L(ATTESTATIONS[k]))}</span></label>`).join('');
  return `
    <div class="wizgrid">
      <div class="wizgrid__main">
        <section class="wizset">
          <h3 class="wizset__title">${esc(tr('Αυτόματος έλεγχος', 'Automatic check'))} ${complianceChip(check)}</h3>
          ${ready.ok
            ? `<div class="note note--ok">${icon('check')}<div>${esc(check.warnings
              ? tr('Το σποτ μπορεί να υποβληθεί. Ο διαχειριστής θα δει και τις επισημάνσεις παρακάτω.', 'The spot can be submitted. The administrator will also see the warnings below.')
              : tr('Δεν βρέθηκε διατύπωση που να παραβιάζει τους κανόνες της κατηγορίας.', 'No wording was found that breaks the rules of this category.'))}</div></div>`
            : `<div class="note note--error">${icon('alert')}<div>${esc(tr('Το σποτ άλλαξε και δεν περνά πλέον τον έλεγχο.', 'The spot has changed and no longer passes the check.'))} <a href="#/studio/${esc(c.id)}">${esc(tr('Διόρθωσέ το στο στούντιο', 'Fix it in the studio'))}</a></div></div>`}
          ${findingsList(check)}
          <h4 class="wizset__sub">${esc(tr('Τι προσθέτει η πλατφόρμα στο σποτ', 'What the platform adds to the spot'))}</h4>
          ${mandatoryList(c)}
        </section>
        <section class="wizset">
          <h3 class="wizset__title">${esc(tr('Δηλώσεις της εταιρείας', 'Company attestations'))}</h3>
          <p class="section__note">${esc(tr('Ο αυτόματος έλεγχος δεν βλέπει άδειες και έγγραφα. Αυτά τα δηλώνεις εσύ.', 'The automatic check cannot see licences and documents. You declare those.'))}</p>
          <div class="stack stack--sm">${boxes}</div>
        </section>
        <div class="wizbar">
          <button type="button" class="btn btn--quiet" data-action="wiz-step" data-step="2">${icon('chevron-left')}${esc(tr('Πίσω στις οθόνες', 'Back to screens'))}</button>
          <span class="spacer"></span>
          <button type="button" class="btn" data-action="wiz-draft">${esc(tr('Αποθήκευση προχείρου', 'Save draft'))}</button>
          <button type="button" class="btn btn--primary" data-action="wiz-submit" ${complete && ready.ok ? '' : 'disabled'}>${icon('send')}${esc(tr('Υποβολή για έλεγχο', 'Submit for review'))}</button>
        </div>
        ${complete ? '' : `<p class="field__hint right">${esc(tr('Τσέκαρε όλες τις δηλώσεις για να υποβάλεις.', 'Tick every attestation to submit.'))}</p>`}
      </div>
      <aside class="pricepanel">
        <div class="pricepanel__spot">${bezel(renderSpot(c))}</div>
        <h3>${esc(w.name)}</h3>
        <p class="pricepanel__plan">${esc(nameOf(c))}<br>${esc(date(w.start))} – ${esc(date(w.end))}<br>${esc(tr(`${w.freq} φορές την ώρα, σποτ ${c.duration}″`, `${w.freq} plays an hour, ${c.duration}″ spot`))}<br>${esc(count(pharmacies, 'φαρμακείο', 'φαρμακεία', 'pharmacy', 'pharmacies'))}</p>
        ${priceBreakdown(q)}
        ${reachFigures(q)}
        <p class="pricepanel__small">${esc(tr('Πληρώνεις μετά την έγκριση, μόνο για τις οθόνες που θα αποδεχτούν τα φαρμακεία.', 'You pay after approval, only for the screens the pharmacies accept.'))}</p>
      </aside>
    </div>`;
}

/* ------------------------------------------------------------------ view */

const STEP_NAMES = [['Σποτ', 'Spot'], ['Οθόνες και πρόγραμμα', 'Screens and schedule'], ['Έλεγχος και υποβολή', 'Check and submit']];

const wizardView = {
  title: () => tr('Νέα καμπάνια', 'New campaign'),
  render() {
    if (!wiz() || wiz().companyId !== companyId()) {
      const start = today();
      state.wizard = { id: null, companyId: companyId(), step: 1, creativeId: null, screenIds: [], freq: 4, start, end: addDays(start, 27), name: '', attest: {}, filters: { region: 'all', tier: 'all', position: 'all', freeOnly: false } };
    }
    const w = wiz();
    if (w.creativeId && !creative(w.creativeId)) { w.creativeId = null; w.step = 1; }
    const body = w.step === 3 ? stepCheck() : w.step === 2 ? stepScreens() : stepCreative();
    const canGo = (n) => n === 1 || (n === 2 && spot() && bookable(spot()).ok) || (n === 3 && spot() && w.screenIds.length && datesValid());
    const steps = STEP_NAMES.map((name, i) => {
      const n = i + 1;
      return `<button type="button" class="wsteps__item ${n < w.step ? 'wsteps__item--done' : ''}" data-action="wiz-step" data-step="${n}" ${n === w.step ? 'aria-current="step"' : ''} ${canGo(n) ? '' : 'disabled'}>${esc(L(name))}</button>`;
    }).join('');
    const editing = w.id ? campaign(w.id) : null;
    return `
      <a class="crumb" href="#/campaigns">${icon('chevron-left')}${esc(tr('Καμπάνιες', 'Campaigns'))}</a>
      <header class="page__head"><div>
        <h1>${esc(editing ? tr('Συνέχεια καμπάνιας', 'Continue campaign') : tr('Νέα καμπάνια', 'New campaign'))}</h1>
        ${editing?.review && !editing.review.approved && editing.review.note ? `<div class="note note--warn" style="margin-top:.75rem">${icon('info')}<div><b>${esc(tr('Σημείωση διαχειριστή:', 'Administrator note:'))}</b> ${esc(L(editing.review.note))}</div></div>` : ''}
      </div></header>
      <nav class="wsteps" aria-label="${esc(tr('Βήματα', 'Steps'))}">${steps}</nav>
      ${body}`;
  },
};

function payload() {
  const w = wiz();
  return { id: w.id, companyId: w.companyId, name: String(w.name).trim() || tr('Καμπάνια χωρίς όνομα', 'Untitled campaign'), creativeId: w.creativeId, screenIds: w.screenIds, freq: w.freq, start: w.start, end: w.end, attest: w.attest };
}

onChange('wiz-creative', (el) => {
  const w = wiz();
  const previous = w.creativeId;
  w.creativeId = el.value;
  if (!String(w.name).trim() || (previous && w.name === nameOf(creative(previous)))) w.name = nameOf(creative(el.value));
  w.attest = {};
  pruneSelection();
  save();
  refresh();
});

on('wiz-step', (el) => {
  const w = wiz();
  const n = Number(el.dataset.step);
  if (n === 2 && !(spot() && bookable(spot()).ok)) return;
  if (n === 3 && !(spot() && w.screenIds.length && datesValid() && String(w.name).trim())) return;
  if (n >= 2) pruneSelection();
  w.step = n;
  save();
  refresh();
  window.scrollTo(0, 0);
});

onInput('wiz-name', (el) => { wiz().name = el.value; save(); });
onChange('wiz-name', () => refresh());

onChange('wiz-date', (el) => {
  const w = wiz();
  if (!isISODate(el.value)) { refresh(); return; }
  const length = isISODate(w.start) && isISODate(w.end) ? Math.max(1, daysInRange(w.start, w.end)) : 28;
  w[el.dataset.key] = el.value;
  if (el.dataset.key === 'start') {
    if (w.start < today()) w.start = today();
    w.end = addDays(w.start, length - 1);
  } else if (w.end < w.start) {
    w.end = w.start;
  }
  if (weeksInRange(w.start, w.end) > MAX_WEEKS) w.end = addDays(w.start, MAX_WEEKS * 7 - 1);
  pruneSelection();
  save();
  refresh();
});

on('wiz-weeks', (el) => {
  const w = wiz();
  if (!isISODate(w.start) || w.start < today()) w.start = today();
  w.end = addDays(w.start, Number(el.dataset.weeks) * 7 - 1);
  pruneSelection();
  save();
  refresh();
});

onChange('wiz-freq', (el) => {
  wiz().freq = Number(el.value);
  pruneSelection();
  save();
  refresh();
});

onChange('wiz-filter', (el) => {
  wiz().filters[el.dataset.key] = el.type === 'checkbox' ? el.checked : el.value;
  save();
  refresh();
});

onChange('wiz-toggle', (el) => {
  const w = wiz();
  const id = el.dataset.id;
  if (el.checked) { if (!w.screenIds.includes(id)) w.screenIds.push(id); } else w.screenIds = w.screenIds.filter((x) => x !== id);
  save();
  refresh();
});

on('wiz-select-all', () => {
  const w = wiz();
  const f = w.filters;
  const add = screenRows().filter(({ s, availability }) => availability.ok
    && (f.region === 'all' || s.pharmacy.region === f.region)
    && (f.tier === 'all' || s.quality.tier === f.tier)
    && (f.position === 'all' || s.position === f.position)).map((r) => r.s.id);
  w.screenIds = [...new Set([...w.screenIds, ...add])];
  save();
  refresh();
});

on('wiz-clear', () => { wiz().screenIds = []; save(); refresh(); });

onChange('wiz-attest', (el) => { wiz().attest[el.dataset.key] = el.checked; save(); refresh(); });

on('wiz-draft', () => {
  const c = saveDraft(payload());
  state.wizard = null;
  save();
  toast(tr('Το πρόχειρο αποθηκεύτηκε.', 'The draft was saved.'));
  go('campaigns/' + c.id);
});

on('wiz-submit', () => {
  try {
    const c = submitCampaign(payload());
    state.wizard = null;
    save();
    toast(tr('Η καμπάνια υποβλήθηκε για έλεγχο.', 'The campaign was submitted for review.'));
    go('campaigns/' + c.id);
  } catch (error) {
    const message = {
      'screen-unavailable': tr('Κάποια οθόνη δεν είναι πλέον διαθέσιμη. Έλεγξε ξανά την επιλογή σου.', 'A screen is no longer available. Check your selection again.'),
      'creative-not-compliant': tr('Το σποτ δεν περνά τον έλεγχο κανόνων.', 'The spot does not pass the rule check.'),
      'attestations-missing': tr('Λείπουν δηλώσεις.', 'Attestations are missing.'),
    }[error.message] || tr('Η υποβολή δεν ολοκληρώθηκε.', 'The submission did not complete.');
    toast(message, 'error');
    pruneSelection();
    wiz().step = 2;
    save();
    refresh();
  }
});

on('wiz-cancel', async () => {
  const w = wiz();
  const dirty = w && (w.screenIds.length || w.creativeId);
  if (dirty) {
    const ok = await confirmDialog({ title: tr('Να χαθεί ό,τι διάλεξες;', 'Discard what you chose?'), text: tr('Το σποτ και οι οθόνες που διάλεξες δεν θα αποθηκευτούν.', 'The spot and the screens you chose will not be saved.'), confirm: tr('Απόρριψη', 'Discard'), danger: true });
    if (!ok) return;
  }
  state.wizard = null;
  save();
  go('campaigns');
});

route('campaigns/new', { view: wizardView, roles: ['advertiser'], nav: 'campaigns' });
