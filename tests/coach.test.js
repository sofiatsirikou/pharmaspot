import test from 'node:test';
import assert from 'node:assert/strict';
import { coach, applyFix, contrastRatio, bestTextColour, messageWords, hasVisual, DARK_TEXT, LIGHT_TEXT } from '../js/core/coach.js';

const base = (over = {}) => ({
  category: 'cosmetic', template: 'image-split', duration: 10,
  fields: { headline: 'Αντηλιακό και τον χειμώνα', body: 'Ανάλαφρη υφή για κάθε μέρα.', cta: 'Ρώτησε τον φαρμακοποιό σου', productName: 'Dermalia Sun' },
  style: { bg: '#FFFFFF', fg: '#12242B', accent: '#087A41' },
  media: { art: 'tube', imageId: null, videoKey: null },
  ...over,
});
const check = (result, id) => result.checks.find((c) => c.id === id);

test('a tidy spot scores 100', () => {
  const r = coach(base());
  assert.equal(r.score, 100, JSON.stringify(r.checks.filter((c) => !c.ok)));
  assert.ok(r.checks.every((c) => c.msg.length === 2));
});

test('contrast ratio follows WCAG', () => {
  assert.equal(Math.round(contrastRatio('#000000', '#FFFFFF')), 21);
  assert.equal(contrastRatio('#FFFFFF', '#FFFFFF'), 1);
  assert.ok(contrastRatio('#777777', '#FFFFFF') < 4.5);
  assert.ok(contrastRatio('#767676', '#FFFFFF') >= 4.5);
  assert.equal(bestTextColour('#FFFFFF'), DARK_TEXT);
  assert.equal(bestTextColour('#0B3A2C'), LIGHT_TEXT);
});

test('headline: at most 7 words, with a one-click fix', () => {
  const long = base({ fields: { ...base().fields, headline: 'Ένα δύο τρία τέσσερα πέντε έξι επτά οκτώ εννέα', body: 'Τέλος.' } });
  const r = coach(long);
  assert.equal(check(r, 'headline').ok, false);
  assert.equal(check(r, 'headline').fix, 'shorten-headline');
  const fixed = applyFix(long, 'shorten-headline');
  assert.equal(fixed.fields.headline, 'Ένα δύο τρία τέσσερα πέντε έξι επτά');
  assert.equal(fixed.fields.body, 'Οκτώ εννέα Τέλος.');
  assert.equal(check(coach(fixed), 'headline').ok, true);
  assert.equal(long.fields.headline.split(' ').length, 9, 'the original is not changed');
  const empty = coach(base({ fields: { ...base().fields, headline: '' } }));
  assert.equal(check(empty, 'headline').ok, false);
  assert.equal(check(empty, 'headline').fix, null);
});

test('pace: about 2 words per second of spot', () => {
  const wordy = base({ duration: 10, fields: { ...base().fields, body: Array(24).fill('λέξη').join(' ') } });
  assert.equal(messageWords(wordy), 4 + 24 + 4);
  const r = coach(wordy);
  assert.equal(check(r, 'pace').ok, false);
  assert.equal(check(r, 'pace').fix, 'extend-duration');
  const fixed = applyFix(wordy, 'extend-duration');
  assert.equal(fixed.duration, 20); // 32 words need 16 s -> next option is 20
  assert.equal(check(coach(fixed), 'pace').ok, true);
  const hopeless = base({ fields: { ...base().fields, body: Array(80).fill('λέξη').join(' ') } });
  assert.equal(check(coach(hopeless), 'pace').fix, null, 'no duration is long enough: the text must be cut');
});

test('contrast: at least 4.5:1, with a one-click fix', () => {
  const pale = base({ style: { bg: '#F2E36B', fg: '#FFFFFF', accent: '#D64545' } });
  const r = coach(pale);
  assert.equal(check(r, 'contrast').ok, false);
  const fixed = applyFix(pale, 'fix-contrast');
  assert.equal(fixed.style.fg, DARK_TEXT);
  assert.equal(check(coach(fixed), 'contrast').ok, true);
});

test('call to action: required where the template shows one', () => {
  const none = base({ fields: { ...base().fields, cta: '' } });
  assert.equal(check(coach(none), 'cta').ok, false);
  assert.equal(applyFix(none, 'add-cta').fields.cta, 'Ρώτησε τον φαρμακοποιό σου');
  assert.equal(applyFix(none, 'add-cta', 'en').fields.cta, 'Ask your pharmacist');
});

test('product named: needed for products, not for awareness spots', () => {
  const unnamed = base({ fields: { ...base().fields, productName: '' } });
  assert.equal(check(coach(unnamed), 'product').ok, false);
  assert.equal(check(coach(unnamed), 'product').field, 'productName');
  const awareness = base({ category: 'awareness', fields: { ...base().fields, productName: '' } });
  assert.equal(check(coach(awareness), 'product'), undefined);
});

test('calm tone: capitals and repeated exclamation marks', () => {
  const loud = base({ fields: { ...base().fields, headline: 'Τώρα!!', body: 'ΤΟ ΜΟΝΟ ΠΟΥ ΧΡΕΙΑΖΕΣΑΙ ΦΕΤΟΣ. ΚΑΘΕ ΜΕΡΑ.' } });
  assert.equal(check(coach(loud), 'tone').ok, false);
  const fixed = applyFix(loud, 'calm-tone');
  assert.equal(fixed.fields.headline, 'Τώρα!');
  assert.equal(fixed.fields.body, 'Το μονο που χρειαζεσαι φετος. Καθε μερα.');
  assert.equal(check(coach(fixed), 'tone').ok, true);
  // The legally required notice is in capitals, but it is not part of the advertiser's message.
  assert.equal(check(coach(base()), 'tone').ok, true);
});

test('visual: image templates need a picture, text templates do not', () => {
  const bare = base({ media: { art: null, imageId: null } });
  assert.equal(hasVisual(bare), false);
  assert.equal(check(coach(bare), 'visual').ok, false);
  const fixed = applyFix(bare, 'add-packshot');
  assert.equal(fixed.media.art, 'tube');
  assert.equal(check(coach(fixed), 'visual').ok, true);
  assert.equal(hasVisual(base({ template: 'text-statement' })), null);
  assert.equal(check(coach(base({ template: 'text-statement' })), 'visual'), undefined);
  const video = base({ template: 'video-upload', media: { videoKey: null } });
  assert.equal(check(coach(video), 'visual').ok, false);
  assert.equal(check(coach(video), 'visual').fix, null, 'a video cannot be invented');
  assert.equal(check(coach(base({ template: 'video-upload', media: { videoKey: 'v1' } })), 'visual').ok, true);
});

test('score is the weighted share of passed checks', () => {
  const messy = base({
    fields: { headline: '', body: '', cta: '', productName: '' },
    style: { bg: '#FFFFFF', fg: '#FFFFFF' },
    media: { art: null },
  });
  const r = coach(messy);
  // passes only pace (20) and tone (10) out of 100
  assert.equal(r.score, 30);
  assert.ok(r.score >= 0 && r.score <= 100);
});
