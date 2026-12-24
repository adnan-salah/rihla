// The content checker. `node tools/check.js` reads everything under content/ and lists every problem
// in plain English. It exits with an error when there is at least one.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { clusters, lettersOf, marksOf, stripMarks, hasLatin } from '../engine/arabic.js';
import { makeMatcher, tokens, bare } from '../engine/words.js';

const BANNED = /\b(wine|beer|alcohol|whisky|vodka|pork|bacon|ham|casino|gambl\w*|bet|betting|lottery|girlfriend|boyfriend|dating)\b/i;
const STATUSES = ['unreviewed', 'approved', 'needs-fix'];
const LONG_VOWEL = new Set([...'اويى']);
const isArabic = (s) => typeof s === 'string' && lettersOf(s).length > 0;
const CHOICE_TYPES = ['hear-choose-letter', 'blend', 'read-choose-meaning', 'read-sentence', 'fill-gap', 'passage-questions'];
const ARABIC_OPTION_TYPES = ['hear-choose-letter', 'blend'];
const SENTENCE_TYPES = ['read-sentence', 'order', 'fill-gap'];
const PASSAGE_TYPES = ['passage-questions', 'read-aloud', 'timed-reading'];
const has = (c, mark) => !!c && c.includes(mark);

/** A letter may go without a mark when it only lengthens a vowel, or is silent. */
const silent = (c, i, a) => c[0] === 'ا' || c[0] === 'ى' || c[0] === 'آ'
  || (c[0] === 'و' && has(a[i - 1], '\u064F')) || (c[0] === 'ي' && has(a[i - 1], '\u0650'))
  || (c[0] === 'ل' && a[i - 1] === 'ا' && has(a[i + 1], '\u0651'));   // the ل of ال before a sun letter
/** Every non-final letter must carry a mark. With `all`, the final letter must too. */
const unmarked = (s, all = false) => clusters(s).filter((c, i, a) => lettersOf(c).length && !marksOf(c).length && (i < a.length - 1 || all) && !silent(c, i, a));

/** The share of a passage's words the reader already knows. From Section 4 on this must be at least 95%. */
export function knownShare(sentences, match, usable) {
  const all = sentences.flatMap((s) => tokens(s)).filter((t) => lettersOf(t).length);
  const unknown = all.filter((t) => !match(t, usable)).map(bare);
  return { share: all.length ? 1 - unknown.length / all.length : 1, unknown };
}

export function checkContent({ letters, marks, signs = [], words, units, stories = [] }) {
  const problems = [];
  const say = (where, what) => problems.push(`${where}: ${what}`);

  // --- IDs ---
  const seen = new Map();
  const claim = (id, where) => {
    if (!id) return say(where, 'has no ID');
    if (seen.has(id)) say(where, `ID ${id} is already used by ${seen.get(id)}`);
    else seen.set(id, where);
  };
  letters.forEach((l) => claim(l.id, `letter ${l.char}`));
  marks.forEach((m) => claim(m.id, `mark ${m.name}`));
  signs.forEach((g) => claim(g.id, `sign ${g.name}`));
  words.forEach((w) => claim(w.id, `word ${w.ar}`));
  const reviewOk = (x, where) => { if (!STATUSES.includes(x.review?.status)) say(where, 'has no valid review status'); };

  // --- master word list ---
  for (const w of words) {
    const where = `word ${w.id}`;
    for (const f of ['ar', 'plain', 'pausal', 'firstUnit']) if (!w[f]) say(where, `is missing "${f}"`);
    if (!w.en?.length || w.en.some((e) => !e.trim())) say(where, 'has no English meaning');
    if (!w.audio) say(where, 'has no audio entry');
    reviewOk(w, where);
    if (w.ar && w.plain && stripMarks(w.ar) !== w.plain) say(where, `unvowelled spelling "${w.plain}" does not match "${w.ar}"`);
    if (w.ar && w.pausal && stripMarks(w.pausal) !== stripMarks(w.ar)) say(where, `stopping form "${w.pausal}" does not match "${w.ar}"`);
    if (w.ar && unmarked(w.ar, true).length) say(where, `"${w.ar}" is missing a vowel mark on ${unmarked(w.ar, true).join(' ')}`);
    if (w.en?.some((e) => BANNED.test(e))) say(where, 'uses a banned-topic word');
  }
  const wordById = new Map(words.map((w) => [w.id, w]));
  const match = makeMatcher(words.filter((w) => w.pausal));
  const sentenceById = new Map();   // every sentence so far, with the unit it belongs to

  // --- units ---
  const unitIds = new Set(units.map((u) => u.id));
  // The same word taught twice means a later unit re-teaches it as new.
  const taught = new Map();
  for (const w of words) { if (taught.has(w.pausal)) say(`word ${w.id}`, `"${w.pausal}" is already taught as ${taught.get(w.pausal)}`); else taught.set(w.pausal, w.id); }
  for (const w of words) if (w.firstUnit && !unitIds.has(w.firstUnit)) say(`word ${w.id}`, `first unit ${w.firstUnit} does not exist`);

  for (const u of [...units].sort((a, b) => a.id.localeCompare(b.id))) {
    claim(u.id, `unit ${u.id}`);
    reviewOk(u, `unit ${u.id}`);
    for (const f of ['title', 'goal', 'guide']) if (!u[f]?.trim()) say(`unit ${u.id}`, `is missing its ${f}`);
    if (BANNED.test(`${u.title} ${u.goal} ${u.guide}`)) say(`unit ${u.id}`, 'uses a banned-topic word');

    const taughtLetters = new Set([...letters, ...signs.filter((g) => g.char)].filter((l) => l.unit <= u.id).map((l) => l.char));
    const notYet = signs.filter((g) => g.pattern && g.unit > u.id).map((g) => ({ ...g, re: new RegExp(g.pattern) }));
    const taughtMarks = new Set(marks.filter((m) => m.unit <= u.id).map((m) => m.char));
    const knownWords = new Set(words.filter((w) => w.firstUnit <= u.id).flatMap((w) => [w.pausal, w.ar]));
    const audioItems = new Map([...letters, ...words, ...(u.syllables ?? [])].map((x) => [x.id, x.audio]));
    (u.syllables ?? []).forEach((s) => { claim(s.id, `syllable ${s.ar}`); if (!s.audio) say(`syllable ${s.id}`, 'has no audio entry'); });

    const taughtOnly = (s, where) => {
      if (hasLatin(s)) say(where, `"${s}" has English letters where Arabic should be`);
      for (const ch of new Set(lettersOf(s))) if (!taughtLetters.has(ch)) say(where, `"${s}" uses the letter ${ch}, not taught by ${u.id}`);
      for (const ch of new Set(marksOf(s))) if (!taughtMarks.has(ch)) say(where, `"${s}" uses a mark not taught by ${u.id}`);
      for (const t of tokens(s)) for (const g of notYet) if (g.re.test(bare(t))) say(where, `"${bare(t)}" uses ${g.name}, not taught until ${g.unit}`);
    };

    // sentences: only taught letters and rules, fully vowelled, and every word a known word
    for (const s of u.sentences ?? []) {
      const where = `${u.id} sentence ${s.id ?? '(no ID)'}`;
      claim(s.id, where);
      reviewOk(s, where);
      sentenceById.set(s.id, { ...s, unit: u.id });
      if (!s.en?.length || s.en.some((e) => !e.trim())) say(where, 'has no English meaning');
      if (s.en?.some((e) => BANNED.test(e))) say(where, 'uses a banned-topic word');
      if (!s.ar || lettersOf(s.ar).length === 0) { say(where, 'has no Arabic'); continue; }
      taughtOnly(s.ar, where);
      for (const t of tokens(s.ar)) {
        const word = bare(t);
        if (!lettersOf(word).length) continue;
        const atStop = word !== t;   // followed by punctuation: the reader stops here, so the last vowel may be left off
        if (unmarked(word, !atStop).length) say(where, `"${word}" is missing a vowel mark on ${unmarked(word, !atStop).join(' ')}`);
        if (!match(t, (w) => w.firstUnit <= u.id)) say(where, `"${word}" is not a word taught by ${u.id}`);
      }
    }

    const used = new Set();
    for (const l of u.lessons ?? []) {
      claim(l.id, `lesson ${l.id}`);
      if (!l.exercises?.length) say(`lesson ${l.id}`, 'has no exercises');
      for (const id of l.exercises ?? []) {
        used.add(id);
        if (!u.exercises.some((x) => x.id === id)) say(`lesson ${l.id}`, `refers to exercise ${id}, which is not in the unit`);
      }
    }

    for (const x of u.exercises ?? []) {
      const where = `${u.id} exercise ${x.id ?? '(no ID)'} (${x.type})`;
      claim(x.id, where);
      reviewOk(x, where);
      if (x.id && !used.has(x.id)) say(where, 'is not used by any lesson');
      if (!x.tests?.length) say(where, 'does not say which item it tests');
      for (const t of x.tests ?? []) if (!seen.has(t.item)) say(where, `tests ${t.item}, which does not exist`);
      const d = x.data ?? {};

      // answers
      if (CHOICE_TYPES.includes(x.type)) {
        if (!Array.isArray(d.options) || d.options.length < 2) say(where, 'needs at least two options');
        else {
          if (!Number.isInteger(d.answer) || d.answer < 0 || d.answer >= d.options.length) say(where, 'has no valid answer');
          if (new Set(d.options).size !== d.options.length) say(where, 'has the same option twice');
        }
      }
      if (x.type === 'spot-letter' && !(d.text && d.target && lettersOf(d.text).includes(d.target))) say(where, 'the letter to find is not in the text');
      if (x.type === 'build-word' && !d.target) say(where, 'has no word to build');
      if (x.type === 'blend' && !d.parts?.length) say(where, 'has no parts to blend');
      if (x.type === 'trace' && !d.glyph) say(where, 'has no letter to trace');
      const sentence = sentenceById.get(d.sentence);
      if (SENTENCE_TYPES.includes(x.type) && !sentence) say(where, `refers to sentence ${d.sentence}, which has not appeared by ${u.id}`);
      if (PASSAGE_TYPES.includes(x.type)) {
        if (!d.passage?.length) say(where, 'has no passage');
        for (const id of d.passage ?? []) if (!sentenceById.has(id)) say(where, `refers to sentence ${id}, which has not appeared by ${u.id}`);
      }
      if (x.type === 'read-sentence' && sentence && !sentence.en.includes(d.options?.[d.answer])) say(where, `the answer "${d.options?.[d.answer]}" is not a listed meaning of the sentence`);
      if (x.type === 'order' && sentence && tokens(sentence.ar).length < 2) say(where, 'the sentence has only one word, so there is nothing to put in order');
      if (x.type === 'fill-gap' && sentence) {
        const gap = tokens(sentence.ar)[d.gap];
        if (!gap) say(where, 'the gap is not a word of the sentence');
        else if (bare(gap) !== d.options?.[d.answer]) say(where, `the answer "${d.options?.[d.answer]}" is not the missing word "${bare(gap)}"`);
      }
      if (x.type === 'passage-questions' && !d.question?.trim()) say(where, 'has no question');
      if (['read-sentence', 'passage-questions'].includes(x.type) && [d.question, ...(d.options ?? [])].some((o) => BANNED.test(o ?? ''))) say(where, 'uses a banned-topic word');

      // audio
      if (x.type.startsWith('hear-') && !audioItems.get(d.audio)) say(where, `has no audio entry for ${d.audio ?? 'its sound'}`);

      // translations and word links
      const w = d.word ? wordById.get(d.word) : null;
      if (d.word && !w) say(where, `refers to word ${d.word}, which does not exist`);
      if (x.type === 'read-choose-meaning') {
        if (!w) say(where, 'has no word to read');
        else if (!w.en.includes(d.options?.[d.answer])) say(where, `the answer "${d.options?.[d.answer]}" is not a listed meaning of ${w.ar}`);
        if (d.options?.some((o) => BANNED.test(o))) say(where, 'uses a banned-topic word');
      }

      // everything the learner must read
      const answerText = ARABIC_OPTION_TYPES.includes(x.type) ? d.options?.[d.answer] : null;
      const mustBeReal = [d.text, d.target, answerText].filter(Boolean);
      const allArabic = [...mustBeReal, ...(d.parts ?? []), ...(d.extra ?? []), ...(x.type === 'trace' ? [d.glyph] : []), ...([...ARABIC_OPTION_TYPES, 'fill-gap'].includes(x.type) ? d.options ?? [] : [])];
      for (const s of allArabic) {
        if (typeof s !== 'string') { say(where, 'has something that is not text where Arabic should be'); continue; }
        taughtOnly(s, where);
      }
      for (const s of mustBeReal.filter(isArabic)) {
        if (unmarked(s).length) say(where, `"${s}" is missing a vowel mark on ${unmarked(s).join(' ')}`);
        if (!d.practice && clusters(s).length > 1 && !knownWords.has(s) && !match(s, (k) => k.firstUnit <= u.id)) say(where, `"${s}" is not spelled as in the word list for ${u.id} and is not marked as a practice sound`);
      }
      const shown = x.type === 'spot-letter' ? d.text : d.target;
      if (w && shown && shown !== w.pausal && shown !== w.ar) say(where, `"${shown}" is spelled differently from the word list (${w.pausal})`);
      if (w && w.firstUnit > u.id) say(where, `uses ${w.ar} before it is taught in ${w.firstUnit}`);
    }
  }

  // --- library stories: built from sentences the reader has met, at least 95% known words ---
  for (const t of stories) {
    const where = `story ${t.id ?? '(no ID)'}`;
    claim(t.id, where);
    reviewOk(t, where);
    if (!t.title?.en?.trim() || !t.title?.ar?.trim()) say(where, 'is missing its title');
    if (!unitIds.has(t.afterUnit)) say(where, `opens after ${t.afterUnit}, which does not exist`);
    if (!t.sentences?.length) say(where, 'has no sentences');
    const lines = [];
    for (const id of t.sentences ?? []) {
      const s = sentenceById.get(id);
      if (!s) say(where, `refers to sentence ${id}, which does not exist`);
      else if (s.unit > t.afterUnit) say(where, `uses sentence ${id} from ${s.unit}, after the story opens`);
      else lines.push(s.ar);
    }
    const glossed = new Set(t.newWords ?? []);
    for (const id of glossed) if (!wordById.has(id)) say(where, `glosses word ${id}, which does not exist`);
    const { share, unknown } = knownShare([t.title?.ar ?? '', ...lines], match, (w) => w.firstUnit <= t.afterUnit);
    if (share < 0.95) say(where, `only ${Math.round(share * 100)}% of its words are known by ${t.afterUnit}; it needs 95%`);
    for (const word of unknown) if (!match(word, (w) => glossed.has(w.id))) say(where, `"${word}" is not known by ${t.afterUnit} and is not listed as a new word`);
    for (const q of t.questions ?? []) {
      if (!q.q?.trim() || !Array.isArray(q.options) || q.options.length < 2 || !Number.isInteger(q.answer) || !q.options[q.answer]) say(where, 'has a question without a valid answer');
      if (BANNED.test(`${q.q} ${(q.options ?? []).join(' ')}`)) say(where, 'uses a banned-topic word');
    }
    if (BANNED.test(t.title?.en ?? '')) say(where, 'uses a banned-topic word');
  }
  return problems;
}

export function loadContent(dir = 'content') {
  const read = (p) => JSON.parse(readFileSync(`${dir}/${p}`, 'utf8'));
  const units = readdirSync(`${dir}/units`).filter((f) => f.endsWith('.json')).map((f) => read(`units/${f}`));
  return { ...read('letters.json'), ...read('words.json'), units, course: read('course.json'), stories: existsSync(`${dir}/stories.json`) ? read('stories.json').stories : [] };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const content = loadContent();
  const problems = checkContent(content);
  const listed = new Set(content.course.sections.flatMap((s) => s.units));
  for (const u of content.units) if (!listed.has(u.id)) problems.push(`unit ${u.id}: is not listed in course.json`);
  for (const id of listed) if (!content.units.some((u) => u.id === id)) problems.push(`course.json: lists ${id}, which has no file`);
  const n = content.units.reduce((a, u) => a + u.exercises.length, 0);
  console.log(`Checked ${content.units.length} units, ${n} exercises, ${content.words.length} words, ${content.units.reduce((a, u) => a + (u.sentences?.length ?? 0), 0)} sentences, ${content.stories.length} stories.`);
  if (problems.length) { console.log(`${problems.length} problem(s):\n- ${problems.join('\n- ')}`); process.exit(1); }
  console.log('No problems found.');
}
