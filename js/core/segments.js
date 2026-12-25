// Product types within a category, and exclusivity: a pharmacy carries one company per
// product type at a time. Pure functions, covered by tests/segments.test.js.

import { holdsScreen } from './schedule.js';

export const SEGMENTS = {
  otc: { pain: ['Πόνος και πυρετός', 'Pain and fever'], cold: ['Κρυολόγημα και βήχας', 'Cold and cough'], stomach: ['Στομάχι και πέψη', 'Stomach and digestion'], allergy: ['Αλλεργία', 'Allergy'] },
  supplement: { vitamins: ['Βιταμίνες και ανοσοποιητικό', 'Vitamins and immunity'], magnesium: ['Μαγνήσιο και ύπνος', 'Magnesium and sleep'], joints: ['Αρθρώσεις', 'Joints'], omega: ['Ωμέγα-3', 'Omega-3'] },
  cosmetic: { suncare: ['Αντηλιακά', 'Sun care'], skincare: ['Περιποίηση δέρματος', 'Skin care'], oral: ['Στοματική υγιεινή', 'Oral care'], hair: ['Μαλλιά', 'Hair'] },
  device: { pressure: ['Πιεσόμετρα', 'Blood pressure monitors'], thermometer: ['Θερμόμετρα', 'Thermometers'], glucose: ['Μετρητές σακχάρου', 'Glucose meters'] },
  parapharmacy: { herbal: ['Βότανα και ροφήματα', 'Herbs and teas'], baby: ['Βρεφική φροντίδα', 'Baby care'], hygiene: ['Υγιεινή', 'Hygiene'] },
};

/** The product type of a spot; null when it names no product (health awareness). */
export function segmentOf(creative) {
  const list = SEGMENTS[creative?.category];
  if (!list) return null;
  return list[creative.segment] ? creative.segment : Object.keys(list)[0];
}

/**
 * The campaign of another company that holds this product type in a pharmacy during the
 * dates of the plan, or null. With several, the one that ends last.
 */
export function exclusivityHolder(pharmacyId, plan, campaigns, pharmacyOfScreen, excludeId = null) {
  if (!plan.segment) return null;
  let holder = null;
  for (const c of campaigns) {
    if (c.id === excludeId || c.companyId === plan.companyId) continue;
    if (!(c.start <= plan.end && plan.start <= c.end)) continue;
    if (segmentOf(c.creative) !== plan.segment) continue;
    const here = (c.screenIds || []).some((id) => pharmacyOfScreen(id) === pharmacyId && holdsScreen(c, id, pharmacyId));
    if (here && (!holder || c.end > holder.end)) holder = c;
  }
  return holder;
}
