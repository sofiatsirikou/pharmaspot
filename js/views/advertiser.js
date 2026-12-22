// Advertiser pages: overview, campaign list and the campaign page.

import { route, go, refresh } from '../router.js';
import { on, esc, icon, toast, openDialog, confirmDialog, emptyState, phaseChip, tierBadge, screenSpec, scoreMini, figure, DECISION_NAMES, compactNumber } from '../ui.js';
import { tr, L, money, num, count, date, dateRange } from '../i18n.js';
import {
  state, today, company, campaign, campaignsOf, creativesOf, creative, screen, phase, campaignQuote, acceptedScreenIds,
  payCampaign, deleteCampaign, scheduledPlaysOn, recordedPlays, bookable, checkOf,
} from '../store.js';
import { bezel } from '../spot.js';
import { decisionSummary, progressStep } from '../core/schedule.js';
import { diffDays } from '../core/dates.js';
import { weeklyViews } from '../core/quality.js';
import { CATEGORIES } from '../core/compliance.js';
import { templateById } from '../core/templates.js';
import { mountMiniPlayers } from '../player.js';
import { nameOf, creativeOfCampaign, campaignSpot, findingsList, attestationList, complianceChip, priceBreakdown, reachFigures, campaignRow, campaignTableHead } from './parts.js';
import { startWizard } from './wizard.js';

const companyId = () => state.actor.id;
const PHASE_ORDER = ['awaiting_payment', 'rejected', 'live', 'review', 'scheduled', 'draft', 'ended'];
const byPhase = (a, b) => PHASE_ORDER.indexOf(phase(a)) - PHASE_ORDER.indexOf(phase(b)) || (a.start < b.start ? 1 : -1);

/* ================================================================== overview */

function todoItems(mine) {
  const items = [];
  for (const c of mine) {
    const p = phase(c);
    if (p === 'awaiting_payment') {
      const d = decisionSummary(c);
      items.push({ kind: 'pay', href: `#/campaigns/${c.id}`, title: tr(`Πλήρωσε την «${nameOf(c)}»`, `Pay for "${nameOf(c)}"`),
        text: tr(`${d.accepted} ${d.accepted === 1 ? 'φαρμακείο αποδέχτηκε' : 'φαρμακεία αποδέχτηκαν'}${d.pending ? `, ${d.pending} δεν ${d.pending === 1 ? 'έχει' : 'έχουν'} απαντήσει ακόμη` : ''}.`, `${d.accepted} ${d.accepted === 1 ? 'pharmacy has' : 'pharmacies have'} accepted${d.pending ? `, ${d.pending} ${d.pending === 1 ? 'has' : 'have'} not answered yet` : ''}.`) });
    } else if (p === 'rejected') {
      items.push({ kind: 'fix', href: `#/campaigns/${c.id}`, title: tr(`Η «${nameOf(c)}» απορρίφθηκε`, `"${nameOf(c)}" was rejected`), text: tr('Δες τη σημείωση του διαχειριστή και υπόβαλε ξανά.', 'Read the administrator’s note and submit again.') });
    } else if (p === 'draft') {
      items.push({ kind: 'draft', href: `#/campaigns/${c.id}`, title: tr(`Ολοκλήρωσε το πρόχειρο «${nameOf(c)}»`, `Finish the draft "${nameOf(c)}"`), text: tr('Δεν έχει υποβληθεί ακόμη για έλεγχο.', 'It has not been submitted for review yet.') });
    }
  }
  for (const c of creativesOf(companyId())) {
    const ready = bookable(c);
    if (ready.reason === 'errors') {
      items.push({ kind: 'fix', href: `#/studio/${c.id}`, title: tr(`Διόρθωσε το σποτ «${nameOf(c)}»`, `Fix the spot "${nameOf(c)}"`),
        text: tr(`${count(ready.check.errors, 'σφάλμα κανόνων', 'σφάλματα κανόνων', 'rule error', 'rule errors')}: δεν μπορεί να κλείσει οθόνες.`, `${count(ready.check.errors, 'σφάλμα κανόνων', 'σφάλματα κανόνων', 'rule error', 'rule errors')}: it cannot book screens.`) });
    }
  }
  return items;
}

const TODO_ICON = { pay: 'card', fix: 'alert', draft: 'pencil' };

function heroScreen(mine) {
  const live = mine.filter((c) => phase(c) === 'live');
  if (live.length) {
    // Show the best screen of the campaign that airs on most screens.
    const c = live.sort((a, b) => acceptedScreenIds(b).length - acceptedScreenIds(a).length)[0];
    const s = acceptedScreenIds(c).map(screen).filter((x) => x.orientation === 'landscape').sort((a, b) => b.quality.score - a.quality.score)[0] || screen(acceptedScreenIds(c)[0]);
    const caption = `<b>${esc(tr('Παίζει τώρα', 'Playing now'))}:</b> ${esc(L(s.pharmacy.name))}, ${esc(screenSpec(s).toLowerCase())}.
      <a href="#/player/${esc(s.id)}">${esc(tr('Άνοιξε ολόκληρη την οθόνη', 'Open the full screen'))}</a>`;
    return bezel(`<div data-miniplayer data-screen="${esc(s.id)}" data-only="${esc(c.id)}" class="miniplayer"></div>`, { orientation: s.orientation, live: true, caption });
  }
  const ready = creativesOf(companyId()).find((c) => bookable(c).ok);
  if (ready) {
    return campaignSpot({ creative: ready, status: 'draft', start: '', end: '' }, { caption: `${esc(tr('Κανένα σποτ σου δεν παίζει τώρα. Αυτό είναι έτοιμο για οθόνη.', 'None of your spots is on air now. This one is ready for a screen.'))} <a href="#/campaigns">${esc(tr('Κλείσε οθόνες', 'Book screens'))}</a>` });
  }
  return bezel(`<div class="spot spot--empty"><div class="spot__placeholder">${esc(tr('Εδώ θα παίζει το σποτ σου', 'Your spot will play here'))}</div></div>`, {
    caption: `<a href="#/studio/new">${esc(tr('Φτιάξε το πρώτο σου σποτ', 'Make your first spot'))}</a>` });
}

export const advertiserHome = {
  title: () => tr('Επισκόπηση', 'Overview'),
  render() {
    const me = company(companyId());
    const mine = campaignsOf(me.id);
    const live = mine.filter((c) => phase(c) === 'live');
    const screensOnAir = new Set(live.flatMap(acceptedScreenIds));
    const viewsThisWeek = live.reduce((sum, c) => sum + acceptedScreenIds(c).reduce((s2, id) => s2 + weeklyViews(screen(id).quality.audience, c.freq), 0), 0);
    const paid = mine.filter((c) => c.paid);
    const spend = paid.reduce((sum, c) => sum + (c.quote?.net || 0), 0);
    const plays = mine.reduce((sum, c) => sum + recordedPlays(c.id), 0);
    const todo = todoItems(mine);
    const recent = [...mine].sort(byPhase).slice(0, 5);
    return `
      <header class="page__head"><div>
        <h1>${esc(me.name)}</h1>
        <p class="lede">${esc(L(me.sector))}, ${esc(L(me.city))}. ${esc(tr('Εδώ βλέπεις τι παίζει τώρα στα φαρμακεία και τι περιμένει από εσένα.', 'Here you see what is playing in pharmacies now and what is waiting for you.'))}</p>
      </div>
      <div class="page__actions"><button type="button" class="btn btn--primary" data-action="campaign-new">${icon('plus')}${esc(tr('Νέα καμπάνια', 'New campaign'))}</button></div></header>

      <section class="hero">
        <div class="hero__screen">${heroScreen(mine)}</div>
        <div class="hero__side">
          <dl class="figures">
            ${figure(tr('Καμπάνιες στον αέρα', 'Campaigns on air'), num(live.length))}
            ${figure(tr('Οθόνες που παίζουν σποτ σου', 'Screens playing your spots'), num(screensOnAir.size))}
            ${figure(tr('Εκτιμώμενες προβολές την εβδομάδα', 'Estimated views a week'), compactNumber(viewsThisWeek))}
            ${figure(tr('Πληρωμένος χρόνος προβολής', 'Airtime paid for'), money(spend, 0), tr('καθαρή αξία', 'net'))}
            ${figure(tr('Προβολές που κατέγραψε ο player', 'Plays recorded by the player'), num(plays), tr('σε αυτόν τον browser', 'in this browser'))}
          </dl>
          <div class="todo">
            <h2>${esc(tr('Τι περιμένει από εσένα', 'What is waiting for you'))}</h2>
            ${todo.length
              ? `<ul class="todo__list">${todo.map((t) => `<li><a class="todo__item todo__item--${t.kind}" href="${esc(t.href)}">${icon(TODO_ICON[t.kind])}<span><b>${esc(t.title)}</b><small>${esc(t.text)}</small></span>${icon('chevron-right')}</a></li>`).join('')}</ul>`
              : `<p class="muted">${esc(tr('Τίποτα. Όλα τρέχουν κανονικά.', 'Nothing. Everything is running as planned.'))}</p>`}
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section__head"><h2>${esc(tr('Καμπάνιες', 'Campaigns'))}</h2><a href="#/campaigns">${esc(tr('Όλες οι καμπάνιες', 'All campaigns'))}</a></div>
        ${recent.length
          ? `<div class="tablewrap"><table class="ledger">${campaignTableHead()}<tbody>${recent.map((c) => campaignRow(c)).join('')}</tbody></table></div>`
          : emptyState(tr('Καμία καμπάνια ακόμη', 'No campaigns yet'), tr('Διάλεξε ένα σποτ, μετά οθόνες, και δες την τιμή να αλλάζει ζωντανά.', 'Pick a spot, then screens, and watch the price update live.'), `<button type="button" class="btn btn--primary" data-action="campaign-new">${esc(tr('Νέα καμπάνια', 'New campaign'))}</button>`)}
      </section>`;
  },
  mount: (root) => mountMiniPlayers(root),
};

on('campaign-new', () => startWizard());

/* ================================================================== campaign list */

const listView = {
  title: () => tr('Καμπάνιες', 'Campaigns'),
  render() {
    const mine = [...campaignsOf(companyId())].sort(byPhase);
    const rows = mine.map((c) => {
      const p = phase(c);
      const q = campaignQuote(c);
      const spot = creativeOfCampaign(c);
      const action = p === 'draft'
        ? `<button type="button" class="btn btn--small" data-action="campaign-resume" data-id="${esc(c.id)}">${esc(tr('Συνέχεια', 'Continue'))}</button>`
        : p === 'awaiting_payment' ? `<a class="btn btn--small btn--primary" href="#/campaigns/${esc(c.id)}">${esc(tr('Πληρωμή', 'Pay'))}</a>`
          : p === 'rejected' ? `<a class="btn btn--small" href="#/campaigns/${esc(c.id)}">${esc(tr('Δες γιατί', 'See why'))}</a>` : '';
      return `<tr>
        <td class="camp__thumb"><a href="#/campaigns/${esc(c.id)}" tabindex="-1" aria-hidden="true">${campaignSpot(c)}</a></td>
        <td><a class="ledger__main" href="#/campaigns/${esc(c.id)}">${esc(nameOf(c))}</a>
          <span class="ledger__sub">${esc(spot ? `${L(CATEGORIES[spot.category].short)}, ${L(templateById(spot.template)?.name)}, ${spot.duration}″` : tr('χωρίς σποτ', 'no spot'))}</span></td>
        <td>${phaseChip(p)}</td>
        <td class="nowrap">${esc(dateRange(c.start, c.end))}<span class="ledger__sub">${esc(tr(`${c.freq} φορές την ώρα`, `${c.freq} plays an hour`))}</span></td>
        <td class="right">${q.screenCount}</td>
        <td class="right nowrap">${money(q.total)}<span class="ledger__sub">${c.paid ? esc(tr('πληρώθηκε', 'paid')) : esc(tr('εκτίμηση', 'estimate'))}</span></td>
        <td class="right">${action}</td>
      </tr>`;
    }).join('');
    return `
      <header class="page__head"><div>
        <h1>${esc(tr('Καμπάνιες', 'Campaigns'))}</h1>
        <p class="lede">${esc(tr('Κάθε καμπάνια περνά από έλεγχο της πλατφόρμας και αποδοχή των φαρμακείων πριν πληρωθεί και παιχτεί.', 'Every campaign goes through platform review and pharmacy acceptance before it is paid for and airs.'))}</p>
      </div><div class="page__actions"><button type="button" class="btn btn--primary" data-action="campaign-new">${icon('plus')}${esc(tr('Νέα καμπάνια', 'New campaign'))}</button></div></header>
      ${mine.length ? `<div class="tablewrap"><table class="ledger ledger--camps">
        <thead><tr><th><span class="sr-only">${esc(tr('Σποτ', 'Spot'))}</span></th><th>${esc(tr('Καμπάνια', 'Campaign'))}</th><th>${esc(tr('Κατάσταση', 'Status'))}</th><th>${esc(tr('Ημερομηνίες', 'Dates'))}</th>
          <th class="right">${esc(tr('Οθόνες', 'Screens'))}</th><th class="right">${esc(tr('Σύνολο με ΦΠΑ', 'Total incl. VAT'))}</th><th></th></tr></thead>
        <tbody>${rows}</tbody></table></div>`
        : emptyState(tr('Καμία καμπάνια ακόμη', 'No campaigns yet'), tr('Διάλεξε ένα σποτ, μετά οθόνες, και δες την τιμή να αλλάζει ζωντανά.', 'Pick a spot, then screens, and watch the price update live.'), `<button type="button" class="btn btn--primary" data-action="campaign-new">${esc(tr('Νέα καμπάνια', 'New campaign'))}</button>`)}`;
  },
};

on('campaign-resume', (el) => startWizard({ campaignId: el.dataset.id }));

/* ================================================================== campaign page */

function progress(c) {
  const p = phase(c);
  const step = progressStep(c, today());
  const d = decisionSummary(c);
  const texts = [
    [tr('Δημιουργία', 'Create'), p === 'draft' ? tr('Πρόχειρο, δεν έχει υποβληθεί.', 'Draft, not submitted yet.') : c.submittedOn ? tr(`Υποβλήθηκε ${date(c.submittedOn)}.`, `Submitted ${date(c.submittedOn)}.`) : ''],
    [tr('Έλεγχος πλατφόρμας', 'Platform review'), p === 'review' ? tr('Περιμένει τον διαχειριστή.', 'Waiting for the administrator.') : p === 'rejected' ? tr('Απορρίφθηκε.', 'Rejected.') : c.review?.approved ? tr(`Εγκρίθηκε ${date(c.review.on)}.`, `Approved ${date(c.review.on)}.`) : ''],
    [tr('Απαντήσεις φαρμακείων', 'Pharmacy answers'), d.total ? tr(`${d.accepted} ναι, ${d.declined} όχι${d.pending ? `, ${d.pending} εκκρεμούν` : ''}${d.dropped ? `, ${d.dropped} χωρίς απάντηση` : ''}.`, `${d.accepted} yes, ${d.declined} no${d.pending ? `, ${d.pending} pending` : ''}${d.dropped ? `, ${d.dropped} no answer` : ''}.`) : ''],
    [tr('Πληρωμή', 'Payment'), c.paid ? tr(`Πληρώθηκε ${date(c.paidOn)}.`, `Paid ${date(c.paidOn)}.`) : p === 'awaiting_payment' ? tr('Περιμένει την πληρωμή σου.', 'Waiting for your payment.') : ''],
    [tr('Στον αέρα', 'On air'), p === 'live' ? tr(`Παίζει έως ${date(c.end)}.`, `Airing until ${date(c.end)}.`) : p === 'scheduled' ? tr(`Ξεκινά ${date(c.start)}.`, `Starts ${date(c.start)}.`) : p === 'ended' ? (c.paid ? tr(`Ολοκληρώθηκε ${date(c.end)}.`, `Ended ${date(c.end)}.`) : tr('Έληξε χωρίς πληρωμή.', 'Lapsed without payment.')) : ''],
  ];
  const allDone = p === 'ended' && c.paid;
  return `<ol class="steps" aria-label="${esc(tr('Πρόοδος καμπάνιας', 'Campaign progress'))}">${texts.map(([name, note], i) => {
    const n = i + 1;
    const state = allDone || n < step || (n === 5 && p === 'live') ? 'done' : n === step ? (p === 'rejected' || (p === 'ended' && !c.paid) ? 'stop' : 'now') : 'todo';
    return `<li class="steps__item steps__item--${state}" ${state === 'now' || state === 'stop' ? 'aria-current="step"' : ''}><b>${esc(name)}</b>${esc(note)}</li>`;
  }).join('')}</ol>`;
}

function nextAction(c) {
  const p = phase(c);
  const d = decisionSummary(c);
  if (p === 'draft') {
    return `<div class="nextbox"><h3>${esc(tr('Πρόχειρο', 'Draft'))}</h3>
      <p>${esc(tr('Η καμπάνια δεν έχει υποβληθεί. Οι οθόνες δεν κρατιούνται μέχρι να την υποβάλεις.', 'The campaign has not been submitted. Screens are not held until you submit it.'))}</p>
      <div class="row"><button type="button" class="btn btn--primary" data-action="campaign-resume" data-id="${esc(c.id)}">${esc(tr('Συνέχεια', 'Continue'))}</button>
      <button type="button" class="btn" data-action="campaign-delete" data-id="${esc(c.id)}">${icon('trash')}${esc(tr('Διαγραφή', 'Delete'))}</button></div></div>`;
  }
  if (p === 'review') {
    return `<div class="nextbox"><h3>${esc(tr('Σε έλεγχο από την πλατφόρμα', 'In platform review'))}</h3>
      <p>${esc(tr('Ο διαχειριστής βλέπει το σποτ, τα ευρήματα του αυτόματου ελέγχου και τις δηλώσεις σου. Οι οθόνες κρατιούνται.', 'The administrator sees the spot, the findings of the automatic check and your attestations. The screens are held.'))}</p>
      <div class="demohint">${icon('login')}<span>${esc(tr('Στο demo έχεις και τον λογαριασμό του διαχειριστή:', 'In the demo you also have the administrator account:'))}
        <button type="button" class="linkbtn" data-action="switch-account" data-role="admin" data-id="admin" data-go="review/${esc(c.id)}">${esc(tr('συνδέσου ως διαχειριστής για να την ελέγξεις', 'sign in as the administrator to review it'))}</button></span></div></div>`;
  }
  if (p === 'rejected') {
    return `<div class="nextbox nextbox--stop"><h3>${esc(tr('Απορρίφθηκε από τον διαχειριστή', 'Rejected by the administrator'))}</h3>
      <p class="nextbox__quote">${esc(L(c.review?.note) || tr('Δεν δόθηκε σημείωση.', 'No note was given.'))}</p>
      <p>${esc(tr('Διόρθωσε το σποτ στο στούντιο και υπόβαλε ξανά. Οι οθόνες και οι ημερομηνίες μένουν όπως τις είχες.', 'Fix the spot in the studio and submit again. Screens and dates stay as you had them.'))}</p>
      <div class="row">${creative(c.creativeId) ? `<a class="btn" href="#/studio/${esc(c.creativeId)}">${icon('pencil')}${esc(tr('Άνοιξε το σποτ', 'Open the spot'))}</a>` : ''}
      <button type="button" class="btn btn--primary" data-action="campaign-resume" data-id="${esc(c.id)}">${esc(tr('Υπόβαλε ξανά', 'Submit again'))}</button></div></div>`;
  }
  if (p === 'awaiting_payment') {
    const payable = campaignQuote(c, { payable: true });
    const pendingPharmacy = Object.entries(c.decisions).find(([, x]) => x.status === 'pending');
    return `<div class="nextbox nextbox--go"><h3>${esc(tr('Έτοιμη για πληρωμή', 'Ready for payment'))}</h3>
      <p>${esc(tr(`${count(payable.screenCount, 'οθόνη αποδέχτηκε', 'οθόνες αποδέχτηκαν', 'screen has accepted', 'screens have accepted')}. Πληρώνεις μόνο για αυτές.`, `${count(payable.screenCount, 'οθόνη αποδέχτηκε', 'οθόνες αποδέχτηκαν', 'screen has accepted', 'screens have accepted')}. You pay only for these.`))}
      ${d.pending ? esc(tr(` ${d.pending === 1 ? 'Ένα φαρμακείο δεν έχει' : d.pending + ' φαρμακεία δεν έχουν'} απαντήσει: αν πληρώσεις τώρα, ${d.pending === 1 ? 'βγαίνει' : 'βγαίνουν'} από το πλάνο.`, ` ${d.pending === 1 ? 'One pharmacy has' : d.pending + ' pharmacies have'} not answered: if you pay now, ${d.pending === 1 ? 'it drops' : 'they drop'} out of the plan.`)) : ''}</p>
      <p class="nextbox__amount">${money(payable.total)} <small>${esc(tr('με ΦΠΑ', 'incl. VAT'))}</small></p>
      <button type="button" class="btn btn--primary" data-action="campaign-pay" data-id="${esc(c.id)}" ${payable.screenCount ? '' : 'disabled'}>${icon('card')}${esc(tr('Πληρωμή', 'Pay'))}</button>
      ${pendingPharmacy ? `<div class="demohint">${icon('login')}<span>${esc(tr('Στο demo:', 'In the demo:'))}
        <button type="button" class="linkbtn" data-action="switch-account" data-role="pharmacy" data-id="${esc(pendingPharmacy[0])}" data-go="requests">${esc(tr(`συνδέσου ως ${L(state.pharmacies.find((x) => x.id === pendingPharmacy[0]).name)} για να απαντήσεις`, `sign in as ${L(state.pharmacies.find((x) => x.id === pendingPharmacy[0]).name)} to answer`))}</button></span></div>` : ''}</div>`;
  }
  if (p === 'scheduled') {
    const days = diffDays(today(), c.start);
    return `<div class="nextbox"><h3>${esc(tr('Προγραμματισμένη', 'Scheduled'))}</h3>
      <p>${esc(tr(`Πληρώθηκε. Ξεκινά ${days === 1 ? 'αύριο' : `σε ${days} ημέρες`}, στις ${date(c.start)}.`, `Paid. It starts ${days === 1 ? 'tomorrow' : `in ${days} days`}, on ${date(c.start)}.`))}</p></div>`;
  }
  if (p === 'live') {
    const first = screen(acceptedScreenIds(c)[0]);
    return `<div class="nextbox nextbox--go"><h3>${esc(tr('Στον αέρα', 'On air'))}</h3>
      <p>${esc(tr(`Παίζει σε ${count(acceptedScreenIds(c).length, 'οθόνη', 'οθόνες', 'screen', 'screens')} έως ${date(c.end)}.`, `Airing on ${count(acceptedScreenIds(c).length, 'οθόνη', 'οθόνες', 'screen', 'screens')} until ${date(c.end)}.`))}</p>
      ${first ? `<a class="btn" href="#/player/${esc(first.id)}">${icon('expand')}${esc(tr('Δες το να παίζει', 'Watch it play'))}</a>` : ''}</div>`;
  }
  return `<div class="nextbox"><h3>${esc(c.paid ? tr('Ολοκληρώθηκε', 'Ended') : tr('Έληξε χωρίς πληρωμή', 'Lapsed without payment'))}</h3>
    <p>${esc(c.paid ? tr(`Η καμπάνια έπαιξε από ${date(c.start)} έως ${date(c.end)}.`, `The campaign aired from ${date(c.start)} to ${date(c.end)}.`) : tr('Οι ημερομηνίες πέρασαν πριν πληρωθεί, οπότε δεν παίχτηκε.', 'The dates passed before it was paid for, so it did not air.'))}</p></div>`;
}

function pharmacyTable(c) {
  const p = phase(c);
  const decided = c.status === 'approved';
  const groups = new Map();
  for (const id of c.screenIds) {
    const s = screen(id);
    if (!s) continue;
    if (!groups.has(s.pharmacyId)) groups.set(s.pharmacyId, []);
    groups.get(s.pharmacyId).push(s);
  }
  let totalScheduled = 0;
  let totalRecorded = 0;
  const rows = [...groups.entries()].map(([pid, list]) => {
    const ph = list[0].pharmacy;
    const d = c.decisions?.[pid];
    const scheduled = list.reduce((sum, s) => sum + scheduledPlaysOn(c, s.id), 0);
    const recorded = list.reduce((sum, s) => sum + recordedPlays(c.id, s.id), 0);
    totalScheduled += scheduled;
    totalRecorded += recorded;
    const reason = d?.reason === 'category' ? tr('Δεν δέχεται αυτή την κατηγορία.', 'It does not accept this category.') : L(d?.reason);
    const decision = !decided ? `<span class="muted">${esc(p === 'draft' ? tr('Δεν έχει σταλεί', 'Not sent') : tr('Μετά τον έλεγχο', 'After review'))}</span>`
      : `<span class="chip chip--${d?.status}">${esc(L(DECISION_NAMES[d?.status]))}</span>${d?.auto && d.status === 'accepted' ? `<span class="ledger__sub">${esc(tr('αυτόματα', 'automatically'))}</span>` : ''}${reason ? `<span class="ledger__sub">${esc(reason)}</span>` : ''}`;
    const airing = d?.status === 'accepted' && p === 'live';
    return `<tr>
      <td><span class="ledger__main">${esc(L(ph.name))}</span><span class="ledger__sub">${esc(L(ph.city))}</span></td>
      <td>${list.map((s) => `<span class="screenline">${tierBadge(s.quality.tier)}<span>${esc(screenSpec(s))}${airing ? ` <a href="#/player/${esc(s.id)}" title="${esc(tr('Άνοιγμα player', 'Open player'))}">${esc(tr('player', 'player'))}</a>` : ''}<br>${scoreMini(s.quality)}</span></span>`).join('')}</td>
      <td>${decision}</td>
      <td class="right">${num(scheduled)}</td>
      <td class="right">${num(recorded)}</td>
    </tr>`;
  }).join('');
  return `<div class="tablewrap"><table class="ledger">
    <thead><tr><th>${esc(tr('Φαρμακείο', 'Pharmacy'))}</th><th>${esc(tr('Οθόνες', 'Screens'))}</th><th>${esc(tr('Απάντηση', 'Answer'))}</th>
      <th class="right">${esc(tr('Προγραμματισμένες προβολές έως σήμερα', 'Scheduled plays to date'))}</th>
      <th class="right">${esc(tr('Καταγράφηκαν σε αυτόν τον browser', 'Recorded in this browser'))}</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td colspan="3">${esc(tr('Σύνολο', 'Total'))}</td><td class="right">${num(totalScheduled)}</td><td class="right">${num(totalRecorded)}</td></tr></tfoot>
  </table></div>
  <p class="field__hint tablehint">${esc(tr('«Προγραμματισμένες» είναι όσες προβλέπει το πρόγραμμα (ημέρες × ώρες λειτουργίας × συχνότητα): είναι πρόγραμμα, όχι μέτρηση. «Καταγράφηκαν» είναι όσες έπαιξε πραγματικά ο player σε αυτόν τον browser.', '"Scheduled" is what the schedule calls for (days × opening hours × frequency): it is the plan, not a measurement. "Recorded" is what the player actually showed in this browser.'))}</p>`;
}

const detailView = {
  title: (params) => nameOf(campaign(params.id)) || tr('Καμπάνια', 'Campaign'),
  render(params) {
    const c = campaign(params.id);
    if (!c || c.companyId !== companyId()) {
      return `<a class="crumb" href="#/campaigns">${icon('chevron-left')}${esc(tr('Καμπάνιες', 'Campaigns'))}</a>
        ${emptyState(tr('Η καμπάνια δεν βρέθηκε', 'Campaign not found'), tr('Ίσως διαγράφηκε ή ανήκει σε άλλη εταιρεία.', 'It may have been deleted or belong to another company.'), `<a class="btn" href="#/campaigns">${esc(tr('Όλες οι καμπάνιες', 'All campaigns'))}</a>`)}`;
    }
    const p = phase(c);
    const spot = creativeOfCampaign(c);
    const q = campaignQuote(c);
    const check = spot ? checkOf(spot) : null;
    const priceNote = c.paid
      ? tr('Η τιμή κλείδωσε τη στιγμή της πληρωμής. Αλλαγές στις παραμέτρους δεν την επηρεάζουν.', 'The price was fixed at payment. Later changes to the parameters do not affect it.')
      : c.status === 'approved' ? tr('Εκτίμηση για τις οθόνες που δεν έχουν αρνηθεί. Πληρώνεις μόνο όσες αποδεχτούν.', 'Estimate for the screens that have not declined. You pay only for those that accept.')
        : tr('Εκτίμηση με τις σημερινές τιμές, για όλες τις οθόνες που ζήτησες.', 'Estimate at today’s prices, for every screen you asked for.');
    return `
      <a class="crumb" href="#/campaigns">${icon('chevron-left')}${esc(tr('Καμπάνιες', 'Campaigns'))}</a>
      <header class="page__head"><div>
        <h1>${esc(nameOf(c))}</h1>
        <p class="lede">${phaseChip(p)} <span>${esc(dateRange(c.start, c.end))}</span>, ${esc(tr(`${c.freq} φορές την ώρα`, `${c.freq} plays an hour`))}${spot ? `, ${esc(tr(`σποτ ${spot.duration}″`, `${spot.duration}″ spot`))}` : ''}</p>
      </div></header>

      <section class="section">${progress(c)}</section>

      <section class="section campgrid">
        <div class="campgrid__spot">
          ${spot ? campaignSpot(c, { caption: c.creative ? esc(tr('Παίζει η έκδοση που υποβλήθηκε. Αλλαγές στο στούντιο δεν την επηρεάζουν.', 'The submitted version airs. Changes in the studio do not affect it.')) : esc(tr('Το σποτ όπως είναι τώρα στο στούντιο.', 'The spot as it is in the studio now.')) })
            : `<div class="note note--warn">${icon('alert')}<div>${esc(tr('Το σποτ αυτής της καμπάνιας διαγράφηκε. Διάλεξε άλλο.', 'The spot of this campaign was deleted. Choose another.'))}</div></div>`}
          ${check && c.status !== 'draft' ? `<div class="campcheck">
            <h3>${esc(tr('Αυτόματος έλεγχος', 'Automatic check'))} ${complianceChip(check)}</h3>
            ${findingsList(check)}
            <h3>${esc(tr('Δηλώσεις εταιρείας', 'Company attestations'))}</h3>${attestationList(c)}</div>` : ''}
        </div>
        <div class="campgrid__side">
          ${nextAction(c)}
          <div class="pricebox">
            <h3>${esc(c.paid ? tr('Τιμή που πληρώθηκε', 'Price paid') : tr('Τιμή', 'Price'))}</h3>
            ${priceBreakdown(q)}
            ${reachFigures(q)}
            <p class="field__hint">${esc(priceNote)} <a href="#/pricing">${esc(tr('Πώς βγαίνει η τιμή', 'How pricing works'))}</a></p>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section__head"><h2>${esc(tr('Φαρμακεία και προβολές', 'Pharmacies and plays'))}</h2></div>
        ${pharmacyTable(c)}
      </section>`;
  },
};

on('campaign-delete', async (el) => {
  const c = campaign(el.dataset.id);
  if (!c) return;
  const ok = await confirmDialog({ title: tr('Διαγραφή προχείρου;', 'Delete this draft?'), text: tr(`Το πρόχειρο «${nameOf(c)}» θα σβηστεί.`, `The draft "${nameOf(c)}" will be deleted.`), confirm: tr('Διαγραφή', 'Delete'), danger: true });
  if (!ok) return;
  deleteCampaign(c.id);
  toast(tr('Το πρόχειρο διαγράφηκε.', 'The draft was deleted.'));
  go('campaigns');
});

on('campaign-pay', async (el) => {
  const c = campaign(el.dataset.id);
  if (!c) return;
  const q = campaignQuote(c, { payable: true });
  const d = decisionSummary(c);
  const answer = await openDialog({
    title: tr('Πληρωμή καμπάνιας', 'Pay for the campaign'),
    body: `
      <div class="note note--plain">${icon('info')}<div><b>${esc(tr('Δοκιμαστική πληρωμή.', 'Demo payment.'))}</b> ${esc(tr('Δεν ζητείται κάρτα και δεν χρεώνεται πραγματικό ποσό.', 'No card is asked for and no real money is charged.'))}</div></div>
      <div class="paybox">${priceBreakdown(q)}</div>
      ${d.pending ? `<p class="field__hint">${esc(tr(`${d.pending === 1 ? 'Ένα φαρμακείο που δεν απάντησε βγαίνει' : d.pending + ' φαρμακεία που δεν απάντησαν βγαίνουν'} από το πλάνο.`, `${d.pending === 1 ? 'One pharmacy that has not answered drops' : d.pending + ' pharmacies that have not answered drop'} out of the plan.`))}</p>` : ''}`,
    actions: [{ label: tr('Άκυρο', 'Cancel'), value: null }, { label: tr(`Πληρωμή ${money(q.total)}`, `Pay ${money(q.total)}`), value: 'pay', kind: 'primary' }],
  });
  if (answer?.value !== 'pay') return;
  try {
    payCampaign(c.id);
    toast(tr('Η πληρωμή καταχωρήθηκε. Η καμπάνια μπήκε στο πρόγραμμα.', 'Payment recorded. The campaign is on the schedule.'));
  } catch {
    toast(tr('Κανένα φαρμακείο δεν έχει αποδεχτεί ακόμη.', 'No pharmacy has accepted yet.'), 'error');
  }
  refresh();
});

const ADVERTISER = ['advertiser'];
route('campaigns', { view: listView, roles: ADVERTISER, nav: 'campaigns' });
route('campaigns/:id', { view: detailView, roles: ADVERTISER, nav: 'campaigns' });
