// Working out which word-list entry each word of a sentence is. Arabic words carry prefixes
// (and, the, in...) and endings (my, your, she...), so a sentence word is matched by peeling those off.
import { stripMarks, clusters } from './arabic.js';

const PUNCT = /[.,،؛؟?!:«»"()\u2026-]/g;
/** The words of a sentence as written, punctuation still attached. */
export const tokens = (sentence) => sentence.split(/\s+/).filter(Boolean);
/** A sentence word without its punctuation. */
/** Section 6 text is mostly unvowelled: a word keeps its marks only if it is new in that unit, is a name, or is not in the word list. */
export const keepsMarks = (word, unit) => !word || word.firstUnit === unit || word.type === 'name';

export const bare = (token) => token.replace(PUNCT, '');

/** Reading speed. */
export const wordsPerMinute = (count, ms) => Math.round(count / (ms / 60_000));

const PREFIXES = ['و', 'ف', 'ب', 'لل', 'ل', 'ك', 'ال', 'س'];   // لل is "to the": ل and ال written together; س is "will"
const FUTURE = /^س[أتين]/;   // س only means "will" before the first letter of a "now" form, so سَعِيدَة is not read as عِيد
const PRONOUNS = ['ها', 'كم', 'نا', 'ي', 'ك', 'ه'];   // her, your (plural), our, my, your, his
const ENDINGS = ['وا', 'ت', 'ا'];                     // they did, she did, the extra alif of ـًا
/** A vowelled form without the marks on its last letter, so case endings do not matter. */
const core = (form) => { const cs = clusters(form); cs[cs.length - 1] = cs[cs.length - 1][0]; return cs.join(''); };

/** Do the marks on a run of a sentence word's letters fit a word-list form? The last letter's vowel is only
 *  a case ending, so for that letter just the shadda has to agree. After ال a sun letter is doubled
 *  (الدُّرْج), so a shadda on the first letter is allowed. */
const fits = (run, form) => { const f = clusters(form); return f.length === run.length && f.every((c, k) => (k < f.length - 1 ? c === run[k] || (k === 0 && c === run[0].replace('\u0651', '')) : c.includes('\u0651') === run[k].includes('\u0651'))); };

const lastVowel = (c) => c.slice(1).replace('\u0651', '');
const endAgrees = (cluster, form) => { const v = lastVowel(clusters(form).at(-1)); return !v || v === lastVowel(cluster); };

/** Returns match(token, usable): the word a sentence word belongs to, or null. `usable` says which words may be used. */
export function makeMatcher(words) {
  const index = new Map();
  for (const w of words) for (const form of [w.pausal, ...(w.forms ?? [])]) {
    const p = stripMarks(form);
    if (!index.has(p)) index.set(p, []);
    index.get(p).push({ w, form, core: core(form) });
  }
  return (token, usable = () => true) => {
    const text = bare(token), found = [];
    // Collects every word the letters lo..hi could be, peeling prefixes and endings up to `depth` times.
    const walk = (p, lo, hi, depth) => {
      for (const c of index.get(p) ?? []) if (usable(c.w)) found.push({ ...c, lo, hi });
      if (depth === 0) return;
      for (const pre of PREFIXES) if (p.startsWith(pre) && p.length > pre.length && (pre !== 'س' || FUTURE.test(p))) walk(p.slice(pre.length), lo + pre.length, hi, depth - 1);
      for (const suf of PRONOUNS) if (p.endsWith(suf) && p.length > suf.length) {
        const stem = p.slice(0, -suf.length);
        if (stem.endsWith('ت')) walk(stem.slice(0, -1) + 'ة', lo, hi - suf.length, depth - 1);   // ة turns into ت before an ending
        walk(stem, lo, hi - suf.length, depth - 1);
      }
      for (const suf of ENDINGS) if (p.endsWith(suf) && p.length > suf.length) walk(p.slice(0, -suf.length), lo, hi - suf.length, depth - 1);
      if (p.endsWith('ة') && p.length > 1) walk(p.slice(0, -1), lo, hi - 1, depth - 1); // feminine of a describing word
    };
    const plain = stripMarks(text), cs = clusters(text);
    walk(plain, 0, plain.length, 4);
    // Several words can fit the letters (وَجَدَتْ "she found" also peels down to جَدّ "grandfather"; مِنْ and مَنْ share
    // their letters), so take the first whose vowel marks agree with the sentence word.
    // Of those, one whose last vowel does not clash comes first: أَسْرَعُ is "faster" (أَسْرَع), not "he hurried" (أَسْرَعَ).
    const fitting = cs.length === plain.length ? found.filter((c) => fits(cs.slice(c.lo, c.hi), c.form)) : [];
    const byMarks = fitting.find((c) => endAgrees(cs[c.hi - 1], c.form)) || fitting[0];
    return (byMarks || found.find((c) => text.includes(c.core)) || found[0])?.w ?? null;
  };
}
