// Plays the loop of one screen: the live spots, interleaved by frequency with a few
// neutral health tips. Used full-window on #/player/<screenId> and as small live previews.

import { campaign, liveCampaignsOn, recordPlay } from './store.js';
import { buildLoop } from './core/schedule.js';
import { renderSpot, renderTip } from './spot.js';
import { HEALTH_TIPS } from './seed.js';
import { attachVideos } from './media.js';
import { tr } from './i18n.js';
import { esc } from './ui.js';

export class ScreenPlayer {
  /**
   * @param target element that receives the spot markup (a .tv__glass or the player stage)
   * @param options {screenId, speed?, count?, only?: campaignId, tips?: boolean, onChange?: (info)=>void}
   */
  constructor(target, options) {
    this.target = target;
    this.screenId = options.screenId;
    this.speed = options.speed || 1;
    this.count = Boolean(options.count);
    this.only = options.only || null;
    this.tips = options.tips !== false && !this.only;
    this.onChange = options.onChange || (() => {});
    this.loop = [];
    this.index = -1;
    this.timer = null;
    this.paused = false;
    this.itemMs = 0;
    this.elapsed = 0;
    this.startedAt = 0;
    this.destroyed = false;
  }

  rebuild() {
    const live = liveCampaignsOn(this.screenId).filter((c) => !this.only || c.id === this.only);
    const spots = live.map((c) => ({ id: c.id, freq: this.only ? 1 : c.freq, duration: c.duration }));
    this.loop = buildLoop(spots, this.tips ? HEALTH_TIPS.length : 0);
  }

  start() {
    this.rebuild();
    this.index = -1;
    this.next();
    return this;
  }

  /** Information about what is on screen now. */
  info() {
    const item = this.loop[this.index];
    if (!item) return { type: 'idle', index: 0, total: 0 };
    const base = { type: item.type, index: this.index, total: this.loop.length, duration: item.duration };
    if (item.type === 'spot') return { ...base, campaign: campaign(item.id) };
    return { ...base, tip: HEALTH_TIPS[item.index] };
  }

  next() {
    if (this.destroyed) return;
    clearTimeout(this.timer);
    this.index += 1;
    if (this.index >= this.loop.length) {
      this.rebuild();
      this.index = 0;
    }
    this.show();
  }

  show() {
    const item = this.loop[this.index];
    if (!item) {
      this.target.innerHTML = `<div class="spot spot--empty"><div class="spot__placeholder">${esc(tr('Καμία προβολή αυτή τη στιγμή', 'Nothing is playing right now'))}</div></div>`;
      this.itemMs = 0;
      this.onChange(this.info());
      this.timer = setTimeout(() => { this.rebuild(); this.index = -1; this.next(); }, 5000);
      return;
    }
    if (item.type === 'spot') {
      const c = campaign(item.id);
      if (!c || !c.creative) return this.next();
      this.target.innerHTML = renderSpot(c.creative, { play: true, speed: this.speed });
      attachVideos(this.target, { play: !this.paused, speed: this.speed, missingText: tr('Το βίντεο δεν βρέθηκε σε αυτόν τον browser', 'The video was not found in this browser') });
    } else {
      this.target.innerHTML = renderTip(HEALTH_TIPS[item.index], { play: true, speed: this.speed });
    }
    this.itemMs = (item.duration * 1000) / this.speed;
    this.elapsed = 0;
    this.startedAt = performance.now();
    this.target.classList.toggle('is-paused', this.paused);
    this.onChange(this.info());
    if (!this.paused) this.timer = setTimeout(() => this.finish(), this.itemMs);
  }

  finish() {
    const item = this.loop[this.index];
    if (item?.type === 'spot' && this.count) recordPlay(item.id, this.screenId);
    this.next();
  }

  /** Share of the current item that has played, 0 to 1. */
  progress() {
    if (!this.itemMs) return 0;
    const run = this.paused ? this.elapsed : this.elapsed + (performance.now() - this.startedAt);
    return Math.min(1, run / this.itemMs);
  }

  pause() {
    if (this.paused || this.destroyed) return;
    this.paused = true;
    this.elapsed += performance.now() - this.startedAt;
    clearTimeout(this.timer);
    this.target.classList.add('is-paused');
    for (const v of this.target.querySelectorAll('video')) v.pause();
  }

  resume() {
    if (!this.paused || this.destroyed) return;
    this.paused = false;
    this.startedAt = performance.now();
    this.target.classList.remove('is-paused');
    for (const v of this.target.querySelectorAll('video')) v.play().catch(() => {});
    if (this.itemMs) this.timer = setTimeout(() => this.finish(), Math.max(0, this.itemMs - this.elapsed));
  }

  /** Change speed; the current item starts again at the new speed. */
  setSpeed(speed) {
    this.speed = speed;
    clearTimeout(this.timer);
    if (this.index >= 0) this.show();
  }

  destroy() {
    this.destroyed = true;
    clearTimeout(this.timer);
  }
}

/**
 * Start a small live player in every [data-miniplayer] element under root.
 * data-screen holds the screen id; data-only limits the loop to one campaign.
 * Returns a function that stops them.
 */
export function mountMiniPlayers(root) {
  const players = [];
  for (const el of root.querySelectorAll('[data-miniplayer]')) {
    players.push(new ScreenPlayer(el, { screenId: el.dataset.screen, only: el.dataset.only || null }).start());
  }
  return () => players.forEach((p) => p.destroy());
}
