// The spot templates of the creative studio: which text fields each one shows and which
// kind of visual it needs. Pure data, shared by the renderer, the coach and the checker.

export const TEMPLATES = [
  {
    id: 'text-statement', kind: 'text', visual: null, fields: ['headline', 'body', 'cta'],
    name: ['Μεγάλο μήνυμα', 'Big statement'],
    hint: ['Ένας τίτλος, μία πρόταση, μία προτροπή.', 'One headline, one sentence, one call to action.'],
  },
  {
    id: 'text-points', kind: 'text', visual: null, fields: ['headline', 'p1', 'p2', 'p3', 'cta'],
    name: ['Τρία σημεία', 'Three points'],
    hint: ['Τίτλος και τρία σύντομα σημεία.', 'A headline and three short points.'],
  },
  {
    id: 'text-qa', kind: 'text', visual: null, fields: ['headline', 'body', 'cta'],
    name: ['Ερώτηση και απάντηση', 'Question and answer'],
    hint: ['Μια ερώτηση που κάνει ο πελάτης, με σύντομη απάντηση.', 'A question customers ask, with a short answer.'],
    labels: { headline: ['Ερώτηση', 'Question'], body: ['Απάντηση', 'Answer'] },
  },
  {
    id: 'image-split', kind: 'image', visual: 'image', fields: ['headline', 'body', 'cta'],
    name: ['Κείμενο και προϊόν', 'Text and product'],
    hint: ['Το κείμενο στη μία πλευρά, το προϊόν στην άλλη.', 'Text on one side, the product on the other.'],
  },
  {
    id: 'image-full', kind: 'image', visual: 'image', fields: ['headline', 'body', 'cta'],
    name: ['Εικόνα σε όλη την οθόνη', 'Full-screen image'],
    hint: ['Η εικόνα γεμίζει την οθόνη, το κείμενο μπαίνει σε λωρίδα.', 'The image fills the screen; the text sits on a band.'],
  },
  {
    id: 'image-card', kind: 'image', visual: 'image', fields: ['headline', 'body', 'cta'],
    name: ['Κάρτα προϊόντος', 'Product card'],
    hint: ['Το προϊόν στο κέντρο, λίγα λόγια από κάτω.', 'The product in the centre, a few words below.'],
  },
  {
    id: 'video-motion', kind: 'video', visual: 'image', fields: ['headline', 'body', 'cta'],
    name: ['Κινούμενο σποτ τριών σκηνών', 'Three-scene motion spot'],
    hint: ['Φτιάχνεται από το κείμενό σου, χωρίς αρχείο βίντεο.', 'Built from your text; no video file needed.'],
    labels: { headline: ['Σκηνή 1: τίτλος', 'Scene 1: headline'], body: ['Σκηνή 2: μήνυμα', 'Scene 2: message'], cta: ['Σκηνή 3: προτροπή', 'Scene 3: call to action'] },
  },
  {
    id: 'video-upload', kind: 'video', visual: 'video', fields: ['headline', 'cta'],
    name: ['Δικό σου βίντεο με λωρίδα τίτλου', 'Your video with a title band'],
    hint: ['Ανεβάζεις βίντεο· προσθέτουμε τίτλο και σήμανση.', 'Upload a video; we add the title and the notice.'],
    labels: { headline: ['Τίτλος λωρίδας', 'Band title'] },
  },
];

export const TEMPLATE_KINDS = ['text', 'image', 'video'];

export const templateById = (id) => TEMPLATES.find((t) => t.id === id) || null;

/** Message fields that a template shows on screen. Unknown template: all of them. */
export const templateFields = (id) => templateById(id)?.fields || ['headline', 'body', 'p1', 'p2', 'p3', 'cta'];

export const DEFAULT_MEDIA = Object.freeze({
  imageId: null, art: null, fit: 'contain', zoom: 100, posX: 50, posY: 50,
  brightness: 100, contrast: 100, saturation: 100,
  videoKey: null, videoName: '', videoLength: 0, videoWidth: 0, videoHeight: 0, trimStart: 0, trimEnd: 0, muted: true,
});

export const PACKSHOTS = ['box', 'bottle', 'tube', 'spray', 'blister', 'sachet', 'monitor', 'drop'];

/** A sensible built-in pack-shot for a product category. */
export const defaultPackshot = (category) =>
  ({ otc: 'box', supplement: 'bottle', cosmetic: 'tube', device: 'monitor', parapharmacy: 'spray', awareness: 'drop' }[category] || 'box');
