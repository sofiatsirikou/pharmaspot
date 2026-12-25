// Network administrator pages: network figures, the review queue and one review.

import { route, go, refresh, setRegion } from '../router.js';
import { on, onSubmit, esc, icon, toast, emptyState, phaseChip, figure, categoryChip, tierBadge, tierLegend } from '../ui.js';
import { tr, L, money, num, pct, count, date, dateRange } from '../i18n.js';
import { state, campaign, company, screens, screensOf, requestsFor, pharmacyFee, setPricing, phase, campaignQuote, reviewCampaign, checkOf, loadToday, liveCampaignsOn, today } from '../store.js';
import { renderSpot, bezel } from '../spot.js';
import { decisionSummary } from '../core/schedule.js';
import { CATEGORIES } from '../core/compliance.js';
import { templateById } from '../core/templates.js';
import { attachVideos } from '../media.js';
import { REGIONS } from '../seed.js';
import { feeInMonth, rentalSummary } from '../core/rental.js';
import { nameOf, campaignSpot, findingsList, mandatoryList, attestationList, complianceChip, priceBreakdown, reachFigures, campaignRow, campaignTableHead } from './parts.js';

const inReview = () => state.campaigns.filter((c) => c.status === 'review').sort((a, b) => (a.submittedOn > b.submittedOn ? 1 : -1));

/* ================================================================== network figures */

export const adminHome = {
  title: () => tr('Το δίκτυο σε αριθμούς', 'Network figures'),
  render() {
    const all = screens();
    const tiers = { A: 0, B: 0, C: 0 };
    for (const s of all) tiers[s.quality.tier] += 1;
    const live = state.campaigns.filter((c) => phase(c) === 'live');
    const paid = state.campaigns.filter((c) => c.paid && c.quote);
    const net = paid.reduce((sum, c) => sum + c.quote.net, 0);
    const fees = paid.reduce((sum, c) => sum + c.quote.feeTotal, 0);
    const capacity = state.pricing.capacity;
    const loads = all.map((s) => loadToday(s.id));
    const occupancy = Math.round((loads.reduce((a, b) => a + b, 0) / (all.length * capacity)) * 100);
    const busy = loads.filter((l) => l > 0).length;
    const queue = inReview();
    const waiting = state.campaigns.filter((c) => phase(c) === 'awaiting_payment');
    const pendingAnswers = waiting.reduce((sum, c) => sum + decisionSummary(c).pending, 0);

    const regionRows = Object.entries(REGIONS).map(([id, name]) => {
      const list = all.filter((s) => s.pharmacy.region === id);
      if (!list.length) return '';
      const pharmacies = new Set(list.map((s) => s.pharmacyId)).size;
      const t = { A: 0, B: 0, C: 0 };
      for (const s of list) t[s.quality.tier] += 1;
      const load = list.reduce((sum, s) => sum + loadToday(s.id), 0);
      const spots = new Set(list.flatMap((s) => liveCampaignsOn(s.id).map((c) => c.id))).size;
      return `<tr>
        <td><span class="ledger__main">${esc(L(name))}</span></td>
        <td class="right">${pharmacies}</td>
        <td class="right">${list.length}</td>
        <td><span class="tiercount">${['A', 'B', 'C'].filter((k) => t[k]).map((k) => `${tierBadge(k)}<span>${t[k]}</span>`).join(' ')}</span></td>
        <td class="right">${spots}</td>
        <td class="right">${pct(Math.round((load / (list.length * capacity)) * 100))}</td>
      </tr>`;
    }).join('');

    const campaigns = [...state.campaigns].sort((a, b) => (a.start < b.start ? 1 : -1));
    return `
      <header class="page__head"><div>
        <h1>${esc(tr('Το δίκτυο σε αριθμούς', 'Network figures'))}</h1>
        <p class="lede">${esc(tr('Η εικόνα του δικτύου σήμερα: οθόνες, πληρότητα, καμπάνιες και έσοδα.', 'The state of the network today: screens, occupancy, campaigns and revenue.'))}</p>
      </div></header>
      ${queue.length ? `<div class="note note--warn">${icon('shield')}<div><b>${esc(count(queue.length, 'καμπάνια περιμένει', 'καμπάνιες περιμένουν', 'campaign is waiting', 'campaigns are waiting'))}</b> ${esc(tr('τον έλεγχό σου.', 'for your review.'))} <a href="#/review">${esc(tr('Άνοιξε την ουρά ελέγχου', 'Open the review queue'))}</a></div></div>` : ''}
      <dl class="figures figures--4">
        ${figure(tr('Φαρμακεία', 'Pharmacies'), num(state.pharmacies.length))}
        ${figure(tr('Οθόνες', 'Screens'), num(all.length), tr(`ανά βαθμίδα: A ${tiers.A}, B ${tiers.B}, C ${tiers.C}`, `by tier: A ${tiers.A}, B ${tiers.B}, C ${tiers.C}`))}
        ${figure(tr('Καμπάνιες στον αέρα', 'Campaigns on air'), num(live.length), tr(`σε ${busy} οθόνες`, `on ${busy} screens`))}
        ${figure(tr('Πληρότητα σήμερα', 'Occupancy today'), pct(occupancy), tr('του διαθέσιμου χρόνου διαφήμισης', 'of the available ad time'))}
        ${figure(tr('Καθαρά έσοδα, πληρωμένες καμπάνιες', 'Net revenue, paid campaigns'), money(net, 0))}
        ${figure(tr('Αμοιβές φαρμακείων', 'Pharmacy fees'), money(fees, 0), tr(`${pct(state.pricing.pharmacySharePct)} της καθαρής αξίας`, `${pct(state.pricing.pharmacySharePct)} of the net price`))}
        ${figure(tr('Μερίδιο πλατφόρμας', 'Platform share'), money(net - fees, 0))}
        ${figure(tr('Απαντήσεις φαρμακείων σε αναμονή', 'Pharmacy answers pending'), num(pendingAnswers), tr(`σε ${waiting.length} ${waiting.length === 1 ? 'καμπάνια' : 'καμπάνιες'}`, `in ${waiting.length} ${waiting.length === 1 ? 'campaign' : 'campaigns'}`))}
      </dl>
      <section class="section">
        <div class="section__head"><h2>${esc(tr('Ανά περιοχή', 'By region'))}</h2><a href="#/network">${esc(tr('Χάρτης και όλες οι οθόνες', 'Map and all screens'))}</a></div>
        ${tierLegend(state.pricing.tier)}
        <div class="tablewrap"><table class="ledger">
          <thead><tr><th>${esc(tr('Περιοχή', 'Region'))}</th><th class="right">${esc(tr('Φαρμακεία', 'Pharmacies'))}</th><th class="right">${esc(tr('Οθόνες', 'Screens'))}</th><th>${esc(tr('Οθόνες ανά βαθμίδα', 'Screens by tier'))}</th><th class="right">${esc(tr('Σποτ στον αέρα', 'Spots on air'))}</th><th class="right">${esc(tr('Πληρότητα', 'Occupancy'))}</th></tr></thead>
          <tbody>${regionRows}</tbody></table></div>
      </section>
      <section class="section">
        <div class="section__head"><h2>${esc(tr('Όλες οι καμπάνιες', 'All campaigns'))}</h2></div>
        <div class="tablewrap"><table class="ledger">${campaignTableHead()}<tbody>${campaigns.map((c) => campaignRow(c, { link: `#/review/${c.id}`, showCompany: true })).join('')}</tbody></table></div>
      </section>`;
  },
};

/* ================================================================== review queue */

const queueView = {
  title: () => tr('Ουρά ελέγχου', 'Review queue'),
  render() {
    const queue = inReview();
    const decided = state.campaigns.filter((c) => c.review).sort((a, b) => (a.review.on < b.review.on ? 1 : -1));
    const cards = queue.map((c) => {
      const check = checkOf(c.creative);
      const q = campaignQuote(c);
      return `<article class="request">
        <div class="request__tv">${campaignSpot(c)}</div>
        <div class="request__body">
          <h3><a href="#/review/${esc(c.id)}">${esc(nameOf(c))}</a></h3>
          <p class="request__from">${esc(company(c.companyId)?.name || '')}, ${esc(tr(`υποβλήθηκε ${date(c.submittedOn)}`, `submitted ${date(c.submittedOn)}`))}</p>
          <div class="taglist">${categoryChip(c.category)}${complianceChip(check)}</div>
          <p class="request__plan">${esc(count(q.screenCount, 'οθόνη', 'οθόνες', 'screen', 'screens'))}, ${esc(dateRange(c.start, c.end))}, ${esc(tr(`${c.freq} φορές την ώρα`, `${c.freq} plays an hour`))}, ${money(q.net)} ${esc(tr('καθαρά', 'net'))}</p>
          <div class="row request__actions"><a class="btn btn--primary" href="#/review/${esc(c.id)}">${icon('eye')}${esc(tr('Έλεγχος', 'Review'))}</a></div>
        </div>
      </article>`;
    }).join('');
    const rows = decided.map((c) => `<tr>
      <td><a class="ledger__main" href="#/review/${esc(c.id)}">${esc(nameOf(c))}</a><span class="ledger__sub">${esc(company(c.companyId)?.name || '')}, ${esc(L(CATEGORIES[c.category]?.short))}</span></td>
      <td><span class="chip chip--${c.review.approved ? 'ok' : 'rejected'}">${esc(c.review.approved ? tr('Εγκρίθηκε', 'Approved') : tr('Απορρίφθηκε', 'Rejected'))}</span></td>
      <td class="nowrap">${esc(date(c.review.on))}</td>
      <td>${esc(L(c.review.note) || '–')}</td>
      <td>${phaseChip(phase(c))}</td>
    </tr>`).join('');
    return `
      <header class="page__head"><div>
        <h1>${esc(tr('Ουρά ελέγχου', 'Review queue'))}</h1>
        <p class="lede">${esc(tr('Κανένα σποτ δεν φτάνει σε φαρμακείο χωρίς να το δει άνθρωπος. Ο αυτόματος έλεγχος πιάνει διατυπώσεις· εσύ κρίνεις το σύνολο.', 'No spot reaches a pharmacy without a person seeing it. The automatic check catches wording; you judge the whole.'))}</p>
      </div></header>
      <section class="section">
        <div class="section__head"><h2>${esc(tr('Περιμένουν έλεγχο', 'Waiting for review'))}</h2><p>${esc(count(queue.length, 'καμπάνια', 'καμπάνιες', 'campaign', 'campaigns'))}</p></div>
        ${queue.length ? `<div class="requests">${cards}</div>` : emptyState(tr('Η ουρά είναι άδεια', 'The queue is empty'), tr('Όταν ένας διαφημιζόμενος υποβάλει καμπάνια, θα εμφανιστεί εδώ.', 'When an advertiser submits a campaign, it shows up here.'))}
      </section>
      <section class="section">
        <div class="section__head"><h2>${esc(tr('Αποφάσεις', 'Decisions'))}</h2></div>
        ${decided.length ? `<div class="tablewrap"><table class="ledger">
          <thead><tr><th>${esc(tr('Καμπάνια', 'Campaign'))}</th><th>${esc(tr('Απόφαση', 'Decision'))}</th><th>${esc(tr('Ημερομηνία', 'Date'))}</th><th>${esc(tr('Σημείωση', 'Note'))}</th><th>${esc(tr('Τώρα', 'Now'))}</th></tr></thead>
          <tbody>${rows}</tbody></table></div>` : `<p class="muted">${esc(tr('Καμία απόφαση ακόμη.', 'No decisions yet.'))}</p>`}
      </section>`;
  },
};

/* ================================================================== one review */

let reviewPlaying = false;
let reviewTimer = null;

const reviewSpot = (c) => bezel(renderSpot(c.creative, { play: reviewPlaying }), { live: reviewPlaying });

const reviewView = {
  title: (params) => nameOf(campaign(params.id)) || tr('Έλεγχος', 'Review'),
  render(params) {
    const c = campaign(params.id);
    if (!c || !c.creative) {
      return `<a class="crumb" href="#/review">${icon('chevron-left')}${esc(tr('Ουρά ελέγχου', 'Review queue'))}</a>
        ${emptyState(tr('Η καμπάνια δεν βρέθηκε', 'Campaign not found'), tr('Ίσως είναι ακόμη πρόχειρο ή έχει διαγραφεί.', 'It may still be a draft or have been deleted.'), `<a class="btn" href="#/review">${esc(tr('Πίσω στην ουρά', 'Back to the queue'))}</a>`)}`;
    }
    reviewPlaying = false;
    const spot = c.creative;
    const check = checkOf(spot);
    const q = campaignQuote(c);
    const advertiser = company(c.companyId);
    const pharmacies = new Set(c.screenIds.map((id) => screens().find((s) => s.id === id)?.pharmacyId)).size;
    const open = c.status === 'review';
    const d = decisionSummary(c);
    const outcome = open ? '' : `<div class="note ${c.review?.approved ? 'note--ok' : 'note--error'}">${icon(c.review?.approved ? 'check' : 'x')}<div>
        <b>${esc(c.review?.approved ? tr(`Εγκρίθηκε ${date(c.review.on)}.`, `Approved ${date(c.review.on)}.`) : tr(`Απορρίφθηκε ${date(c.review?.on)}.`, `Rejected ${date(c.review?.on)}.`))}</b>
        ${c.review?.note ? `<p>${esc(L(c.review.note))}</p>` : ''}
        ${c.review?.approved ? `<p>${esc(tr(`Φαρμακεία: ${d.accepted} αποδέχτηκαν, ${d.declined} αρνήθηκαν, ${d.pending} εκκρεμούν${d.dropped ? `, ${d.dropped} δεν απάντησαν` : ''}.`, `Pharmacies: ${d.accepted} accepted, ${d.declined} declined, ${d.pending} pending${d.dropped ? `, ${d.dropped} did not answer` : ''}.`))}</p>` : ''}
      </div></div>`;
    return `
      <a class="crumb" href="#/review">${icon('chevron-left')}${esc(tr('Ουρά ελέγχου', 'Review queue'))}</a>
      <header class="page__head"><div>
        <h1>${esc(nameOf(c))}</h1>
        <p class="lede">${phaseChip(phase(c))} ${esc(advertiser?.name || '')}, ${esc(L(advertiser?.sector))}</p>
      </div></header>
      <div class="campgrid">
        <div class="campgrid__spot">
          <div data-region="review-spot">${reviewSpot(c)}</div>
          <div class="row" style="margin-top:.9rem">
            <button type="button" class="btn" data-action="review-play" data-id="${esc(c.id)}" data-region="review-play">${icon('play')}${esc(tr(`Αναπαραγωγή ${spot.duration}″`, `Play ${spot.duration}″`))}</button>
            <span class="muted">${esc(L(CATEGORIES[spot.category].name))}, ${esc(L(templateById(spot.template)?.name))}</span>
          </div>
          <div class="campcheck">
            <h3>${esc(tr('Αυτόματος έλεγχος', 'Automatic check'))} ${complianceChip(check)}</h3>
            ${check.findings.length ? findingsList(check) : `<p class="muted">${esc(tr('Δεν βρέθηκε διατύπωση που να παραβιάζει τους κανόνες της κατηγορίας.', 'No wording was found that breaks the rules of this category.'))}</p>`}
            <h3>${esc(tr('Τι πρόσθεσε η πλατφόρμα', 'What the platform added'))}</h3>${mandatoryList(spot)}
            <h3>${esc(tr('Δηλώσεις εταιρείας', 'Company attestations'))}</h3>${attestationList(c)}
          </div>
        </div>
        <div class="campgrid__side">
          ${outcome}
          ${open ? `<form class="nextbox nextbox--go" data-submit="review-noop">
            <h3>${esc(tr('Η απόφασή σου', 'Your decision'))}</h3>
            <div class="field"><label class="field__label" for="review-note">${esc(tr('Σημείωση προς τον διαφημιζόμενο', 'Note to the advertiser'))}<small>${esc(tr('υποχρεωτική στην απόρριψη', 'required when rejecting'))}</small></label>
              <textarea class="textarea" id="review-note" rows="3" maxlength="400" placeholder="${esc(tr('π.χ. τι πρέπει να αλλάξει και γιατί', 'e.g. what has to change and why'))}"></textarea>
              <span class="field__error" id="review-error" hidden></span></div>
            <div class="row">
              <button type="button" class="btn btn--primary" data-action="review-decide" data-id="${esc(c.id)}" data-approve="1">${icon('check')}${esc(tr('Έγκριση', 'Approve'))}</button>
              <button type="button" class="btn btn--danger" data-action="review-decide" data-id="${esc(c.id)}" data-approve="0">${icon('x')}${esc(tr('Απόρριψη', 'Reject'))}</button>
            </div>
            <p class="field__hint">${esc(tr(`Με την έγκριση στέλνεται αίτημα σε ${count(pharmacies, 'φαρμακείο', 'φαρμακεία', 'pharmacy', 'pharmacies')}. Όσα έχουν αυτόματη αποδοχή για την κατηγορία απαντούν αμέσως.`, `Approval sends a request to ${count(pharmacies, 'φαρμακείο', 'φαρμακεία', 'pharmacy', 'pharmacies')}. Those with auto-accept for the category answer at once.`))}</p>
          </form>` : ''}
          <div class="pricebox">
            <h3>${esc(tr('Το πλάνο', 'The plan'))}</h3>
            <p class="pricepanel__plan">${esc(dateRange(c.start, c.end))}<br>${esc(tr(`${c.freq} φορές την ώρα, σποτ ${spot.duration}″`, `${c.freq} plays an hour, ${spot.duration}″ spot`))}<br>${esc(count(pharmacies, 'φαρμακείο', 'φαρμακεία', 'pharmacy', 'pharmacies'))}</p>
            ${priceBreakdown(q, { showFees: true })}
            ${reachFigures(q)}
          </div>
        </div>
      </div>`;
  },
  mount(root) {
    attachVideos(root, { play: false });
    return () => { clearTimeout(reviewTimer); reviewPlaying = false; };
  },
};

on('review-play', (el) => {
  const c = campaign(el.dataset.id);
  if (!c?.creative) return;
  clearTimeout(reviewTimer);
  reviewPlaying = !reviewPlaying;
  const draw = () => {
    setRegion('review-spot', reviewSpot(c));
    attachVideos(document, { play: reviewPlaying });
    el.innerHTML = `${icon(reviewPlaying ? 'stop' : 'play')}${esc(reviewPlaying ? tr('Στοπ', 'Stop') : tr(`Αναπαραγωγή ${c.creative.duration}″`, `Play ${c.creative.duration}″`))}`;
  };
  draw();
  if (reviewPlaying) reviewTimer = setTimeout(() => { reviewPlaying = false; draw(); }, c.creative.duration * 1000);
});

on('review-decide', (el) => {
  const approve = el.dataset.approve === '1';
  const note = document.getElementById('review-note')?.value.trim() || '';
  const error = document.getElementById('review-error');
  if (!approve && !note) {
    error.textContent = tr('Γράψε στον διαφημιζόμενο τι πρέπει να αλλάξει.', 'Tell the advertiser what has to change.');
    error.hidden = false;
    document.getElementById('review-note').focus();
    return;
  }
  const c = reviewCampaign(el.dataset.id, approve, note);
  if (!c) { refresh(); return; }
  if (approve) {
    const d = decisionSummary(c);
    toast(tr(`Εγκρίθηκε. Στάλθηκαν αιτήματα σε ${d.total} φαρμακεία: ${d.accepted} αποδέχτηκαν αυτόματα, ${d.pending} θα απαντήσουν.`, `Approved. Requests went to ${d.total} pharmacies: ${d.accepted} accepted automatically, ${d.pending} will answer.`));
  } else {
    toast(tr('Απορρίφθηκε. Ο διαφημιζόμενος βλέπει τη σημείωσή σου.', 'Rejected. The advertiser sees your note.'), 'info');
  }
  go('review/' + c.id);
});

/* ================================================================== screen rental */

/** Every pharmacy that rents at least one screen, with what is taken from its fee. */
function rentals() {
  const rent = state.pricing.screenRent ?? 15;
  return state.pharmacies.map((p) => {
    const count = screensOf(p.id).filter((s) => p.rented?.[s.id]).length;
    const income = requestsFor(p.id).filter((c) => c.decisions[p.id].status === 'accepted')
      .reduce((sum, c) => sum + feeInMonth(pharmacyFee(c, p.id), c.start, c.end, today()), 0);
    return { p, count, income, ...rentalSummary(income, count, rent) };
  }).filter((r) => r.count > 0);
}

const rentalsView = {
  title: () => tr('Ενοικίαση οθονών', 'Screen rentals'),
  render() {
    const rent = state.pricing.screenRent ?? 15;
    const list = rentals();
    const total = (key) => list.reduce((sum, r) => sum + r[key], 0);
    const rows = list.map((r) => `<tr>
      <td><span class="ledger__main">${esc(L(r.p.name))}</span><span class="ledger__sub">${esc(L(r.p.city))}</span></td>
      <td class="right">${r.count}</td>
      <td class="right nowrap">${money(r.rent)}</td>
      <td class="right nowrap">${money(r.income)}</td>
      <td class="right nowrap">${money(r.charged)}</td>
    </tr>`).join('');
    return `
      <header class="page__head"><div>
        <h1>${esc(tr('Ενοικίαση οθονών', 'Screen rentals'))}</h1>
        <p class="lede">${esc(tr('Ποια φαρμακεία νοικιάζουν οθόνη από το PharmScreen και πόσα εισπράττονται. Το ενοίκιο αφαιρείται από την αμοιβή του φαρμακείου και δεν την ξεπερνά ποτέ.', 'Which pharmacies rent a screen from PharmScreen and what is collected. The rent comes out of the pharmacy fee and never exceeds it.'))}</p>
      </div></header>
      <form class="panel" data-submit="rent-price" novalidate>
        <div class="field"><label class="field__label" for="rent-price">${esc(tr('Ενοίκιο ανά οθόνη τον μήνα (€)', 'Rent per screen a month (€)'))}</label>
          <input class="input" type="number" id="rent-price" name="screenRent" min="0" step="1" value="${esc(rent)}" style="max-width:10rem"></div>
        <button type="submit" class="btn btn--primary" style="margin-top:.75rem">${esc(tr('Αποθήκευση τιμής', 'Save price'))}</button>
      </form>
      <dl class="figures" style="margin-top:1.5rem">
        ${figure(tr('Φαρμακεία με ενοίκιο', 'Renting pharmacies'), num(list.length))}
        ${figure(tr('Νοικιασμένες οθόνες', 'Rented screens'), num(total('count')))}
        ${figure(tr('Ενοίκια τον μήνα', 'Rent a month'), money(total('rent')))}
        ${figure(tr('Εισπράττονται', 'Collected'), money(total('charged')), tr('επόμενες 30 ημέρες, εκτίμηση', 'next 30 days, estimate'))}
      </dl>
      <section class="section">
        <div class="section__head"><h2>${esc(tr('Ανά φαρμακείο', 'By pharmacy'))}</h2></div>
        ${list.length ? `<div class="tablewrap"><table class="ledger">
          <thead><tr><th>${esc(tr('Φαρμακείο', 'Pharmacy'))}</th><th class="right">${esc(tr('Οθόνες', 'Screens'))}</th><th class="right">${esc(tr('Ενοίκιο', 'Rent'))}</th><th class="right">${esc(tr('Αμοιβή 30 ημερών', 'Fee, 30 days'))}</th><th class="right">${esc(tr('Εισπράττεται', 'Collected'))}</th></tr></thead>
          <tbody>${rows}</tbody></table></div>`
    : emptyState(tr('Καμία ενοικίαση ακόμη', 'No rentals yet'), tr('Όταν ένα φαρμακείο νοικιάσει οθόνη από την καρτέλα του «Ενοικίαση», θα εμφανιστεί εδώ.', 'When a pharmacy rents a screen from its Rental tab, it appears here.'), '')}
      </section>`;
  },
};

onSubmit('rent-price', (form) => {
  const value = Number(String(new FormData(form).get('screenRent')).replace(',', '.') || NaN);
  try {
    setPricing({ ...state.pricing, screenRent: value });
  } catch {
    toast(tr('Γράψε μια έγκυρη τιμή, 0 ή μεγαλύτερη.', 'Enter a valid price, 0 or more.'), 'error');
    return;
  }
  toast(tr('Η τιμή ενοικίασης αποθηκεύτηκε.', 'The rent was saved.'));
  refresh();
});

const ADMIN = ['admin'];
route('rentals', { view: rentalsView, roles: ADMIN, nav: 'rentals' });
route('review', { view: queueView, roles: ADMIN, nav: 'review' });
route('review/:id', { view: reviewView, roles: ADMIN, nav: 'review' });
