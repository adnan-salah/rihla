// Small helpers for Arabic text, shared by the app, the engine and the checker.
const MARKS = '\u064B-\u0652\u0670'; // tanween, short vowels, shadda, sukun, small alif
const MARK = new RegExp(`[${MARKS}]`);
const LETTER = /[\u0621-\u064A]/;
const ZWJ = '\u200D';
// Letters that never connect to the letter after them.
const NO_JOIN_AFTER = new Set([...'اأإآدذرزوؤءةى']);

export const stripMarks = (s) => s.replace(new RegExp(`[${MARKS}\u0640]`, 'g'), '');
export const lettersOf = (s) => [...s].filter((ch) => LETTER.test(ch));
export const marksOf = (s) => [...s].filter((ch) => MARK.test(ch));
export const hasLatin = (s) => /[A-Za-z]/.test(s);

/** Split a word into pieces: each letter with the marks that sit on it. */
export function clusters(word) {
  const out = [];
  for (const ch of word) {
    if (MARK.test(ch) && out.length) out[out.length - 1] += ch;
    else out.push(ch);
  }
  return out;
}

/** The same pieces with invisible joiners added, so each piece keeps its joined shape when drawn on its own. */
export function joinable(pieces) {
  const out = [...pieces];
  for (let i = 0; i < out.length - 1; i++) {
    const a = pieces[i][0], b = pieces[i + 1][0];
    if (LETTER.test(a) && LETTER.test(b) && !NO_JOIN_AFTER.has(a) && b !== 'ء') {
      out[i] += ZWJ;
      out[i + 1] = ZWJ + out[i + 1];
    }
  }
  return out;
}
