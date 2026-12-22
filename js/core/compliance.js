// Compliance engine: screens a spot against Greek and EU advertising rules for products
// sold in pharmacies. Pure functions, covered by tests/compliance.test.js.
//
// It is a screening aid. It catches wording that the rules name explicitly; it cannot
// judge context, so the advertiser stays responsible and legal review is still needed.

import { fold, filled } from './text.js';
import { templateFields } from './templates.js';

/** Short legal references. `section` points to the matching part of the Legal framework page. */
export const REFS = {
  rxBan: {
    section: 'rx',
    el: 'ΚΥΑ ΔΥΓ3α/Γ.Π. 32221/2013 άρθ. 120 παρ. 1, Οδηγία 2001/83/ΕΚ άρθ. 88',
    en: 'JMD 32221/2013 Art. 120(1), Directive 2001/83/EC Art. 88',
  },
  adDefinition: {
    section: 'rx',
    el: 'ΚΥΑ 32221/2013 άρθ. 118 (ορισμός διαφήμισης), Οδηγία 2001/83/ΕΚ άρθ. 86',
    en: 'JMD 32221/2013 Art. 118 (definition of advertising), Directive 2001/83/EC Art. 86',
  },
  otcContent: {
    section: 'otc',
    el: 'ΚΥΑ 32221/2013 άρθ. 121, Οδηγία 2001/83/ΕΚ άρθ. 89, ΥΑ Υ6α/οικ. 22261/2002',
    en: 'JMD 32221/2013 Art. 121, Directive 2001/83/EC Art. 89, MD Y6a/22261/2002',
  },
  otcBanned: {
    section: 'otc',
    el: 'ΚΥΑ 32221/2013 άρθ. 122, Οδηγία 2001/83/ΕΚ άρθ. 90',
    en: 'JMD 32221/2013 Art. 122, Directive 2001/83/EC Art. 90',
  },
  otcNotify: {
    section: 'otc',
    el: 'ΚΥΑ 32221/2013 άρθ. 119 και 130, εγκύκλιοι ΕΟΦ 16427/2017 και 44787/2017',
    en: 'JMD 32221/2013 Arts. 119 and 130, EOF circulars 16427/2017 and 44787/2017',
  },
  supplement: {
    section: 'supplement',
    el: 'Οδηγία 2002/46/ΕΚ άρθ. 6, Καν. (ΕΚ) 1924/2006, Καν. (ΕΕ) 1169/2011 άρθ. 7',
    en: 'Directive 2002/46/EC Art. 6, Reg. (EC) 1924/2006, Reg. (EU) 1169/2011 Art. 7',
  },
  cosmetic: {
    section: 'cosmetic',
    el: 'Καν. (ΕΚ) 1223/2009 άρθ. 20, Καν. (ΕΕ) 655/2013',
    en: 'Reg. (EC) 1223/2009 Art. 20, Reg. (EU) 655/2013',
  },
  device: {
    section: 'device',
    el: 'Καν. (ΕΕ) 2017/745 άρθ. 7',
    en: 'Reg. (EU) 2017/745 Art. 7',
  },
  formula: {
    section: 'formula',
    el: 'Κατ’ εξουσιοδότηση Καν. (ΕΕ) 2016/127 άρθ. 10',
    en: 'Delegated Reg. (EU) 2016/127 Art. 10',
  },
  general: {
    section: 'general',
    el: 'Ν. 2251/1994 άρθ. 9α επ. (αθέμιτες εμπορικές πρακτικές), Οδηγία 2005/29/ΕΚ',
    en: 'Law 2251/1994 Arts. 9a ff. (unfair commercial practices), Directive 2005/29/EC',
  },
  pharmacy: {
    section: 'pharmacy',
    el: 'ΠΔ 340/1993 (Κώδικας Φαρμακευτικής Δεοντολογίας) άρθ. 25',
    en: 'PD 340/1993 (Code of Pharmaceutical Ethics) Art. 25',
  },
};

export const OTC_NOTICE =
  'ΤΟ ΥΠΟΥΡΓΕΙΟ ΥΓΕΙΑΣ ΚΑΙ Ο ΕΘΝΙΚΟΣ ΟΡΓΑΝΙΣΜΟΣ ΦΑΡΜΑΚΩΝ ΣΥΝΙΣΤΟΥΝ: ΔΙΑΒΑΣΤΕ ΠΡΟΣΕΚΤΙΚΑ ΤΙΣ ΟΔΗΓΙΕΣ ΧΡΗΣΗΣ. ΣΥΜΒΟΥΛΕΥΘΕΙΤΕ ΤΟ ΓΙΑΤΡΟ Ή ΤΟ ΦΑΡΜΑΚΟΠΟΙΟ ΣΑΣ.';

export const OTC_BADGE = 'Διαφήμιση φαρμάκου';

export const supplementNotice = (eofNumber) =>
  'Συμπλήρωμα διατροφής. Δεν υποκαθιστά μια ισορροπημένη διατροφή. Το προϊόν δεν προορίζεται για την πρόληψη, αγωγή ή θεραπεία ανθρώπινης νόσου. Αρ. γνωστ. ΕΟΦ: ' +
  (filled(eofNumber) ? String(eofNumber).trim() : '…');

/** Product categories. `allowed: false` means a spot of that category cannot be created at all. */
export const CATEGORIES = {
  otc: {
    allowed: true,
    name: ['Φάρμακο χωρίς συνταγή (ΜΗΣΥΦΑ)', 'Non-prescription medicine (OTC)'],
    short: ['ΜΗΣΥΦΑ', 'OTC medicine'],
    summary: [
      'Επιτρέπεται με όρους: ονομασία, δραστική ουσία, πληροφορίες ορθής χρήσης, υποχρεωτική σήμανση και κοινοποίηση στον ΕΟΦ.',
      'Allowed with conditions: name, active substance, information for correct use, the mandatory notice and notification to EOF.',
    ],
    required: ['productName', 'inn', 'usage'],
    attestations: ['authorised', 'smpc', 'eofNotify'],
    minDuration: 10,
    ref: 'otcContent',
  },
  supplement: {
    allowed: true,
    name: ['Συμπλήρωμα διατροφής', 'Food supplement'],
    short: ['Συμπλήρωμα', 'Supplement'],
    summary: [
      'Επιτρέπεται. Χρειάζεται αριθμό γνωστοποίησης ΕΟΦ. Όχι ισχυρισμοί πρόληψης ή θεραπείας νόσου.',
      'Allowed. Needs the EOF notification number. No claims to prevent, treat or cure disease.',
    ],
    required: ['eofNumber'],
    attestations: ['supplementNotified', 'claimsAuthorised'],
    ref: 'supplement',
  },
  cosmetic: {
    allowed: true,
    name: ['Καλλυντικό', 'Cosmetic'],
    short: ['Καλλυντικό', 'Cosmetic'],
    summary: [
      'Επιτρέπεται. Όχι θεραπευτικοί ισχυρισμοί. Οι απόλυτοι ισχυρισμοί θέλουν τεκμηρίωση.',
      'Allowed. No therapeutic claims. Absolute claims need evidence.',
    ],
    required: [],
    attestations: ['claimsEvidence'],
    ref: 'cosmetic',
  },
  device: {
    allowed: true,
    name: ['Ιατροτεχνολογικό προϊόν', 'Medical device'],
    short: ['Ιατροτεχνολογικό', 'Medical device'],
    summary: [
      'Επιτρέπεται με σήμανση CE. Όχι παραπλανητικοί ισχυρισμοί για χρήση, ασφάλεια ή επιδόσεις.',
      'Allowed with CE marking. No misleading claims on purpose, safety or performance.',
    ],
    required: [],
    attestations: ['ceMarked'],
    ref: 'device',
  },
  parapharmacy: {
    allowed: true,
    name: ['Παραφαρμακευτικό προϊόν', 'Parapharmacy product'],
    short: ['Παραφαρμακευτικό', 'Parapharmacy'],
    summary: [
      'Επιτρέπεται με τους γενικούς κανόνες: το μήνυμα δεν πρέπει να παραπλανά.',
      'Allowed under the general rules: the message must not mislead.',
    ],
    required: [],
    attestations: ['truthful'],
    ref: 'general',
  },
  awareness: {
    allowed: true,
    name: ['Ενημέρωση για θέμα υγείας, χωρίς προϊόν', 'Health awareness, no product'],
    short: ['Ενημέρωση υγείας', 'Health awareness'],
    summary: [
      'Επιτρέπεται μόνο αν δεν αναφέρει προϊόν ή δραστική ουσία. Η εταιρεία εμφανίζεται ως υποστηρικτής.',
      'Allowed only if it names no product or substance. The company appears as supporter.',
    ],
    required: [],
    attestations: ['noProduct'],
    ref: 'adDefinition',
  },
  rx: {
    allowed: false,
    name: ['Συνταγογραφούμενο φάρμακο', 'Prescription-only medicine'],
    short: ['Συνταγογραφούμενο', 'Prescription-only'],
    summary: [
      'Απαγορεύεται η διαφήμιση στο κοινό, άμεση ή έμμεση. Δεν μπορεί να δημιουργηθεί σποτ.',
      'Advertising to the public is banned, direct or indirect. A spot cannot be created.',
    ],
    required: [],
    attestations: [],
    ref: 'rxBan',
  },
  formula1: {
    allowed: false,
    name: ['Βρεφικό γάλα 1ης βρεφικής ηλικίας', 'Infant formula (first stage)'],
    short: ['Βρεφικό γάλα', 'Infant formula'],
    summary: [
      'Η διαφήμιση περιορίζεται σε έντυπα βρεφικής φροντίδας και επιστημονικά έντυπα. Δεν μπορεί να δημιουργηθεί σποτ.',
      'Advertising is restricted to baby-care and scientific publications. A spot cannot be created.',
    ],
    required: [],
    attestations: [],
    ref: 'formula',
  },
};

export const CATEGORY_IDS = Object.keys(CATEGORIES);
export const ALLOWED_CATEGORY_IDS = CATEGORY_IDS.filter((id) => CATEGORIES[id].allowed);

export const FIELD_LABELS = {
  productName: ['Ονομασία προϊόντος', 'Product name'],
  inn: ['Δραστική ουσία', 'Active substance'],
  usage: ['Πληροφορίες ορθής χρήσης', 'Information for correct use'],
  eofNumber: ['Αριθμός γνωστοποίησης ΕΟΦ', 'EOF notification number'],
  headline: ['Τίτλος', 'Headline'],
  body: ['Κείμενο', 'Text'],
  cta: ['Προτροπή', 'Call to action'],
  p1: ['Σημείο 1', 'Point 1'],
  p2: ['Σημείο 2', 'Point 2'],
  p3: ['Σημείο 3', 'Point 3'],
};

export const ATTESTATIONS = {
  authorised: [
    'Το προϊόν έχει άδεια κυκλοφορίας και χορηγείται χωρίς ιατρική συνταγή.',
    'The product is authorised and supplied without a prescription.',
  ],
  smpc: [
    'Το περιεχόμενο συμφωνεί με την Περίληψη Χαρακτηριστικών του Προϊόντος (ΠΧΠ).',
    'The content matches the Summary of Product Characteristics (SmPC).',
  ],
  eofNotify: [
    'Η εταιρεία θα κοινοποιήσει τη διαφήμιση στον ΕΟΦ.',
    'The company will notify the advertisement to EOF.',
  ],
  supplementNotified: [
    'Το συμπλήρωμα έχει γνωστοποιηθεί στον ΕΟΦ με τον αριθμό που δηλώθηκε.',
    'The supplement is notified to EOF under the number given.',
  ],
  claimsAuthorised: [
    'Οι ισχυρισμοί υγείας περιλαμβάνονται στον εγκεκριμένο κατάλογο της ΕΕ.',
    'The health claims used are on the EU authorised list.',
  ],
  claimsEvidence: [
    'Υπάρχει τεκμηρίωση για κάθε ισχυρισμό του προϊόντος.',
    'Evidence exists for every claim made about the product.',
  ],
  ceMarked: [
    'Το προϊόν φέρει σήμανση CE και το μήνυμα συμφωνεί με την προβλεπόμενη χρήση του.',
    'The product is CE marked and the message matches its intended purpose.',
  ],
  truthful: [
    'Το περιεχόμενο είναι ακριβές και δεν παραπλανά τον καταναλωτή.',
    'The content is accurate and does not mislead consumers.',
  ],
  noProduct: [
    'Το μήνυμα δεν αναφέρει ούτε υπονοεί συγκεκριμένο προϊόν ή θεραπεία.',
    'The message neither names nor implies a specific product or treatment.',
  ],
};

// Fields whose text appears on screen and is therefore screened.
export const TEXT_FIELDS = ['headline', 'body', 'p1', 'p2', 'p3', 'cta', 'usage'];
const MESSAGE_FIELDS = ['headline', 'body', 'p1', 'p2', 'p3', 'cta'];

const PRODUCT_CATEGORIES = ['otc', 'supplement', 'cosmetic', 'device', 'parapharmacy'];

// Patterns run on folded text: lower case, no accents, final sigma as "σ".
const RULES = [
  {
    code: 'pharmacy-promotion',
    level: 'error',
    categories: '*',
    ref: 'pharmacy',
    pattern:
      /φαρμακειο μασ|φαρμακοποιοσ μασ|(?:προσφορ|εκπτωσ)\S* (?:του|στο|απο το|σε αυτο το) φαρμακει|μονο σε αυτο το φαρμακειο|καλυτερο φαρμακειο|φαρμακειο τησ γειτονιασ σασ|\bour pharmacy\b|\bthis pharmacy'?s? (?:offer|discount|deal)|\bonly at this pharmacy\b|\bbest pharmacy\b|\bpharmacy (?:offer|discount|deal)s?\b/,
    msg: [
      'Το μήνυμα προβάλλει το ίδιο το φαρμακείο ή προσφορές του. Το σποτ αφορά μόνο το προϊόν.',
      'The message promotes the pharmacy itself or its offers. The spot may only be about the product.',
    ],
  },
  {
    code: 'prescription-mention',
    level: 'error',
    categories: '*',
    ref: 'rxBan',
    pattern:
      /σεμαγλουτιδ|semaglutide|λιραγλουτιδ|liraglutide|τιρζεπατιδ|tirzepatide|ινσουλιν|\binsulin|αντιβιοτικ|antibiotic|αμοξικιλλιν|amoxicillin|αζιθρομυκιν|azithromycin|κορτιζον|cortisone|κορτικοστεροειδ|corticosteroid|αντικαταθλιπτικ|antidepressant|αγχολυτικ|βενζοδιαζεπιν|benzodiazepine|οπιοειδ|\bopioid|\bozempic\b|\bwegovy\b|\bmounjaro\b|\bsaxenda\b|\bxanax\b|(?<!μη )συνταγογραφουμεν|με ιατρικη συνταγη|με συνταγη γιατρου|prescription[- ]only|\bon prescription\b/,
    msg: [
      'Πιθανή αναφορά σε συνταγογραφούμενο φάρμακο ή δραστική ουσία. Απαγορεύεται και η έμμεση προβολή.',
      'Possible mention of a prescription medicine or active substance. Indirect promotion is banned too.',
    ],
  },

  // Non-prescription medicines
  {
    code: 'otc-guarantee',
    level: 'error',
    categories: ['otc'],
    ref: 'otcBanned',
    pattern: /εγγυημεν|εγγυ(?:αται|ομαστε)|100\s?%|σιγουρ\S* αποτελεσμα|guarantee/,
    msg: [
      'Το μήνυμα υπονοεί εγγυημένο αποτέλεσμα. Δεν επιτρέπεται σε διαφήμιση φαρμάκου.',
      'The message suggests a guaranteed effect. Not allowed in a medicine advertisement.',
    ],
  },
  {
    code: 'otc-no-side-effects',
    level: 'error',
    categories: ['otc'],
    ref: 'otcBanned',
    pattern: /χωρισ παρενεργει|χωρισ ανεπιθυμητ|καμ{1,2}ια παρενεργεια|δεν εχει παρενεργει|no side[- ]effects?|side[- ]effect[- ]free/,
    msg: [
      'Το μήνυμα υπονοεί ότι δεν υπάρχουν ανεπιθύμητες ενέργειες.',
      'The message suggests there are no side effects.',
    ],
  },
  {
    code: 'otc-superiority',
    level: 'error',
    categories: ['otc'],
    ref: 'otcBanned',
    pattern:
      /καλυτερ\S* απο|ανωτερ\S* απο|πιο αποτελεσματικ\S* απο|πιο ισχυρ\S* απο|το νο\.? ?1\b|νουμερο ενα|\bbetter than\b|\bmore effective than\b|\bstronger than\b|\bno\.? ?1\b|#1\b/,
    msg: [
      'Σύγκριση ανωτερότητας με άλλη θεραπεία ή φάρμακο. Δεν επιτρέπεται.',
      'Claim of superiority over another treatment or medicine. Not allowed.',
    ],
  },
  {
    code: 'no-doctor',
    level: 'error',
    categories: ['otc', 'device'],
    ref: 'otcBanned',
    pattern:
      /δεν χρειαζεται (?:ο )?γιατρ|δεν χρειαζεσαι γιατρ|χωρισ (?:επισκεψη σε )?γιατρο|ξεχαστε τον γιατρο|αντι για γιατρο|no need (?:for|to see) a doctor|without (?:seeing )?a doctor/,
    msg: [
      'Το μήνυμα παρουσιάζει την ιατρική συμβουλή ως περιττή.',
      'The message presents medical advice as unnecessary.',
    ],
  },
  {
    code: 'otc-endorsement',
    level: 'error',
    categories: ['otc'],
    ref: 'otcBanned',
    pattern:
      /(?:γιατροι|φαρμακοποιοι|ειδικοι|επιστημονεσ) (?:το )?(?:συνιστουν|προτεινουν|εμπιστευονται)|(?:συνιστ(?:αται|ωμενο)|προτεινεται) απο (?:\S+ )?(?:γιατρ|φαρμακοποι|ειδικ|επιστημον)|επιλογη των (?:γιατρων|φαρμακοποιων)|διασημ|\brecommended by\b|\b(?:doctors|pharmacists|experts) recommend|celebrit/,
    msg: [
      'Επίκληση σύστασης γιατρών, φαρμακοποιών ή διασήμων. Δεν επιτρέπεται.',
      'Recommendation by doctors, pharmacists or celebrities. Not allowed.',
    ],
  },
  {
    code: 'otc-natural',
    level: 'error',
    categories: ['otc'],
    ref: 'otcBanned',
    pattern:
      /ασφαλεσ (?:επειδη|γιατι|αφου) ειναι φυσικ|φυσικο,? (?:αρα|επομενωσ) ασφαλεσ|100\s?% φυσικ|safe because (?:it is|it's) natural|natural,? so (?:it is |it's )?safe/,
    msg: [
      'Η ασφάλεια αποδίδεται στο ότι το προϊόν είναι «φυσικό». Δεν επιτρέπεται.',
      'Safety is attributed to the product being "natural". Not allowed.',
    ],
  },
  {
    code: 'otc-children',
    level: 'warn',
    categories: ['otc'],
    fields: MESSAGE_FIELDS,
    ref: 'otcBanned',
    pattern: /παιδι|παιδακι|πιτσιρικ|\bkids?\b|\bchildren\b/,
    msg: [
      'Η διαφήμιση φαρμάκου δεν απευθύνεται κυρίως σε παιδιά. Βεβαιώσου ότι μιλάς στους γονείς.',
      'A medicine advertisement must not be aimed mainly at children. Make sure it addresses parents.',
    ],
  },
  {
    code: 'otc-price-offer',
    level: 'warn',
    categories: ['otc'],
    ref: 'general',
    pattern: /προσφορ|εκπτωσ|-\s?\d{1,2}\s?%|1\s?\+\s?1|δωρο(?![α-ω])|μιση τιμη|\bdiscount|\bspecial offer\b|% off\b/,
    msg: [
      'Προσφορά τιμής σε φάρμακο. Θέλει νομικό έλεγχο πριν προβληθεί.',
      'Price offer on a medicine. It needs legal review before it airs.',
    ],
  },

  // Supplements, cosmetics and parapharmacy must not sound like medicines
  {
    code: 'disease-claim',
    level: 'error',
    categories: ['supplement'],
    ref: 'supplement',
    pattern: /θεραπευ|θεραπεια|(?<![α-ω])ιαση(?![α-ω])|(?<![α-ω])ιαται(?![α-ω])|γιατρευ|προλαμβανει|προληψη τ|καταπολεμα|\bcures?\b|\btreats?\b|\bheals?\b|\bprevents?\b/,
    msg: [
      'Ισχυρισμός πρόληψης, αγωγής ή θεραπείας νόσου. Τα συμπληρώματα δεν επιτρέπεται να τον κάνουν.',
      'Claim to prevent, treat or cure disease. Supplements may not make it.',
    ],
  },
  {
    code: 'diet-replacement',
    level: 'error',
    categories: ['supplement'],
    ref: 'supplement',
    pattern:
      /αντικαθιστα (?:τη |την |ενα |το )?(?:ισορροπημενη )?(?:διατροφη|γευμα|φαγητο)|υποκαθιστα (?:τη |την |ενα |το )?(?:ισορροπημενη )?(?:διατροφη|γευμα|φαγητο)|αντι για (?:φαγητο|γευμα)|replaces? (?:a |your )?(?:balanced )?(?:meal|diet)|instead of (?:a )?(?:meal|food)/,
    msg: [
      'Το συμπλήρωμα παρουσιάζεται ως υποκατάστατο ισορροπημένης διατροφής.',
      'The supplement is presented as a substitute for a balanced diet.',
    ],
  },
  {
    code: 'therapeutic-claim',
    level: 'error',
    categories: ['cosmetic', 'parapharmacy'],
    ref: 'cosmetic',
    pattern: /θεραπευ|θεραπεια|(?<![α-ω])ιαση(?![α-ω])|(?<![α-ω])ιαται(?![α-ω])|γιατρευ|\bcures?\b|\btreats?\b|\bheals?\b/,
    msg: [
      'Θεραπευτικός ισχυρισμός. Μόνο τα φάρμακα επιτρέπεται να υπόσχονται θεραπεία.',
      'Therapeutic claim. Only medicines may promise to treat.',
    ],
  },
  {
    code: 'absolute-claim',
    level: 'warn',
    categories: ['cosmetic', 'supplement', 'parapharmacy'],
    ref: 'cosmetic',
    pattern: /100\s?%|εγγυημεν|μονιμ\S* αποτελεσμα|για παντα|θαυματουργ|εξαφανιζει|miracle|guarantee|\bforever\b|\bpermanent/,
    msg: [
      'Απόλυτος ισχυρισμός. Χωρίς τεκμηρίωση θεωρείται παραπλανητικός.',
      'Absolute claim. Without evidence it counts as misleading.',
    ],
  },
  {
    code: 'clinical-claim',
    level: 'warn',
    categories: ['cosmetic', 'supplement', 'parapharmacy', 'device'],
    ref: 'cosmetic',
    pattern:
      /κλινικα (?:αποδεδειγμεν|ελεγμεν|δοκιμασμεν)|δερματολογικα ελεγμεν|επιστημονικα αποδεδειγμεν|clinically (?:proven|tested)|dermatologically tested|scientifically proven/,
    msg: [
      'Ο ισχυρισμός «κλινικά αποδεδειγμένο» θέλει διαθέσιμη μελέτη που τον στηρίζει.',
      'A "clinically proven" claim needs an available study to back it.',
    ],
  },

  // Medical devices
  {
    code: 'device-misleading',
    level: 'error',
    categories: ['device'],
    ref: 'device',
    pattern:
      /100\s?%|αλανθαστ|ποτε λαθοσ|αντικαθιστα τον γιατρο|χωρισ κινδυνο|κανενασ κινδυνοσ|θεραπευει (?:καθε|ολεσ|ολα)|εγγυημεν|θαυματουργ|infallible|never wrong|replaces (?:your|the|a) doctor|risk[- ]free|\bno risk\b|guarantee|miracle/,
    msg: [
      'Παραπλανητικός ισχυρισμός για τις επιδόσεις ή την ασφάλεια του προϊόντος.',
      'Misleading claim about the performance or safety of the device.',
    ],
  },

  // Health awareness: no substance may be named
  {
    code: 'awareness-substance',
    level: 'error',
    categories: ['awareness'],
    ref: 'adDefinition',
    pattern:
      /παρακεταμολ|ιβουπροφαιν|ασπιριν|ακετυλοσαλικυλικ|δικλοφενακ|λοραταδιν|σετιριζιν|ξυλομεταζολιν|ομεπραζολ|λοπεραμιδ|paracetamol|ibuprofen|aspirin|diclofenac|loratadine|cetirizine|xylometazoline|omeprazole|loperamide/,
    msg: [
      'Το ενημερωτικό μήνυμα αναφέρει δραστική ουσία. Τότε παύει να είναι ενημέρωση και γίνεται διαφήμιση.',
      'The awareness message names an active substance. It then stops being information and becomes advertising.',
    ],
  },
];

const WORD_CHAR = /[\p{L}\p{N}%]/u;
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Text fields of a creative that end up on screen: what its template shows, plus the usage line of a medicine. */
export function screenedFields(creative) {
  const shown = templateFields(creative.template);
  return TEXT_FIELDS.filter((f) => shown.includes(f) || (f === 'usage' && creative.category === 'otc'));
}

function scanFields(creative, pattern, fields) {
  const hits = [];
  const values = creative.fields || {};
  const onScreen = screenedFields(creative);
  for (const field of fields) {
    if (!onScreen.includes(field)) continue;
    if (!filled(values[field])) continue;
    const { text, map, source } = fold(values[field]);
    const m = pattern.exec(text);
    if (!m || !m[0]) continue;
    // Widen the match to whole words, so the phrase shown to the user reads naturally.
    let start = map[m.index];
    let end = map[m.index + m[0].length - 1] + 1;
    while (start > 0 && WORD_CHAR.test(source[start - 1])) start--;
    while (end < source.length && WORD_CHAR.test(source[end])) end++;
    hits.push({ field, start, end, excerpt: source.slice(start, end) });
  }
  return hits;
}

/**
 * Elements the platform puts on the spot by itself. The advertiser cannot remove them.
 * @returns {{badge:string|null, notice:string|null, supporter:boolean, showProductLine:boolean, showUsage:boolean}}
 */
export function mandatoryElements(creative) {
  const fields = creative.fields || {};
  switch (creative.category) {
    case 'otc':
      return { badge: OTC_BADGE, notice: OTC_NOTICE, supporter: false, showProductLine: true, showUsage: true };
    case 'supplement':
      return { badge: null, notice: supplementNotice(fields.eofNumber), supporter: false, showProductLine: false, showUsage: false };
    case 'awareness':
      return { badge: null, notice: null, supporter: true, showProductLine: false, showUsage: false };
    default:
      return { badge: null, notice: null, supporter: false, showProductLine: false, showUsage: false };
  }
}

/**
 * Screen one creative.
 * @param creative {category, duration, fields}
 * @param context {{knownProducts?: string[]}} product names of the same company, used for awareness spots
 * @returns {{status:'blocked'|'errors'|'warnings'|'pass', findings:object[], errors:number, warnings:number}}
 */
export function checkCreative(creative, context = {}) {
  const category = CATEGORIES[creative?.category];
  const findings = [];

  if (!category) {
    findings.push({
      level: 'error', code: 'no-category', ref: 'general',
      msg: ['Διάλεξε κατηγορία προϊόντος.', 'Choose a product category.'],
    });
    return summarise(findings);
  }

  if (!category.allowed) {
    findings.push({ level: 'block', code: 'category-banned', ref: category.ref, msg: category.summary });
    return summarise(findings);
  }

  const fields = creative.fields || {};

  for (const key of category.required) {
    if (!filled(fields[key])) {
      findings.push({
        level: 'error', code: 'missing-' + key, field: key, ref: category.ref,
        msg: [`Λείπει: ${FIELD_LABELS[key][0]}.`, `Missing: ${FIELD_LABELS[key][1]}.`],
      });
    }
  }

  if (category.minDuration && (Number(creative.duration) || 0) < category.minDuration) {
    findings.push({
      level: 'error', code: 'too-short', field: 'duration', ref: 'otcContent',
      msg: [
        `Το σποτ φαρμάκου διαρκεί τουλάχιστον ${category.minDuration} δευτερόλεπτα, για να διαβάζεται η σήμανση.`,
        `A medicine spot lasts at least ${category.minDuration} seconds, so the notice can be read.`,
      ],
    });
  }

  if (creative.category === 'awareness') {
    for (const key of ['productName', 'inn']) {
      if (filled(fields[key])) {
        findings.push({
          level: 'error', code: 'awareness-product-field', field: key, ref: 'adDefinition',
          msg: [
            `Το ενημερωτικό μήνυμα δεν έχει ${key === 'inn' ? 'δραστική ουσία' : 'προϊόν'}. Άδειασε το πεδίο.`,
            `An awareness message has no ${key === 'inn' ? 'active substance' : 'product'}. Clear the field.`,
          ],
        });
      }
    }
    const names = (context.knownProducts || [])
      .map((n) => fold(n).text.trim())
      .filter((n) => n.length >= 4);
    if (names.length) {
      const pattern = new RegExp(names.map(escapeRegExp).join('|'));
      const hits = scanFields(creative, pattern, MESSAGE_FIELDS);
      if (hits.length) {
        findings.push({
          level: 'error', code: 'awareness-product-named', ref: 'adDefinition', field: hits[0].field, hits,
          msg: [
            'Το ενημερωτικό μήνυμα αναφέρει προϊόν της εταιρείας. Τότε είναι διαφήμιση προϊόντος.',
            'The awareness message names one of the company’s products. That makes it a product advertisement.',
          ],
        });
      }
    }
  }

  for (const rule of RULES) {
    if (rule.categories !== '*' && !rule.categories.includes(creative.category)) continue;
    const hits = scanFields(creative, rule.pattern, rule.fields || TEXT_FIELDS);
    if (hits.length) {
      findings.push({ level: rule.level, code: rule.code, ref: rule.ref, msg: rule.msg, field: hits[0].field, hits });
    }
  }

  return summarise(findings);
}

function summarise(findings) {
  const blocked = findings.some((f) => f.level === 'block');
  const errors = findings.filter((f) => f.level === 'error').length;
  const warnings = findings.filter((f) => f.level === 'warn').length;
  const status = blocked ? 'blocked' : errors ? 'errors' : warnings ? 'warnings' : 'pass';
  const order = { block: 0, error: 1, warn: 2 };
  findings.sort((a, b) => order[a.level] - order[b.level]);
  return { status, findings, errors, warnings };
}

/** May a spot of this category be created at all? */
export const categoryAllowed = (categoryId) => Boolean(CATEGORIES[categoryId]?.allowed);

/** May this creative be booked? Warnings do not stop a booking, errors do. */
export function isCompliant(creative, context) {
  const { status } = checkCreative(creative, context);
  return status === 'pass' || status === 'warnings';
}

export const requiredAttestations = (categoryId) => CATEGORIES[categoryId]?.attestations || [];

export const attestationsComplete = (categoryId, given = {}) =>
  requiredAttestations(categoryId).every((key) => given[key] === true);

/** Does the product category sell a product (everything except awareness)? */
export const isProductCategory = (categoryId) => PRODUCT_CATEGORIES.includes(categoryId);

/** Remove a flagged phrase from a field and tidy the spaces left behind. */
export function removePhrase(text, start, end) {
  const source = String(text ?? '').normalize('NFC');
  return (source.slice(0, start) + source.slice(end))
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;!?·])/g, '$1')
    .trim();
}
