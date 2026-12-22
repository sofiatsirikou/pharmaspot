// Fragments used by more than one view: spot previews, compliance findings, price tables.

import { esc, icon, tierBadge, phaseChip } from '../ui.js';
import { tr, L, money, num, pct, count, dateRange } from '../i18n.js';
import { creative, company, phase, checkOf, campaignQuote } from '../store.js';
import { renderSpot, bezel } from '../spot.js';
import { REFS, FIELD_LABELS, CATEGORIES, mandatoryElements, ATTESTATIONS, requiredAttestations } from '../core/compliance.js';
import { coach } from '../core/coach.js';
import { templateById } from '../core/templates.js';

export const nameOf = (thing) => (thing ? L(thing.name) : '');

/** The spot of a campaign: the frozen copy once submitted, the studio version while a draft. */
export const creativeOfCampaign = (c) => c.creative || creative(c.creativeId) || null;

/** A campaign's spot in a bezel. */
export function campaignSpot(c, options = {}) {
  return bezel(renderSpot(creativeOfCampaign(c), options), { orientation: options.orientation, caption: options.caption || '', live: phase(c) === 'live', className: options.className || '' });
}

/** Link to the matching section of the Legal framework page. */
export function refTag(refKey) {
  const ref = REFS[refKey];
  if (!ref) return '';
  return `<a class="ref" href="#/legal/${esc(ref.section)}">${esc(L(ref))}</a>`;
}

export function complianceChip(check) {
  if (check.status === 'blocked') return `<span class="chip chip--blocked">${icon('ban')}${esc(tr('Απαγορεύεται', 'Not allowed'))}</span>`;
  if (check.status === 'errors') return `<span class="chip chip--error">${icon('alert')}${esc(count(check.errors, 'σφάλμα κανόνων', 'σφάλματα κανόνων', 'rule error', 'rule errors'))}</span>`;
  if (check.status === 'warnings') return `<span class="chip chip--warn">${icon('info')}${esc(count(check.warnings, 'επισήμανση', 'επισημάνσεις', 'warning', 'warnings'))}</span>`;
  return `<span class="chip chip--pass">${icon('check')}${esc(tr('Περνά τον έλεγχο', 'Passes the check'))}</span>`;
}

export const coachChip = (c) => {
  const { score } = coach(c);
  return `<span class="chip ${score >= 80 ? 'chip--ok' : score >= 60 ? 'chip--warn' : 'chip--error'}" title="${esc(tr('Βαθμός αναγνωσιμότητας', 'Readability score'))}">${icon('bulb')}${score}/100</span>`;
};

const FINDING_ICON = { block: 'ban', error: 'alert', warn: 'info' };
const FINDING_LABEL = { block: ['Απαγορεύεται', 'Not allowed'], error: ['Σφάλμα', 'Error'], warn: ['Επισήμανση', 'Warning'] };

/**
 * The findings of a compliance check as a list.
 * @param options {interactive?: boolean} adds "go to field" and "remove phrase" buttons (studio editor)
 */
export function findingsList(check, { interactive = false } = {}) {
  if (!check.findings.length) return '';
  const items = check.findings.map((f, i) => {
    const hit = f.hits?.[0];
    const where = hit
      ? `<p class="finding__where">${esc(tr('Στο πεδίο', 'In the field'))} «${esc(L(FIELD_LABELS[hit.field] || [hit.field, hit.field]))}»: <mark>${esc(hit.excerpt)}</mark></p>`
      : '';
    const actions = interactive && f.field
      ? `<div class="finding__actions">
          <button type="button" class="btn btn--small" data-action="finding-focus" data-field="${esc(f.field)}">${esc(tr('Πήγαινε στο πεδίο', 'Go to the field'))}</button>
          ${hit ? `<button type="button" class="btn btn--small" data-action="finding-remove" data-index="${i}">${esc(tr('Αφαίρεσε τη φράση', 'Remove the phrase'))}</button>` : ''}
        </div>`
      : '';
    return `<li class="finding finding--${f.level}">
      <span class="finding__icon">${icon(FINDING_ICON[f.level], L(FINDING_LABEL[f.level]))}</span>
      <div class="finding__body">
        <p class="finding__msg"><span class="finding__level">${esc(L(FINDING_LABEL[f.level]))}.</span> ${esc(L(f.msg))}</p>
        ${where}
        ${refTag(f.ref)}
        ${actions}
      </div>
    </li>`;
  }).join('');
  return `<ul class="findings">${items}</ul>`;
}

/** What the platform adds to the spot by itself, in words. */
export function mandatoryList(c) {
  const must = mandatoryElements(c);
  const rows = [];
  if (must.badge) rows.push(tr(`Σήμα «${must.badge}» πάνω δεξιά`, `"${must.badge}" badge (medicine advertisement) at the top right`));
  if (must.showProductLine) rows.push(tr('Γραμμή με ονομασία, δραστική ουσία και πληροφορίες ορθής χρήσης', 'A line with the name, the active substance and the information for correct use'));
  if (c.category === 'otc') rows.push(tr('Η υποχρεωτική σήμανση του Υπουργείου Υγείας και του ΕΟΦ, με κεφαλαία', 'The mandatory notice of the Ministry of Health and EOF, in capitals'));
  if (c.category === 'supplement') rows.push(tr('Η γραμμή «Συμπλήρωμα διατροφής…» με τον αριθμό γνωστοποίησης ΕΟΦ', 'The "Food supplement…" line with the EOF notification number'));
  if (must.supporter) rows.push(tr(`Η γραμμή «με την υποστήριξη της ${company(c.companyId)?.name || ''}»`, `The line "supported by ${company(c.companyId)?.name || ''}"`));
  if (!rows.length) return `<p class="muted">${esc(tr('Για αυτή την κατηγορία δεν προστίθεται υποχρεωτικό κείμενο.', 'No mandatory text is added for this category.'))}</p>`;
  return `<ul class="ticks">${rows.map((r) => `<li>${icon('lock')}<span>${esc(r)}</span></li>`).join('')}</ul>`;
}

/** The attestations an advertiser gave, as a read-only list. */
export function attestationList(c) {
  const keys = requiredAttestations(c.category);
  if (!keys.length) return '';
  return `<ul class="ticks">${keys.map((k) =>
    `<li class="${c.attest?.[k] ? '' : 'is-missing'}">${icon(c.attest?.[k] ? 'check' : 'x')}<span>${esc(L(ATTESTATIONS[k]))}</span></li>`).join('')}</ul>`;
}

/**
 * Price breakdown of a quote.
 * @param options {estimate?: boolean, showFees?: boolean}
 */
export function priceBreakdown(q, { showFees = false } = {}) {
  const tiers = ['A', 'B', 'C'].filter((t) => q.byTier[t]).map((t) => `${tierBadge(t)}<span>${q.byTier[t]}</span>`).join(' ');
  return `<div class="sums">
    <div class="sums__row"><span>${esc(count(q.screenCount, 'οθόνη', 'οθόνες', 'screen', 'screens'))} <span class="tiercount">${tiers}</span></span><span>${esc(count(q.weeks, 'εβδομάδα', 'εβδομάδες', 'week', 'weeks'))}</span></div>
    <div class="sums__row"><span>${esc(tr('Αξία χρόνου προβολής', 'Airtime value'))}</span><span>${money(q.gross)}</span></div>
    ${q.discountPct ? `<div class="sums__row sums__row--minus"><span>${esc(tr('Έκπτωση όγκου', 'Volume discount'))} ${pct(q.discountPct)}</span><span>−${money(q.discount)}</span></div>` : ''}
    <div class="sums__row"><span>${esc(tr('Καθαρή αξία', 'Net price'))}</span><span>${money(q.net)}</span></div>
    <div class="sums__row"><span>${esc(tr('ΦΠΑ', 'VAT'))} ${pct(q.vatPct)}</span><span>${money(q.vat)}</span></div>
    <div class="sums__row sums__row--total"><span>${esc(tr('Σύνολο', 'Total'))}</span><span>${money(q.total)}</span></div>
    ${showFees ? `<div class="sums__row"><span>${esc(tr('Από την καθαρή αξία, αμοιβή φαρμακείων', 'Of the net price, pharmacy fees'))}</span><span>${money(q.feeTotal)}</span></div>
      <div class="sums__row"><span>${esc(tr('Μερίδιο πλατφόρμας', 'Platform share'))}</span><span>${money(q.platformNet)}</span></div>` : ''}
  </div>`;
}

/** Views and cost per thousand views of a quote, as two figures. */
export const reachFigures = (q) => `<dl class="pair">
    <div><dt>${esc(tr('Εκτιμώμενες προβολές', 'Estimated views'))}</dt><dd>${num(q.views)}</dd></div>
    <div><dt>${esc(tr('Κόστος ανά 1.000 προβολές', 'Cost per 1,000 views'))}</dt><dd>${q.views ? money(q.cpm) : '–'}</dd></div>
  </dl>`;

/** A compact row describing a campaign, used in lists. */
export function campaignRow(c, { link = `#/campaigns/${c.id}`, showCompany = false } = {}) {
  const q = campaignQuote(c);
  const spot = creativeOfCampaign(c);
  return `<tr>
    <td>
      <a class="ledger__main" href="${esc(link)}">${esc(nameOf(c))}</a>
      <span class="ledger__sub">${showCompany ? esc(company(c.companyId)?.name || '') + ', ' : ''}${esc(spot ? L(CATEGORIES[spot.category]?.short) : tr('χωρίς σποτ', 'no spot'))}${spot ? `, ${esc(L(templateById(spot.template)?.name))}` : ''}</span>
    </td>
    <td>${phaseChip(phase(c))}</td>
    <td class="nowrap">${esc(dateRange(c.start, c.end))}</td>
    <td class="right">${q.screenCount}</td>
    <td class="right nowrap">${money(q.total)}</td>
  </tr>`;
}

export const campaignTableHead = () => `<thead><tr>
    <th>${esc(tr('Καμπάνια', 'Campaign'))}</th><th>${esc(tr('Κατάσταση', 'Status'))}</th><th>${esc(tr('Ημερομηνίες', 'Dates'))}</th>
    <th class="right">${esc(tr('Οθόνες', 'Screens'))}</th><th class="right">${esc(tr('Σύνολο με ΦΠΑ', 'Total incl. VAT'))}</th>
  </tr></thead>`;

export { checkOf };
