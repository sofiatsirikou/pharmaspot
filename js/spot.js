// The one renderer for a spot. Thumbnails, the editor preview and the screen player all
// call renderSpot(), and every size inside a spot is written in container query units
// (see css/spot.css), so the same markup is sharp at 160 px and at full window.

import { esc } from './ui.js';
import { tr, L } from './i18n.js';
import { mandatoryElements } from './core/compliance.js';
import { bestTextColour } from './core/coach.js';
import { filled } from './core/text.js';
import { imageUrl, company } from './store.js';

/* ------------------------------------------------------------------ built-in pack-shots */

const SHADOW = '<ellipse cx="100" cy="222" rx="66" ry="7" fill="#000" opacity=".1"/>';
const CROSS = (x, y, s = 1) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M-3-9h6v6h6v6H3v6h-6V3h-6v-6h6z" fill="#fff"/>`;

const PACKSHOT_ART = {
  box: `${SHADOW}
    <path d="M146 78l22-14v126l-22 16z" fill="var(--accent)" opacity=".32"/>
    <path d="M42 78l22-14h104l-22 14z" fill="var(--accent)" opacity=".5"/>
    <rect x="42" y="78" width="104" height="128" rx="5" fill="#fff"/>
    <path d="M42 83a5 5 0 0 1 5-5h94a5 5 0 0 1 5 5v33H42z" fill="var(--accent)"/>
    <rect x="56" y="132" width="64" height="9" rx="4.5" fill="var(--accent)" opacity=".75"/>
    <rect x="56" y="150" width="44" height="7" rx="3.5" fill="var(--accent)" opacity=".35"/>
    <rect x="56" y="165" width="30" height="7" rx="3.5" fill="var(--accent)" opacity=".2"/>
    <circle cx="120" cy="180" r="14" fill="var(--accent)"/>${CROSS(120, 180, 0.95)}
    <rect x="56" y="90" width="50" height="7" rx="3.5" fill="#fff" opacity=".9"/>
    <rect x="56" y="102" width="30" height="5" rx="2.5" fill="#fff" opacity=".55"/>`,
  bottle: `${SHADOW}
    <rect x="72" y="26" width="56" height="30" rx="6" fill="var(--accent)"/>
    <rect x="72" y="32" width="56" height="4" fill="#fff" opacity=".25"/>
    <rect x="72" y="42" width="56" height="4" fill="#fff" opacity=".25"/>
    <path d="M58 76c0-12 8-20 20-20h44c12 0 20 8 20 20v124c0 11-9 20-20 20H78c-11 0-20-9-20-20z" fill="#fff"/>
    <path d="M58 98h84v84H58z" fill="var(--accent)"/>
    <rect x="72" y="114" width="56" height="9" rx="4.5" fill="#fff"/>
    <rect x="72" y="132" width="38" height="7" rx="3.5" fill="#fff" opacity=".65"/>
    <circle cx="124" cy="162" r="10" fill="#fff" opacity=".9"/>
    <path d="M66 70c2-5 6-8 12-8" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" opacity=".3"/>`,
  tube: `${SHADOW}
    <path d="M64 30h72l-10 150H74z" fill="#fff"/>
    <path d="M64 30h72l-1.4 20H65.4z" fill="var(--accent)" opacity=".35"/>
    <path d="M70 84h60l-4 62H74z" fill="var(--accent)"/>
    <rect x="80" y="98" width="40" height="8" rx="4" fill="#fff"/>
    <rect x="84" y="114" width="26" height="6" rx="3" fill="#fff" opacity=".65"/>
    <path d="M76 180h48v8H76z" fill="var(--accent)" opacity=".55"/>
    <rect x="72" y="188" width="56" height="32" rx="6" fill="var(--accent)"/>
    <rect x="72" y="198" width="56" height="3" fill="#fff" opacity=".25"/>`,
  spray: `${SHADOW}
    <path d="M90 18h20v26H90z" fill="var(--accent)" opacity=".6"/>
    <path d="M82 44h36l6 26H76z" fill="var(--accent)"/>
    <rect x="62" y="70" width="76" height="150" rx="16" fill="#fff"/>
    <path d="M62 104h76v72H62z" fill="var(--accent)"/>
    <rect x="76" y="120" width="48" height="8" rx="4" fill="#fff"/>
    <rect x="76" y="136" width="32" height="6" rx="3" fill="#fff" opacity=".65"/>
    <circle cx="128" cy="20" r="4" fill="var(--accent)" opacity=".7"/>
    <circle cx="144" cy="12" r="3" fill="var(--accent)" opacity=".5"/>
    <circle cx="142" cy="30" r="3.4" fill="var(--accent)" opacity=".5"/>
    <circle cx="160" cy="22" r="2.4" fill="var(--accent)" opacity=".35"/>
    <circle cx="158" cy="40" r="2.6" fill="var(--accent)" opacity=".3"/>`,
  blister: `${SHADOW}
    <rect x="36" y="52" width="128" height="156" rx="14" fill="#fff"/>
    <rect x="36" y="52" width="128" height="30" rx="14" fill="var(--accent)" opacity=".2"/>
    ${[0, 1, 2].map((r) => [0, 1].map((c) =>
      `<rect x="${56 + c * 50}" y="${96 + r * 36}" width="38" height="22" rx="11" fill="var(--accent)" opacity="${r === 2 && c === 1 ? 0.3 : 0.9}"/>
       <path d="M${75 + c * 50} ${96 + r * 36}v22" stroke="#fff" stroke-width="2" opacity=".6"/>`).join('')).join('')}
    <rect x="52" y="62" width="50" height="7" rx="3.5" fill="var(--accent)" opacity=".8"/>`,
  sachet: `${SHADOW}
    <g transform="rotate(-8 100 124)">
      <path d="M52 44l8 6 8-6 8 6 8-6 8 6 8-6 8 6 8-6 8 6 8-6 8 6v164H52z" fill="#fff"/>
      <path d="M52 86h96v84H52z" fill="var(--accent)"/>
      <rect x="66" y="104" width="68" height="9" rx="4.5" fill="#fff"/>
      <rect x="66" y="122" width="44" height="7" rx="3.5" fill="#fff" opacity=".65"/>
      <circle cx="124" cy="150" r="10" fill="#fff" opacity=".9"/>
      <path d="M52 198h96" stroke="var(--accent)" stroke-width="2" stroke-dasharray="3 5" opacity=".5"/>
    </g>`,
  monitor: `${SHADOW}
    <path d="M150 150c26 0 34 22 22 40-10 15-30 20-52 20" fill="none" stroke="var(--accent)" stroke-width="7" stroke-linecap="round" opacity=".45"/>
    <rect x="28" y="62" width="130" height="118" rx="20" fill="#fff"/>
    <rect x="42" y="76" width="102" height="62" rx="9" fill="var(--accent)"/>
    <path d="M54 110h16l7-15 11 28 9-20 6 7h29" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="54" y="86" width="30" height="6" rx="3" fill="#fff" opacity=".6"/>
    <circle cx="58" cy="159" r="9" fill="var(--accent)"/>
    <rect x="78" y="153" width="38" height="12" rx="6" fill="var(--accent)" opacity=".3"/>
    <rect x="124" y="153" width="20" height="12" rx="6" fill="var(--accent)" opacity=".3"/>
    <rect x="74" y="180" width="38" height="14" rx="5" fill="var(--accent)" opacity=".5"/>`,
  drop: `${SHADOW}
    <path d="M100 26c34 46 56 76 56 108a56 56 0 0 1-112 0c0-32 22-62 56-108z" fill="var(--accent)"/>
    <path d="M70 140c0 16 10 30 26 34" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".45"/>
    ${CROSS(104, 128, 2.1)}`,
};

export const PACKSHOT_NAMES = {
  box: ['Κουτί', 'Carton'], bottle: ['Βάζο', 'Jar'], tube: ['Σωληνάριο', 'Tube'], spray: ['Σπρέι', 'Spray'],
  blister: ['Blister', 'Blister'], sachet: ['Φακελάκι', 'Sachet'], monitor: ['Συσκευή', 'Device'], drop: ['Σταγόνα', 'Drop'],
};

/** A pack-shot drawing as an SVG string. It takes its colour from the spot (var(--accent)). */
export const packshot = (kind) =>
  `<svg class="spot__artwork" viewBox="0 0 200 240" aria-hidden="true">${PACKSHOT_ART[kind] || PACKSHOT_ART.box}</svg>`;

const TIP_ART = {
  drop: '<path d="M60 14c22 30 36 50 36 70a36 36 0 0 1-72 0c0-20 14-40 36-70z"/>',
  glass: '<path d="M30 20h60l-8 86H38zM34 52h52"/>',
  walk: '<circle cx="64" cy="20" r="9"/><path d="M48 106l12-32-10-14 6-22 16 8 10 16 14 6M60 74l16 12 4 22M56 38l-18 10-4 18"/>',
  heart: '<path d="M60 102S18 76 18 46a22 22 0 0 1 42-9 22 22 0 0 1 42 9c0 30-42 56-42 56z"/><path d="M34 60h14l6-12 10 22 6-10h16"/>',
  moon: '<path d="M88 76A40 40 0 0 1 46 22a42 42 0 1 0 42 54z"/><path d="M82 22v12M76 28h12"/>',
  cross: '<path d="M46 16h28v30h30v28H74v30H46V74H16V46h30z"/>',
};

/* ------------------------------------------------------------------ pieces */

const sizeClass = (text, small, medium) => {
  const length = String(text || '').trim().length;
  return length <= small ? 'l' : length <= medium ? 'm' : 's';
};

const headline = (text, tag = 'h3') =>
  filled(text) ? `<${tag} class="spot__headline spot__headline--${sizeClass(text, 22, 42)}">${esc(text)}</${tag}>` : '';

const body = (text, extra = '') =>
  filled(text) ? `<p class="spot__body spot__body--${sizeClass(text, 60, 110)} ${extra}">${esc(text)}</p>` : '';

const cta = (text) => (filled(text) ? `<span class="spot__cta">${esc(text)}</span>` : '');

function visual(creative, { bleed = false } = {}) {
  const media = creative.media || {};
  const src = imageUrl(media.imageId);
  if (src) {
    const zoom = Math.min(300, Math.max(50, Number(media.zoom) || 100)) / 100;
    const style = [
      `object-fit:${media.fit === 'cover' || bleed && media.fit !== 'contain' ? 'cover' : 'contain'}`,
      `object-position:${Number(media.posX) || 0}% ${Number(media.posY) || 0}%`,
      `transform:scale(${zoom})`,
      `filter:brightness(${Number(media.brightness) || 100}%) contrast(${Number(media.contrast) || 100}%) saturate(${Number(media.saturation ?? 100)}%)`,
    ].join(';');
    return `<div class="spot__photo"><img src="${esc(src)}" alt="" style="${style}" draggable="false"></div>`;
  }
  if (media.art) return `<div class="spot__art">${packshot(media.art)}</div>`;
  return `<div class="spot__placeholder">${esc(tr('Πρόσθεσε εικόνα', 'Add a picture'))}</div>`;
}

function videoLayer(creative, play) {
  const media = creative.media || {};
  if (!media.videoKey) return `<div class="spot__placeholder spot__placeholder--video">${esc(tr('Ανέβασε βίντεο', 'Upload a video'))}</div>`;
  return `<video class="spot__video" data-video-key="${esc(media.videoKey)}" data-start="${Number(media.trimStart) || 0}" data-end="${Number(media.trimEnd) || 0}" ${media.muted === false && play ? '' : 'muted'} playsinline preload="metadata"></video>`;
}

function stage(creative, play) {
  const f = creative.fields || {};
  switch (creative.template) {
    case 'text-points': {
      const points = [f.p1, f.p2, f.p3].filter(filled)
        .map((p) => `<li class="spot__point"><i class="spot__tick"></i><span>${esc(p)}</span></li>`).join('');
      return `<div class="spot__copy">${headline(f.headline)}<ul class="spot__points">${points}</ul>${cta(f.cta)}</div>`;
    }
    case 'text-qa':
      return `<div class="spot__copy">
        ${filled(f.headline) ? `<div class="spot__question"><h3 class="spot__headline spot__headline--${sizeClass(f.headline, 26, 48)}">${esc(f.headline)}</h3></div>` : ''}
        ${body(f.body, 'spot__answer')}${cta(f.cta)}</div>`;
    case 'image-split':
      return `<div class="spot__copy">${headline(f.headline)}${body(f.body)}${cta(f.cta)}</div><div class="spot__visual">${visual(creative)}</div>`;
    case 'image-full':
      return `<div class="spot__visual spot__visual--bleed">${visual(creative, { bleed: true })}</div>
        <div class="spot__band">${headline(f.headline)}${body(f.body)}${cta(f.cta)}</div>`;
    case 'image-card':
      return `<div class="spot__visual spot__visual--plate">${visual(creative)}</div><div class="spot__copy">${headline(f.headline)}${body(f.body)}${cta(f.cta)}</div>`;
    case 'video-motion':
      return `<div class="spot__scene spot__scene--1"><span class="spot__ring"></span>${headline(f.headline)}</div>
        <div class="spot__scene spot__scene--2">${body(f.body, 'spot__body--scene')}</div>
        <div class="spot__scene spot__scene--3"><div class="spot__visual">${visual(creative)}</div><div class="spot__copy">${filled(f.productName) && creative.category !== 'awareness' ? `<strong class="spot__brand">${esc(f.productName)}</strong>` : ''}${cta(f.cta)}</div></div>
        <div class="spot__dots" aria-hidden="true"><i></i><i></i><i></i></div>`;
    case 'video-upload':
      return `${videoLayer(creative, play)}<div class="spot__band spot__band--title">${headline(f.headline)}${cta(f.cta)}</div>`;
    case 'text-statement':
    default:
      return `<div class="spot__copy"><i class="spot__rule"></i>${headline(f.headline)}${body(f.body)}${cta(f.cta)}</div>`;
  }
}

/** The lines the platform adds by itself: product details and the legal notice. */
function footer(creative, companyName) {
  const f = creative.fields || {};
  const must = mandatoryElements(creative);
  const rows = [];
  if (must.showProductLine && (filled(f.productName) || filled(f.inn) || filled(f.usage))) {
    rows.push(`<div class="spot__product">
      ${filled(f.productName) ? `<b>${esc(f.productName)}</b>` : ''}${filled(f.inn) ? ` <span>(${esc(f.inn)})</span>` : ''}
      ${must.showUsage && filled(f.usage) ? `<span class="spot__usage">${esc(f.usage)}</span>` : ''}</div>`);
  }
  if (must.notice) rows.push(`<div class="spot__notice" lang="el">${esc(must.notice)}</div>`);
  if (must.supporter && companyName) {
    rows.push(`<div class="spot__supporter">${esc(tr('Ενημερωτικό μήνυμα με την υποστήριξη της', 'Health information supported by'))} <b>${esc(companyName)}</b></div>`);
  }
  return rows.length ? `<div class="spot__footer">${rows.join('')}</div>` : '';
}

/**
 * Render a creative as HTML.
 * @param options {play?: boolean, speed?: number, scene?: 1|2|3, companyName?: string}
 */
export function renderSpot(creative, options = {}) {
  if (!creative) return `<div class="spot spot--empty"><div class="spot__placeholder">${esc(tr('Το σποτ δεν υπάρχει πια', 'This spot no longer exists'))}</div></div>`;
  const style = creative.style || {};
  const speed = Math.max(0.1, Number(options.speed) || 1);
  const duration = (Number(creative.duration) || 10) / speed;
  const accent = style.accent || '#087A41';
  const must = mandatoryElements(creative);
  const companyName = options.companyName ?? company(creative.companyId)?.name ?? '';
  const classes = [
    'spot', `spot--${creative.template}`, `spot--align-${style.align === 'center' ? 'center' : 'left'}`,
    options.play ? 'is-playing' : 'is-still',
    options.scene ? `spot--scene-${options.scene}` : '',
  ].filter(Boolean).join(' ');
  const vars = [
    `--bg:${esc(style.bg || '#FFFFFF')}`, `--fg:${esc(style.fg || '#12242B')}`, `--accent:${esc(accent)}`,
    `--on-accent:${bestTextColour(accent)}`, `--dur:${duration.toFixed(3)}s`, `--beat:${(0.55 / speed).toFixed(3)}s`,
  ].join(';');
  return `<div class="${classes}" style="${vars}" data-template="${esc(creative.template)}">
    <div class="spot__stage">${stage(creative, Boolean(options.play))}</div>
    ${must.badge ? `<div class="spot__badge" lang="el">${esc(must.badge)}</div>` : ''}
    ${footer(creative, companyName)}
  </div>`;
}

/** A neutral health tip, drawn with the same system as a spot. */
export function renderTip(tip, options = {}) {
  const speed = Math.max(0.1, Number(options.speed) || 1);
  return `<div class="spot spot--tip ${options.play ? 'is-playing' : 'is-still'}" style="--bg:#0C3B2E;--fg:#FFFFFF;--accent:#8BE3B4;--on-accent:#0C3B2E;--dur:${(8 / speed).toFixed(3)}s;--beat:${(0.55 / speed).toFixed(3)}s">
    <div class="spot__stage">
      <svg class="spot__tipart" viewBox="0 0 120 120" aria-hidden="true">${TIP_ART[tip.icon] || TIP_ART.cross}</svg>
      <div class="spot__copy">
        <span class="spot__kicker">${esc(tr('Συμβουλή υγείας', 'Health tip'))}</span>
        <h3 class="spot__headline spot__headline--m">${esc(L(tip.title))}</h3>
        <p class="spot__body spot__body--l">${esc(L(tip.text))}</p>
      </div>
    </div>
  </div>`;
}

/**
 * A spot inside a screen bezel: the signature element of the app.
 * @param inner HTML of the spot
 * @param options {orientation, caption?: html, live?: boolean, className?: string, attrs?: string}
 */
export function bezel(inner, { orientation = 'landscape', caption = '', live = false, className = '', attrs = '' } = {}) {
  return `<figure class="tv tv--${orientation === 'portrait' ? 'portrait' : 'landscape'} ${live ? 'tv--live' : ''} ${className}" ${attrs}>
    <div class="tv__frame"><div class="tv__glass">${inner}</div><i class="tv__led" aria-hidden="true"></i></div>
    ${caption ? `<figcaption class="tv__caption">${caption}</figcaption>` : ''}
  </figure>`;
}

/** Shortcut: a creative in a bezel. */
export const spotInBezel = (creative, options = {}) =>
  bezel(renderSpot(creative, options), options);
