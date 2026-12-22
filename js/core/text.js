// Text helpers shared by the compliance engine and the ad coach. Pure functions.

/**
 * Fold text for matching: lower case, Greek accents and diaeresis removed, final sigma
 * turned into a plain sigma. Returns the folded text and, for every folded character,
 * the index of the character it came from, so a match can be shown in the original text.
 */
export function fold(input) {
  const source = String(input ?? '').normalize('NFC');
  let text = '';
  const map = [];
  for (let i = 0; i < source.length; i++) {
    let folded = source[i].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (folded === 'ς') folded = 'σ';
    for (const ch of folded) {
      text += ch;
      map.push(i);
    }
  }
  return { text, map, source };
}

/** Folded text only. */
export const foldText = (input) => fold(input).text;

/** Number of words in a string. */
export const countWords = (input) => String(input ?? '').trim().split(/\s+/).filter(Boolean).length;

/** True when the value has something other than white space. */
export const filled = (value) => String(value ?? '').trim().length > 0;

/**
 * First match of a pattern in the folded form of `input`.
 * Returns { start, end, excerpt } in terms of the original string, or null.
 */
export function findFolded(input, pattern) {
  const { text, map, source } = fold(input);
  const re = new RegExp(pattern.source, pattern.flags.replace('g', ''));
  const m = re.exec(text);
  if (!m || m[0].length === 0) return null;
  const start = map[m.index];
  const end = map[m.index + m[0].length - 1] + 1;
  return { start, end, excerpt: source.slice(start, end) };
}
