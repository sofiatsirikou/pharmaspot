// "Legal framework": the rules the compliance engine applies, with links to the sources.
// A summary for orientation. It is a screening aid, not legal advice.

import { route } from '../router.js';
import { esc, icon } from '../ui.js';
import { tr, L, lang } from '../i18n.js';
import { CATEGORIES, OTC_NOTICE, OTC_BADGE, supplementNotice } from '../core/compliance.js';

const eurlex = (celex) => `https://eur-lex.europa.eu/legal-content/${lang() === 'el' ? 'EL' : 'EN'}/TXT/?uri=CELEX:${celex}`;

const SOURCES = {
  kya: { name: ['ΚΥΑ ΔΥΓ3α/Γ.Π. 32221/2013 (ΦΕΚ Β΄ 1049/29-4-2013), άρθρα 118–132', 'Joint Ministerial Decision DYG3a/G.P. 32221/2013 (Gov. Gazette B 1049/29-4-2013), Articles 118–132'], url: () => encodeURI('https://www.eof.gr/wp-content/uploads/2025/07/ΦΕΚ-1049Β-2013.pdf') },
  eofqa: { name: ['ΕΟΦ, Ερωτήσεις–Απαντήσεις για τη διαφήμιση φαρμάκων (έκδοση 2)', 'EOF, Questions and Answers on the advertising of medicines (2nd edition, in Greek)'], url: () => encodeURI('https://www.eof.gr/wp-content/uploads/2025/01/ΕΡΩΤΗΣΕΙΣ-ΑΠΑΝΤΗΣΕΙΣ-ΔΙΑΦΗΜΙΣΗ-ΕΚΔΟΣΗ-2.pdf') },
  eof: { name: ['Εθνικός Οργανισμός Φαρμάκων (ΕΟΦ)', 'National Organisation for Medicines (EOF)'], url: () => 'https://www.eof.gr' },
  d2001: { name: ['Οδηγία 2001/83/ΕΚ, Τίτλος VIII «Διαφήμιση» (άρθρα 86–100)', 'Directive 2001/83/EC, Title VIII "Advertising" (Articles 86–100)'], url: () => eurlex('32001L0083') },
  d2002: { name: ['Οδηγία 2002/46/ΕΚ για τα συμπληρώματα διατροφής', 'Directive 2002/46/EC on food supplements'], url: () => eurlex('32002L0046') },
  r1924: { name: ['Κανονισμός (ΕΚ) 1924/2006 για τους ισχυρισμούς διατροφής και υγείας', 'Regulation (EC) No 1924/2006 on nutrition and health claims'], url: () => eurlex('32006R1924') },
  r432: { name: ['Κανονισμός (ΕΕ) 432/2012, κατάλογος εγκεκριμένων ισχυρισμών υγείας', 'Regulation (EU) No 432/2012, list of permitted health claims'], url: () => eurlex('32012R0432') },
  r1169: { name: ['Κανονισμός (ΕΕ) 1169/2011, άρθρο 7 (θεμιτές πρακτικές πληροφόρησης)', 'Regulation (EU) No 1169/2011, Article 7 (fair information practices)'], url: () => eurlex('32011R1169') },
  r1223: { name: ['Κανονισμός (ΕΚ) 1223/2009 για τα καλλυντικά, άρθρο 20', 'Regulation (EC) No 1223/2009 on cosmetic products, Article 20'], url: () => eurlex('32009R1223') },
  r655: { name: ['Κανονισμός (ΕΕ) 655/2013, κοινά κριτήρια για τους ισχυρισμούς καλλυντικών', 'Regulation (EU) No 655/2013, common criteria for cosmetic claims'], url: () => eurlex('32013R0655') },
  r745: { name: ['Κανονισμός (ΕΕ) 2017/745 για τα ιατροτεχνολογικά προϊόντα, άρθρο 7', 'Regulation (EU) 2017/745 on medical devices, Article 7'], url: () => eurlex('32017R0745') },
  r127: { name: ['Κατ’ εξουσιοδότηση Κανονισμός (ΕΕ) 2016/127, άρθρο 10', 'Delegated Regulation (EU) 2016/127, Article 10'], url: () => eurlex('32016R0127') },
  d2005: { name: ['Οδηγία 2005/29/ΕΚ για τις αθέμιτες εμπορικές πρακτικές (στην Ελλάδα: Ν. 2251/1994)', 'Directive 2005/29/EC on unfair commercial practices (in Greece: Law 2251/1994)'], url: () => eurlex('32005L0029') },
  pd340: { name: ['ΠΔ 340/1993, Κώδικας Ελληνικής Φαρμακευτικής Δεοντολογίας (ΦΕΚ Α΄ 145)', 'Presidential Decree 340/1993, Greek Code of Pharmaceutical Ethics (in Greek)'], url: () => encodeURI('https://fsa.gr/wp-content/uploads/2024/01/ΚΩΔΙΚΑΣ-ΦΑΡΜΑΚΕΥΤΙΚΗΣ-ΔΕΟΝΤΟΛΟΓΙΑΣ.pdf') },
};

const SECTIONS = [
  {
    id: 'rx', verdict: 'no',
    title: ['Συνταγογραφούμενα φάρμακα', 'Prescription-only medicines'],
    rule: [
      ['Απαγορεύεται η διαφήμιση στο κοινό φαρμάκων που χορηγούνται μόνο με ιατρική συνταγή (ΚΥΑ 32221/2013 άρθ. 120 παρ. 1, Οδηγία 2001/83/ΕΚ άρθ. 88).', 'Advertising to the general public of medicines that are available only on prescription is prohibited (JMD 32221/2013 Art. 120(1), Directive 2001/83/EC Art. 88).'],
      ['Ο ορισμός της διαφήμισης είναι ευρύς: κάθε ενημέρωση ή παρότρυνση που σκοπεύει να προωθήσει τη χορήγηση, την πώληση ή την κατανάλωση φαρμάκου (άρθ. 118, αντίστοιχα άρθ. 86). Γι’ αυτό μετρά και η έμμεση προβολή.', 'The definition of advertising is broad: any information or inducement designed to promote the supply, sale or consumption of a medicine (Art. 118; Art. 86 of the Directive). Indirect promotion therefore counts too.'],
      ['Γενική ενημέρωση για ένα θέμα υγείας, που δεν αναφέρει συγκεκριμένο προϊόν ή θεραπεία, δεν θεωρείται διαφήμιση. Η εμφάνιση της εταιρείας που τη στηρίζει είναι θέμα διαφάνειας.', 'General information about a health topic that names no specific product or treatment is not regarded as advertising. Showing the company that supports it is a matter of transparency.'],
    ],
    does: [
      ['Δεν μπορεί να δημιουργηθεί σποτ με κατηγορία «Συνταγογραφούμενο φάρμακο».', 'A spot of the category "Prescription-only medicine" cannot be created.'],
      ['Σε κάθε κατηγορία, κείμενο που φαίνεται να αναφέρει συνταγογραφούμενο φάρμακο ή δραστική ουσία (π.χ. σεμαγλουτίδη, ινσουλίνη, αντιβιοτικά) είναι σφάλμα.', 'In every category, text that seems to name a prescription medicine or active substance (e.g. semaglutide, insulin, antibiotics) is an error.'],
      ['Το «Ενημέρωση για θέμα υγείας» περνά μόνο αν δεν αναφέρει προϊόν ή δραστική ουσία. Το όνομα της εταιρείας μπαίνει αυτόματα ως υποστηρικτής.', '"Health awareness" passes only if it names no product or active substance. The company name is added automatically as supporter.'],
    ],
    sources: ['kya', 'd2001', 'eofqa'],
  },
  {
    id: 'otc', verdict: 'conditions',
    title: ['Φάρμακα χωρίς συνταγή (ΜΗΣΥΦΑ)', 'Non-prescription medicines (OTC)'],
    rule: [
      ['Η διαφήμιση πρέπει να φαίνεται καθαρά ότι είναι διαφήμιση και ότι το προϊόν είναι φάρμακο. Περιλαμβάνει τουλάχιστον: ονομασία (και κοινόχρηστη ονομασία όταν υπάρχει μία δραστική ουσία), τις απαραίτητες πληροφορίες για την ορθή χρήση και ρητή πρόσκληση να διαβαστούν οι οδηγίες (άρθ. 121, αντίστοιχα άρθ. 89· ΥΑ Υ6α/οικ. 22261/2002).', 'The advertisement must be clearly recognisable as such and the product clearly identified as a medicine. It includes at least: the name (and the common name where there is one active substance), the information needed for correct use and an express invitation to read the instructions (Art. 121; Art. 89 of the Directive; MD Y6a/22261/2002).'],
      ['Κάθε στοιχείο πρέπει να συμφωνεί με την Περίληψη Χαρακτηριστικών του Προϊόντος (άρθ. 119, αντίστοιχα άρθ. 87).', 'Every element must agree with the Summary of Product Characteristics (Art. 119; Art. 87 of the Directive).'],
      ['Δεν επιτρέπεται (άρθ. 122, αντίστοιχα άρθ. 90): εγγυημένο αποτέλεσμα ή απουσία ανεπιθύμητων ενεργειών, ανωτερότητα ή ισοδυναμία με άλλη θεραπεία, η εντύπωση ότι ο γιατρός είναι περιττός, σύσταση από επιστήμονες, επαγγελματίες υγείας ή διάσημους, ασφάλεια «επειδή είναι φυσικό», μήνυμα που απευθύνεται κυρίως σε παιδιά.', 'Not allowed (Art. 122; Art. 90 of the Directive): a guaranteed effect or the absence of side effects, superiority or equivalence to another treatment, the impression that a doctor is unnecessary, a recommendation by scientists, health professionals or celebrities, safety "because it is natural", a message aimed mainly at children.'],
      ['Ο κάτοχος της άδειας κυκλοφορίας κοινοποιεί τη διαφήμιση στον ΕΟΦ (άρθ. 130· εγκύκλιοι ΕΟΦ 16427/2017 και 44787/2017).', 'The marketing authorisation holder notifies the advertisement to EOF (Art. 130; EOF circulars 16427/2017 and 44787/2017).'],
    ],
    does: [
      ['Ζητά υποχρεωτικά ονομασία, δραστική ουσία και πληροφορίες ορθής χρήσης, και τα δείχνει στο κάτω μέρος του σποτ.', 'It requires the name, the active substance and the information for correct use, and shows them at the bottom of the spot.'],
      [`Προσθέτει, χωρίς να μπορεί να αφαιρεθεί, το σήμα «${OTC_BADGE}» και τη σήμανση: «${OTC_NOTICE}»`, `It adds, with no way to remove them, the badge "${OTC_BADGE}" (medicine advertisement) and the notice: "${OTC_NOTICE}" (the Ministry of Health and EOF recommend: read the instructions carefully; consult your doctor or pharmacist).`],
      ['Ελάχιστη διάρκεια σποτ 10 δευτερόλεπτα, για να διαβάζεται η σήμανση.', 'A minimum spot length of 10 seconds, so the notice can be read.'],
      ['Σφάλμα για κάθε απαγορευμένο ισχυρισμό της λίστας· επισήμανση όταν το μήνυμα μιλά σε παιδιά ή έχει προσφορά τιμής.', 'An error for every banned claim on the list; a warning when the message addresses children or carries a price offer.'],
      ['Στην υποβολή η εταιρεία δηλώνει: το προϊόν έχει άδεια και δίνεται χωρίς συνταγή, το περιεχόμενο συμφωνεί με την ΠΧΠ, η διαφήμιση θα κοινοποιηθεί στον ΕΟΦ.', 'At submission the company declares: the product is authorised and non-prescription, the content matches the SmPC, the advertisement will be notified to EOF.'],
    ],
    sources: ['kya', 'd2001', 'eofqa'],
  },
  {
    id: 'supplement', verdict: 'conditions',
    title: ['Συμπληρώματα διατροφής', 'Food supplements'],
    rule: [
      ['Η επισήμανση, η παρουσίαση και η διαφήμιση δεν αποδίδουν στο συμπλήρωμα ιδιότητες πρόληψης, αγωγής ή θεραπείας ανθρώπινης νόσου (Οδηγία 2002/46/ΕΚ άρθ. 6· Καν. 1169/2011 άρθ. 7).', 'Labelling, presentation and advertising must not attribute to a supplement the property of preventing, treating or curing a human disease (Directive 2002/46/EC Art. 6; Reg. 1169/2011 Art. 7).'],
      ['Δεν υπονοείται ότι μια ισορροπημένη και ποικίλη διατροφή δεν αρκεί (άρθ. 7 της Οδηγίας).', 'It must not be implied that a balanced and varied diet is not enough (Art. 7 of the Directive).'],
      ['Ισχυρισμοί υγείας επιτρέπονται μόνο αν είναι εγκεκριμένοι (Καν. 1924/2006· κατάλογος στον Καν. 432/2012), π.χ. «η βιταμίνη D συμβάλλει στη φυσιολογική λειτουργία του ανοσοποιητικού συστήματος».', 'Health claims are allowed only when authorised (Reg. 1924/2006; list in Reg. 432/2012), e.g. "vitamin D contributes to the normal function of the immune system".'],
      ['Στην Ελλάδα τα συμπληρώματα γνωστοποιούνται στον ΕΟΦ και φέρουν τον αριθμό γνωστοποίησης.', 'In Greece supplements are notified to EOF and carry the notification number.'],
    ],
    does: [
      ['Ζητά υποχρεωτικά τον αριθμό γνωστοποίησης ΕΟΦ.', 'It requires the EOF notification number.'],
      [`Προσθέτει αυτόματα τη γραμμή: «${supplementNotice('…')}»`, `It adds the line automatically: "${supplementNotice('…')}" (Food supplement. It does not replace a balanced diet. The product is not intended to prevent, treat or cure human disease. EOF notification no.: …)`],
      ['Σφάλμα για ισχυρισμό πρόληψης, αγωγής ή θεραπείας νόσου και για υποκατάσταση της διατροφής.', 'An error for a claim to prevent, treat or cure disease and for replacing the diet.'],
      ['Επισήμανση για απόλυτους ισχυρισμούς («100%», «για πάντα») και για «κλινικά αποδεδειγμένο» χωρίς μελέτη.', 'A warning for absolute claims ("100%", "forever") and for "clinically proven" without a study.'],
    ],
    sources: ['d2002', 'r1924', 'r432', 'r1169', 'eof'],
  },
  {
    id: 'cosmetic', verdict: 'yes',
    title: ['Καλλυντικά', 'Cosmetics'],
    rule: [
      ['Κείμενα, ονόματα και εικόνες δεν αποδίδουν στο καλλυντικό χαρακτηριστικά ή λειτουργίες που δεν έχει (Καν. 1223/2009 άρθ. 20).', 'Texts, names and images must not imply that a cosmetic has characteristics or functions it does not have (Reg. 1223/2009 Art. 20).'],
      ['Κάθε ισχυρισμός πληροί έξι κοινά κριτήρια: νομική συμμόρφωση, φιλαλήθεια, τεκμηρίωση, εντιμότητα, αμεροληψία, τεκμηριωμένη λήψη αποφάσεων (Καν. 655/2013).', 'Every claim meets six common criteria: legal compliance, truthfulness, evidential support, honesty, fairness, informed decision-making (Reg. 655/2013).'],
      ['Προϊόν που παρουσιάζεται ότι θεραπεύει ή προλαμβάνει ασθένεια αντιμετωπίζεται ως φάρμακο (Οδηγία 2001/83/ΕΚ άρθ. 1).', 'A product presented as treating or preventing disease is treated as a medicine (Directive 2001/83/EC Art. 1).'],
    ],
    does: [
      ['Σφάλμα για θεραπευτικούς ισχυρισμούς («θεραπεύει», «θεραπεία»).', 'An error for therapeutic claims ("treats", "cures").'],
      ['Επισήμανση για απόλυτους ισχυρισμούς και για «κλινικά αποδεδειγμένο» χωρίς διαθέσιμη μελέτη.', 'A warning for absolute claims and for "clinically proven" without an available study.'],
      ['Η εταιρεία δηλώνει ότι υπάρχει τεκμηρίωση για κάθε ισχυρισμό.', 'The company declares that evidence exists for every claim.'],
    ],
    sources: ['r1223', 'r655'],
  },
  {
    id: 'device', verdict: 'yes',
    title: ['Ιατροτεχνολογικά προϊόντα', 'Medical devices'],
    rule: [
      ['Στη διαφήμιση απαγορεύεται κείμενο, όνομα ή εικόνα που μπορεί να παραπλανήσει για την προβλεπόμενη χρήση, την ασφάλεια και τις επιδόσεις: να αποδίδει ιδιότητες που το προϊόν δεν έχει, να δημιουργεί λανθασμένη εντύπωση για θεραπεία ή διάγνωση, να μην ενημερώνει για πιθανό κίνδυνο, να προτείνει χρήση διαφορετική από την προβλεπόμενη (Καν. 2017/745 άρθ. 7).', 'In advertising it is prohibited to use text, names or images that may mislead about the intended purpose, safety and performance: ascribing properties the device does not have, creating a false impression about treatment or diagnosis, failing to inform of a likely risk, suggesting a use other than the intended one (Reg. 2017/745 Art. 7).'],
      ['Το προϊόν φέρει σήμανση CE.', 'The device carries the CE marking.'],
    ],
    does: [
      ['Σφάλμα για παραπλανητικούς ισχυρισμούς: «αλάνθαστο», «100% ακρίβεια», «αντικαθιστά τον γιατρό», «χωρίς κανέναν κίνδυνο».', 'An error for misleading claims: "infallible", "100% accurate", "replaces the doctor", "no risk at all".'],
      ['Η εταιρεία δηλώνει ότι το προϊόν έχει σήμανση CE και ότι το μήνυμα συμφωνεί με την προβλεπόμενη χρήση.', 'The company declares that the device is CE marked and that the message matches the intended purpose.'],
    ],
    sources: ['r745'],
  },
  {
    id: 'formula', verdict: 'no',
    title: ['Βρεφικό γάλα 1ης βρεφικής ηλικίας', 'Infant formula (first stage)'],
    rule: [
      ['Η διαφήμιση των παρασκευασμάτων για βρέφη περιορίζεται σε έντυπα ειδικευμένα στη φροντίδα των βρεφών και σε επιστημονικά έντυπα (κατ’ εξουσιοδότηση Καν. 2016/127 άρθ. 10). Μια οθόνη φαρμακείου για το κοινό δεν είναι τέτοιο μέσο.', 'Advertising of infant formula is restricted to publications specialising in baby care and to scientific publications (Delegated Reg. 2016/127 Art. 10). A pharmacy screen facing the public is not such a medium.'],
    ],
    does: [
      ['Δεν μπορεί να δημιουργηθεί σποτ με αυτή την κατηγορία.', 'A spot of this category cannot be created.'],
    ],
    sources: ['r127'],
  },
  {
    id: 'pharmacy', verdict: 'rule',
    title: ['Το φαρμακείο δεν διαφημίζει τον εαυτό του', 'The pharmacy does not advertise itself'],
    rule: [
      ['Ο Κώδικας Φαρμακευτικής Δεοντολογίας δεν επιτρέπει στον φαρμακοποιό διαφημιστικά μηνύματα για προσέλκυση πελατείας· η προβολή παραφαρμακευτικών δραστηριοτήτων δεν θεωρείται αντιδεοντολογική όταν δεν αναφέρεται στις καθαρά φαρμακευτικές υπηρεσίες (ΠΔ 340/1993 άρθ. 25).', 'The Code of Pharmaceutical Ethics does not allow a pharmacist to use advertising messages to attract customers; promoting parapharmacy activities is not considered unethical when it does not refer to purely pharmaceutical services (PD 340/1993 Art. 25).'],
      ['Σε όσους προμηθεύουν φάρμακα δεν δίνονται δώρα ή χρηματικά οφέλη ως κίνητρο για τη διάθεσή τους (ΚΥΑ 32221/2013 άρθ. 126, Οδηγία 2001/83/ΕΚ άρθ. 94).', 'People who supply medicines must not be given gifts or pecuniary advantages as an inducement to supply them (JMD 32221/2013 Art. 126, Directive 2001/83/EC Art. 94).'],
    ],
    does: [
      ['Διαφημιζόμενος είναι πάντα η εταιρεία του προϊόντος, ποτέ το φαρμακείο.', 'The advertiser is always the company behind the product, never the pharmacy.'],
      ['Σε κάθε κατηγορία, κείμενο που προβάλλει το ίδιο το φαρμακείο ή προσφορές του είναι σφάλμα.', 'In every category, text that promotes the pharmacy itself or its offers is an error.'],
      ['Η αμοιβή του φαρμακείου είναι σταθερή αμοιβή χώρου: ορίζεται από τον χρόνο προβολής και δεν εξαρτάται ποτέ από πωλήσεις προϊόντων.', 'The pharmacy fee is a fixed space fee: it is set by the airtime and never depends on product sales.'],
      ['Κάθε φαρμακείο ορίζει ποιες κατηγορίες δέχεται και εγκρίνει τι παίζει στις οθόνες του.', 'Each pharmacy sets which categories it accepts and approves what plays on its screens.'],
    ],
    sources: ['pd340', 'kya', 'd2001'],
  },
  {
    id: 'general', verdict: 'rule',
    title: ['Γενικός κανόνας: το μήνυμα δεν παραπλανά', 'General rule: the message does not mislead'],
    rule: [
      ['Για κάθε προϊόν ισχύει η απαγόρευση των παραπλανητικών εμπορικών πρακτικών: ψευδείς ή ατεκμηρίωτοι ισχυρισμοί που οδηγούν τον καταναλωτή σε απόφαση που αλλιώς δεν θα έπαιρνε (Ν. 2251/1994 άρθ. 9α επ., Οδηγία 2005/29/ΕΚ).', 'For every product the ban on misleading commercial practices applies: false or unsubstantiated claims that lead consumers to a decision they would not otherwise take (Law 2251/1994 Arts. 9a ff., Directive 2005/29/EC).'],
    ],
    does: [
      ['Τα παραφαρμακευτικά προϊόντα ελέγχονται με αυτόν τον κανόνα: σφάλμα για θεραπευτικό ισχυρισμό, επισήμανση για απόλυτους ισχυρισμούς.', 'Parapharmacy products are checked under this rule: an error for a therapeutic claim, a warning for absolute claims.'],
      ['Η εταιρεία δηλώνει ότι το περιεχόμενο είναι ακριβές.', 'The company declares that the content is accurate.'],
    ],
    sources: ['d2005'],
  },
];

const VERDICT = {
  no: ['Απαγορεύεται', 'Not allowed', 'blocked', 'ban'],
  conditions: ['Επιτρέπεται με όρους', 'Allowed with conditions', 'warn', 'check'],
  yes: ['Επιτρέπεται', 'Allowed', 'ok', 'check'],
  rule: ['Ισχύει για όλα τα σποτ', 'Applies to every spot', 'category', 'scale'],
};

const verdictChip = (key) => `<span class="chip chip--${VERDICT[key][2]}">${icon(VERDICT[key][3])}${esc(tr(VERDICT[key][0], VERDICT[key][1]))}</span>`;

const sourceLink = (key) => {
  const s = SOURCES[key];
  return `<li><a href="${esc(s.url())}" target="_blank" rel="noopener noreferrer">${esc(L(s.name))}${icon('external')}</a></li>`;
};

const GLANCE = [
  ['rx', 'no', 'rx'], ['formula1', 'no', 'formula'], ['otc', 'conditions', 'otc'], ['supplement', 'conditions', 'supplement'],
  ['cosmetic', 'yes', 'cosmetic'], ['device', 'yes', 'device'], ['parapharmacy', 'yes', 'general'], ['awareness', 'conditions', 'rx'],
];

const legalView = {
  title: () => tr('Νομικό πλαίσιο', 'Legal framework'),
  render() {
    const glance = GLANCE.map(([cat, verdict, section]) => `<tr>
      <td><a class="ledger__main" href="#/legal/${section}">${esc(L(CATEGORIES[cat].name))}</a></td>
      <td>${verdictChip(verdict)}</td>
      <td>${esc(L(CATEGORIES[cat].summary))}</td>
    </tr>`).join('');
    const sections = SECTIONS.map((s) => `
      <section class="section law" id="law-${s.id}">
        <div class="section__head"><h2>${esc(L(s.title))}</h2>${verdictChip(s.verdict)}</div>
        <div class="law__cols">
          <div><h3>${esc(tr('Τι λέει ο κανόνας', 'What the rule says'))}</h3><ul class="law__list">${s.rule.map((r) => `<li>${esc(L(r))}</li>`).join('')}</ul></div>
          <div><h3>${esc(tr('Τι κάνει το PharmScreen', 'What PharmScreen does'))}</h3><ul class="law__list law__list--does">${s.does.map((r) => `<li>${icon('check')}<span>${esc(L(r))}</span></li>`).join('')}</ul></div>
        </div>
        <div class="law__sources"><h3>${esc(tr('Πηγές', 'Sources'))}</h3><ul>${s.sources.map(sourceLink).join('')}</ul></div>
      </section>`).join('');
    return `
      <header class="page__head"><div>
        <h1>${esc(tr('Νομικό πλαίσιο', 'Legal framework'))}</h1>
        <p class="lede">${esc(tr('Οι κανόνες διαφήμισης για προϊόντα που πωλούνται σε φαρμακείο, στην Ελλάδα και την ΕΕ, όπως τους εφαρμόζει ο αυτόματος έλεγχος του PharmScreen.', 'The advertising rules for products sold in pharmacies, in Greece and the EU, as the automatic check of PharmScreen applies them.'))}</p>
      </div></header>
      <div class="note note--warn">${icon('alert')}<div><b>${esc(tr('Βοήθημα προελέγχου, όχι νομική συμβουλή.', 'A screening aid, not legal advice.'))}</b>
        ${esc(tr('Ο έλεγχος πιάνει διατυπώσεις που οι κανόνες κατονομάζουν ρητά. Δεν κρίνει συμφραζόμενα, εικόνες ή έγγραφα, και οι κανόνες αλλάζουν. Υπεύθυνος για το περιεχόμενο μένει ο διαφημιζόμενος. Πριν από πραγματική προβολή χρειάζεται νομικός έλεγχος και, όπου προβλέπεται, κοινοποίηση στον ΕΟΦ. Το αν ένα φαρμακείο μπορεί να φιλοξενεί τέτοια οθόνη το επιβεβαιώνει ο οικείος Φαρμακευτικός Σύλλογος.', 'The check catches wording that the rules name explicitly. It does not judge context, pictures or documents, and the rules change. The advertiser stays responsible for the content. Before anything really airs, legal review is needed and, where required, notification to EOF. Whether a pharmacy may host such a screen is for the local Pharmaceutical Association to confirm.'))}</div></div>

      <section class="section">
        <div class="section__head"><h2>${esc(tr('Με μια ματιά', 'At a glance'))}</h2></div>
        <div class="tablewrap"><table class="ledger">
          <thead><tr><th>${esc(tr('Κατηγορία προϊόντος', 'Product category'))}</th><th>${esc(tr('Σε οθόνη φαρμακείου', 'On a pharmacy screen'))}</th><th>${esc(tr('Με λίγα λόγια', 'In short'))}</th></tr></thead>
          <tbody>${glance}</tbody></table></div>
      </section>
      ${sections}`;
  },
  mount(root, params) {
    if (!params.section) return null;
    const target = root.querySelector('#law-' + CSS.escape(params.section));
    if (target) requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
    return null;
  },
};

route('legal', { view: legalView, nav: 'legal' });
route('legal/:section', { view: legalView, nav: 'legal' });
