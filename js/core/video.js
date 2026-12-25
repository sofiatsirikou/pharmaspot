// Suggestions for a company's own video: ready ideas per product category and checks on
// the uploaded file. Pure functions, covered by tests/video.test.js.

const ASK = ['Ρώτησε τον φαρμακοποιό σου', 'Ask your pharmacist'];
const idea = (id, name, shots, headline) => ({ id, name, shots, headline, cta: ASK });

const COMMON = [
  idea('product', ['Το προϊόν από κοντά', 'The product up close'],
    ['Αργή κίνηση γύρω από τη συσκευασία, καθαρό φόντο, το όνομα να διαβάζεται.', 'Slow move around the pack, plain background, the name readable.'],
    ['Γνώρισε το προϊόν', 'Meet the product']),
  idea('routine', ['Μια καθημερινή στιγμή', 'An everyday moment'],
    ['Πρωινή ρουτίνα στο σπίτι, φυσικό φως, το προϊόν στο τραπέζι ή στο ράφι.', 'A morning routine at home, daylight, the product on the table or shelf.'],
    ['Μέρος της καθημερινότητάς σου', 'Part of your day']),
  idea('counter', ['Στον πάγκο του φαρμακείου', 'At the pharmacy counter'],
    ['Το προϊόν πάνω στον πάγκο και στο τέλος η προτροπή. Χωρίς πρόσωπα επαγγελματιών υγείας.', 'The product on the counter, ending on the call to action. No health professionals on camera.'],
    ['Θα το βρεις στο φαρμακείο', 'Find it at the pharmacy']),
];

const AWARENESS = [
  idea('tip', ['Μία συμβουλή υγείας', 'One health tip'],
    ['Μία απλή πράξη σε εικόνα, π.χ. ένα ποτήρι νερό που γεμίζει. Χωρίς προϊόν.', 'One simple action, such as a glass filling with water. No product.'],
    ['Θυμήθηκες να πιεις νερό;', 'Did you remember to drink water?']),
  idea('walk', ['Κίνηση κάθε μέρα', 'Move every day'],
    ['Άνθρωποι που περπατούν σε πάρκο, ήρεμοι ρυθμοί, μεγάλα πλάνα.', 'People walking in a park, calm pace, wide shots.'],
    ['Λίγο περπάτημα κάθε μέρα', 'A short walk every day']),
  idea('check', ['Υπενθύμιση ελέγχου', 'A check-up reminder'],
    ['Ένα ημερολόγιο με σημειωμένη ημερομηνία. Χωρίς προϊόν ή θεραπεία.', 'A calendar with a marked date. No product or treatment.'],
    ['Πότε έκανες τελευταία φορά έλεγχο;', 'When was your last check-up?']),
];

export const videoIdeas = (category) => (category === 'awareness' ? AWARENESS : COMMON);

/**
 * Checks on the uploaded file, for the spot length and the previewed screen orientation.
 * @returns {{id:string, ok:boolean, msg:string[]}[]}
 */
export function videoChecks(media, duration, orientation) {
  if (!media?.videoKey) return [];
  const out = [];
  const add = (id, ok, good, bad) => out.push({ id, ok, msg: ok ? good : bad });
  const length = Number(media.videoLength) || 0;
  if (length) {
    const start = Number(media.trimStart) || 0;
    const part = (Number(media.trimEnd) || length) - start;
    const secs = Math.round(part * 10) / 10;
    add('length', part >= duration - 0.5 && part <= duration + 0.5,
      [`Το κομμάτι ταιριάζει με το σποτ των ${duration}″.`, `The clip fits the ${duration}″ spot.`],
      part < duration
        ? [`Το κομμάτι είναι ${secs}″ και θα επαναληφθεί για να γεμίσει τα ${duration}″.`, `The clip is ${secs}″ and will repeat to fill ${duration}″.`]
        : [`Το κομμάτι είναι ${secs}″, το σποτ ${duration}″: το τέλος δεν θα παιχτεί.`, `The clip is ${secs}″, the spot ${duration}″: the end will not play.`]);
  }
  const w = Number(media.videoWidth) || 0;
  const h = Number(media.videoHeight) || 0;
  if (w && h) {
    add('shape', (w >= h) === (orientation === 'landscape'),
      ['Το σχήμα του βίντεο ταιριάζει με την οθόνη της προεπισκόπησης.', 'The video shape matches the previewed screen.'],
      ['Το σχήμα διαφέρει από την οθόνη της προεπισκόπησης: θα κοπούν άκρες.', 'The shape differs from the previewed screen: edges will be cut.']);
    add('size', Math.min(w, h) >= 720,
      [`Καλή ανάλυση (${w}×${h}).`, `Good resolution (${w}×${h}).`],
      [`Χαμηλή ανάλυση (${w}×${h}). Προτείνεται τουλάχιστον 720p.`, `Low resolution (${w}×${h}). At least 720p is recommended.`]);
  }
  add('sound', media.muted !== false,
    ['Χωρίς ήχο: σωστό για φαρμακείο. Βάλε το μήνυμα και ως κείμενο.', 'No sound: right for a pharmacy. Put the message in text too.'],
    ['Ο ήχος μπορεί να ενοχλεί στο φαρμακείο. Προτείνεται σίγαση.', 'Sound may disturb a pharmacy. Muting is recommended.']);
  return out;
}
