// The network: a map of every pharmacy and a table of every screen with its score.

import { route, refresh } from '../router.js';
import { onChange, esc, icon, tierBadge, scoreBreakdown, scoreMini, screenSpec, AREA_NAMES, POSITION_NAMES } from '../ui.js';
import { tr, L, num, count } from '../i18n.js';
import { state, screens, loadToday, role } from '../store.js';
import { REGIONS } from '../seed.js';

const filters = { region: 'all', tier: 'all', position: 'all' };
const TIER_COLOUR = { A: '#087A41', B: '#12242B', C: '#5C6D73' };

const shown = () => screens().filter((s) =>
  (filters.region === 'all' || s.pharmacy.region === filters.region)
  && (filters.tier === 'all' || s.quality.tier === filters.tier)
  && (filters.position === 'all' || s.position === filters.position));

function popupHtml(p, list) {
  return `<div class="mappop">
    <b>${esc(L(p.name))}</b>
    <span>${esc(L(p.city))}, ${esc(L(AREA_NAMES[p.area]).toLowerCase())}</span>
    <span>${esc(tr(`${num(p.visitors)} επισκέπτες την ημέρα, ${num(p.hoursPerWeek)} ώρες την εβδομάδα`, `${num(p.visitors)} visitors a day, ${num(p.hoursPerWeek)} hours a week`))}</span>
    <ul>${list.map((s) => `<li><i style="background:${TIER_COLOUR[s.quality.tier]}">${s.quality.tier}</i><span>${esc(screenSpec(s))}<br>${scoreMini(s.quality)}</span></li>`).join('')}</ul>
  </div>`;
}

function drawMap(el) {
  const Leaflet = window.L;
  if (!Leaflet) {
    el.innerHTML = `<div class="note note--plain">${icon('info')}<div>${esc(tr('Ο χάρτης δεν φορτώθηκε. Ο πίνακας από κάτω έχει όλες τις οθόνες.', 'The map did not load. The table below lists every screen.'))}</div></div>`;
    return () => {};
  }
  const map = Leaflet.map(el, { scrollWheelZoom: false, zoomControl: true, attributionControl: true }).setView([38.4, 23.9], 6);
  // OpenStreetMap asks for a Referer header; without this policy its tile servers answer 403.
  const tiles = Leaflet.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    referrerPolicy: 'strict-origin-when-cross-origin',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
  });

  const visible = shown();
  const byPharmacy = new Map();
  for (const s of visible) {
    if (!byPharmacy.has(s.pharmacyId)) byPharmacy.set(s.pharmacyId, []);
    byPharmacy.get(s.pharmacyId).push(s);
  }
  const points = [];
  for (const [, list] of byPharmacy) {
    const p = list[0].pharmacy;
    const best = list.map((s) => s.quality.tier).sort()[0];
    const marker = Leaflet.marker([p.lat, p.lng], {
      title: L(p.name),
      alt: L(p.name),
      keyboard: true,
      icon: Leaflet.divIcon({ className: '', html: `<span class="mapdot" style="--dot:${TIER_COLOUR[best]}">${list.length}</span>`, iconSize: [30, 30], iconAnchor: [15, 15], popupAnchor: [0, -14] }),
    }).addTo(map);
    marker.bindPopup(popupHtml(p, list), { maxWidth: 280 });
    points.push([p.lat, p.lng]);
  }
  if (points.length === 1) map.setView(points[0], 12, { animate: false });
  else if (points.length) map.fitBounds(points, { padding: [22, 22], maxZoom: 12, animate: false });
  tiles.addTo(map); // added once the view is final, so no tiles are requested for a zoom that is about to change
  const fix = setTimeout(() => map.invalidateSize(), 60);
  return () => { clearTimeout(fix); map.remove(); };
}

const networkView = {
  title: () => tr('Δίκτυο', 'Network'),
  render() {
    const list = shown();
    const capacity = state.pricing.capacity;
    const pharmacies = new Set(list.map((s) => s.pharmacyId)).size;
    const option = (value, label, current) => `<option value="${value}" ${current === value ? 'selected' : ''}>${esc(label)}</option>`;
    const rows = list.map((s) => {
      const load = loadToday(s.id);
      const share = Math.min(100, Math.round((load / capacity) * 100));
      return `<tr>
        <td><span class="ledger__main">${esc(L(s.pharmacy.name))}</span><span class="ledger__sub">${esc(L(s.pharmacy.city))}, ${esc(L(AREA_NAMES[s.pharmacy.area]).toLowerCase())}</span></td>
        <td>${esc(screenSpec(s))}</td>
        <td>${tierBadge(s.quality.tier)}</td>
        <td>${scoreBreakdown(s.quality, { compact: true })}</td>
        <td class="right">${num(s.quality.audience)}</td>
        <td class="right">${share}%</td>
        <td class="right"><a class="btn btn--small" href="#/player/${esc(s.id)}" aria-label="${esc(tr('Player', 'Player'))}: ${esc(L(s.pharmacy.name))}, ${esc(screenSpec(s))}">${icon('play')}${esc(tr('Player', 'Player'))}</a></td>
      </tr>`;
    }).join('');
    return `
      <header class="page__head"><div>
        <h1>${esc(tr('Δίκτυο', 'Network'))}</h1>
        <p class="lede">${esc(tr('Όλα τα σημεία προβολής. Η βαθμίδα κάθε οθόνης βγαίνει από πέντε μετρήσιμα στοιχεία και καθορίζει την τιμή της.', 'Every display point. The tier of each screen comes from five measurable things and sets its price.'))} <a href="#/pricing">${esc(tr('Πώς βαθμολογείται μια οθόνη', 'How a screen is scored'))}</a></p>
      </div></header>
      <div class="filters">
        <div class="field"><label class="field__label" for="net-region">${esc(tr('Περιοχή', 'Region'))}</label>
          <select class="select" id="net-region" data-change="net-filter" data-key="region">${option('all', tr('Όλες οι περιοχές', 'All regions'), filters.region)}${Object.entries(REGIONS).map(([id, name]) => option(id, L(name), filters.region)).join('')}</select></div>
        <div class="field"><label class="field__label" for="net-tier">${esc(tr('Βαθμίδα', 'Tier'))}</label>
          <select class="select" id="net-tier" data-change="net-filter" data-key="tier">${option('all', tr('Όλες οι βαθμίδες', 'All tiers'), filters.tier)}${['A', 'B', 'C'].map((t) => option(t, tr('Βαθμίδα', 'Tier') + ' ' + t, filters.tier)).join('')}</select></div>
        <div class="field"><label class="field__label" for="net-position">${esc(tr('Θέση οθόνης', 'Screen position'))}</label>
          <select class="select" id="net-position" data-change="net-filter" data-key="position">${option('all', tr('Όλες οι θέσεις', 'All positions'), filters.position)}${Object.entries(POSITION_NAMES).map(([id, name]) => option(id, L(name), filters.position)).join('')}</select></div>
        <p class="filters__count"><b>${esc(count(list.length, 'οθόνη', 'οθόνες', 'screen', 'screens'))}</b> ${esc(tr(`σε ${count(pharmacies, 'φαρμακείο', 'φαρμακεία', 'pharmacy', 'pharmacies')}`, `in ${count(pharmacies, 'φαρμακείο', 'φαρμακεία', 'pharmacy', 'pharmacies')}`))}</p>
      </div>
      <div class="map" id="network-map" role="application" aria-label="${esc(tr('Χάρτης φαρμακείων', 'Map of pharmacies'))}"></div>
      <p class="maplegend">${['A', 'B', 'C'].map((t) => `<span><i style="background:${TIER_COLOUR[t]}"></i>${esc(tr('Καλύτερη οθόνη', 'Best screen'))}: ${esc(tr('βαθμίδα', 'tier'))} ${t}</span>`).join('')}<span>${esc(tr('Ο αριθμός είναι οι οθόνες του φαρμακείου.', 'The number is the screens of the pharmacy.'))}</span></p>
      <section class="section">
        <div class="section__head"><h2>${esc(tr('Οθόνες', 'Screens'))}</h2>${role() === 'advertiser' ? `<a href="#/campaigns">${esc(tr('Κλείσε οθόνες με καμπάνια', 'Book screens with a campaign'))}</a>` : ''}</div>
        ${list.length ? `<div class="tablewrap"><table class="ledger">
          <thead><tr><th>${esc(tr('Φαρμακείο', 'Pharmacy'))}</th><th>${esc(tr('Οθόνη', 'Screen'))}</th><th>${esc(tr('Βαθμίδα', 'Tier'))}</th><th>${esc(tr('Βαθμός ποιότητας', 'Quality score'))}</th>
            <th class="right">${esc(tr('Κοινό την εβδομάδα', 'Audience a week'))}</th><th class="right">${esc(tr('Πληρότητα σήμερα', 'Occupancy today'))}</th><th></th></tr></thead>
          <tbody>${rows}</tbody></table></div>` : `<p class="muted">${esc(tr('Καμία οθόνη με αυτά τα φίλτρα.', 'No screens match these filters.'))}</p>`}
      </section>`;
  },
  mount(root) {
    const el = root.querySelector('#network-map');
    return el ? drawMap(el) : null;
  },
};

onChange('net-filter', (el) => {
  filters[el.dataset.key] = el.value;
  refresh();
});

route('network', { view: networkView, roles: ['advertiser', 'admin'], nav: 'network' });
