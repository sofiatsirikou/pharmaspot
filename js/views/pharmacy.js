// Pharmacy pages: my screens, requests, earnings and category preferences.

import { route, refresh } from '../router.js';
import { on, onChange, esc, icon, toast, openDialog, emptyState, phaseChip, tierBadge, scoreBreakdown, scoreMini, screenSpec, figure, categoryChip, AREA_NAMES, DECISION_NAMES } from '../ui.js';
import { tr, L, money, num, pct, count, date, dateRange } from '../i18n.js';
import {
  state, today, pharmacy, company, campaign, screensOf, phase, requestsFor, pendingRequestCount, decideRequest,
  pharmacyFee, liveCampaignsOn, loadToday, setPreference, setScreenRented, checkOf, screen,
} from '../store.js';
import { bezel } from '../spot.js';
import { elapsedShare } from '../core/schedule.js';
import { CATEGORIES, CATEGORY_IDS } from '../core/compliance.js';
import { feeInMonth, rentalSummary } from '../core/rental.js';
import { mountMiniPlayers } from '../player.js';
import { nameOf, campaignSpot, findingsList, attestationList, complianceChip, refTag } from './parts.js';

const me = () => pharmacy(state.actor.id);

const myScreenIds = (c) => c.screenIds.filter((id) => screen(id)?.pharmacyId === state.actor.id);

/** Occupancy of a screen as a labelled meter. */
export function occupancyMeter(load) {
  const capacity = state.pricing.capacity;
  const share = Math.min(100, Math.round((load / capacity) * 100));
  const level = share >= 100 ? 'full' : share >= 75 ? 'high' : '';
  return `<div class="meter" role="img" aria-label="${esc(tr('Πληρότητα', 'Occupancy'))} ${share}%">
    <div class="meter__bar"><div class="meter__fill ${level ? 'meter__fill--' + level : ''}" style="width:${share}%"></div></div>
    <span class="meter__text">${esc(tr(`${num(load)} από ${num(capacity)} δευτ. διαφήμισης την ώρα (${share}%)`, `${num(load)} of ${num(capacity)} ad-seconds an hour (${share}%)`))}</span>
  </div>`;
}

/* ================================================================== my screens */

export const pharmacyHome = {
  title: () => tr('Οι οθόνες μου', 'My screens'),
  render() {
    const p = me();
    const mine = screensOf(p.id);
    const requests = requestsFor(p.id);
    const pending = pendingRequestCount(p.id);
    const onAir = new Set(mine.flatMap((s) => liveCampaignsOn(s.id).map((c) => c.id)));
    const liveFee = requests.filter((c) => phase(c) === 'live' && c.decisions[p.id].status === 'accepted').reduce((sum, c) => sum + pharmacyFee(c, p.id), 0);

    const cards = mine.map((s) => {
      const live = liveCampaignsOn(s.id);
      const upcoming = requests.filter((c) => phase(c) === 'scheduled' && c.decisions[p.id].status === 'accepted' && c.screenIds.includes(s.id));
      const line = (c, note) => `<li><b>${esc(nameOf(c))}</b><span>${esc(company(c.companyId)?.name || '')}, ${esc(tr(`${c.freq} φορές την ώρα, ${c.duration}″`, `${c.freq} plays an hour, ${c.duration}″`))}, ${esc(note)}</span></li>`;
      return `<article class="myscreen">
        <div class="myscreen__tv">${bezel(`<div data-miniplayer data-screen="${esc(s.id)}" class="miniplayer"></div>`, { orientation: s.orientation, live: live.length > 0 })}</div>
        <div class="myscreen__info">
          <h2>${tierBadge(s.quality.tier)} ${esc(screenSpec(s))}</h2>
          ${scoreBreakdown(s.quality)}
          <p class="myscreen__aud">${esc(tr(`Περίπου ${num(s.quality.audience)} άτομα την εβδομάδα βλέπουν καθαρά αυτή την οθόνη.`, `About ${num(s.quality.audience)} people a week get a clear look at this screen.`))}</p>
          <h3>${esc(tr('Πληρότητα σήμερα', 'Occupancy today'))}</h3>
          ${occupancyMeter(loadToday(s.id))}
          <h3>${esc(tr('Παίζει τώρα', 'Playing now'))}</h3>
          ${live.length ? `<ul class="airlist">${live.map((c) => line(c, tr(`έως ${date(c.end)}`, `until ${date(c.end)}`))).join('')}</ul>`
            : `<p class="muted">${esc(tr('Κανένα σποτ. Η οθόνη δείχνει ουδέτερες συμβουλές υγείας.', 'No spots. The screen shows neutral health tips.'))}</p>`}
          ${upcoming.length ? `<h3>${esc(tr('Έρχεται', 'Coming up'))}</h3><ul class="airlist">${upcoming.map((c) => line(c, tr(`από ${date(c.start)}`, `from ${date(c.start)}`))).join('')}</ul>` : ''}
          <a class="btn" href="#/player/${esc(s.id)}">${icon('expand')}${esc(tr('Άνοιξε τον player της οθόνης', 'Open the screen player'))}</a>
        </div>
      </article>`;
    }).join('');

    return `
      <header class="page__head"><div>
        <h1>${esc(L(p.name))}</h1>
        <p class="lede">${esc(L(p.city))}, ${esc(L(AREA_NAMES[p.area]).toLowerCase())}. ${esc(tr(`Περίπου ${num(p.visitors)} επισκέπτες την ημέρα, ανοιχτό ${num(p.hoursPerWeek)} ώρες την εβδομάδα.`, `About ${num(p.visitors)} visitors a day, open ${num(p.hoursPerWeek)} hours a week.`))}</p>
      </div></header>
      ${pending ? `<div class="note note--warn">${icon('inbox')}<div><b>${esc(count(pending, 'αίτημα περιμένει', 'αιτήματα περιμένουν', 'request is waiting', 'requests are waiting'))}</b> ${esc(tr('την απάντησή σου.', 'for your answer.'))} <a href="#/requests">${esc(tr('Δες τα αιτήματα', 'See the requests'))}</a></div></div>` : ''}
      <dl class="figures">
        ${figure(tr('Οθόνες', 'Screens'), num(mine.length))}
        ${figure(tr('Σποτ στον αέρα', 'Spots on air'), num(onAir.size))}
        ${figure(tr('Αιτήματα σε αναμονή', 'Requests waiting'), num(pending))}
        ${figure(tr('Αμοιβή από καμπάνιες στον αέρα', 'Fee from campaigns on air'), money(liveFee), tr('καθαρό ποσό', 'net'))}
      </dl>
      <section class="section myscreens">${cards}</section>`;
  },
  mount: (root) => mountMiniPlayers(root),
};

/* ================================================================== requests */

function requestCard(c) {
  const p = me();
  const d = c.decisions[p.id];
  const ids = myScreenIds(c);
  const check = checkOf(c.creative);
  const fee = pharmacyFee(c, p.id);
  const advertiser = company(c.companyId);
  return `<article class="request">
    <div class="request__tv">${campaignSpot(c)}</div>
    <div class="request__body">
      <h3>${esc(nameOf(c))}</h3>
      <p class="request__from">${esc(advertiser?.name || '')}, ${esc(L(advertiser?.sector))}</p>
      <div class="taglist">${categoryChip(c.category)}${complianceChip(check)}</div>
      <dl class="pair pair--rows">
        <div><dt>${esc(tr('Πότε', 'When'))}</dt><dd>${esc(dateRange(c.start, c.end))}</dd></div>
        <div><dt>${esc(tr('Πόσο συχνά', 'How often'))}</dt><dd>${esc(tr(`${c.freq} φορές την ώρα, σποτ ${c.duration}″`, `${c.freq} plays an hour, ${c.duration}″ spot`))}</dd></div>
        <div><dt>${esc(tr('Σε ποιες οθόνες σου', 'On which of your screens'))}</dt><dd>${ids.map((id) => `${tierBadge(screen(id).quality.tier)} ${esc(screenSpec(screen(id)))}<br>${scoreMini(screen(id).quality)}`).join('<br>')}</dd></div>
        <div><dt>${esc(tr('Η αμοιβή σου', 'Your fee'))}</dt><dd><b>${money(fee)}</b> ${esc(tr('καθαρά, για όλη την περίοδο', 'net, for the whole period'))}</dd></div>
      </dl>
      ${check.findings.length ? `<details class="request__more"><summary>${esc(tr('Τι επισήμανε ο αυτόματος έλεγχος', 'What the automatic check flagged'))}</summary>${findingsList(check)}</details>` : ''}
      <details class="request__more"><summary>${esc(tr('Τι δήλωσε η εταιρεία', 'What the company declared'))}</summary>${attestationList(c)}</details>
      <div class="row request__actions">
        <button type="button" class="btn btn--primary" data-action="request-accept" data-id="${esc(c.id)}">${icon('check')}${esc(tr('Αποδοχή', 'Accept'))}</button>
        <button type="button" class="btn" data-action="request-decline" data-id="${esc(c.id)}">${icon('x')}${esc(tr('Άρνηση', 'Decline'))}</button>
        ${d.status !== 'pending' ? `<span class="muted">${esc(tr('Τώρα:', 'Now:'))} ${esc(L(DECISION_NAMES[d.status]).toLowerCase())}</span>` : ''}
      </div>
    </div>
  </article>`;
}

const requestsView = {
  title: () => tr('Αιτήματα', 'Requests'),
  render() {
    const p = me();
    const all = requestsFor(p.id);
    const pending = all.filter((c) => c.decisions[p.id].status === 'pending' && phase(c) !== 'ended');
    const answered = all.filter((c) => !pending.includes(c)).sort((a, b) => (a.start < b.start ? 1 : -1));
    const rows = answered.map((c) => {
      const d = c.decisions[p.id];
      const reason = d.reason === 'category' ? tr('Δεν δέχεσαι αυτή την κατηγορία.', 'You do not accept this category.') : L(d.reason);
      const canChange = !c.paid && phase(c) === 'awaiting_payment' && d.reason !== 'category';
      return `<tr>
        <td><span class="ledger__main">${esc(nameOf(c))}</span><span class="ledger__sub">${esc(company(c.companyId)?.name || '')}, ${esc(L(CATEGORIES[c.category].short))}</span></td>
        <td class="nowrap">${esc(dateRange(c.start, c.end))}</td>
        <td><span class="chip chip--${d.status}">${esc(L(DECISION_NAMES[d.status]))}</span>${d.auto ? `<span class="ledger__sub">${esc(tr('αυτόματα, από τις προτιμήσεις σου', 'automatically, from your preferences'))}</span>` : ''}${reason ? `<span class="ledger__sub">${esc(reason)}</span>` : ''}</td>
        <td>${phaseChip(phase(c))}</td>
        <td class="right nowrap">${d.status === 'accepted' ? money(pharmacyFee(c, p.id)) : '–'}</td>
        <td class="right">${canChange ? `<button type="button" class="btn btn--small" data-action="${d.status === 'accepted' ? 'request-decline' : 'request-accept'}" data-id="${esc(c.id)}">${esc(d.status === 'accepted' ? tr('Άρνηση', 'Decline') : tr('Αποδοχή', 'Accept'))}</button>` : ''}</td>
      </tr>`;
    }).join('');
    return `
      <header class="page__head"><div>
        <h1>${esc(tr('Αιτήματα', 'Requests'))}</h1>
        <p class="lede">${esc(tr('Κάθε σποτ έχει ήδη περάσει τον έλεγχο της πλατφόρμας. Εσύ αποφασίζεις αν θα παίξει στο δικό σου φαρμακείο.', 'Every spot has already passed the platform review. You decide whether it plays in your pharmacy.'))}</p>
      </div><div class="page__actions"><a class="btn" href="#/preferences">${icon('sliders')}${esc(tr('Προτιμήσεις κατηγοριών', 'Category preferences'))}</a></div></header>
      <section class="section">
        <div class="section__head"><h2>${esc(tr('Περιμένουν απάντηση', 'Waiting for an answer'))}</h2><p>${esc(count(pending.length, 'αίτημα', 'αιτήματα', 'request', 'requests'))}</p></div>
        ${pending.length ? `<div class="requests">${pending.map(requestCard).join('')}</div>`
          : `<p class="muted">${esc(tr('Κανένα αίτημα σε αναμονή. Όταν ο διαχειριστής εγκρίνει καμπάνια που ζητά οθόνη σου, θα τη δεις εδώ.', 'No requests waiting. When the administrator approves a campaign that asks for one of your screens, it shows up here.'))}</p>`}
      </section>
      <section class="section">
        <div class="section__head"><h2>${esc(tr('Απαντημένα', 'Answered'))}</h2></div>
        ${answered.length ? `<div class="tablewrap"><table class="ledger">
          <thead><tr><th>${esc(tr('Καμπάνια', 'Campaign'))}</th><th>${esc(tr('Ημερομηνίες', 'Dates'))}</th><th>${esc(tr('Απάντηση', 'Answer'))}</th><th>${esc(tr('Κατάσταση', 'Status'))}</th><th class="right">${esc(tr('Αμοιβή', 'Fee'))}</th><th></th></tr></thead>
          <tbody>${rows}</tbody></table></div>` : `<p class="muted">${esc(tr('Δεν έχεις απαντήσει ακόμη σε αιτήματα.', 'You have not answered any requests yet.'))}</p>`}
      </section>`;
  },
};

on('request-accept', (el) => {
  const c = decideRequest(el.dataset.id, state.actor.id, true);
  if (c) toast(tr(`Αποδέχτηκες την «${nameOf(c)}».`, `You accepted "${nameOf(c)}".`));
  refresh();
});

on('request-decline', async (el) => {
  const c = campaign(el.dataset.id);
  if (!c) return;
  const reasons = [
    tr('Προβάλλουμε ήδη αντίστοιχο προϊόν αυτή την περίοδο.', 'We already show a similar product in this period.'),
    tr('Δεν ταιριάζει με το κοινό του φαρμακείου μας.', 'It does not suit the customers of our pharmacy.'),
    tr('Δεν διαθέτουμε το προϊόν.', 'We do not stock the product.'),
  ];
  const answer = await openDialog({
    title: tr('Άρνηση αιτήματος', 'Decline the request'),
    size: 'narrow',
    body: `<p>${esc(tr(`Ο διαφημιζόμενος θα δει τον λόγο στη σελίδα της καμπάνιας «${nameOf(c)}».`, `The advertiser will see the reason on the page of the campaign "${nameOf(c)}".`))}</p>
      <div class="stack stack--sm" style="margin-top:1rem">
        ${reasons.map((r, i) => `<label class="check"><input type="radio" name="preset" value="${esc(r)}" ${i === 0 ? 'checked' : ''} style="border-radius:50%"><span>${esc(r)}</span></label>`).join('')}
        <label class="check"><input type="radio" name="preset" value="" style="border-radius:50%"><span>${esc(tr('Άλλος λόγος:', 'Another reason:'))}</span></label>
        <label class="field"><span class="sr-only">${esc(tr('Λόγος', 'Reason'))}</span><textarea class="textarea" name="reason" rows="2" maxlength="200" placeholder="${esc(tr('Γράψε τον λόγο', 'Write the reason'))}"></textarea></label>
        <p class="field__error" data-dialog-error hidden></p>
      </div>`,
    actions: [
      { label: tr('Άκυρο', 'Cancel'), value: null },
      { label: tr('Άρνηση', 'Decline'), value: 'decline', kind: 'danger',
        validate: (data) => (!data.preset && !String(data.reason || '').trim() ? tr('Γράψε τον λόγο ή διάλεξε έναν από τους έτοιμους.', 'Write the reason or pick one of the ready ones.') : '') },
    ],
  });
  if (answer?.value !== 'decline') return;
  decideRequest(c.id, state.actor.id, false, answer.data.preset || answer.data.reason);
  toast(tr(`Αρνήθηκες την «${nameOf(c)}».`, `You declined "${nameOf(c)}".`), 'info');
  refresh();
});

/* ================================================================== earnings */

const earningsView = {
  title: () => tr('Έσοδα', 'Earnings'),
  render() {
    const p = me();
    const accepted = requestsFor(p.id).filter((c) => c.decisions[p.id].status === 'accepted');
    const paid = accepted.filter((c) => c.paid).sort((a, b) => (a.start < b.start ? 1 : -1));
    const expected = accepted.filter((c) => !c.paid && phase(c) === 'awaiting_payment');
    let total = 0;
    let earned = 0;
    const rows = paid.map((c) => {
      const fee = pharmacyFee(c, p.id);
      const soFar = Math.round(fee * elapsedShare(c, today()) * 100) / 100;
      total += fee;
      earned += soFar;
      return `<tr>
        <td><span class="ledger__main">${esc(nameOf(c))}</span><span class="ledger__sub">${esc(company(c.companyId)?.name || '')}</span></td>
        <td class="nowrap">${esc(dateRange(c.start, c.end))}</td>
        <td>${phaseChip(phase(c))}</td>
        <td class="right">${myScreenIds(c).length}</td>
        <td class="right nowrap">${money(fee)}</td>
        <td class="right nowrap">${money(soFar)}</td>
      </tr>`;
    }).join('');
    const expectedTotal = expected.reduce((sum, c) => sum + pharmacyFee(c, p.id), 0);
    return `
      <header class="page__head"><div>
        <h1>${esc(tr('Έσοδα', 'Earnings'))}</h1>
        <p class="lede">${esc(tr(`Για κάθε καμπάνια που παίζει στις οθόνες σου παίρνεις το ${pct(state.pricing.pharmacySharePct)} της καθαρής αξίας τους.`, `For every campaign that plays on your screens you receive ${pct(state.pricing.pharmacySharePct)} of their net price.`))}</p>
      </div></header>
      <div class="note note--ok">${icon('shield')}<div><b>${esc(tr('Σταθερή αμοιβή χώρου.', 'A fixed space fee.'))}</b> ${esc(tr('Το ποσό ορίζεται από τον χρόνο προβολής που κλείστηκε και δεν εξαρτάται ποτέ από το πόσα προϊόντα πουλάς.', 'The amount is set by the airtime that was booked and never depends on how many products you sell.'))} ${refTag('pharmacy')}</div></div>
      <dl class="figures" style="margin-top:1.5rem">
        ${figure(tr('Συμφωνημένη αμοιβή', 'Agreed fee'), money(total), tr('πληρωμένες καμπάνιες, καθαρά', 'paid campaigns, net'))}
        ${figure(tr('Αναλογεί έως σήμερα', 'Earned to date'), money(earned), tr('κατά τις ημέρες που πέρασαν', 'by the days that have passed'))}
        ${figure(tr('Αναμένεται', 'Expected'), money(expectedTotal), tr('μόλις πληρώσει ο διαφημιζόμενος', 'once the advertiser pays'))}
      </dl>
      <section class="section">
        <div class="section__head"><h2>${esc(tr('Ανά καμπάνια', 'By campaign'))}</h2></div>
        ${paid.length ? `<div class="tablewrap"><table class="ledger">
          <thead><tr><th>${esc(tr('Καμπάνια', 'Campaign'))}</th><th>${esc(tr('Ημερομηνίες', 'Dates'))}</th><th>${esc(tr('Κατάσταση', 'Status'))}</th><th class="right">${esc(tr('Οθόνες σου', 'Your screens'))}</th><th class="right">${esc(tr('Αμοιβή', 'Fee'))}</th><th class="right">${esc(tr('Έως σήμερα', 'To date'))}</th></tr></thead>
          <tbody>${rows}</tbody>
          <tfoot><tr><td colspan="4">${esc(tr('Σύνολο', 'Total'))}</td><td class="right nowrap">${money(total)}</td><td class="right nowrap">${money(earned)}</td></tr></tfoot>
        </table></div>` : emptyState(tr('Κανένα έσοδο ακόμη', 'No earnings yet'), tr('Όταν αποδεχτείς ένα αίτημα και ο διαφημιζόμενος πληρώσει, η αμοιβή σου εμφανίζεται εδώ.', 'When you accept a request and the advertiser pays, your fee appears here.'), `<a class="btn" href="#/requests">${esc(tr('Δες τα αιτήματα', 'See the requests'))}</a>`)}
        <p class="field__hint tablehint">${esc(tr('Τα ποσά είναι καθαρά, χωρίς ΦΠΑ. ', 'Amounts are net of VAT. '))}<a href="#/pricing">${esc(tr('Πώς υπολογίζεται η αμοιβή', 'How the fee is worked out'))}</a>. ${esc(tr('Το ενοίκιο οθόνης, αν υπάρχει, φαίνεται στην', 'Screen rent, if any, is shown under'))} <a href="#/rental">${esc(tr('Ενοικίαση οθόνης', 'Screen rental'))}</a>.</p>
      </section>`;
  },
};

/* ================================================================== screen rental */

const rentalView = {
  title: () => tr('Ενοικίαση οθόνης', 'Screen rental'),
  render() {
    const p = me();
    const rent = state.pricing.screenRent ?? 15;
    const mine = screensOf(p.id);
    const rented = mine.filter((s) => p.rented?.[s.id]).length;
    const income = requestsFor(p.id).filter((c) => c.decisions[p.id].status === 'accepted')
      .reduce((sum, c) => sum + feeInMonth(pharmacyFee(c, p.id), c.start, c.end, today()), 0);
    const sum = rentalSummary(income, rented, rent);
    const rows = mine.map((s) => `<tr>
      <td><span class="ledger__main">${tierBadge(s.quality.tier)} ${esc(screenSpec(s))}</span></td>
      <td><label class="switch"><input type="checkbox" id="rent-${esc(s.id)}" data-change="rent" data-screen="${esc(s.id)}" ${p.rented?.[s.id] ? 'checked' : ''}><span>${esc(p.rented?.[s.id] ? tr('Ενοικιασμένη από το PharmScreen', 'Rented from PharmScreen') : tr('Δική μου οθόνη', 'My own screen'))}</span></label></td>
      <td class="right nowrap">${p.rented?.[s.id] ? money(rent) : '–'}</td>
    </tr>`).join('');
    return `
      <header class="page__head"><div>
        <h1>${esc(tr('Ενοικίαση οθόνης', 'Screen rental'))}</h1>
        <p class="lede">${esc(tr(`Δεν έχεις οθόνη; Τη δίνει το PharmScreen με ${money(rent)} τον μήνα. Το ενοίκιο αφαιρείται από την αμοιβή σου, δεν πληρώνεις τίποτα από την τσέπη σου.`, `No screen? PharmScreen provides one for ${money(rent)} a month. The rent comes out of your fee; you pay nothing out of pocket.`))}</p>
      </div></header>
      <div class="note note--ok">${icon('shield')}<div>${esc(tr('Αν η αμοιβή ενός μήνα δεν φτάνει για το ενοίκιο, κρατάμε όση υπάρχει και δεν χρωστάς τη διαφορά.', 'If a month\'s fee does not cover the rent, we keep what there is and you owe no difference.'))}</div></div>
      <dl class="figures" style="margin-top:1.5rem">
        ${figure(tr('Αμοιβή επόμενων 30 ημερών', 'Fee, next 30 days'), money(income), tr('εκτίμηση από αποδεκτές καμπάνιες', 'estimate from accepted campaigns'))}
        ${figure(tr('Ενοίκιο', 'Rent'), money(sum.charged), tr(`από ${money(sum.rent)} τον μήνα`, `of ${money(sum.rent)} a month`))}
        ${figure(tr('Σου μένουν', 'You keep'), money(sum.payout), tr('καθαρά', 'net'))}
      </dl>
      <section class="section">
        <div class="section__head"><h2>${esc(tr('Οι οθόνες σου', 'Your screens'))}</h2></div>
        <div class="tablewrap"><table class="ledger">
          <thead><tr><th>${esc(tr('Οθόνη', 'Screen'))}</th><th>${esc(tr('Τρόπος', 'Arrangement'))}</th><th class="right">${esc(tr('Ενοίκιο τον μήνα', 'Rent a month'))}</th></tr></thead>
          <tbody>${rows}</tbody></table></div>
        <p class="field__hint tablehint">${esc(tr('Demo: τα ποσά είναι ενδεικτικά και δεν γίνεται πραγματική χρέωση.', 'Demo: the amounts are illustrative and nothing is really charged.'))}</p>
      </section>`;
  },
};

onChange('rent', (el) => {
  setScreenRented(state.actor.id, el.dataset.screen, el.checked);
  toast(tr('Η επιλογή αποθηκεύτηκε.', 'Your choice was saved.'));
  refresh();
});

/* ================================================================== preferences */

const preferencesView = {
  title: () => tr('Προτιμήσεις', 'Preferences'),
  render() {
    const p = me();
    const rows = CATEGORY_IDS.map((id) => {
      const cat = CATEGORIES[id];
      if (!cat.allowed) {
        return `<tr class="prefs__banned">
          <td><span class="ledger__main">${esc(L(cat.name))}</span><span class="ledger__sub">${esc(L(cat.summary))}</span></td>
          <td colspan="2"><span class="chip chip--blocked">${icon('ban')}${esc(tr('Δεν παίζει ποτέ', 'Never plays'))}</span><span class="ledger__sub">${refTag(cat.ref)}</span></td>
        </tr>`;
      }
      const accept = p.prefs.accept[id] !== false;
      return `<tr>
        <td><span class="ledger__main">${esc(L(cat.name))}</span><span class="ledger__sub">${esc(L(cat.summary))}</span></td>
        <td><label class="switch"><input type="checkbox" id="pref-accept-${id}" ${accept ? 'checked' : ''} data-change="pref" data-kind="accept" data-category="${id}"><span>${esc(accept ? tr('Δέχομαι', 'I accept') : tr('Δεν δέχομαι', 'I do not accept'))}</span></label></td>
        <td><label class="switch"><input type="checkbox" id="pref-auto-${id}" ${p.prefs.auto[id] ? 'checked' : ''} ${accept ? '' : 'disabled'} data-change="pref" data-kind="auto" data-category="${id}"><span>${esc(p.prefs.auto[id] ? tr('Αυτόματη αποδοχή', 'Auto-accept') : tr('Θα ρωτιέμαι κάθε φορά', 'Ask me every time'))}</span></label></td>
      </tr>`;
    }).join('');
    return `
      <header class="page__head"><div>
        <h1>${esc(tr('Προτιμήσεις κατηγοριών', 'Category preferences'))}</h1>
        <p class="lede">${esc(tr('Όρισε τι δέχεσαι να παίζει στις οθόνες σου. Κατηγορίες που δεν δέχεσαι δεν μπορούν καν να επιλεγούν από τους διαφημιζόμενους.', 'Set what you accept on your screens. Advertisers cannot even select your screens for a category you do not accept.'))}</p>
      </div></header>
      <div class="tablewrap"><table class="ledger prefs">
        <thead><tr><th>${esc(tr('Κατηγορία', 'Category'))}</th><th>${esc(tr('Δέχομαι σποτ', 'I accept spots'))}</th><th>${esc(tr('Χωρίς να ρωτηθώ', 'Without asking me'))}</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
      <p class="field__hint tablehint">${esc(tr('Με την αυτόματη αποδοχή, μια καμπάνια που εγκρίνει ο διαχειριστής μπαίνει στο πρόγραμμά σου χωρίς αίτημα. Οι αλλαγές ισχύουν για τα επόμενα αιτήματα.', 'With auto-accept, a campaign the administrator approves goes onto your schedule without a request. Changes apply to future requests.'))}</p>`;
  },
};

onChange('pref', (el) => {
  setPreference(state.actor.id, el.dataset.kind, el.dataset.category, el.checked);
  toast(tr('Οι προτιμήσεις αποθηκεύτηκαν.', 'Preferences saved.'));
  refresh();
});

const PHARMACY = ['pharmacy'];
route('requests', { view: requestsView, roles: PHARMACY, nav: 'requests' });
route('earnings', { view: earningsView, roles: PHARMACY, nav: 'earnings' });
route('rental', { view: rentalView, roles: PHARMACY, nav: 'rental' });
route('preferences', { view: preferencesView, roles: PHARMACY, nav: 'preferences' });
