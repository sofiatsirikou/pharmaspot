// #/player/<screenId>: what this pharmacy screen plays now, full window, in the screen's
// orientation. Every spot that plays to the end is counted for its campaign.

import { route } from '../router.js';
import { on, esc, icon, screenSpec } from '../ui.js';
import { tr, L, num } from '../i18n.js';
import { screen, company, liveCampaignsOn, recordedPlays, flushPlays } from '../store.js';
import { ScreenPlayer } from '../player.js';
import { nameOf } from './parts.js';

const SPEEDS = [1, 5, 20];
let speed = 1;
let player = null;
let currentScreenId = null;

const countText = (screenId) => {
  const total = liveCampaignsOn(screenId).reduce((sum, c) => sum + recordedPlays(c.id, screenId), 0);
  return tr(`Καταγράφηκαν εδώ: ${num(total)} προβολές σποτ`, `Recorded here: ${num(total)} spot plays`);
};

function nowText(info) {
  if (info.type === 'spot' && info.campaign) {
    return `<b>${esc(nameOf(info.campaign))}</b><span>${esc(company(info.campaign.companyId)?.name || '')}, ${esc(tr(`${info.campaign.freq} φορές την ώρα`, `${info.campaign.freq} plays an hour`))}</span>`;
  }
  if (info.type === 'tip') return `<b>${esc(tr('Συμβουλή υγείας', 'Health tip'))}</b><span>${esc(tr('Ουδέτερο περιεχόμενο ανάμεσα στα σποτ', 'Neutral content between spots'))}</span>`;
  return `<b>${esc(tr('Καμία προβολή', 'Nothing playing'))}</b>`;
}

const playerView = {
  title: (params) => {
    const s = screen(params.id);
    return s ? `${tr('Οθόνη', 'Screen')}: ${L(s.pharmacy.name)}` : tr('Οθόνη', 'Screen');
  },
  render(params) {
    const s = screen(params.id);
    if (!s) {
      return `<div class="playerpage playerpage--missing"><div class="playerpage__msg">
        <h1>${esc(tr('Η οθόνη δεν βρέθηκε', 'Screen not found'))}</h1>
        <p>${esc(tr('Ο σύνδεσμος δεν αντιστοιχεί σε οθόνη του δικτύου.', 'This link does not match a screen of the network.'))}</p>
        <a class="btn" href="#/home">${esc(tr('Πίσω στην εφαρμογή', 'Back to the app'))}</a></div></div>`;
    }
    const live = liveCampaignsOn(s.id);
    return `<div class="playerpage playerpage--${s.orientation}">
      <div class="playerpage__stage"><div class="playerpage__screen" id="player-screen" aria-live="off"></div></div>
      <div class="playerpage__progress" role="progressbar" aria-label="${esc(tr('Πρόοδος τρέχοντος σποτ', 'Progress of the current item'))}" aria-valuemin="0" aria-valuemax="100"><i id="player-progress"></i></div>
      <div class="playerpage__bar">
        <a class="iconbtn" href="#/home" aria-label="${esc(tr('Πίσω στην εφαρμογή', 'Back to the app'))}" title="${esc(tr('Πίσω στην εφαρμογή', 'Back to the app'))}">${icon('back')}</a>
        <div class="playerpage__where"><b>${esc(L(s.pharmacy.name))}</b><span>${esc(screenSpec(s))}${live.length ? '' : ', ' + esc(tr('καμία καμπάνια στον αέρα σήμερα', 'no campaign on air today'))}</span></div>
        <div class="playerpage__now" data-region="player-now" aria-live="polite"></div>
        <div class="playerpage__count" data-region="player-count">${esc(countText(s.id))}</div>
        <div class="playerpage__controls">
          <button type="button" class="btn" data-action="player-toggle" id="player-toggle">${icon('pause')}<span>${esc(tr('Παύση', 'Pause'))}</span></button>
          <div class="seg" role="group" aria-label="${esc(tr('Ταχύτητα', 'Speed'))}">
            ${SPEEDS.map((n) => `<button type="button" class="seg__item" data-action="player-speed" data-speed="${n}" aria-pressed="${speed === n}">${n}×</button>`).join('')}
          </div>
        </div>
      </div>
    </div>`;
  },
  mount(root, params) {
    const s = screen(params.id);
    const target = root.querySelector('#player-screen');
    if (!s || !target) return null;
    currentScreenId = s.id;
    const now = root.querySelector('[data-region="player-now"]');
    const counter = root.querySelector('[data-region="player-count"]');
    const bar = root.querySelector('#player-progress');
    const progress = root.querySelector('.playerpage__progress');
    player = new ScreenPlayer(target, {
      screenId: s.id, speed, count: true,
      onChange: (info) => {
        now.innerHTML = nowText(info);
        counter.textContent = countText(s.id);
      },
    }).start();
    let frame = 0;
    const tick = () => {
      const value = player.progress();
      bar.style.transform = `scaleX(${value})`;
      progress.setAttribute('aria-valuenow', String(Math.round(value * 100)));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const onKey = (event) => {
      if (event.code === 'Space' && !event.target.closest('button, a, input')) {
        event.preventDefault();
        root.querySelector('#player-toggle')?.click();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKey);
      player?.destroy();
      player = null;
      currentScreenId = null;
      flushPlays();
    };
  },
};

on('player-toggle', (el) => {
  if (!player) return;
  if (player.paused) player.resume(); else player.pause();
  el.innerHTML = `${icon(player.paused ? 'play' : 'pause')}<span>${esc(player.paused ? tr('Συνέχεια', 'Resume') : tr('Παύση', 'Pause'))}</span>`;
});

on('player-speed', (el) => {
  speed = Number(el.dataset.speed);
  for (const b of el.parentElement.querySelectorAll('.seg__item')) b.setAttribute('aria-pressed', String(b === el));
  if (player) player.setSpeed(speed);
});

// A screen in a pharmacy is not signed in to anything: the player is open to everyone.
route('player/:id', { view: playerView, chrome: false, public: true });

export const playingScreenId = () => currentScreenId;
