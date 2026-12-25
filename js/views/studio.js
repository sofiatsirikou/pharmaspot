// Creative studio: the list of spots, the "new spot" steps and the editor.

import { route, go, refresh, setRegion } from '../router.js';
import { on, onChange, onInput, esc, icon, toast, confirmDialog, emptyState, categoryChip } from '../ui.js';
import { tr, L, lang, num, count } from '../i18n.js';
import {
  state, creative, creativesOf, createCreative, saveCreative, duplicateCreative, deleteCreative,
  complianceContext, bookable, addImage, imageUrl, nextId, save,
} from '../store.js';
import { renderSpot, bezel, packshot, PACKSHOT_NAMES } from '../spot.js';
import { CATEGORIES, CATEGORY_IDS, FIELD_LABELS, checkCreative, removePhrase, categoryAllowed } from '../core/compliance.js';
import { coach, applyFix, FIX_LABELS } from '../core/coach.js';
import { TEMPLATES, TEMPLATE_KINDS, templateById, DEFAULT_MEDIA, PACKSHOTS, defaultPackshot } from '../core/templates.js';
import { countWords } from '../core/text.js';
import { DURATIONS } from '../core/pricing.js';
import { scaleImage, storeVideo, removeVideo, attachVideos } from '../media.js';
import { videoIdeas, videoChecks } from '../core/video.js';
import { SEGMENTS, segmentOf } from '../core/segments.js';
import { findingsList, mandatoryList, complianceChip, coachChip, refTag, nameOf } from './parts.js';
import { startWizard } from './wizard.js';

export const PALETTES = [
  { bg: '#F1F7F4', fg: '#12242B', accent: '#087A41', name: ['Πράσινο φαρμακείου', 'Pharmacy green'] },
  { bg: '#0E3B4A', fg: '#FFFFFF', accent: '#7FE3D0', name: ['Βαθύ πετρόλ', 'Deep teal'] },
  { bg: '#FFF5DC', fg: '#2B2140', accent: '#6B3FB5', name: ['Κρεμ και βιολετί', 'Cream and violet'] },
  { bg: '#FBEADB', fg: '#3A1F2B', accent: '#B8456B', name: ['Ροδακινί', 'Peach'] },
  { bg: '#EAF1FB', fg: '#0F2440', accent: '#1F5FA8', name: ['Κλινικό μπλε', 'Clinical blue'] },
  { bg: '#1E1B3A', fg: '#FFFFFF', accent: '#B9A4F5', name: ['Νύχτα', 'Night'] },
  { bg: '#F2F5E1', fg: '#22280A', accent: '#5F6E10', name: ['Ελιά', 'Olive'] },
  { bg: '#FFFFFF', fg: '#1A1A1A', accent: '#C2372B', name: ['Λευκό και κόκκινο', 'White and red'] },
];

const KIND_NAMES = { text: ['Κείμενο', 'Text'], image: ['Εικόνα', 'Image'], video: ['Βίντεο', 'Video'] };
const companyId = () => state.actor.id;

/* ================================================================== list */

function spotCard(c) {
  const check = checkCreative(c, complianceContext(c.companyId));
  const ready = bookable(c);
  const template = templateById(c.template);
  return `<article class="spotcard">
    <a class="spotcard__screen" href="#/studio/${esc(c.id)}" aria-label="${esc(tr('Επεξεργασία', 'Edit'))}: ${esc(nameOf(c))}">${bezel(renderSpot(c))}</a>
    <div class="spotcard__body">
      <h3><a href="#/studio/${esc(c.id)}">${esc(nameOf(c))}</a></h3>
      <p class="spotcard__meta">${esc(L(template?.name))}, ${c.duration}″</p>
      <div class="taglist">${categoryChip(c.category)}${complianceChip(check)}${coachChip(c)}</div>
      ${lang() === 'en' && c.gloss ? `<p class="spotcard__gloss"><span>${esc('In English:')}</span> ${esc(c.gloss)}</p>` : ''}
      <div class="spotcard__actions">
        <a class="btn btn--small" href="#/studio/${esc(c.id)}">${icon('pencil')}${esc(tr('Επεξεργασία', 'Edit'))}</a>
        ${ready.ok ? `<button type="button" class="btn btn--small" data-action="studio-book" data-id="${esc(c.id)}">${icon('megaphone')}${esc(tr('Κλείσε οθόνες', 'Book screens'))}</button>` : ''}
        <button type="button" class="iconbtn" data-action="studio-duplicate" data-id="${esc(c.id)}" aria-label="${esc(tr('Αντίγραφο', 'Duplicate'))}: ${esc(nameOf(c))}" title="${esc(tr('Αντίγραφο', 'Duplicate'))}">${icon('copy')}</button>
        <button type="button" class="iconbtn" data-action="studio-delete" data-id="${esc(c.id)}" aria-label="${esc(tr('Διαγραφή', 'Delete'))}: ${esc(nameOf(c))}" title="${esc(tr('Διαγραφή', 'Delete'))}">${icon('trash')}</button>
      </div>
    </div>
  </article>`;
}

const listView = {
  title: () => tr('Στούντιο', 'Studio'),
  render() {
    const mine = creativesOf(companyId());
    const flagged = mine.filter((c) => !bookable(c).ok).length;
    return `
      <header class="page__head">
        <div>
          <h1>${esc(tr('Στούντιο', 'Studio'))}</h1>
          <p class="lede">${esc(tr('Φτιάξε το σποτ σου από πρότυπο: κείμενο, εικόνα ή βίντεο. Ο έλεγχος κανόνων και ο ad coach τρέχουν όσο γράφεις.', 'Build your spot from a template: text, image or video. The rule check and the ad coach run as you type.'))}</p>
        </div>
        <div class="page__actions">
          <button type="button" class="btn" data-action="studio-new-video">${icon('upload')}${esc(tr('Ανέβασε το βίντεό σου', 'Upload your video'))}</button>
          <button type="button" class="btn btn--primary" data-action="studio-new-any">${icon('plus')}${esc(tr('Νέο σποτ', 'New spot'))}</button>
        </div>
      </header>
      ${flagged ? `<div class="note note--warn">${icon('alert')}<div>${esc(tr(
        `${flagged === 1 ? 'Ένα σποτ δεν περνά' : flagged + ' σποτ δεν περνούν'} τον έλεγχο κανόνων και δεν μπορ${flagged === 1 ? 'εί' : 'ούν'} να κλείσ${flagged === 1 ? 'ει' : 'ουν'} οθόνες. Άνοιξέ ${flagged === 1 ? 'το' : 'τα'} για να δεις τι θέλει διόρθωση.`,
        `${flagged === 1 ? 'One spot does' : flagged + ' spots do'} not pass the rule check and cannot book screens. Open ${flagged === 1 ? 'it' : 'them'} to see what needs fixing.`))}</div></div>` : ''}
      <section class="section">
        ${mine.length
          ? `<div class="spotgrid">${mine.map(spotCard).join('')}</div>`
          : emptyState(tr('Κανένα σποτ ακόμη', 'No spots yet'), tr('Ξεκίνα από ένα πρότυπο. Σε δύο λεπτά έχεις σποτ έτοιμο για οθόνη.', 'Start from a template. In two minutes you have a spot ready for a screen.'),
            `<a class="btn btn--primary" href="#/studio/new">${icon('plus')}${esc(tr('Νέο σποτ', 'New spot'))}</a>`)}
      </section>`;
  },
};

on('studio-duplicate', (el) => {
  const copy = duplicateCreative(el.dataset.id);
  if (copy) { toast(tr('Δημιουργήθηκε αντίγραφο.', 'A copy was created.')); go('studio/' + copy.id); }
});

on('studio-delete', async (el) => {
  const c = creative(el.dataset.id);
  if (!c) return;
  const ok = await confirmDialog({
    title: tr('Διαγραφή σποτ;', 'Delete this spot?'),
    text: tr(`Το «${nameOf(c)}» θα σβηστεί από το στούντιο. Καμπάνιες που έχουν ήδη υποβληθεί κρατούν το δικό τους αντίγραφο.`, `"${nameOf(c)}" will be removed from the studio. Campaigns already submitted keep their own copy.`),
    confirm: tr('Διαγραφή', 'Delete'), danger: true,
  });
  if (!ok) return;
  const videoKey = c.media?.videoKey;
  deleteCreative(c.id);
  if (videoKey && !state.campaigns.some((x) => x.creative?.media?.videoKey === videoKey) && !state.creatives.some((x) => x.media?.videoKey === videoKey)) removeVideo(videoKey);
  toast(tr('Το σποτ διαγράφηκε.', 'The spot was deleted.'));
  if (location.hash === '#/studio') refresh(); else go('studio');
});

on('studio-book', (el) => startWizard({ creativeId: el.dataset.id }));

/* ================================================================== new spot */

let pickedCategory = null;
let wantsVideo = false;

function newVideoSpot(category) {
  const c = createCreative(companyId(), category, 'video-upload');
  pickedCategory = null;
  wantsVideo = false;
  go('studio/' + c.id);
}

on('studio-new-video', () => {
  wantsVideo = true;
  pickedCategory = null;
  go('studio/new');
});
on('studio-new-any', () => { wantsVideo = false; go('studio/new'); });

const SAMPLE_TEXT = {
  headline: ['Ο τίτλος σου εδώ', 'Your headline here'],
  body: ['Μία πρόταση που εξηγεί το όφελος.', 'One sentence that explains the benefit.'],
  p1: ['Πρώτο σημείο', 'First point'], p2: ['Δεύτερο σημείο', 'Second point'], p3: ['Τρίτο σημείο', 'Third point'],
  cta: ['Ρώτησε τον φαρμακοποιό σου', 'Ask your pharmacist'],
};

function sampleCreative(template, category, i) {
  const fields = { headline: '', body: '', p1: '', p2: '', p3: '', cta: '', productName: tr('Ονομασία προϊόντος', 'Product name'), inn: tr('δραστική ουσία', 'active substance'), usage: tr('Πληροφορίες ορθής χρήσης.', 'Information for correct use.'), eofNumber: '00000/01-01-2026' };
  for (const key of template.fields) fields[key] = L(SAMPLE_TEXT[key]);
  if (template.id === 'text-qa') fields.headline = tr('Μια ερώτηση που ακούς συχνά;', 'A question you often hear?');
  const { bg, fg, accent } = PALETTES[i % PALETTES.length];
  return {
    id: 'sample', companyId: companyId(), category, template: template.id, duration: 15, fields,
    style: { bg, fg, accent, align: ['image-card', 'video-motion', 'text-statement'].includes(template.id) ? 'center' : 'left' },
    media: { ...DEFAULT_MEDIA, art: template.visual === 'image' ? defaultPackshot(category) : null },
  };
}

const newView = {
  title: () => tr('Νέο σποτ', 'New spot'),
  render() {
    const cat = pickedCategory ? CATEGORIES[pickedCategory] : null;
    const categories = CATEGORY_IDS.map((id) => {
      const c = CATEGORIES[id];
      return `<button type="button" class="catcard ${c.allowed ? '' : 'catcard--banned'}" data-action="new-category" data-id="${id}" aria-pressed="${pickedCategory === id}">
        <span class="catcard__name">${esc(L(c.name))}</span>
        <span class="catcard__sum">${esc(L(c.summary))}</span>
        ${c.allowed ? '' : `<span class="chip chip--blocked">${icon('ban')}${esc(tr('Απαγορεύεται', 'Not allowed'))}</span>`}
      </button>`;
    }).join('');

    let step2 = '';
    if (cat && !cat.allowed) {
      step2 = `<div class="note note--error blocked" role="alert">${icon('ban')}<div>
        <b>${esc(tr('Δεν μπορεί να δημιουργηθεί σποτ για αυτή την κατηγορία.', 'A spot cannot be created for this category.'))}</b>
        <p>${esc(L(cat.summary))}</p>
        <p>${refTag(cat.ref)}</p>
        <p>${esc(pickedCategory === 'rx'
          ? tr('Αν θέλεις να μιλήσεις για ένα θέμα υγείας χωρίς να αναφέρεις προϊόν ή δραστική ουσία, διάλεξε «Ενημέρωση για θέμα υγείας».', 'If you want to talk about a health topic without naming a product or an active substance, choose "Health awareness".')
          : tr('Για άλλα προϊόντα βρεφικής φροντίδας διάλεξε «Παραφαρμακευτικό προϊόν».', 'For other baby-care products choose "Parapharmacy product".'))}</p>
      </div></div>`;
    } else if (cat) {
      step2 = TEMPLATE_KINDS.map((kind) => `
        <h3 class="tplkind">${icon(kind)}${esc(L(KIND_NAMES[kind]))}</h3>
        <div class="tplgrid">${TEMPLATES.filter((t) => t.kind === kind).map((t, i) => `
          <button type="button" class="tplcard" data-action="new-template" data-template="${t.id}">
            ${bezel(renderSpot(sampleCreative(t, pickedCategory, TEMPLATES.indexOf(t) + i)))}
            <span class="tplcard__name">${esc(L(t.name))}</span>
            <span class="tplcard__hint">${esc(L(t.hint))}</span>
          </button>`).join('')}</div>`).join('');
    }

    return `
      <a class="crumb" href="#/studio">${icon('chevron-left')}${esc(tr('Στούντιο', 'Studio'))}</a>
      <header class="page__head"><div>
        <h1>${esc(tr('Νέο σποτ', 'New spot'))}</h1>
        <p class="lede">${esc(wantsVideo ? tr('Διάλεξε την κατηγορία του προϊόντος και θα ανοίξει αμέσως η σελίδα για να ανεβάσεις το βίντεό σου.', 'Choose the product category and the page for uploading your video opens straight away.') : tr('Πρώτα η κατηγορία του προϊόντος: από αυτήν εξαρτώνται οι κανόνες που ισχύουν.', 'First the product category: it decides which rules apply.'))}</p>
      </div></header>
      <section class="section">
        <div class="section__head"><h2>${esc(tr('1. Τι διαφημίζεις;', '1. What are you advertising?'))}</h2></div>
        <div class="catgrid">${categories}</div>
      </section>
      <section class="section" id="new-step-2">
        <div class="section__head"><h2>${esc(tr('2. Διάλεξε πρότυπο', '2. Choose a template'))}</h2>${cat?.allowed ? `<p>${esc(L(cat.name))}</p>` : ''}</div>
        ${step2 || `<p class="muted">${esc(tr('Διάλεξε πρώτα κατηγορία.', 'Choose a category first.'))}</p>`}
      </section>`;
  },
};

on('new-category', (el) => {
  pickedCategory = el.dataset.id;
  if (wantsVideo && categoryAllowed(pickedCategory)) { newVideoSpot(pickedCategory); return; }
  refresh();
  document.getElementById('new-step-2')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
});

on('new-template', (el) => {
  if (!pickedCategory || !categoryAllowed(pickedCategory)) return;
  const c = createCreative(companyId(), pickedCategory, el.dataset.template);
  pickedCategory = null;
  go('studio/' + c.id);
});

/* ================================================================== editor */

let draft = null;
const view = { orientation: 'landscape', playing: false, scene: 1, saved: true };
let saveTimer = null;
let playTimer = null;

function flushSave() {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  saveTimer = null;
  if (draft && creative(draft.id)) saveCreative(draft);
  view.saved = true;
  setRegion('ed-saved', savedLabel());
}

function queueSave() {
  view.saved = false;
  setRegion('ed-saved', savedLabel());
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 350);
}

const savedLabel = () => (view.saved
  ? `${icon('check')}${esc(tr('Αποθηκεύτηκε', 'Saved'))}`
  : esc(tr('Αποθήκευση…', 'Saving…')));

const check = () => checkCreative(draft, complianceContext(draft.companyId));

function previewHtml() {
  const bar = view.playing ? `<div class="playbar" aria-hidden="true"><i style="animation-duration:${draft.duration}s"></i></div>` : '';
  return bezel(renderSpot(draft, { play: view.playing, scene: view.scene }), { orientation: view.orientation, live: view.playing }) + bar;
}

function toolbarHtml() {
  const motion = draft.template === 'video-motion' && !view.playing;
  return `
    <div class="seg" role="group" aria-label="${esc(tr('Προσανατολισμός οθόνης', 'Screen orientation'))}">
      <button type="button" class="seg__item" data-action="ed-orientation" data-value="landscape" aria-pressed="${view.orientation === 'landscape'}">${icon('landscape')}${esc(tr('Οριζόντια', 'Landscape'))}</button>
      <button type="button" class="seg__item" data-action="ed-orientation" data-value="portrait" aria-pressed="${view.orientation === 'portrait'}">${icon('portrait')}${esc(tr('Κάθετη', 'Portrait'))}</button>
    </div>
    ${motion ? `<div class="seg" role="group" aria-label="${esc(tr('Σκηνή', 'Scene'))}">
      ${[1, 2, 3].map((n) => `<button type="button" class="seg__item" data-action="ed-scene" data-value="${n}" aria-pressed="${view.scene === n}">${esc(tr('Σκηνή', 'Scene'))} ${n}</button>`).join('')}</div>` : ''}
    <button type="button" class="btn ${view.playing ? '' : 'btn--primary'}" data-action="ed-play">${icon(view.playing ? 'stop' : 'play')}${esc(view.playing ? tr('Στοπ', 'Stop') : tr(`Αναπαραγωγή ${draft.duration}″`, `Play ${draft.duration}″`))}</button>`;
}

function compliancePanel() {
  const result = check();
  const lead = {
    pass: tr('Δεν βρέθηκε διατύπωση που να παραβιάζει τους κανόνες της κατηγορίας.', 'No wording was found that breaks the rules of this category.'),
    warnings: tr('Μπορεί να υποβληθεί. Δες τις επισημάνσεις πριν το στείλεις.', 'It can be submitted. Look at the warnings before you send it.'),
    errors: tr('Το σποτ δεν μπορεί να κλείσει οθόνες μέχρι να διορθωθούν τα σφάλματα.', 'The spot cannot book screens until the errors are fixed.'),
    blocked: tr('Η κατηγορία δεν επιτρέπεται να διαφημίζεται.', 'This category may not be advertised.'),
  }[result.status];
  return `
    <h2 class="panel__title"><span>${icon('shield')} ${esc(tr('Έλεγχος κανόνων', 'Rule check'))}</span>${complianceChip(result)}</h2>
    <p class="checkpanel__lead">${esc(lead)}</p>
    ${findingsList(result, { interactive: true })}
    <h3 class="checkpanel__sub">${esc(tr('Τι προσθέτει η πλατφόρμα', 'What the platform adds'))}</h3>
    ${mandatoryList(draft)}
    <p class="field__hint">${esc(tr('Αυτόματος προέλεγχος διατυπώσεων. Δεν είναι νομική συμβουλή.', 'Automatic wording pre-check. It is not legal advice.'))} <a href="#/legal">${esc(tr('Νομικό πλαίσιο', 'Legal framework'))}</a></p>`;
}

function coachPanel() {
  const result = coach(draft);
  const items = result.checks.map((c) => `
    <li class="coach__item ${c.ok ? 'is-ok' : 'is-miss'}">
      ${icon(c.ok ? 'check' : 'alert')}
      <div><p>${esc(L(c.msg))}</p>
        ${c.fix ? `<button type="button" class="btn btn--small" data-action="coach-fix" data-fix="${c.fix}">${esc(L(FIX_LABELS[c.fix]))}</button>` : ''}
        ${!c.fix && c.field ? `<button type="button" class="btn btn--small" data-action="finding-focus" data-field="${c.field}">${esc(tr('Πήγαινε στο πεδίο', 'Go to the field'))}</button>` : ''}
      </div>
    </li>`).join('');
  return `
    <h2 class="panel__title"><span>${icon('bulb')} Ad coach</span></h2>
    <div class="coach__top">
      <div class="dial" style="--value:${result.score}" role="img" aria-label="${esc(tr('Βαθμός αναγνωσιμότητας', 'Readability score'))} ${result.score}/100"><b>${result.score}</b></div>
      <p>${esc(tr('Βαθμός αναγνωσιμότητας για οθόνη που τη βλέπεις από λίγα μέτρα, για λίγα δευτερόλεπτα.', 'Readability score for a screen seen from a few metres away, for a few seconds.'))}</p>
    </div>
    <ul class="coach__list">${items}</ul>
    <p class="field__hint">${esc(tr('Σταθεροί κανόνες με βάρη. Δεν είναι μοντέλο τεχνητής νοημοσύνης.', 'Fixed rules with weights. It is not an AI model.'))}</p>`;
}

/** The "Book screens" button: enabled only while the spot can really be booked. */
function bookButton() {
  const ready = bookable(draft);
  const reason = { errors: tr('Διόρθωσε πρώτα τα σφάλματα κανόνων.', 'Fix the rule errors first.'), incomplete: tr('Συμπλήρωσε τίτλο και, αν χρειάζεται, βίντεο.', 'Add a headline and, where needed, a video.') }[ready.reason] || '';
  return `<button type="button" class="btn btn--primary" data-action="ed-book" ${ready.ok ? '' : `disabled title="${esc(reason)}"`}>${icon('megaphone')}${esc(tr('Κλείσε οθόνες', 'Book screens'))}</button>`;
}

function updatePanels(root = document) {
  setRegion('ed-book', bookButton());
  setRegion('ed-preview', previewHtml());
  setRegion('ed-videotips', videoTips());
  setRegion('ed-compliance', compliancePanel());
  setRegion('ed-coach', coachPanel());
  attachVideos(root, { play: view.playing, missingText: tr('Το βίντεο δεν βρέθηκε σε αυτόν τον browser', 'The video was not found in this browser') });
}

const wordsLabel = (key) => {
  const n = countWords(draft.fields[key]);
  return n ? esc(count(n, 'λέξη', 'λέξεις', 'word', 'words')) : '';
};

function textField(key, { multiline = false, label, hint = '', placeholder = '' } = {}) {
  const value = draft.fields[key] || '';
  const text = label || L(FIELD_LABELS[key]);
  const control = multiline
    ? `<textarea class="textarea" id="ed-${key}" rows="2" data-input="ed-field" data-key="${key}" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`
    : `<input class="input" id="ed-${key}" type="text" value="${esc(value)}" data-input="ed-field" data-key="${key}" autocomplete="off" placeholder="${esc(placeholder)}">`;
  return `<div class="field">
    <label class="field__label" for="ed-${key}">${esc(text)}<small data-region="ed-count-${key}">${wordsLabel(key)}</small></label>
    ${control}${hint ? `<span class="field__hint">${esc(hint)}</span>` : ''}
  </div>`;
}

function slider(key, label, min, max, unit = '%') {
  const value = Number(draft.media[key] ?? DEFAULT_MEDIA[key]);
  return `<div class="field field--slider">
    <label class="field__label" for="ed-media-${key}">${esc(label)}<small data-region="ed-val-${key}">${value}${unit}</small></label>
    <input type="range" id="ed-media-${key}" min="${min}" max="${max}" step="1" value="${value}" data-input="ed-media" data-key="${key}" data-unit="${unit}">
  </div>`;
}

function productSection() {
  const cat = draft.category;
  const options = CATEGORY_IDS.map((id) =>
    `<option value="${id}" ${id === cat ? 'selected' : ''} ${CATEGORIES[id].allowed ? '' : 'disabled'}>${esc(L(CATEGORIES[id].name))}${CATEGORIES[id].allowed ? '' : ' – ' + esc(tr('απαγορεύεται', 'not allowed'))}</option>`).join('');
  let fields = '';
  if (cat === 'awareness') {
    fields = `<div class="note note--plain">${icon('info')}<div>${esc(tr('Ένα ενημερωτικό μήνυμα δεν αναφέρει προϊόν ή δραστική ουσία. Η εταιρεία σου εμφανίζεται ως υποστηρικτής, στο κάτω μέρος.', 'An awareness message names no product or active substance. Your company appears as supporter, at the bottom.'))}</div></div>`;
  } else {
    const types = Object.entries(SEGMENTS[cat] || {}).map(([id, name]) => `<option value="${id}" ${segmentOf(draft) === id ? 'selected' : ''}>${esc(L(name))}</option>`).join('');
    fields = `<div class="field"><label class="field__label" for="ed-segment">${esc(tr('Είδος προϊόντος', 'Product type'))}</label>
      <select class="select" id="ed-segment" data-change="ed-segment">${types}</select>
      <span class="field__hint">${esc(tr('Κάθε φαρμακείο δέχεται μία εταιρεία ανά είδος τις ίδιες ημερομηνίες.', 'Each pharmacy takes one company per product type on the same dates.'))}</span></div>`;
    fields += textField('productName');
    if (cat === 'otc') {
      fields += textField('inn', { placeholder: tr('π.χ. παρακεταμόλη', 'e.g. paracetamol') });
      fields += textField('usage', { multiline: true, hint: tr('Εμφανίζεται στο κάτω μέρος του σποτ, μαζί με την υποχρεωτική σήμανση.', 'Shown at the bottom of the spot, with the mandatory notice.') });
    }
    if (cat === 'supplement') fields += textField('eofNumber', { placeholder: tr('π.χ. 12345/01-02-2026', 'e.g. 12345/01-02-2026'), hint: tr('Μπαίνει αυτόματα στη γραμμή «Συμπλήρωμα διατροφής…».', 'It goes into the "Food supplement…" line automatically.') });
  }
  return `<fieldset class="edgroup"><legend>${esc(tr('Προϊόν', 'Product'))}</legend>
    <div class="field"><label class="field__label" for="ed-category">${esc(tr('Κατηγορία', 'Category'))}</label>
      <select class="select" id="ed-category" data-change="ed-category">${options}</select>
      <span class="field__hint">${esc(L(CATEGORIES[cat].summary))}</span></div>
    ${fields}
  </fieldset>`;
}

function textSection() {
  const template = templateById(draft.template);
  const options = TEMPLATE_KINDS.map((kind) =>
    `<optgroup label="${esc(L(KIND_NAMES[kind]))}">${TEMPLATES.filter((t) => t.kind === kind).map((t) =>
      `<option value="${t.id}" ${t.id === draft.template ? 'selected' : ''}>${esc(L(t.name))}</option>`).join('')}</optgroup>`).join('');
  const inputs = template.fields.map((key) =>
    textField(key, { multiline: key === 'body', label: template.labels?.[key] ? L(template.labels[key]) : undefined })).join('');
  return `<fieldset class="edgroup"><legend>${esc(tr('Πρότυπο και κείμενα', 'Template and texts'))}</legend>
    <div class="field"><label class="field__label" for="ed-template">${esc(tr('Πρότυπο', 'Template'))}</label>
      <select class="select" id="ed-template" data-change="ed-template">${options}</select>
      <span class="field__hint">${esc(L(template.hint))}</span></div>
    ${inputs}
  </fieldset>`;
}

function lookSection() {
  const s = draft.style;
  const same = (p) => p.bg.toLowerCase() === String(s.bg).toLowerCase() && p.fg.toLowerCase() === String(s.fg).toLowerCase() && p.accent.toLowerCase() === String(s.accent).toLowerCase();
  const swatches = PALETTES.map((p, i) => `
    <button type="button" class="swatch" data-action="ed-palette" data-index="${i}" aria-pressed="${same(p)}" aria-label="${esc(L(p.name))}" title="${esc(L(p.name))}"
      style="--a:${p.bg};--b:${p.fg};--c:${p.accent}"><i></i><i></i><i></i></button>`).join('');
  const colour = (key, label) => `<div class="field field--colour">
    <label class="field__label" for="ed-colour-${key}">${esc(label)}</label>
    <input type="color" id="ed-colour-${key}" value="${esc(String(s[key] || '#000000').toLowerCase())}" data-input="ed-colour" data-key="${key}"></div>`;
  return `<fieldset class="edgroup"><legend>${esc(tr('Εμφάνιση', 'Look'))}</legend>
    <div class="field"><span class="field__label">${esc(tr('Παλέτα', 'Palette'))}</span><div class="swatches">${swatches}</div></div>
    <div class="colours">${colour('bg', tr('Φόντο', 'Background'))}${colour('fg', tr('Κείμενο', 'Text'))}${colour('accent', tr('Έμφαση', 'Accent'))}</div>
    <div class="field"><span class="field__label">${esc(tr('Στοίχιση', 'Alignment'))}</span>
      <div class="seg" role="group">
        <button type="button" class="seg__item" data-action="ed-align" data-value="left" aria-pressed="${s.align !== 'center'}">${esc(tr('Αριστερά', 'Left'))}</button>
        <button type="button" class="seg__item" data-action="ed-align" data-value="center" aria-pressed="${s.align === 'center'}">${esc(tr('Κέντρο', 'Centre'))}</button>
      </div></div>
  </fieldset>`;
}

function imageSection() {
  const m = draft.media;
  const hasImage = Boolean(imageUrl(m.imageId));
  const arts = PACKSHOTS.map((kind) => `
    <button type="button" class="artbtn" data-action="ed-art" data-kind="${kind}" aria-pressed="${!hasImage && m.art === kind}" aria-label="${esc(L(PACKSHOT_NAMES[kind]))}" title="${esc(L(PACKSHOT_NAMES[kind]))}">${packshot(kind)}</button>`).join('');
  const adjust = hasImage ? `
    <div class="field"><span class="field__label">${esc(tr('Προσαρμογή', 'Fit'))}</span>
      <div class="seg" role="group">
        <button type="button" class="seg__item" data-action="ed-fit" data-value="contain" aria-pressed="${m.fit !== 'cover'}">${esc(tr('Ολόκληρη', 'Whole picture'))}</button>
        <button type="button" class="seg__item" data-action="ed-fit" data-value="cover" aria-pressed="${m.fit === 'cover'}">${esc(tr('Γέμισμα', 'Fill'))}</button>
      </div></div>
    <div class="sliders">
      ${slider('zoom', tr('Μεγέθυνση', 'Zoom'), 50, 300)}
      ${slider('posX', tr('Θέση οριζόντια', 'Position, horizontal'), 0, 100)}
      ${slider('posY', tr('Θέση κάθετα', 'Position, vertical'), 0, 100)}
      ${slider('brightness', tr('Φωτεινότητα', 'Brightness'), 50, 150)}
      ${slider('contrast', tr('Αντίθεση', 'Contrast'), 50, 150)}
      ${slider('saturation', tr('Κορεσμός', 'Saturation'), 0, 200)}
    </div>
    <div class="row">
      <button type="button" class="btn btn--small" data-action="ed-media-reset">${icon('refresh')}${esc(tr('Επαναφορά ρυθμίσεων', 'Reset adjustments'))}</button>
      <button type="button" class="btn btn--small" data-action="ed-remove-image">${icon('trash')}${esc(tr('Αφαίρεση εικόνας', 'Remove picture'))}</button>
    </div>` : '';
  return `<fieldset class="edgroup" style="--accent:${esc(draft.style.accent)}"><legend>${esc(tr('Εικόνα', 'Picture'))}</legend>
    <div class="row">
      <label class="btn" for="ed-image-file">${icon('upload')}${esc(hasImage ? tr('Άλλη εικόνα', 'Another picture') : tr('Ανέβασε εικόνα', 'Upload a picture'))}</label>
      <input class="sr-only" type="file" id="ed-image-file" accept="image/png,image/jpeg,image/webp" data-change="ed-upload-image">
      <span class="field__hint">${esc(tr('JPG, PNG ή WebP. Μικραίνει αυτόματα και μένει στον browser σου.', 'JPG, PNG or WebP. It is scaled down and stays in your browser.'))}</span>
    </div>
    ${adjust}
    <div class="field"><span class="field__label">${esc(hasImage ? tr('Ή έτοιμο σχέδιο συσκευασίας', 'Or a built-in pack-shot') : tr('Έτοιμο σχέδιο συσκευασίας', 'Built-in pack-shot'))}</span>
      <div class="arts">${arts}</div>
      <span class="field__hint">${esc(tr('Παίρνει το χρώμα έμφασης της παλέτας, για να δείχνει το σποτ τελειωμένο και χωρίς φωτογραφία.', 'It takes the accent colour of the palette, so the spot looks finished without a photo.'))}</span></div>
  </fieldset>`;
}

function videoTips() {
  const checks = videoChecks(draft.media, draft.duration, view.orientation);
  if (!checks.length) return '';
  return `<ul class="coach__list">${checks.map((c) => `<li class="coach__item ${c.ok ? 'is-ok' : 'is-miss'}">${icon(c.ok ? 'check' : 'alert')}<div><p>${esc(L(c.msg))}</p></div></li>`).join('')}</ul>`;
}

function videoIdeaList() {
  return `<div class="field"><span class="field__label">${esc(tr('Προτάσεις για το βίντεο', 'Video ideas'))}</span>
    <div class="videoideas">${videoIdeas(draft.category).map((i) => `<div class="videoidea">
      <b>${esc(L(i.name))}</b><span class="field__hint">${esc(L(i.shots))}</span>
      <button type="button" class="btn btn--small" data-action="ed-video-idea" data-id="${i.id}">${esc(tr('Βάλε τίτλο', 'Use title'))}: «${esc(L(i.headline))}»</button>
    </div>`).join('')}</div>
    <span class="field__hint">${esc(tr('Κράτα το σύντομο, με καθαρό πλάνο και λίγο κείμενο. Ο έλεγχος κανόνων δεν «βλέπει» το βίντεο: το ελέγχει ο διαχειριστής.', 'Keep it short, clear and light on text. The rule check cannot see inside the video: the administrator reviews it.'))}</span></div>`;
}

function videoSection() {
  const m = draft.media;
  const has = Boolean(m.videoKey);
  const length = Number(m.videoLength) || 0;
  const body = has ? `
    <p class="videofile">${icon('video')}<span><b>${esc(m.videoName || 'video')}</b><small>${length ? num(length, 1) + ' ' + esc(tr('δευτ.', 's')) : ''}</small></span></p>
    <div class="formgrid formgrid--2">
      <div class="field"><label class="field__label" for="ed-trimStart">${esc(tr('Αρχή (δευτ.)', 'Start (s)'))}</label>
        <input class="input input--num" type="number" id="ed-trimStart" min="0" max="${length || 600}" step="0.5" value="${Number(m.trimStart) || 0}" data-change="ed-trim" data-key="trimStart"></div>
      <div class="field"><label class="field__label" for="ed-trimEnd">${esc(tr('Τέλος (δευτ.)', 'End (s)'))}</label>
        <input class="input input--num" type="number" id="ed-trimEnd" min="0" max="${length || 600}" step="0.5" value="${Number(m.trimEnd) || 0}" data-change="ed-trim" data-key="trimEnd"></div>
    </div>
    <span class="field__hint">${esc(tr('Το κομμάτι ανάμεσα στην αρχή και το τέλος επαναλαμβάνεται όσο διαρκεί το σποτ.', 'The part between start and end repeats for the length of the spot.'))}</span>
    <label class="switch"><input type="checkbox" id="ed-muted" ${m.muted !== false ? 'checked' : ''} data-change="ed-mute"><span>${esc(tr('Χωρίς ήχο (προτείνεται για φαρμακείο)', 'Muted (recommended in a pharmacy)'))}</span></label>
    <div class="row"><button type="button" class="btn btn--small" data-action="ed-remove-video">${icon('trash')}${esc(tr('Αφαίρεση βίντεο', 'Remove video'))}</button></div>` : '';
  return `<fieldset class="edgroup"><legend>${esc(tr('Βίντεο', 'Video'))}</legend>
    <div class="row">
      <label class="btn" for="ed-video-file">${icon('upload')}${esc(has ? tr('Άλλο βίντεο', 'Another video') : tr('Ανέβασε βίντεο', 'Upload a video'))}</label>
      <input class="sr-only" type="file" id="ed-video-file" accept="video/mp4,video/webm,video/quicktime,video/*" data-change="ed-upload-video">
      <span class="field__hint">${esc(tr('MP4 ή WebM έως 80 MB. Αποθηκεύεται μόνο σε αυτόν τον browser.', 'MP4 or WebM up to 80 MB. It is stored in this browser only.'))}</span>
    </div>
    ${body}
    <div data-region="ed-videotips">${videoTips()}</div>
    ${videoIdeaList()}
  </fieldset>`;
}

function lengthSection() {
  const radios = DURATIONS.map((d) => `<label class="seg__item"><input type="radio" name="ed-duration" id="ed-duration-${d}" value="${d}" ${Number(draft.duration) === d ? 'checked' : ''} data-change="ed-duration"><span>${d}″</span></label>`).join('');
  return `<fieldset class="edgroup"><legend>${esc(tr('Διάρκεια σποτ', 'Spot length'))}</legend>
    <div class="seg seg--block" role="radiogroup" aria-label="${esc(tr('Διάρκεια σε δευτερόλεπτα', 'Length in seconds'))}">${radios}</div>
    <span class="field__hint">${esc(tr('Η διάρκεια μπαίνει στην τιμή: 15″ κοστίζει ×1,4, 20″ ×1,8, 30″ ×2,5 σε σχέση με τα 10″.', 'Length is part of the price: 15″ costs ×1.4, 20″ ×1.8, 30″ ×2.5 compared with 10″.'))}</span>
  </fieldset>`;
}

const editorView = {
  title: () => (draft ? nameOf(draft) : tr('Στούντιο', 'Studio')),
  render(params) {
    const stored = creative(params.id);
    if (!stored || stored.companyId !== companyId()) {
      draft = null;
      return `<a class="crumb" href="#/studio">${icon('chevron-left')}${esc(tr('Στούντιο', 'Studio'))}</a>
        ${emptyState(tr('Το σποτ δεν βρέθηκε', 'Spot not found'), tr('Ίσως διαγράφηκε ή ανήκει σε άλλη εταιρεία.', 'It may have been deleted or belong to another company.'), `<a class="btn" href="#/studio">${esc(tr('Πίσω στο στούντιο', 'Back to the studio'))}</a>`)}`;
    }
    if (!draft || draft.id !== stored.id) {
      draft = structuredClone(stored);
      draft.media = { ...DEFAULT_MEDIA, ...draft.media };
      Object.assign(view, { orientation: 'landscape', playing: false, scene: 1, saved: true });
    }
    const template = templateById(draft.template);
    return `
      <a class="crumb" href="#/studio">${icon('chevron-left')}${esc(tr('Στούντιο', 'Studio'))}</a>
      <header class="edhead">
        <div class="field edhead__name">
          <label class="field__label" for="ed-name">${esc(tr('Όνομα σποτ (το βλέπεις μόνο εσύ)', 'Spot name (only you see it)'))}</label>
          <input class="input input--title" id="ed-name" type="text" value="${esc(nameOf(draft))}" data-input="ed-name" autocomplete="off">
        </div>
        <span class="edhead__saved" data-region="ed-saved" aria-live="polite">${savedLabel()}</span>
        <div class="page__actions">
          <button type="button" class="btn" data-action="studio-duplicate" data-id="${esc(draft.id)}">${icon('copy')}${esc(tr('Αντίγραφο', 'Duplicate'))}</button>
          <span data-region="ed-book">${bookButton()}</span>
        </div>
      </header>
      <div class="editor">
        <form class="editor__form" data-submit="ed-noop" novalidate>
          ${productSection()}
          ${textSection()}
          ${template.visual === 'image' ? imageSection() : ''}
          ${template.visual === 'video' ? videoSection() : ''}
          ${lookSection()}
          ${lengthSection()}
        </form>
        <div class="editor__stage">
          <div class="editor__toolbar" data-region="ed-toolbar">${toolbarHtml()}</div>
          <div class="editor__preview editor__preview--${view.orientation}" data-region="ed-preview">${previewHtml()}</div>
          ${lang() === 'en' && draft.gloss ? `<p class="spotcard__gloss"><span>In English:</span> ${esc(draft.gloss)}</p>` : ''}
        </div>
        <div class="editor__checks">
          <section class="panel checkpanel" data-region="ed-compliance">${compliancePanel()}</section>
          <section class="panel coach" data-region="ed-coach">${coachPanel()}</section>
        </div>
      </div>`;
  },
  mount(root) {
    if (draft) attachVideos(root, { play: false, missingText: tr('Το βίντεο δεν βρέθηκε σε αυτόν τον browser', 'The video was not found in this browser') });
    return () => {
      flushSave();
      clearTimeout(playTimer);
      view.playing = false;
    };
  },
};

function stopPlaying() {
  clearTimeout(playTimer);
  view.playing = false;
}

function changed({ full = false } = {}) {
  queueSave();
  if (full) {
    stopPlaying();
    refresh();
  } else {
    if (view.playing) { stopPlaying(); setRegion('ed-toolbar', toolbarHtml()); }
    updatePanels();
  }
}

onInput('ed-field', (el) => {
  draft.fields[el.dataset.key] = el.value;
  delete draft.gloss;
  setRegion('ed-count-' + el.dataset.key, wordsLabel(el.dataset.key));
  if (draft.template === 'video-motion') view.scene = { headline: 1, body: 2, cta: 3 }[el.dataset.key] || view.scene;
  changed();
  if (draft.template === 'video-motion') setRegion('ed-toolbar', toolbarHtml());
});

onInput('ed-name', (el) => { draft.name = el.value; queueSave(); });

onChange('ed-category', (el) => {
  if (!categoryAllowed(el.value)) { el.value = draft.category; return; }
  draft.category = el.value;
  if (el.value === 'awareness') Object.assign(draft.fields, { productName: '', inn: '', usage: '', eofNumber: '' });
  changed({ full: true });
});

onChange('ed-segment', (el) => { draft.segment = el.value; changed(); });

onChange('ed-template', (el) => {
  const next = templateById(el.value);
  if (!next) return;
  draft.template = next.id;
  if (next.visual === 'image' && !draft.media.imageId && !draft.media.art) draft.media.art = defaultPackshot(draft.category);
  view.scene = 1;
  changed({ full: true });
});

onChange('ed-duration', (el) => {
  draft.duration = Number(el.value);
  changed();
  setRegion('ed-toolbar', toolbarHtml());
});

on('ed-palette', (el) => {
  const p = PALETTES[Number(el.dataset.index)];
  Object.assign(draft.style, { bg: p.bg, fg: p.fg, accent: p.accent });
  changed({ full: true });
});

onInput('ed-colour', (el) => {
  draft.style[el.dataset.key] = el.value;
  changed();
  for (const s of document.querySelectorAll('.swatch')) s.setAttribute('aria-pressed', 'false');
});

on('ed-align', (el) => { draft.style.align = el.dataset.value; changed({ full: true }); });
on('ed-fit', (el) => { draft.media.fit = el.dataset.value; changed({ full: true }); });

onInput('ed-media', (el) => {
  draft.media[el.dataset.key] = Number(el.value);
  setRegion('ed-val-' + el.dataset.key, `${el.value}${el.dataset.unit}`);
  changed();
});

on('ed-media-reset', () => {
  Object.assign(draft.media, { zoom: 100, posX: 50, posY: 50, brightness: 100, contrast: 100, saturation: 100 });
  changed({ full: true });
});

on('ed-art', (el) => {
  draft.media.art = el.dataset.kind;
  draft.media.imageId = null;
  changed({ full: true });
});

onChange('ed-upload-image', async (el) => {
  const file = el.files?.[0];
  if (!file) return;
  try {
    const scaled = await scaleImage(file);
    draft.media.imageId = addImage(scaled.dataUrl);
    Object.assign(draft.media, { zoom: 100, posX: 50, posY: 50, brightness: 100, contrast: 100, saturation: 100, fit: draft.template === 'image-full' ? 'cover' : 'contain' });
    changed({ full: true });
    flushSave();
    if (!save()) { draft.media.imageId = null; flushSave(); refresh(); return; }
    toast(tr('Η εικόνα προστέθηκε.', 'The picture was added.'));
  } catch {
    toast(tr('Το αρχείο δεν είναι εικόνα που μπορεί να διαβαστεί.', 'This file is not a picture that can be read.'), 'error');
  }
  el.value = '';
});

on('ed-remove-image', () => {
  draft.media.imageId = null;
  if (!draft.media.art) draft.media.art = defaultPackshot(draft.category);
  changed({ full: true });
});

onChange('ed-upload-video', async (el) => {
  const file = el.files?.[0];
  if (!file) return;
  const previous = draft.media.videoKey;
  try {
    const stored = await storeVideo(file, nextId('vid'));
    Object.assign(draft.media, { videoKey: stored.key, videoName: stored.name, videoLength: stored.length, videoWidth: stored.width, videoHeight: stored.height, trimStart: 0, trimEnd: stored.length ? Math.min(stored.length, draft.duration) : 0 });
    changed({ full: true });
    flushSave();
    if (previous && !state.campaigns.some((c) => c.creative?.media?.videoKey === previous)) removeVideo(previous);
    toast(tr('Το βίντεο προστέθηκε.', 'The video was added.'));
  } catch (error) {
    const message = error?.message === 'too-large'
      ? tr('Το βίντεο είναι πάνω από 80 MB.', 'The video is larger than 80 MB.')
      : error?.message === 'bad-video'
        ? tr('Το αρχείο δεν είναι βίντεο που μπορεί να παίξει ο browser.', 'This file is not a video the browser can play.')
        : tr('Το βίντεο δεν μπόρεσε να αποθηκευτεί στον browser.', 'The video could not be stored in the browser.');
    toast(message, 'error');
  }
  el.value = '';
});

on('ed-remove-video', () => {
  const key = draft.media.videoKey;
  Object.assign(draft.media, { videoKey: null, videoName: '', videoLength: 0, trimStart: 0, trimEnd: 0 });
  changed({ full: true });
  flushSave();
  if (key && !state.campaigns.some((c) => c.creative?.media?.videoKey === key)) removeVideo(key);
});

on('ed-video-idea', (el) => {
  const i = videoIdeas(draft.category).find((x) => x.id === el.dataset.id);
  if (!i) return;
  Object.assign(draft.fields, { headline: L(i.headline), cta: L(i.cta) });
  delete draft.gloss;
  changed({ full: true });
  toast(tr('Ο τίτλος μπήκε στο σποτ.', 'The title was added to the spot.'));
});

onChange('ed-trim', (el) => {
  const length = Number(draft.media.videoLength) || 600;
  let value = Math.min(length, Math.max(0, Number(el.value) || 0));
  if (el.dataset.key === 'trimStart' && draft.media.trimEnd && value >= draft.media.trimEnd) value = Math.max(0, draft.media.trimEnd - 0.5);
  if (el.dataset.key === 'trimEnd' && value && value <= draft.media.trimStart) value = Math.min(length, draft.media.trimStart + 0.5);
  draft.media[el.dataset.key] = value;
  el.value = value;
  changed();
});

onChange('ed-mute', (el) => { draft.media.muted = el.checked; changed(); });

on('ed-orientation', (el) => {
  view.orientation = el.dataset.value;
  stopPlaying();
  refresh();
});

on('ed-scene', (el) => {
  view.scene = Number(el.dataset.value);
  setRegion('ed-toolbar', toolbarHtml());
  setRegion('ed-preview', previewHtml());
});

on('ed-play', () => {
  if (view.playing) stopPlaying();
  else {
    view.playing = true;
    clearTimeout(playTimer);
    playTimer = setTimeout(() => {
      view.playing = false;
      setRegion('ed-toolbar', toolbarHtml());
      setRegion('ed-preview', previewHtml());
      attachVideos(document, { play: false });
    }, draft.duration * 1000);
  }
  setRegion('ed-toolbar', toolbarHtml());
  setRegion('ed-preview', previewHtml());
  attachVideos(document, { play: view.playing });
});

on('coach-fix', (el) => {
  draft = applyFix(draft, el.dataset.fix, lang());
  delete draft.gloss;
  changed({ full: true });
  toast(tr('Η διόρθωση εφαρμόστηκε.', 'The fix was applied.'));
});

on('finding-focus', (el) => {
  const field = el.dataset.field;
  const target = document.getElementById(field === 'duration' ? `ed-duration-${draft.duration}` : field === 'video' ? 'ed-video-file' : 'ed-' + field);
  if (!target) return;
  target.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  target.focus({ preventScroll: true });
});

on('finding-remove', (el) => {
  const finding = check().findings[Number(el.dataset.index)];
  const hit = finding?.hits?.[0];
  if (!hit) return;
  draft.fields[hit.field] = removePhrase(draft.fields[hit.field], hit.start, hit.end);
  delete draft.gloss;
  changed({ full: true });
  toast(tr(`Η φράση «${hit.excerpt}» αφαιρέθηκε. Διάβασε ξανά την πρόταση.`, `The phrase "${hit.excerpt}" was removed. Read the sentence again.`), 'info');
});

on('ed-book', () => {
  flushSave();
  startWizard({ creativeId: draft.id });
});

/* ------------------------------------------------------------------ routes */

const ADVERTISER = ['advertiser'];
route('studio', { view: listView, roles: ADVERTISER, nav: 'studio' });
route('studio/new', { view: newView, roles: ADVERTISER, nav: 'studio' });
route('studio/:id', { view: editorView, roles: ADVERTISER, nav: 'studio' });

