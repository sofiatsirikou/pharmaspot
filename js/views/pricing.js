// "How pricing works": the formula with today's parameters, a live calculator, the quality
// score, and (for the administrator) a form that edits every parameter.

import { route, refresh, setRegion } from '../router.js';
import { on, onChange, onInput, onSubmit, esc, icon, toast, confirmDialog, tierBadge } from '../ui.js';
import { tr, money, num, pct, count } from '../i18n.js';
import { state, role, screens, today, setPricing, resetPricing, pricingIsDefault } from '../store.js';
import { FREQUENCIES, DURATIONS, weeklyScreenPrice, quote, validatePricing, clonePricing, BASE_FREQUENCY } from '../core/pricing.js';
import { QUALITY, PART_MAX, exposure, DWELL_MINUTES } from '../core/quality.js';
import { addDays } from '../core/dates.js';
import { priceBreakdown, reachFigures, refTag } from './parts.js';

const calc = { A: 4, B: 6, C: 2, freq: 4, duration: 15, weeks: 4 };
let formProblems = [];

const dec = (n, digits = 2) => num(n, Number.isInteger(n) ? 0 : digits);

function averageAudience() {
  const sums = { A: [0, 0], B: [0, 0], C: [0, 0] };
  for (const s of screens()) { sums[s.quality.tier][0] += s.quality.audience; sums[s.quality.tier][1] += 1; }
  return Object.fromEntries(Object.entries(sums).map(([t, [total, n]]) => [t, n ? Math.round(total / n) : 0]));
}

function calcResult() {
  const audience = averageAudience();
  const list = [];
  for (const tier of ['A', 'B', 'C']) for (let i = 0; i < calc[tier]; i++) list.push({ id: `${tier}${i}`, pharmacyId: `${tier}${i}`, tier, audience: audience[tier] });
  const q = quote({ screens: list, freq: calc.freq, duration: calc.duration, start: today(), end: addDays(today(), calc.weeks * 7 - 1) }, state.pricing);
  const p = state.pricing;
  const lines = ['A', 'B', 'C'].filter((t) => calc[t] > 0).map((t) => `<tr>
      <td>${tierBadge(t)}</td>
      <td class="right">${calc[t]}</td>
      <td class="nowrap">${dec(p.base)} × ${dec(p.tier[t])} × ${dec(calc.freq / BASE_FREQUENCY)} × ${dec(p.duration[calc.duration])}</td>
      <td class="right nowrap">${money(weeklyScreenPrice(t, calc.freq, calc.duration, p))}</td>
      <td class="right nowrap">${money(weeklyScreenPrice(t, calc.freq, calc.duration, p) * calc[t] * calc.weeks)}</td>
    </tr>`).join('');
  const load = calc.freq * calc.duration;
  return `
    ${q.screenCount ? `<div class="tablewrap"><table class="ledger ledger--tight">
      <thead><tr><th>${esc(tr('Βαθμίδα', 'Tier'))}</th><th class="right">${esc(tr('Οθόνες', 'Screens'))}</th><th>${esc(tr('Βάση × βαθμίδα × συχνότητα × διάρκεια', 'Base × tier × frequency × length'))}</th><th class="right">${esc(tr('Οθόνη την εβδομάδα', 'Per screen a week'))}</th><th class="right">${esc(tr(`Σύνολο ${calc.weeks} εβδ.`, `Total, ${calc.weeks} wk`))}</th></tr></thead>
      <tbody>${lines}</tbody></table></div>` : `<p class="muted">${esc(tr('Βάλε τουλάχιστον μία οθόνη.', 'Enter at least one screen.'))}</p>`}
    <div class="calc__sums">${priceBreakdown(q, { showFees: true })}</div>
    ${reachFigures(q)}
    <p class="field__hint">${esc(tr(`Οι προβολές υπολογίζονται με το μέσο κοινό κάθε βαθμίδας στο δίκτυο. Το σποτ πιάνει ${num(load)} από τα ${num(p.capacity)} δευτερόλεπτα διαφήμισης που χωρά μια οθόνη την ώρα.`, `Views use the average audience of each tier in the network. The spot takes ${num(load)} of the ${num(p.capacity)} ad-seconds a screen carries per hour.`))}</p>`;
}

function calculator() {
  const number = (key, label) => `<div class="field"><label class="field__label" for="calc-${key}">${label}</label>
    <input class="input input--num" type="number" id="calc-${key}" min="0" max="${key === 'weeks' ? 26 : 200}" step="1" value="${calc[key]}" data-input="calc" data-key="${key}"></div>`;
  const seg = (key, options, unit) => options.map((v) => `<label class="seg__item"><input type="radio" name="calc-${key}" id="calc-${key}-${v}" value="${v}" ${calc[key] === v ? 'checked' : ''} data-change="calc" data-key="${key}"><span>${v}${unit}</span></label>`).join('');
  return `<div class="calc">
    <div class="calc__inputs">
      <div class="formgrid formgrid--3">
        ${number('A', `${tierBadge('A')} ${esc(tr('Οθόνες A', 'A screens'))}`)}
        ${number('B', `${tierBadge('B')} ${esc(tr('Οθόνες B', 'B screens'))}`)}
        ${number('C', `${tierBadge('C')} ${esc(tr('Οθόνες C', 'C screens'))}`)}
      </div>
      <div class="field"><span class="field__label" id="calc-freq-label">${esc(tr('Προβολές την ώρα', 'Plays an hour'))}</span><div class="seg" role="radiogroup" aria-labelledby="calc-freq-label">${seg('freq', FREQUENCIES, '')}</div></div>
      <div class="field"><span class="field__label" id="calc-dur-label">${esc(tr('Διάρκεια σποτ', 'Spot length'))}</span><div class="seg" role="radiogroup" aria-labelledby="calc-dur-label">${seg('duration', DURATIONS, '″')}</div></div>
      <div class="formgrid formgrid--3">${number('weeks', esc(tr('Εβδομάδες', 'Weeks')))}</div>
    </div>
    <div class="calc__result" data-region="calc-result" aria-live="polite">${calcResult()}</div>
  </div>`;
}

function formulaSection() {
  const p = state.pricing;
  const example = weeklyScreenPrice('A', 6, 15, p);
  return `
    <div class="formula" role="math" aria-label="${esc(tr('Τύπος τιμής', 'Price formula'))}">
      <span class="formula__lhs">${esc(tr('Τιμή μιας οθόνης την εβδομάδα', 'Price of one screen a week'))}</span>
      <span class="formula__eq">=</span>
      <span class="formula__term"><b>${money(p.base)}</b><small>${esc(tr('βάση', 'base'))}</small></span>
      <span class="formula__op">×</span>
      <span class="formula__term"><b>${dec(p.tier.C)}–${dec(p.tier.A)}</b><small>${esc(tr('βαθμίδα οθόνης', 'screen tier'))}</small></span>
      <span class="formula__op">×</span>
      <span class="formula__term"><b>${esc(tr('προβολές/ώρα', 'plays/hour'))} ÷ ${BASE_FREQUENCY}</b><small>${esc(tr('συχνότητα', 'frequency'))}</small></span>
      <span class="formula__op">×</span>
      <span class="formula__term"><b>${dec(p.duration[10])}–${dec(p.duration[30])}</b><small>${esc(tr('διάρκεια σποτ', 'spot length'))}</small></span>
    </div>
    <p class="section__note">${esc(tr(`Παράδειγμα: οθόνη βαθμίδας A, 6 προβολές την ώρα, σποτ 15″ → ${dec(p.base)} × ${dec(p.tier.A)} × ${dec(6 / BASE_FREQUENCY)} × ${dec(p.duration[15])} = ${money(example)} την εβδομάδα.`, `Example: a tier A screen, 6 plays an hour, a 15″ spot → ${dec(p.base)} × ${dec(p.tier.A)} × ${dec(6 / BASE_FREQUENCY)} × ${dec(p.duration[15])} = ${money(example)} a week.`))}
      ${esc(tr('Το σύνολο είναι το άθροισμα των οθονών επί τις εβδομάδες, μείον την έκπτωση όγκου, συν ΦΠΑ. Κάθε εβδομάδα που ξεκινά χρεώνεται ολόκληρη.', 'The total is the sum over the screens times the weeks, minus the volume discount, plus VAT. Every started week is billed in full.'))}</p>
    <div class="paramgrid">
      <div><h3>${esc(tr('Βαθμίδα οθόνης', 'Screen tier'))}</h3>
        <table class="ledger ledger--tight"><tbody>${['A', 'B', 'C'].map((t) => `<tr><td>${tierBadge(t)}</td><td class="right">× ${dec(p.tier[t])}</td></tr>`).join('')}</tbody></table></div>
      <div><h3>${esc(tr('Διάρκεια σποτ', 'Spot length'))}</h3>
        <table class="ledger ledger--tight"><tbody>${DURATIONS.map((d) => `<tr><td>${d}″</td><td class="right">× ${dec(p.duration[d])}</td></tr>`).join('')}</tbody></table></div>
      <div><h3>${esc(tr('Προβολές την ώρα', 'Plays an hour'))}</h3>
        <table class="ledger ledger--tight"><tbody>${FREQUENCIES.map((f) => `<tr><td>${f}</td><td class="right">× ${dec(f / BASE_FREQUENCY)}</td></tr>`).join('')}</tbody></table></div>
      <div><h3>${esc(tr('Έκπτωση όγκου', 'Volume discount'))}</h3>
        <table class="ledger ledger--tight"><tbody>${p.volume.map((v) => `<tr><td>${esc(tr(`από ${v.min} οθόνες`, `from ${v.min} screens`))}</td><td class="right">−${pct(v.pct)}</td></tr>`).join('')}
          <tr><td>${esc(tr('ΦΠΑ', 'VAT'))}</td><td class="right">+${pct(p.vatPct)}</td></tr></tbody></table></div>
    </div>`;
}

function qualitySection() {
  const rows = [
    ['footfall', tr('Επισκεψιμότητα', 'Footfall'), tr(`Επισκέπτες την ημέρα. Πλήρεις βαθμοί από ${QUALITY.footfallFull} και πάνω.`, `Visitors a day. Full points from ${QUALITY.footfallFull} up.`)],
    ['position', tr('Θέση οθόνης', 'Screen position'), tr(`Ταμείο ${QUALITY.position.counter}, χώρος αναμονής ${QUALITY.position.waiting}, βιτρίνα ${QUALITY.position.window}.`, `Counter ${QUALITY.position.counter}, waiting area ${QUALITY.position.waiting}, window ${QUALITY.position.window}.`)],
    ['size', tr('Μέγεθος', 'Size'), tr('Από 3 βαθμούς (κάτω από 24″) έως 10 (55″ και πάνω).', 'From 3 points (under 24″) to 10 (55″ and above).')],
    ['area', tr('Τύπος περιοχής', 'Area type'), tr(`Κοντά σε νοσοκομείο ${QUALITY.area.hospital}, κέντρο ${QUALITY.area.centre}, εμπορικός δρόμος ${QUALITY.area.commercial}, τουριστική ${QUALITY.area.tourist}, γειτονιά ${QUALITY.area.residential}.`, `Near a hospital ${QUALITY.area.hospital}, city centre ${QUALITY.area.centre}, shopping street ${QUALITY.area.commercial}, tourist ${QUALITY.area.tourist}, residential ${QUALITY.area.residential}.`)],
    ['hours', tr('Ωράριο', 'Opening hours'), tr(`Ώρες λειτουργίας την εβδομάδα. Πλήρεις βαθμοί από ${QUALITY.hoursFull} και πάνω.`, `Opening hours a week. Full points from ${QUALITY.hoursFull} up.`)],
  ];
  return `
    <div class="tablewrap"><table class="ledger">
      <thead><tr><th>${esc(tr('Στοιχείο', 'Part'))}</th><th class="right">${esc(tr('Έως', 'Up to'))}</th><th>${esc(tr('Πώς μετράει', 'How it counts'))}</th></tr></thead>
      <tbody>${rows.map(([key, name, how]) => `<tr><td><i class="score__key score__key--${key}"></i><b>${esc(name)}</b></td><td class="right">${PART_MAX[key]}</td><td>${esc(how)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td>${esc(tr('Σύνολο', 'Total'))}</td><td class="right">100</td><td>${tierBadge('A')} ${esc(tr(`από ${QUALITY.tierA}`, `from ${QUALITY.tierA}`))} &nbsp; ${tierBadge('B')} ${esc(tr(`από ${QUALITY.tierB}`, `from ${QUALITY.tierB}`))} &nbsp; ${tierBadge('C')} ${esc(tr('κάτω από αυτό', 'below that'))}</td></tr></tfoot>
    </table></div>
    <p class="section__note" style="margin-top:1rem">${esc(tr(`Οι εκτιμώμενες προβολές είναι εκτίμηση, όχι μέτρηση. Κοινό οθόνης = επισκέπτες × ημέρες λειτουργίας × μερίδιο που τη βλέπει καθαρά (ταμείο 90%, αναμονή 75%, βιτρίνα 60%). Από αυτό το κοινό, με μέση παραμονή ${DWELL_MINUTES} λεπτών, βλέπει το σποτ τουλάχιστον μία φορά το ${FREQUENCIES.map((f) => `${Math.round(exposure(f) * 100)}% στις ${f}`).join(', ')} προβολές την ώρα.`, `Estimated views are an estimate, not a measurement. Screen audience = visitors × days open × the share that gets a clear look (counter 90%, waiting area 75%, window 60%). Of that audience, with an average visit of ${DWELL_MINUTES} minutes, the share that sees the spot at least once is ${FREQUENCIES.map((f) => `${Math.round(exposure(f) * 100)}% at ${f}`).join(', ')} plays an hour.`))}</p>`;
}

function adminForm() {
  const p = state.pricing;
  const input = (name, label, value, { step = '0.01', min = '0', suffix = '' } = {}) => `<div class="field">
    <label class="field__label" for="pp-${name}">${label}${suffix ? `<small>${esc(suffix)}</small>` : ''}</label>
    <input class="input input--num" type="number" id="pp-${name}" name="${name}" value="${value}" step="${step}" min="${min}" inputmode="decimal" required></div>`;
  return `<form class="paramform" data-submit="pricing-save" novalidate>
    <div data-region="pricing-errors"></div>
    <fieldset><legend>${esc(tr('Βάση', 'Base'))}</legend>
      <div class="formgrid formgrid--3">${input('base', esc(tr('Τιμή βάσης', 'Base price')), p.base, { suffix: tr('€ οθόνη/εβδ.', '€ screen/week') })}
      ${input('capacity', esc(tr('Χωρητικότητα οθόνης', 'Screen capacity')), p.capacity, { step: '1', min: '60', suffix: tr('δευτ./ώρα', 's/hour') })}</div></fieldset>
    <fieldset><legend>${esc(tr('Πολλαπλασιαστές βαθμίδας', 'Tier multipliers'))}</legend>
      <div class="formgrid formgrid--3">${['A', 'B', 'C'].map((t) => input('tier.' + t, `${tierBadge(t)} ${esc(tr('Βαθμίδα', 'Tier'))} ${t}`, p.tier[t])).join('')}</div></fieldset>
    <fieldset><legend>${esc(tr('Πολλαπλασιαστές διάρκειας', 'Length multipliers'))}</legend>
      <div class="formgrid formgrid--4">${DURATIONS.map((d) => input('duration.' + d, `${d}″`, p.duration[d])).join('')}</div></fieldset>
    <fieldset><legend>${esc(tr('Έκπτωση όγκου', 'Volume discount'))}</legend>
      ${p.volume.map((v, i) => `<div class="formgrid formgrid--2">${input(`volume.${i}.min`, esc(tr('Από οθόνες', 'From screens')), v.min, { step: '1', min: '1' })}${input(`volume.${i}.pct`, esc(tr('Έκπτωση', 'Discount')), v.pct, { step: '0.5', suffix: '%' })}</div>`).join('')}</fieldset>
    <fieldset><legend>${esc(tr('Φόρος και αμοιβή φαρμακείου', 'Tax and pharmacy fee'))}</legend>
      <div class="formgrid formgrid--3">${input('vatPct', esc(tr('ΦΠΑ', 'VAT')), p.vatPct, { step: '0.5', suffix: '%' })}${input('pharmacySharePct', esc(tr('Αμοιβή φαρμακείου', 'Pharmacy fee')), p.pharmacySharePct, { step: '0.5', suffix: tr('% της καθαρής αξίας', '% of the net price') })}${input('screenRent', esc(tr('Ενοίκιο οθόνης', 'Screen rent')), p.screenRent ?? 15, { step: '1', min: '0', suffix: tr('€ τον μήνα', '€ a month') })}</div></fieldset>
    <div class="row">
      <button type="submit" class="btn btn--primary">${icon('check')}${esc(tr('Αποθήκευση παραμέτρων', 'Save parameters'))}</button>
      <button type="button" class="btn" data-action="pricing-reset" ${pricingIsDefault() ? 'disabled' : ''}>${icon('refresh')}${esc(tr('Επαναφορά αρχικών τιμών', 'Back to the defaults'))}</button>
    </div>
    <p class="field__hint">${esc(tr('Οι νέες τιμές ισχύουν αμέσως παντού: στον υπολογιστή, στον οδηγό καμπάνιας και σε κάθε καμπάνια που δεν έχει πληρωθεί. Οι πληρωμένες κρατούν την τιμή τους.', 'New prices apply at once everywhere: in the calculator, in the campaign wizard and in every campaign that has not been paid for. Paid campaigns keep their price.'))}</p>
  </form>`;
}

const pricingView = {
  title: () => tr('Τιμολόγηση', 'Pricing'),
  render() {
    const admin = role() === 'admin';
    const p = state.pricing;
    return `
      <header class="page__head"><div>
        <h1>${esc(admin ? tr('Παράμετροι τιμών', 'Pricing parameters') : tr('Πώς βγαίνει η τιμή', 'How pricing works'))}</h1>
        <p class="lede">${esc(tr('Η τιμή εξαρτάται από τρία πράγματα: πόσες οθόνες κλείνεις, πόσο καλή είναι η καθεμία και πόσο συχνά παίζει το σποτ. Ο τύπος είναι ένας και φαίνεται ολόκληρος.', 'The price depends on three things: how many screens you book, how good each one is and how often the spot plays. There is one formula and it is shown in full.'))}</p>
      </div></header>
      ${!pricingIsDefault() ? `<div class="note note--plain">${icon('info')}<div>${esc(tr('Ο διαχειριστής έχει αλλάξει τις αρχικές παραμέτρους. Οι τιμές παρακάτω είναι οι τρέχουσες.', 'The administrator has changed the default parameters. The figures below are the current ones.'))}</div></div>` : ''}

      ${admin ? `<section class="section"><div class="section__head"><h2>${esc(tr('Αλλαγή παραμέτρων', 'Edit the parameters'))}</h2></div>${adminForm()}</section>` : ''}

      <section class="section">
        <div class="section__head"><h2>${esc(tr('Ο τύπος', 'The formula'))}</h2></div>
        ${formulaSection()}
      </section>

      <section class="section">
        <div class="section__head"><h2>${esc(tr('Υπολογιστής', 'Calculator'))}</h2><p>${esc(tr('Άλλαξε τα νούμερα και δες την τιμή.', 'Change the numbers and watch the price.'))}</p></div>
        ${calculator()}
      </section>

      <section class="section">
        <div class="section__head"><h2>${esc(tr('Αμοιβή φαρμακείου', 'Pharmacy fee'))}</h2></div>
        <div class="note note--ok">${icon('shield')}<div><b>${esc(tr(`Το φαρμακείο παίρνει το ${pct(p.pharmacySharePct)} της καθαρής αξίας των δικών του οθονών.`, `The pharmacy receives ${pct(p.pharmacySharePct)} of the net price of its own screens.`))}</b>
          ${esc(tr('Είναι σταθερή αμοιβή για τον χώρο προβολής. Ορίζεται από τον χρόνο που κλείστηκε και δεν εξαρτάται ποτέ από τις πωλήσεις κάποιου προϊόντος.', 'It is a fixed fee for the display space. It is set by the airtime booked and never depends on the sales of any product.'))} ${refTag('pharmacy')}</div></div>
      </section>

      <section class="section">
        <div class="section__head"><h2>${esc(tr('Βαθμός ποιότητας οθόνης', 'Screen quality score'))}</h2><p>${esc(count(screens().length, 'οθόνη στο δίκτυο', 'οθόνες στο δίκτυο', 'screen in the network', 'screens in the network'))}</p></div>
        ${qualitySection()}
      </section>

      ${admin ? '' : `<p class="demohint" style="margin-top:2rem">${icon('login')}<span>${esc(tr('Τις παραμέτρους τις αλλάζει ο διαχειριστής. Στο demo:', 'The administrator edits the parameters. In the demo:'))}
        <button type="button" class="linkbtn" data-action="switch-account" data-role="admin" data-id="admin" data-go="pricing">${esc(tr('συνδέσου ως διαχειριστής για να τις αλλάξεις', 'sign in as the administrator to edit them'))}</button></span></p>`}`;
  },
};

function readCalc(el) {
  const key = el.dataset.key;
  let value = Math.round(Number(el.value));
  if (!Number.isFinite(value) || value < 0) value = 0;
  if (key === 'weeks') value = Math.min(26, Math.max(1, value));
  if (['A', 'B', 'C'].includes(key)) value = Math.min(200, value);
  calc[key] = value;
  setRegion('calc-result', calcResult());
}

onInput('calc', (el) => { if (el.type === 'number' && el.value !== '') readCalc(el); });
onChange('calc', readCalc);

onSubmit('pricing-save', (form) => {
  const data = Object.fromEntries(new FormData(form).entries());
  const next = clonePricing(state.pricing);
  const number = (key) => Number(String(data[key]).replace(',', '.'));
  next.base = number('base');
  next.capacity = number('capacity');
  next.screenRent = number('screenRent');
  for (const t of ['A', 'B', 'C']) next.tier[t] = number('tier.' + t);
  for (const d of DURATIONS) next.duration[d] = number('duration.' + d);
  next.volume = next.volume.map((v, i) => ({ min: number(`volume.${i}.min`), pct: number(`volume.${i}.pct`) }));
  next.vatPct = number('vatPct');
  next.pharmacySharePct = number('pharmacySharePct');
  formProblems = validatePricing(next);
  // Mark the fields in place, so what was typed is not lost.
  for (const input of form.querySelectorAll('input[name]')) {
    const bad = formProblems.includes(input.name);
    input.closest('.field').classList.toggle('field--error', bad);
    input.setAttribute('aria-invalid', String(bad));
  }
  setRegion('pricing-errors', formProblems.length
    ? `<div class="note note--error" role="alert">${icon('alert')}<div>${esc(tr('Κάποιες τιμές δεν είναι έγκυρες: θετικοί αριθμοί, ποσοστά από 0 έως 100, κλιμάκια έκπτωσης σε αύξουσα σειρά, χωρητικότητα από 60 έως 3.600. Διόρθωσε τα σημειωμένα πεδία.', 'Some values are not valid: positive numbers, percentages from 0 to 100, discount steps in ascending order, capacity from 60 to 3,600. Correct the marked fields.'))}</div></div>`
    : '');
  if (formProblems.length) {
    toast(tr('Οι παράμετροι δεν αποθηκεύτηκαν.', 'The parameters were not saved.'), 'error');
    form.querySelector('.field--error input')?.focus();
    return;
  }
  setPricing(next);
  toast(tr('Οι παράμετροι αποθηκεύτηκαν. Οι τιμές άλλαξαν παντού.', 'Parameters saved. Prices have changed everywhere.'));
  refresh();
});

on('pricing-reset', async () => {
  const ok = await confirmDialog({ title: tr('Επαναφορά αρχικών τιμών;', 'Go back to the defaults?'), text: tr('Όλες οι παράμετροι γυρίζουν στις αρχικές τους τιμές.', 'Every parameter goes back to its default value.'), confirm: tr('Επαναφορά', 'Reset') });
  if (!ok) return;
  formProblems = [];
  resetPricing();
  toast(tr('Οι παράμετροι επανήλθαν στις αρχικές.', 'The parameters are back to the defaults.'));
  refresh();
});

route('pricing', { view: pricingView, nav: 'pricing' });
