// Demo data for the first visit. Every company, pharmacy, product and number here is fictional.
// Campaign dates are written relative to today, so some campaigns are always on air.

import { addDays } from './core/dates.js';
import { clonePricing, quote } from './core/pricing.js';
import { scoreScreen } from './core/quality.js';
import { DEFAULT_MEDIA } from './core/templates.js';
import { ALLOWED_CATEGORY_IDS, requiredAttestations } from './core/compliance.js';

export const REGIONS = {
  attica: ['Αττική', 'Attica'],
  macedonia: ['Κεντρική Μακεδονία', 'Central Macedonia'],
  peloponnese: ['Πελοπόννησος και Δυτική Ελλάδα', 'Peloponnese and Western Greece'],
  crete: ['Κρήτη', 'Crete'],
  thessaly: ['Θεσσαλία', 'Thessaly'],
  epirus: ['Ήπειρος', 'Epirus'],
  islands: ['Νησιά', 'Islands'],
};

// id, name el, name en, city el, city en, region, lat, lng, area, visitors a day, hours a week, screens [position, inches, orientation]
const PHARMACIES = [
  ['kolonaki', 'Κολωνακίου', 'Kolonaki', 'Αθήνα', 'Athens', 'attica', 37.9776, 23.7430, 'centre', 340, 60, [['counter', 43, 'landscape'], ['window', 50, 'portrait']]],
  ['ermou', 'Ερμού', 'Ermou', 'Αθήνα', 'Athens', 'attica', 37.9765, 23.7300, 'commercial', 420, 72, [['counter', 43, 'landscape'], ['window', 55, 'portrait']]],
  ['pagkrati', 'Παγκρατίου', 'Pagkrati', 'Αθήνα', 'Athens', 'attica', 37.9680, 23.7520, 'residential', 170, 48, [['counter', 32, 'landscape'], ['waiting', 32, 'landscape']]],
  ['kypseli', 'Κυψέλης', 'Kypseli', 'Αθήνα', 'Athens', 'attica', 38.0020, 23.7400, 'residential', 130, 44, [['counter', 24, 'landscape'], ['waiting', 32, 'landscape']]],
  ['ampelokipoi', 'Αμπελοκήπων', 'Ampelokipoi', 'Αθήνα', 'Athens', 'attica', 37.9870, 23.7600, 'hospital', 400, 84, [['counter', 43, 'landscape'], ['waiting', 50, 'landscape']]],
  ['marousi', 'Αμαρουσίου', 'Marousi', 'Μαρούσι', 'Marousi', 'attica', 38.0500, 23.8080, 'commercial', 240, 54, [['counter', 32, 'landscape'], ['waiting', 43, 'landscape']]],
  ['kifisia', 'Κηφισιάς', 'Kifisia', 'Κηφισιά', 'Kifisia', 'attica', 38.0740, 23.8110, 'commercial', 260, 54, [['counter', 43, 'landscape'], ['window', 50, 'portrait']]],
  ['glyfada', 'Γλυφάδας', 'Glyfada', 'Γλυφάδα', 'Glyfada', 'attica', 37.8630, 23.7530, 'commercial', 300, 66, [['counter', 43, 'landscape'], ['window', 55, 'portrait']]],
  ['peristeri', 'Περιστερίου', 'Peristeri', 'Περιστέρι', 'Peristeri', 'attica', 38.0150, 23.6910, 'residential', 110, 44, [['counter', 24, 'landscape'], ['window', 32, 'landscape']]],
  ['nsmyrni', 'Νέας Σμύρνης', 'Nea Smyrni', 'Νέα Σμύρνη', 'Nea Smyrni', 'attica', 37.9450, 23.7140, 'residential', 210, 54, [['counter', 32, 'landscape'], ['waiting', 32, 'landscape']]],
  ['chalandri', 'Χαλανδρίου', 'Chalandri', 'Χαλάνδρι', 'Chalandri', 'attica', 38.0210, 23.7990, 'residential', 120, 48, [['waiting', 32, 'landscape']]],
  ['kallithea', 'Καλλιθέας', 'Kallithea', 'Καλλιθέα', 'Kallithea', 'attica', 37.9550, 23.7020, 'residential', 120, 44, [['window', 43, 'portrait']]],
  ['piraeus', 'Κέντρου Πειραιά', 'Piraeus Centre', 'Πειραιάς', 'Piraeus', 'attica', 37.9430, 23.6470, 'centre', 310, 60, [['counter', 43, 'landscape'], ['waiting', 43, 'landscape']]],
  ['port', 'Λιμανιού Πειραιά', 'Piraeus Port', 'Πειραιάς', 'Piraeus', 'attica', 37.9475, 23.6370, 'tourist', 230, 84, [['counter', 32, 'landscape'], ['window', 50, 'portrait']]],
  ['nikaia', 'Νίκαιας', 'Nikaia', 'Νίκαια', 'Nikaia', 'attica', 37.9660, 23.6450, 'residential', 100, 44, [['counter', 24, 'landscape']]],
  ['tsimiski', 'Τσιμισκή', 'Tsimiski', 'Θεσσαλονίκη', 'Thessaloniki', 'macedonia', 40.6325, 22.9420, 'commercial', 390, 72, [['counter', 43, 'landscape'], ['window', 55, 'portrait']]],
  ['kalamaria', 'Καλαμαριάς', 'Kalamaria', 'Θεσσαλονίκη', 'Thessaloniki', 'macedonia', 40.5820, 22.9500, 'residential', 130, 50, [['counter', 24, 'landscape'], ['waiting', 32, 'landscape']]],
  ['toumpa', 'Τούμπας', 'Toumpa', 'Θεσσαλονίκη', 'Thessaloniki', 'macedonia', 40.6150, 22.9730, 'residential', 110, 44, [['window', 32, 'landscape']]],
  ['ippokratio', 'Ιπποκρατείου', 'Ippokratio', 'Θεσσαλονίκη', 'Thessaloniki', 'macedonia', 40.6130, 22.9590, 'hospital', 360, 168, [['counter', 43, 'landscape'], ['waiting', 50, 'landscape']]],
  ['patra', 'Κέντρου Πάτρας', 'Patras Centre', 'Πάτρα', 'Patras', 'peloponnese', 38.2466, 21.7346, 'centre', 260, 60, [['counter', 43, 'landscape'], ['waiting', 32, 'landscape']]],
  ['kalamata', 'Καλαμάτας', 'Kalamata', 'Καλαμάτα', 'Kalamata', 'peloponnese', 37.0389, 22.1142, 'centre', 160, 48, [['counter', 32, 'landscape'], ['waiting', 32, 'landscape']]],
  ['heraklion', 'Κέντρου Ηρακλείου', 'Heraklion Centre', 'Ηράκλειο', 'Heraklion', 'crete', 35.3387, 25.1442, 'centre', 290, 66, [['counter', 43, 'landscape'], ['window', 50, 'portrait']]],
  ['chania', 'Παλιάς Πόλης Χανίων', 'Chania Old Town', 'Χανιά', 'Chania', 'crete', 35.5138, 24.0180, 'tourist', 200, 72, [['counter', 32, 'landscape'], ['window', 43, 'portrait']]],
  ['larisa', 'Λάρισας', 'Larissa', 'Λάρισα', 'Larissa', 'thessaly', 39.6390, 22.4191, 'centre', 220, 54, [['counter', 32, 'landscape'], ['waiting', 43, 'landscape']]],
  ['volos', 'Βόλου', 'Volos', 'Βόλος', 'Volos', 'thessaly', 39.3622, 22.9420, 'centre', 180, 50, [['counter', 32, 'landscape'], ['window', 43, 'portrait']]],
  ['ioannina', 'Ιωαννίνων', 'Ioannina', 'Ιωάννινα', 'Ioannina', 'epirus', 39.6650, 20.8537, 'centre', 110, 48, [['counter', 24, 'landscape'], ['waiting', 32, 'landscape']]],
  ['rodos', 'Ρόδου', 'Rhodes', 'Ρόδος', 'Rhodes', 'islands', 36.4412, 28.2225, 'tourist', 210, 84, [['counter', 32, 'landscape'], ['window', 50, 'portrait']]],
  ['kerkyra', 'Κέρκυρας', 'Corfu', 'Κέρκυρα', 'Corfu', 'islands', 39.6243, 19.9217, 'tourist', 90, 60, [['counter', 24, 'landscape'], ['window', 43, 'portrait']]],
];

// Categories a pharmacy has chosen not to show, and those it accepts without looking at each request.
const NOT_ACCEPTED = { kifisia: ['otc'], chania: ['otc'], ippokratio: ['cosmetic'], kallithea: ['device'] };
const AUTO_ACCEPT = {
  default: ['awareness', 'parapharmacy'],
  ermou: ['awareness', 'parapharmacy', 'cosmetic', 'supplement', 'device', 'otc'],
  tsimiski: ['awareness', 'parapharmacy', 'cosmetic', 'supplement', 'device', 'otc'],
  piraeus: ['awareness', 'parapharmacy', 'cosmetic', 'device'],
  kolonaki: ['awareness', 'parapharmacy', 'cosmetic', 'supplement'],
  glyfada: ['awareness', 'parapharmacy', 'cosmetic', 'supplement'],
  heraklion: ['awareness', 'parapharmacy', 'cosmetic'],
  rodos: ['awareness', 'parapharmacy', 'cosmetic'],
  port: ['awareness', 'parapharmacy', 'cosmetic'],
  ampelokipoi: ['awareness', 'parapharmacy', 'device'],
  ippokratio: ['awareness', 'parapharmacy', 'device'],
};

function buildPharmacies() {
  return PHARMACIES.map(([id, el, en, cityEl, cityEn, region, lat, lng, area, visitors, hoursPerWeek, screens]) => {
    const refused = NOT_ACCEPTED[id] || [];
    const auto = AUTO_ACCEPT[id] || AUTO_ACCEPT.default;
    return {
      id,
      name: ['Φαρμακείο ' + el, en + ' Pharmacy'],
      city: [cityEl, cityEn],
      region, lat, lng, area, visitors, hoursPerWeek,
      screens: screens.map(([position, size, orientation], i) => ({ id: `${id}-${i + 1}`, position, size, orientation })),
      prefs: {
        accept: Object.fromEntries(ALLOWED_CATEGORY_IDS.map((c) => [c, !refused.includes(c)])),
        auto: Object.fromEntries(ALLOWED_CATEGORY_IDS.map((c) => [c, auto.includes(c) && !refused.includes(c)])),
      },
    };
  });
}

const COMPANIES = [
  { id: 'thalassa', name: 'Thalassa Pharma', initials: 'TP', colour: '#0B6E7A', sector: ['Φάρμακα χωρίς συνταγή', 'Non-prescription medicines'], city: ['Αθήνα', 'Athens'] },
  { id: 'kyklos', name: 'Kyklos Labs', initials: 'KL', colour: '#6B3FB5', sector: ['Συμπληρώματα διατροφής', 'Food supplements'], city: ['Θεσσαλονίκη', 'Thessaloniki'] },
  { id: 'dermalia', name: 'Dermalia', initials: 'DE', colour: '#B8456B', sector: ['Δερμοκαλλυντικά', 'Dermocosmetics'], city: ['Αθήνα', 'Athens'] },
  { id: 'asklepios', name: 'Asklepios MedTech', initials: 'AM', colour: '#1F5FA8', sector: ['Ιατροτεχνολογικά προϊόντα', 'Medical devices'], city: ['Πάτρα', 'Patras'] },
  { id: 'elaia', name: 'Elaia Nutrition', initials: 'EN', colour: '#5F6E10', sector: ['Διατροφή και ευεξία', 'Nutrition and wellbeing'], city: ['Ηράκλειο', 'Heraklion'] },
];

const EMPTY_FIELDS = { headline: '', body: '', p1: '', p2: '', p3: '', cta: '', productName: '', inn: '', usage: '', eofNumber: '' };

function creative(id, companyId, name, category, template, duration, fields, style, art, gloss) {
  return {
    id, companyId, name, category, template, duration,
    fields: { ...EMPTY_FIELDS, ...fields },
    style: { align: 'left', ...style },
    media: { ...DEFAULT_MEDIA, art },
    gloss, seed: true,
  };
}

function buildCreatives() {
  return [
    { ...creative('cr-thalapon', 'thalassa', ['Thalapon 500 – πόνος και πυρετός', 'Thalapon 500 – pain and fever'], 'otc', 'image-card', 20, {
      headline: 'Πονοκέφαλος; Πυρετός;',
      body: 'Ανακούφιση από ήπιο έως μέτριο πόνο.',
      cta: 'Ρώτησε τον φαρμακοποιό σου',
      productName: 'Thalapon 500 mg δισκία', inn: 'παρακεταμόλη',
      usage: 'Για ενήλικες και εφήβους άνω των 12 ετών. Μην υπερβαίνετε τη συνιστώμενη δόση.',
    }, { bg: '#EEF6F3', fg: '#12242B', accent: '#0B6E7A', align: 'center' }, 'box',
    'Headache? Fever? Relief from mild to moderate pain. Ask your pharmacist.'), segment: 'pain' },

    { ...creative('cr-thalarin', 'thalassa', ['Thalarin – κρυολόγημα', 'Thalarin – common cold'], 'otc', 'video-motion', 30, {
      headline: 'Μπουκωμένη μύτη;',
      body: 'Ανακούφιση από τη ρινική συμφόρηση του κρυολογήματος.',
      cta: 'Διάβασε τις οδηγίες χρήσης',
      productName: 'Thalarin 0,1% ρινικό εκνέφωμα', inn: 'ξυλομεταζολίνη',
      usage: 'Για ενήλικες. Όχι για χρήση πάνω από 7 ημέρες.',
    }, { bg: '#0E3B4A', fg: '#FFFFFF', accent: '#7FE3D0', align: 'center' }, 'spray',
    'Blocked nose? Relief from the nasal congestion of a cold. Read the package leaflet.'), segment: 'cold' },

    { ...creative('cr-d3', 'kyklos', ['Kyklos D3 2000 – χειμώνας', 'Kyklos D3 2000 – winter'], 'supplement', 'image-split', 20, {
      headline: 'Βιταμίνη D3 για κάθε μέρα',
      body: 'Συμβάλλει στη φυσιολογική λειτουργία του ανοσοποιητικού συστήματος.',
      cta: 'Ζήτησέ το στο φαρμακείο',
      productName: 'Kyklos D3 2000 IU', eofNumber: '45872/12-05-2026',
    }, { bg: '#FFF5DC', fg: '#2B2140', accent: '#6B3FB5' }, 'bottle',
    'Vitamin D3 for every day. Contributes to the normal function of the immune system. Ask for it at the pharmacy.'), segment: 'vitamins' },

    { ...creative('cr-magnesium', 'kyklos', ['Kyklos Magnesium Night', 'Kyklos Magnesium Night'], 'supplement', 'text-points', 15, {
      headline: 'Μαγνήσιο πριν τον ύπνο',
      p1: 'Βαθύς ύπνος κάθε βράδυ', p2: 'Μία κάψουλα μετά το δείπνο', p3: 'Χωρίς ζάχαρη',
      cta: 'Ρώτησε τον φαρμακοποιό σου',
      productName: 'Kyklos Magnesium Night', eofNumber: '51204/03-09-2026',
    }, { bg: '#1E1B3A', fg: '#FFFFFF', accent: '#B9A4F5' }, null,
    'Magnesium before bed. Deep sleep every night. One capsule after dinner. Sugar free. Ask your pharmacist.'), segment: 'magnesium' },

    { ...creative('cr-immuno', 'kyklos', ['Kyklos Immuno C + Zinc', 'Kyklos Immuno C + Zinc'], 'supplement', 'text-statement', 10, {
      headline: 'Βιταμίνη C και ψευδάργυρος',
      body: 'Συμβάλλουν στη φυσιολογική λειτουργία του ανοσοποιητικού συστήματος.',
      cta: 'Ρώτησε τον φαρμακοποιό σου',
      productName: 'Kyklos Immuno C + Zinc', eofNumber: '53318/21-10-2026',
    }, { bg: '#F4DF72', fg: '#2B2140', accent: '#6B3FB5', align: 'center' }, null,
    'Vitamin C and zinc. They contribute to the normal function of the immune system. Ask your pharmacist.'), segment: 'vitamins' },

    { ...creative('cr-sun', 'dermalia', ['Dermalia Sun SPF50+', 'Dermalia Sun SPF50+'], 'cosmetic', 'image-full', 30, {
      headline: 'Αντηλιακό και τον χειμώνα',
      body: 'Ανάλαφρη υφή για κάθε μέρα, με SPF50+.',
      cta: 'Δοκίμασέ το στο φαρμακείο',
      productName: 'Dermalia Sun SPF50+',
    }, { bg: '#FBEADB', fg: '#3A1F2B', accent: '#B8456B' }, 'tube',
    'Sunscreen in winter too. A light texture for every day, with SPF50+. Try it at the pharmacy.'), segment: 'suncare' },

    creative('cr-sun-facts', 'dermalia', ['Ο ήλιος δεν κάνει διακοπές', 'The sun takes no holidays'], 'awareness', 'text-qa', 15, {
      headline: 'Χρειάζεται αντηλιακό τον χειμώνα;',
      body: 'Ναι. Η υπεριώδης ακτινοβολία φτάνει στο δέρμα όλο τον χρόνο, ακόμη και με συννεφιά.',
      cta: 'Ζήτησε συμβουλή από τον φαρμακοποιό σου',
    }, { bg: '#3A1F2B', fg: '#FFFFFF', accent: '#F5B38A' }, null,
    'Do you need sunscreen in winter? Yes. Ultraviolet radiation reaches the skin all year, even on cloudy days. Ask your pharmacist for advice.'),

    { ...creative('cr-arm', 'asklepios', ['Πιεσόμετρο Arm+', 'Arm+ blood pressure monitor'], 'device', 'image-split', 20, {
      headline: 'Μέτρα την πίεσή σου σωστά',
      body: 'Πιεσόμετρο μπράτσου με μεγάλη οθόνη και μνήμη 60 μετρήσεων.',
      cta: 'Δες το στο φαρμακείο',
      productName: 'Asklepios Arm+',
    }, { bg: '#EAF1FB', fg: '#0F2440', accent: '#1F5FA8' }, 'monitor',
    'Measure your blood pressure properly. Upper-arm monitor with a large display and memory for 60 readings. See it at the pharmacy.'), segment: 'pressure' },

    { ...creative('cr-tea', 'elaia', ['Elaia Τσάι του βουνού', 'Elaia Mountain tea'], 'parapharmacy', 'text-statement', 10, {
      headline: 'Ζεστό φλιτζάνι, ήρεμο βράδυ',
      body: 'Τσάι του βουνού από τον Όλυμπο, χωρίς καφεΐνη.',
      cta: 'Ζήτησέ το στο ταμείο',
      productName: 'Elaia Τσάι του βουνού',
    }, { bg: '#F2F5E1', fg: '#22280A', accent: '#5F6E10' }, null,
    'A warm cup, a calm evening. Mountain tea from Olympus, caffeine free. Ask for it at the counter.'), segment: 'herbal' },
  ];
}

/** Build the state of a first visit. */
export function buildSeed(today) {
  const pharmacies = buildPharmacies();
  const creatives = buildCreatives();
  const pricing = clonePricing();

  const pharmacyOfScreen = {};
  const screenInfo = {};
  for (const p of pharmacies) {
    for (const s of p.screens) {
      pharmacyOfScreen[s.id] = p.id;
      const q = scoreScreen(s, p);
      screenInfo[s.id] = { id: s.id, pharmacyId: p.id, tier: q.tier, audience: q.audience };
    }
  }
  const creativeById = Object.fromEntries(creatives.map((c) => [c.id, c]));
  const attest = (category) => Object.fromEntries(requiredAttestations(category).map((k) => [k, true]));
  const day = (offset) => addDays(today, offset);

  /** Decisions for every pharmacy of a screen list; `special` overrides single pharmacies. */
  const decide = (screenIds, on, special = {}) => {
    const out = {};
    for (const id of screenIds) {
      const pid = pharmacyOfScreen[id];
      if (out[pid]) continue;
      out[pid] = special[pid] ? { ...special[pid] } : { status: 'accepted', on };
    }
    return out;
  };

  const make = (c) => {
    const snapshot = c.status === 'draft' ? null : structuredClone(creativeById[c.creativeId]);
    const campaign = {
      seed: true, paid: false, decisions: {}, attest: {}, review: null, quote: null,
      ...c,
      companyId: creativeById[c.creativeId].companyId,
      category: creativeById[c.creativeId].category,
      duration: creativeById[c.creativeId].duration,
      creative: snapshot,
    };
    if (campaign.paid) {
      const airing = campaign.screenIds.filter((id) => campaign.decisions[pharmacyOfScreen[id]]?.status === 'accepted');
      campaign.quote = quote({ screens: airing.map((id) => screenInfo[id]), freq: campaign.freq, duration: campaign.duration, start: campaign.start, end: campaign.end }, pricing);
    }
    return campaign;
  };

  const s1 = ['ermou-1', 'ermou-2', 'tsimiski-1', 'tsimiski-2', 'kolonaki-1', 'ampelokipoi-1', 'ampelokipoi-2', 'glyfada-1', 'piraeus-1', 'piraeus-2', 'ippokratio-1', 'ippokratio-2', 'patra-1', 'heraklion-1', 'larisa-1', 'marousi-1'];
  const s2 = ['ermou-1', 'tsimiski-1', 'kolonaki-1', 'kolonaki-2', 'kifisia-1', 'kifisia-2', 'glyfada-1', 'glyfada-2', 'nsmyrni-1', 'pagkrati-1', 'kalamaria-1', 'heraklion-1'];
  const s3 = ['ermou-1', 'ermou-2', 'tsimiski-1', 'tsimiski-2', 'glyfada-2', 'port-2', 'rodos-1', 'rodos-2', 'chania-2', 'kerkyra-2', 'heraklion-2'];
  const s4 = ['ermou-1', 'tsimiski-1', 'ampelokipoi-1', 'ampelokipoi-2', 'ippokratio-2', 'piraeus-2', 'patra-1', 'patra-2', 'larisa-1', 'larisa-2', 'volos-1', 'ioannina-1', 'kalamata-1', 'kypseli-1'];
  const s5 = ['pagkrati-1', 'pagkrati-2', 'kypseli-2', 'peristeri-1', 'nsmyrni-2', 'chalandri-1', 'kallithea-1', 'nikaia-1', 'toumpa-1'];
  const s6 = ['kolonaki-1', 'ermou-1', 'ampelokipoi-1', 'glyfada-1', 'piraeus-1', 'tsimiski-1', 'ippokratio-1', 'patra-1', 'heraklion-1', 'larisa-1', 'volos-1', 'rodos-1'];
  const s7 = ['kolonaki-1', 'glyfada-1', 'kifisia-1', 'marousi-2', 'nsmyrni-1', 'kalamaria-1'];
  const s8 = ['port-2', 'rodos-2', 'chania-2', 'kerkyra-1', 'kerkyra-2', 'glyfada-2'];

  const campaigns = [
    make({
      id: 'ca-thalarin', name: ['Thalarin – εποχή κρυολογήματος', 'Thalarin – cold season'], creativeId: 'cr-thalarin',
      screenIds: s1, freq: 12, start: day(-10), end: day(17), status: 'approved', paid: true,
      createdOn: day(-16), submittedOn: day(-16), paidOn: day(-12),
      attest: attest('otc'), review: { approved: true, note: '', on: day(-15) },
      decisions: decide(s1, day(-14), {
        ermou: { status: 'accepted', on: day(-15), auto: true },
        tsimiski: { status: 'accepted', on: day(-15), auto: true },
        marousi: { status: 'declined', on: day(-13), reason: ['Προβάλλουμε ήδη ρινικό σπρέι άλλης εταιρείας αυτόν τον μήνα.', 'We already show another company’s nasal spray this month.'] },
      }),
    }),
    make({
      id: 'ca-d3', name: ['D3 2000 – χειμώνας', 'D3 2000 – winter'], creativeId: 'cr-d3',
      screenIds: s2, freq: 12, start: day(-3), end: day(24), status: 'approved', paid: true,
      createdOn: day(-9), submittedOn: day(-9), paidOn: day(-5),
      attest: attest('supplement'), review: { approved: true, note: '', on: day(-8) },
      decisions: decide(s2, day(-7), {
        ermou: { status: 'accepted', on: day(-8), auto: true },
        tsimiski: { status: 'accepted', on: day(-8), auto: true },
        kolonaki: { status: 'accepted', on: day(-8), auto: true },
        glyfada: { status: 'accepted', on: day(-8), auto: true },
      }),
    }),
    make({
      id: 'ca-sun', name: ['Sun SPF50+ – όλο τον χρόνο', 'Sun SPF50+ – all year round'], creativeId: 'cr-sun',
      screenIds: s3, freq: 12, start: day(5), end: day(32), status: 'approved', paid: true,
      createdOn: day(-6), submittedOn: day(-6), paidOn: day(-2),
      attest: attest('cosmetic'), review: { approved: true, note: '', on: day(-5) },
      decisions: decide(s3, day(-4), {
        ermou: { status: 'accepted', on: day(-5), auto: true },
        tsimiski: { status: 'accepted', on: day(-5), auto: true },
        glyfada: { status: 'accepted', on: day(-5), auto: true },
        port: { status: 'accepted', on: day(-5), auto: true },
        rodos: { status: 'accepted', on: day(-5), auto: true },
        heraklion: { status: 'accepted', on: day(-5), auto: true },
      }),
    }),
    make({
      id: 'ca-arm', name: ['Arm+ – μήνας καρδιάς', 'Arm+ – heart month'], creativeId: 'cr-arm',
      screenIds: s4, freq: 12, start: day(7), end: day(34), status: 'approved', paid: false,
      createdOn: day(-3), submittedOn: day(-3),
      attest: attest('device'), review: { approved: true, note: '', on: day(-2) },
      decisions: decide(s4, day(-1), {
        ermou: { status: 'accepted', on: day(-2), auto: true },
        tsimiski: { status: 'accepted', on: day(-2), auto: true },
        piraeus: { status: 'accepted', on: day(-2), auto: true },
        ampelokipoi: { status: 'accepted', on: day(-2), auto: true },
        ippokratio: { status: 'accepted', on: day(-2), auto: true },
        kypseli: { status: 'declined', on: day(-1), reason: ['Η οθόνη του ταμείου είναι μικρή για σποτ 20 δευτερολέπτων.', 'The counter screen is too small for a 20-second spot.'] },
        volos: { status: 'pending' },
        ioannina: { status: 'pending' },
        kalamata: { status: 'pending' },
      }),
    }),
    make({
      id: 'ca-tea', name: ['Τσάι του βουνού – γειτονιές της Αθήνας', 'Mountain tea – Athens neighbourhoods'], creativeId: 'cr-tea',
      screenIds: s5, freq: 4, start: day(6), end: day(19), status: 'review',
      createdOn: day(-1), submittedOn: day(-1), attest: attest('parapharmacy'),
    }),
    make({
      id: 'ca-thalapon', name: ['Thalapon – φθινόπωρο', 'Thalapon – autumn'], creativeId: 'cr-thalapon',
      screenIds: s6, freq: 6, start: day(-45), end: day(-11), status: 'approved', paid: true,
      createdOn: day(-52), submittedOn: day(-52), paidOn: day(-48),
      attest: attest('otc'), review: { approved: true, note: '', on: day(-51) },
      decisions: decide(s6, day(-50)),
    }),
    make({
      id: 'ca-magnesium', name: ['Magnesium Night – βόρεια προάστια', 'Magnesium Night – northern suburbs'], creativeId: 'cr-magnesium',
      screenIds: s7, freq: 4, start: day(4), end: day(31), status: 'rejected',
      createdOn: day(-4), submittedOn: day(-4), attest: attest('supplement'),
      review: {
        approved: false, on: day(-2),
        note: [
          'Το «Βαθύς ύπνος κάθε βράδυ» υπόσχεται αποτέλεσμα που δεν καλύπτεται από εγκεκριμένο ισχυρισμό υγείας. Αντικαταστήστε το, π.χ. με «Το μαγνήσιο συμβάλλει στη μείωση της κούρασης και της κόπωσης», και υποβάλετε ξανά.',
          '"Deep sleep every night" promises an effect that no authorised health claim covers. Replace it, for example with "Magnesium contributes to the reduction of tiredness and fatigue", and submit again.',
        ],
      },
    }),
    make({
      id: 'ca-sun-facts', name: ['Ο ήλιος δεν κάνει διακοπές – νησιά', 'The sun takes no holidays – islands'], creativeId: 'cr-sun-facts',
      screenIds: s8, freq: 2, start: day(10), end: day(23), status: 'draft', createdOn: day(-1),
    }),
  ];

  return {
    version: 2,
    anchor: today,
    lang: 'el',
    actor: null, // nobody is signed in on a first visit; see core/auth.js
    pricing,
    companies: COMPANIES,
    pharmacies,
    creatives,
    campaigns,
    images: {},
    plays: {},
    wizard: null,
    seq: 100,
  };
}

/** Neutral health tips the player shows between spots. */
export const HEALTH_TIPS = [
  { title: ['Πλύνε τα χέρια σου', 'Wash your hands'], text: ['Σαπούνι και νερό για 20 δευτερόλεπτα, πριν από κάθε γεύμα.', 'Soap and water for 20 seconds, before every meal.'], icon: 'drop' },
  { title: ['Πιες νερό', 'Drink water'], text: ['Έχε ένα μπουκάλι κοντά σου και πίνε τακτικά μέσα στη μέρα.', 'Keep a bottle nearby and drink regularly through the day.'], icon: 'glass' },
  { title: ['Περπάτησε 30 λεπτά', 'Walk for 30 minutes'], text: ['Λίγη κίνηση κάθε μέρα κάνει καλό στην καρδιά και στη διάθεση.', 'A little movement every day is good for the heart and the mood.'], icon: 'walk' },
  { title: ['Μέτρησε την πίεσή σου', 'Check your blood pressure'], text: ['Μία μέτρηση τον χρόνο είναι ένα καλό ξεκίνημα, ακόμη κι αν νιώθεις καλά.', 'One reading a year is a good start, even if you feel well.'], icon: 'heart' },
  { title: ['Κοιμήσου αρκετά', 'Get enough sleep'], text: ['Οι περισσότεροι ενήλικες χρειάζονται 7 έως 8 ώρες ύπνο.', 'Most adults need 7 to 8 hours of sleep.'], icon: 'moon' },
  { title: ['Ρώτησε τον φαρμακοποιό σου', 'Ask your pharmacist'], text: ['Πες του ποια φάρμακα παίρνεις ήδη, πριν ξεκινήσεις κάτι νέο.', 'Tell them which medicines you already take before you start a new one.'], icon: 'cross' },
];
