import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CATEGORIES, checkCreative, isCompliant, categoryAllowed, mandatoryElements, requiredAttestations,
  attestationsComplete, OTC_NOTICE, OTC_BADGE, supplementNotice, REFS, removePhrase, screenedFields,
} from '../js/core/compliance.js';
import { fold, findFolded, countWords } from '../js/core/text.js';

const otc = (fields = {}, extra = {}) => ({
  category: 'otc', template: 'text-statement', duration: 15,
  fields: {
    headline: 'Πονοκέφαλος;', body: 'Ανακούφιση από τον ήπιο πόνο.', cta: 'Ρώτησε τον φαρμακοποιό σου',
    productName: 'Thalapon 500 mg', inn: 'παρακεταμόλη', usage: 'Για ενήλικες. Μην υπερβαίνετε τη συνιστώμενη δόση.',
    ...fields,
  },
  ...extra,
});
const spot = (category, fields = {}, extra = {}) => ({
  category, template: 'text-statement', duration: 10,
  fields: { headline: 'Ένα ήρεμο μήνυμα', body: '', cta: '', productName: 'Προϊόν', eofNumber: '12345/01-02-2026', ...fields },
  ...extra,
});
const codes = (result) => result.findings.map((f) => f.code);

test('text folding ignores Greek accents, case and final sigma', () => {
  assert.equal(fold('ΘΕΡΑΠΕΎΕΙ').text, 'θεραπευει');
  assert.equal(fold('Θεραπεύει').text, 'θεραπευει');
  assert.equal(fold('χωρίς').text, 'χωρισ');
  assert.equal(fold('ΧΩΡΙΣ').text, 'χωρισ');
  assert.equal(fold('προϊόν').text, 'προιον');
  assert.equal(fold('ΐ').text, 'ι');
  const hit = findFolded('Το νέο ΘΕΡΑΠΕΥΤΙΚΌ σιρόπι', /θεραπευ\S*/);
  assert.equal(hit.excerpt, 'ΘΕΡΑΠΕΥΤΙΚΌ');
  assert.equal(countWords('  δύο   λέξεις '), 2);
});

test('prescription-only medicine is blocked outright', () => {
  const r = checkCreative({ category: 'rx', fields: { headline: 'Οτιδήποτε' } });
  assert.equal(r.status, 'blocked');
  assert.equal(r.findings[0].level, 'block');
  assert.equal(r.findings[0].ref, 'rxBan');
  assert.equal(categoryAllowed('rx'), false);
  assert.equal(isCompliant({ category: 'rx', fields: {} }), false);
});

test('first-stage infant formula is blocked outright', () => {
  const r = checkCreative({ category: 'formula1', fields: {} });
  assert.equal(r.status, 'blocked');
  assert.equal(r.findings[0].ref, 'formula');
  assert.equal(categoryAllowed('formula1'), false);
});

test('all other categories may be created', () => {
  for (const id of ['otc', 'supplement', 'cosmetic', 'device', 'parapharmacy', 'awareness']) {
    assert.equal(categoryAllowed(id), true, id);
  }
  assert.equal(categoryAllowed('unknown'), false);
});

test('a clean non-prescription spot passes', () => {
  const r = checkCreative(otc());
  assert.equal(r.status, 'pass', JSON.stringify(r.findings));
  assert.ok(isCompliant(otc()));
});

test('non-prescription medicine: required fields', () => {
  const r = checkCreative(otc({ productName: '', inn: ' ', usage: '' }));
  assert.equal(r.status, 'errors');
  assert.deepEqual(codes(r).sort(), ['missing-inn', 'missing-productName', 'missing-usage']);
});

test('non-prescription medicine: at least 10 seconds', () => {
  assert.ok(codes(checkCreative(otc({}, { duration: 5 }))).includes('too-short'));
  assert.ok(!codes(checkCreative(otc({}, { duration: 10 }))).includes('too-short'));
});

test('non-prescription medicine: banned claims are errors', () => {
  const cases = {
    'otc-guarantee': ['Εγγυημένο αποτέλεσμα', 'Δρα 100%', 'ΕΓΓΥΗΜΕΝΗ ανακούφιση', 'Guaranteed relief'],
    'otc-no-side-effects': ['Χωρίς παρενέργειες', 'χωρις ανεπιθύμητες ενέργειες', 'Καμία παρενέργεια', 'No side effects'],
    'otc-superiority': ['Καλύτερο από κάθε άλλο παυσίπονο', 'Πιο αποτελεσματικό από την ασπιρίνη', 'Το Νο1 παυσίπονο', 'Better than the rest'],
    'no-doctor': ['Δεν χρειάζεται γιατρός', 'Χωρίς γιατρό', 'No need for a doctor'],
    'otc-endorsement': ['Οι γιατροί το συνιστούν', 'Φαρμακοποιοί προτείνουν', 'Συνιστάται από ειδικούς', 'Η επιλογή των φαρμακοποιών', 'Recommended by doctors', 'Το προτιμούν οι διάσημοι'],
    'otc-natural': ['Ασφαλές επειδή είναι φυσικό', '100% φυσικό', 'Safe because it is natural'],
  };
  for (const [code, texts] of Object.entries(cases)) {
    for (const text of texts) {
      const r = checkCreative(otc({ body: text }));
      assert.equal(r.status, 'errors', `${code}: ${text}`);
      assert.ok(codes(r).includes(code), `${code} expected for "${text}", got ${codes(r)}`);
      const f = r.findings.find((x) => x.code === code);
      assert.equal(f.level, 'error');
      assert.ok(REFS[f.ref], 'every finding carries a legal reference');
      assert.equal(f.field, 'body');
    }
  }
});

test('non-prescription medicine: children and price offers are warnings', () => {
  const kids = checkCreative(otc({ headline: 'Για τα παιδιά σας' }));
  assert.equal(kids.status, 'warnings');
  assert.deepEqual(codes(kids), ['otc-children']);
  const offer = checkCreative(otc({ cta: 'Προσφορά -20% αυτή την εβδομάδα' }));
  assert.equal(offer.status, 'warnings');
  assert.deepEqual(codes(offer), ['otc-price-offer']);
  assert.ok(isCompliant(otc({ headline: 'Για τα παιδιά σας' })), 'warnings do not block a booking');
});

test('the usage line of a medicine may mention ages without a children warning', () => {
  const r = checkCreative(otc({ usage: 'Για ενήλικες και παιδιά άνω των 12 ετών.' }));
  assert.equal(r.status, 'pass');
});

test('non-prescription medicine: platform adds the badge and the notice', () => {
  const m = mandatoryElements(otc());
  assert.equal(m.badge, 'Διαφήμιση φαρμάκου');
  assert.equal(m.badge, OTC_BADGE);
  assert.equal(m.notice, OTC_NOTICE);
  assert.ok(OTC_NOTICE.startsWith('ΤΟ ΥΠΟΥΡΓΕΙΟ ΥΓΕΙΑΣ ΚΑΙ Ο ΕΘΝΙΚΟΣ ΟΡΓΑΝΙΣΜΟΣ ΦΑΡΜΑΚΩΝ ΣΥΝΙΣΤΟΥΝ:'));
  assert.ok(OTC_NOTICE.endsWith('ΣΥΜΒΟΥΛΕΥΘΕΙΤΕ ΤΟ ΓΙΑΤΡΟ Ή ΤΟ ΦΑΡΜΑΚΟΠΟΙΟ ΣΑΣ.'));
  assert.ok(m.showProductLine && m.showUsage);
  assert.deepEqual(requiredAttestations('otc'), ['authorised', 'smpc', 'eofNotify']);
  assert.equal(attestationsComplete('otc', { authorised: true, smpc: true }), false);
  assert.equal(attestationsComplete('otc', { authorised: true, smpc: true, eofNotify: true }), true);
});

test('any category: text that seems to name a prescription medicine is an error', () => {
  for (const text of ['Με σεμαγλουτίδη', 'SEMAGLUTIDE για απώλεια βάρους', 'Η ινσουλίνη σας', 'Αντιβιοτικά χωρίς καθυστέρηση', 'Ρώτησε για το Ozempic', 'Συνταγογραφούμενο σκεύασμα', 'Antibiotics today']) {
    for (const category of ['otc', 'supplement', 'cosmetic', 'device', 'parapharmacy', 'awareness']) {
      const r = checkCreative(spot(category, { body: text, productName: category === 'awareness' ? '' : 'Προϊόν', inn: category === 'otc' ? 'ουσία' : '', usage: category === 'otc' ? 'Οδηγίες' : '' }));
      assert.ok(codes(r).includes('prescription-mention'), `${category}: ${text}`);
      assert.equal(r.status, 'errors');
    }
  }
});

test('"non-prescription" wording is not mistaken for a prescription medicine', () => {
  const r = checkCreative(otc({ body: 'Μη συνταγογραφούμενο φάρμακο για τον πόνο.' }));
  assert.ok(!codes(r).includes('prescription-mention'));
});

test('any category: promoting the pharmacy itself is an error', () => {
  for (const text of ['Μόνο στο φαρμακείο μας', 'Προσφορά του φαρμακείου', 'Το καλύτερο φαρμακείο της πόλης', 'Only at this pharmacy', 'Ο φαρμακοποιός μας προτείνει']) {
    for (const category of ['supplement', 'cosmetic', 'device', 'parapharmacy', 'awareness']) {
      const r = checkCreative(spot(category, { body: text, productName: category === 'awareness' ? '' : 'Προϊόν' }));
      assert.ok(codes(r).includes('pharmacy-promotion'), `${category}: ${text}`);
      assert.equal(r.findings.find((f) => f.code === 'pharmacy-promotion').ref, 'pharmacy');
    }
  }
});

test('"ask your pharmacist" is not pharmacy promotion', () => {
  for (const cta of ['Ρώτησε τον φαρμακοποιό σου', 'Ζήτησέ το στο φαρμακείο', 'Ask your pharmacist']) {
    assert.equal(checkCreative(spot('cosmetic', { cta })).status, 'pass', cta);
  }
});

test('food supplement: EOF notification number is required', () => {
  const r = checkCreative(spot('supplement', { eofNumber: '' }));
  assert.equal(r.status, 'errors');
  assert.deepEqual(codes(r), ['missing-eofNumber']);
  assert.equal(checkCreative(spot('supplement')).status, 'pass');
});

test('food supplement: disease claims and diet replacement are errors', () => {
  for (const text of ['Θεραπεύει το κρυολόγημα', 'ΘΕΡΑΠΕΙΑ για τη γρίπη', 'Προλαμβάνει τις ιώσεις', 'Για την πρόληψη της οστεοπόρωσης', 'Καταπολεμά τη γρίπη', 'Cures colds', 'Prevents flu']) {
    const r = checkCreative(spot('supplement', { headline: text }));
    assert.ok(codes(r).includes('disease-claim'), text);
    assert.equal(r.findings.find((f) => f.code === 'disease-claim').ref, 'supplement');
  }
  for (const text of ['Αντικαθιστά τη διατροφή', 'Υποκαθιστά ένα γεύμα', 'Αντί για φαγητό', 'Replaces a balanced diet']) {
    assert.ok(codes(checkCreative(spot('supplement', { body: text }))).includes('diet-replacement'), text);
  }
});

test('food supplement: authorised-style health claim wording passes', () => {
  const r = checkCreative(spot('supplement', {
    headline: 'Βιταμίνη D3 για κάθε μέρα',
    body: 'Συμβάλλει στη φυσιολογική λειτουργία του ανοσοποιητικού συστήματος.',
  }));
  assert.equal(r.status, 'pass', JSON.stringify(r.findings));
});

test('food supplement: the platform line carries the EOF number', () => {
  const m = mandatoryElements(spot('supplement', { eofNumber: '45872/12-05-2026' }));
  assert.equal(m.notice, 'Συμπλήρωμα διατροφής. Δεν υποκαθιστά μια ισορροπημένη διατροφή. Το προϊόν δεν προορίζεται για την πρόληψη, αγωγή ή θεραπεία ανθρώπινης νόσου. Αρ. γνωστ. ΕΟΦ: 45872/12-05-2026');
  assert.ok(supplementNotice('').endsWith('Αρ. γνωστ. ΕΟΦ: …'));
  assert.equal(m.badge, null);
});

test('the platform notice itself is never screened as a claim', () => {
  // The supplement notice contains "πρόληψη" and "θεραπεία"; only the advertiser's own text is screened.
  assert.equal(checkCreative(spot('supplement')).status, 'pass');
});

test('cosmetic: therapeutic claims are errors, absolute and clinical claims are warnings', () => {
  const t = checkCreative(spot('cosmetic', { headline: 'Θεραπεύει την ακμή' }));
  assert.equal(t.status, 'errors');
  assert.ok(codes(t).includes('therapeutic-claim'));
  const a = checkCreative(spot('cosmetic', { headline: 'Εξαφανίζει τις ρυτίδες για πάντα' }));
  assert.equal(a.status, 'warnings');
  assert.deepEqual(codes(a), ['absolute-claim']);
  const c = checkCreative(spot('cosmetic', { body: 'Κλινικά αποδεδειγμένη ενυδάτωση' }));
  assert.equal(c.status, 'warnings');
  assert.deepEqual(codes(c), ['clinical-claim']);
  assert.equal(checkCreative(spot('cosmetic', { headline: 'Ενυδάτωση για κάθε μέρα' })).status, 'pass');
});

test('medical device: misleading claims are errors, CE attestation is required', () => {
  const r = checkCreative(spot('device', { headline: 'Αλάνθαστη μέτρηση, 100% ακρίβεια' }));
  assert.equal(r.status, 'errors');
  assert.ok(codes(r).includes('device-misleading'));
  assert.equal(r.findings[0].ref, 'device');
  assert.ok(codes(checkCreative(spot('device', { body: 'Αντικαθιστά τον γιατρό' }))).includes('device-misleading'));
  assert.ok(codes(checkCreative(spot('device', { body: 'Δεν χρειάζεται γιατρός' }))).includes('no-doctor'));
  assert.deepEqual(requiredAttestations('device'), ['ceMarked']);
  assert.equal(checkCreative(spot('device', { headline: 'Μέτρα την πίεσή σου σωστά' })).status, 'pass');
});

test('parapharmacy: general rules, therapeutic claim is an error', () => {
  assert.equal(checkCreative(spot('parapharmacy', { headline: 'Απαλό σαπούνι για κάθε μέρα' })).status, 'pass');
  assert.equal(checkCreative(spot('parapharmacy', { headline: 'Θεραπεύει τις πληγές' })).status, 'errors');
  assert.equal(checkCreative(spot('parapharmacy', { headline: 'Θαυματουργό αποτέλεσμα' })).status, 'warnings');
});

test('health awareness: no product, no substance', () => {
  const clean = spot('awareness', { headline: 'Μέτρησες την πίεσή σου φέτος;', productName: '', eofNumber: '' });
  assert.equal(checkCreative(clean).status, 'pass');
  assert.ok(mandatoryElements(clean).supporter, 'the company appears as supporter');

  const withField = checkCreative(spot('awareness', { productName: 'Arm+' }));
  assert.ok(codes(withField).includes('awareness-product-field'));

  const substance = checkCreative(spot('awareness', { productName: '', body: 'Η παρακεταμόλη ρίχνει τον πυρετό.' }));
  assert.ok(codes(substance).includes('awareness-substance'));

  const named = checkCreative(spot('awareness', { productName: '', body: 'Δοκίμασε το Dermalia Sun.' }), { knownProducts: ['Dermalia Sun'] });
  assert.ok(codes(named).includes('awareness-product-named'));
  assert.equal(named.status, 'errors');
});

test('only text the template shows is screened', () => {
  const c = spot('cosmetic', { p1: 'Θεραπεύει τα πάντα' }); // text-statement does not show p1
  assert.deepEqual(screenedFields(c), ['headline', 'body', 'cta']);
  assert.equal(checkCreative(c).status, 'pass');
  assert.equal(checkCreative({ ...c, template: 'text-points' }).status, 'errors');
});

test('findings carry the field and the offending phrase, and it can be removed', () => {
  const c = spot('supplement', { headline: 'Ο χειμώνας Θεραπεύεται εύκολα' });
  const f = checkCreative(c).findings[0];
  assert.equal(f.field, 'headline');
  assert.equal(f.hits[0].excerpt, 'Θεραπεύεται', 'the whole word is reported');
  assert.equal(removePhrase(c.fields.headline, f.hits[0].start, f.hits[0].end), 'Ο χειμώνας εύκολα');
  const cleaned = removePhrase('Δρα 100% , πάντα', 4, 8);
  assert.equal(cleaned, 'Δρα, πάντα');
});

test('errors come before warnings and unknown category is an error', () => {
  const r = checkCreative(spot('cosmetic', { headline: 'Κλινικά αποδεδειγμένο', body: 'Θεραπεύει' }));
  assert.deepEqual(r.findings.map((f) => f.level), ['error', 'warn']);
  assert.equal(checkCreative({ category: 'nope', fields: {} }).status, 'errors');
});

test('every category and reference is complete in both languages', () => {
  for (const [id, cat] of Object.entries(CATEGORIES)) {
    assert.equal(cat.name.length, 2, id);
    assert.equal(cat.summary.length, 2, id);
    assert.ok(REFS[cat.ref], `${id} ref`);
  }
  for (const ref of Object.values(REFS)) assert.ok(ref.el && ref.en && ref.section);
});
