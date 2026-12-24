// Builds unit files from the hand-written content in course-21-60.js, course-61-100.js, course-101-150.js, course-151-200.js and course-201-205.js.
//   node tools/seed-units.js <first unit> [last unit] [--overwrite]
// Everything before the first unit is read from the content files and left alone, so a new batch is added with
// e.g. "node tools/seed-units.js 66 70". Every new word, sentence, exercise and story gets a permanent ID, in a
// fixed order, carrying on from the last one in use. It refuses to replace existing unit files unless --overwrite
// is given: once a fluent reader has reviewed a unit, edit its JSON file instead of running this again.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { clusters, stripMarks, lettersOf } from '../engine/arabic.js';
import { makeMatcher, tokens, bare } from '../engine/words.js';
import { UNITS as A, FORMS as FA } from './course-21-60.js';
import { UNITS as B, FORMS as FB } from './course-61-100.js';
import { UNITS as C, FORMS as FC } from './course-101-150.js';
import { UNITS as E, FORMS as FE } from './course-151-200.js';
import { UNITS as G, FORMS as FG } from './course-201-205.js';

const args = process.argv.slice(2), [from = 21, last = Infinity] = args.filter((a) => /^\d+$/.test(a)).map(Number);
const uid = (n) => `u${String(n).padStart(3, '0')}`;
const sectionFor = (n) => (n <= 20 ? 1 : n <= 40 ? 2 : n <= 60 ? 3 : n <= 100 ? 4 : n <= 150 ? 5 : n <= 200 ? 6 : 7);   // 7: the extra grammar units added after the course was finished
if (existsSync(`content/units/${uid(from)}.json`) && !args.includes('--overwrite')) {
  console.log(`Units from ${from} on already exist. Edit the JSON files, or pass --overwrite to rebuild them (this discards any review marks on them).`);
  process.exit(1);
}

// Arabic marks are put in one standard order, so the same word is always the same string.
const nfc = (x) => (typeof x === 'string' ? x.normalize('NFC') : Array.isArray(x) ? x.map(nfc) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [nfc(k), nfc(v)])) : x);
// A later course file adds forms to a word; it never takes away the ones an earlier file gave it.
const FORMS = {};
for (const [k, v] of [FA, FB, FC, FE, FG].flatMap((f) => Object.entries(nfc(f)))) FORMS[k] = [...new Set([...(FORMS[k] ?? []), ...v])];
const UNITS = nfc([...A, ...B, ...C, ...E, ...G]).filter((u) => u.n >= from && u.n <= last);
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const write = (p, x) => writeFileSync(p, JSON.stringify(x, null, 2) + '\n');
const review = () => ({ status: 'unreviewed', by: null, date: null, note: null });
const audio = (source) => ({ source, normal: false, slow: false });
const rngFor = (seed) => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const mix = (rng, list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (list) => [...new Set(list)];

// ---------- what already exists (everything before the first unit being built) ----------
const words = read('content/words.json').words.filter((w) => w.firstUnit < uid(from));
const base = Array.from({ length: from - 1 }, (_, i) => read(`content/units/${uid(i + 1)}.json`));
const stories = (existsSync('content/stories.json') ? read('content/stories.json').stories : []).filter((t) => t.afterUnit < uid(from));
const allSentences = base.flatMap((u) => (u.sentences ?? []).map((s) => ({ ...s, unit: u.id })));
let nw = words.length, ns = allSentences.length, nt = stories.length;
let nx = Math.max(...base.flatMap((u) => u.exercises.map((x) => Number(x.id.slice(2)))));
const SPOT = { 'ا': 'g-alif', 'ي': 'l-ya', 'و': 'l-waw', 'ة': 'g-ta-marbuta', 'ى': 'g-alif-maqsura', 'إ': 'g-hamza-below', 'آ': 'g-madda', 'ؤ': 'g-hamza-waw', 'ئ': 'g-hamza-ya', 'ء': 'g-hamza' };
const KIND = { n: 'noun', i: 'noun', v: 'verb', p: 'particle', name: 'name' };   // i: a noun whose ending never changes
/** The form used when you stop on a word: nouns lose their last vowel or n ending, doing words and small words do not change. */
const pausalOf = (ar, kind) => (kind === 'n' ? ar.replace(/[\u064B-\u0650](\u0651?)$/, '$1') : kind === 'name' ? ar.replace(/[\u064B-\u0650]$/, '') : ar);

// ---------- words ----------
for (const u of UNITS) {
  u.id = uid(u.n);
  u.newWords = u.words.map(([ar, en, kind = 'n', gender]) => {
    const w = { id: `w-${String(++nw).padStart(6, '0')}`, ar, plain: stripMarks(ar), pausal: pausalOf(ar, kind), en: en.split(';'), type: KIND[kind], ...(gender ? { gender } : {}), firstUnit: u.id, review: review(), audio: audio('tts') };
    words.push(w);
    return w;
  });
}
for (const w of words) delete w.forms;   // the lists in the course files are the only source of extra forms
for (const [pausal, forms] of Object.entries(FORMS)) { const w = words.find((x) => x.pausal === pausal); if (w) w.forms = forms; }
const match = makeMatcher(words);

// ---------- sentences ----------
// s: sentences on their own. p (from Unit 61): the unit's story or passage. Without p, the sentences are the passage.
const unknown = [];   // every word no unit has taught yet, reported together
for (const u of UNITS) {
  u.sentences = [...u.s, ...(u.p ?? [])].map(([ar, en]) => {
    const ids = tokens(ar).filter((t) => lettersOf(t).length).map((t) => {
      const w = match(t, (x) => x.firstUnit <= u.id);
      if (!w) { unknown.push(`${u.id}: "${bare(t)}" in "${ar}"`); return null; }
      return w.id;
    });
    const s = { id: `s-${String(++ns).padStart(6, '0')}`, ar, plain: stripMarks(ar), en: en.split(';'), words: uniq(ids), review: review(), audio: audio('tts'), unit: u.id };
    allSentences.push(s);
    return s;
  });
}
if (unknown.length) throw new Error(`not words known by their unit:\n${unknown.join("\n")}`);

// ---------- exercises ----------
for (const u of UNITS) {
  const rng = rngFor(u.n * 7919), exercises = [], lessons = [];
  const known = words.filter((w) => w.firstUnit <= u.id), earlier = known.filter((w) => w.firstUnit < u.id);
  const byId = new Map(known.map((w) => [w.id, w]));
  const X = (type, stage, tests, data) => { const id = `x-${String(++nx).padStart(7, '0')}`; exercises.push({ id, type, stage, tests, modes: ['kid', 'adult'], data, review: review() }); return id; };
  const others = (list, not, n) => mix(rng, uniq(list).filter((x) => !not.includes(x))).slice(0, n);
  const article = (t) => t.match(/^(?:\u0648\u064E)?\u0627\u0644\u0652?/)?.[0];

  const blend = (text, item, pool) => X('blend', 'recognise', [{ item, skill: 'reading' }], { parts: article(text) && !text.startsWith('وَ') ? [article(text), text.slice(article(text).length)] : clusters(text), options: [text, ...others(pool, [text], 2)], answer: 0 });
  const meaning = (w) => X('read-choose-meaning', 'recognise', [{ item: w.id, skill: 'meaning' }], { word: w.id, options: [w.en[0], ...others(known.map((k) => k.en[0]), w.en, 2)], answer: 0 });
  const build = (w) => X('build-word', 'recall', [{ item: w.id, skill: 'writing' }], { target: w.pausal, word: w.id, prompt: 'meaning', extra: others(known.flatMap((k) => clusters(k.pausal)), clusters(w.pausal), 2) });
  const spot = (w) => { const ch = [...(u.spot ?? '')].find((c) => lettersOf(w.pausal).includes(c)); return ch && X('spot-letter', 'recognise', [{ item: SPOT[ch], skill: 'reading' }], { text: w.pausal, target: ch, word: w.id }); };
  const firstNew = (s) => s.words.find((id) => byId.get(id)?.firstUnit === u.id) ?? s.words[0];
  const readSentence = (s, pool) => X('read-sentence', 'recognise', [{ item: firstNew(s), skill: 'meaning' }], { sentence: s.id, options: [s.en[0], ...others(pool.map((p) => p.en[0]), s.en, 2)], answer: 0 });
  const order = (s) => X('order', 'recall', [{ item: firstNew(s), skill: 'meaning' }], { sentence: s.id });
  const fillGap = (s, pool) => {
    const toks = tokens(s.ar), isNew = (t) => match(t, (x) => x.firstUnit <= u.id)?.firstUnit === u.id;
    const gap = toks.findIndex(isNew) >= 0 ? toks.findIndex(isNew) : toks.length - 1;
    const w = match(toks[gap], (x) => x.firstUnit <= u.id);
    const wrong = others(pool.flatMap((p) => tokens(p.ar)).filter((t) => lettersOf(t).length && match(t, (x) => x.firstUnit <= u.id) !== w).map(bare), toks.map(bare), 2);
    return wrong.length === 2 && X('fill-gap', 'recall', [{ item: w.id, skill: 'reading' }], { sentence: s.id, gap, options: [bare(toks[gap]), ...wrong], answer: 0 });
  };
  const own = u.sentences.slice(0, u.s.length), told = u.p ? u.sentences.slice(u.s.length) : u.sentences;
  const passage = told.map((s) => s.id), anchor = u.sentences[0] && firstNew(u.sentences[0]);
  const question = ([q, right, ...wrong]) => X('passage-questions', 'recall', [{ item: anchor, skill: 'meaning' }], { passage, question: q, options: [right, ...wrong], answer: 0 });
  const timed = () => X('timed-reading', 'independent', [{ item: anchor, skill: 'fluency' }], { passage });
  const aloud = () => X('read-aloud', 'independent', [{ item: anchor, skill: 'fluency' }], { passage });

  /** Adds a lesson, splitting a long list so no lesson is longer than one sitting. */
  const lesson = (title, ids, kind = 'lesson') => {
    const list = ids.filter(Boolean), parts = Math.ceil(list.length / 10);
    for (let i = 0; i < parts; i++) lessons.push({ id: `${u.id}.${lessons.length + 1}`, title: parts > 1 ? `${title} ${i + 1}` : title, kind, exercises: list.slice(Math.ceil(i * list.length / parts), Math.ceil((i + 1) * list.length / parts)) });
  };
  const fresh = u.newWords.filter((w) => clusters(w.pausal).length > 1), section = sectionFor(u.n);
  const pausals = known.map((w) => w.pausal).filter((p) => clusters(p).length > 1);
  const reviewOf = (from, to, n) => {
    const ws = mix(rng, known.filter((w) => w.firstUnit >= uid(from) && w.firstUnit <= uid(to) && clusters(w.pausal).length > 1));
    const ss = mix(rng, allSentences.filter((s) => s.unit >= uid(from) && s.unit <= uid(to) && s.unit < u.id));
    return [...ws.slice(0, n).map(meaning), ...ss.slice(0, n - 1).map((s) => readSentence(s, ss)), ...ws.slice(n, n + 3).map(build)];
  };

  if (section === 2) {
    const rule = [
      ...fresh.flatMap((w) => [spot(w), blend(w.pausal, w.id, pausals)]),
      ...(u.forms ?? []).map((f) => blend(f, match(f, (x) => x.firstUnit <= u.id).id, u.forms)),
      ...(u.pairs ?? []).flatMap(([a, b]) => [blend(a, match(a).id, [b, ...pausals]), blend(b, match(b).id, [a, ...pausals])]),
      ...(u.contrast ? [['بَ', 'ا', 'بِي'], ['مِ', 'ي', 'مَا'], ['نُ', 'و', 'نَا'], ['سَ', 'ا', 'سُو'], ['لِ', 'ي', 'لُو'], ['كُ', 'و', 'كِي']].map(([c, long, other]) => X('blend', 'recognise', [{ item: SPOT[long], skill: 'reading' }], { parts: [c, long], options: [c + long, c, other], answer: 0, practice: true })) : []),
    ];
    lesson('New shapes and sounds', rule);
    lesson('New words', fresh.flatMap((w) => [meaning(w), build(w)]));
  } else if (section >= 4) {
    lesson('New words', fresh.flatMap((w) => [meaning(w), build(w)]));
  } else {
    lesson('New words', fresh.flatMap((w) => [meaning(w), blend(w.pausal, w.id, pausals)]));
    lesson(fresh.length ? 'Build the words' : 'Missing words', [...fresh.map(build), ...u.sentences.slice(0, 3).map((s) => fillGap(s, u.sentences))]);
  }
  for (const [from, to] of u.review ? [u.review, u.review] : []) lesson('Review', reviewOf(from, to, 4), 'review');
  if (u.checkpoint) {
    lesson('Reading checkpoint', [...u.sentences.map((s) => readSentence(s, u.sentences)), ...u.q.map(question), u.timed && timed(), u.aloud && aloud()], 'checkpoint');
  } else if (section === 2) {
    lesson('Read', [...u.sentences.slice(0, 6).map((s) => readSentence(s, u.sentences)), ...u.sentences.filter((s) => tokens(s.ar).length >= 3).slice(0, 3).map(order), ...u.sentences.slice(-3).map((s) => fillGap(s, u.sentences)), ...u.q.map(question)]);
  } else if (section >= 4) {
    lesson('Sentences', [...own.slice(0, 8).map((s) => readSentence(s, own)), ...own.filter((s) => tokens(s.ar).length >= 3).slice(0, 4).map(order), ...own.slice(-4).map((s) => fillGap(s, u.sentences))]);
    const title = u.story ?? u.passage;
    lesson(`${u.story ? 'Story' : 'Passage'}: ${title[1]}`, [...told.slice(0, 4).map((s) => readSentence(s, told)), ...u.q.map(question), u.timed && timed(), aloud()]);
  } else {
    lesson('Sentences', [...u.sentences.slice(0, 8).map((s) => readSentence(s, u.sentences)), ...u.sentences.filter((s) => tokens(s.ar).length >= 3).slice(0, 4).map(order)]);
    lesson(u.story ? `Story: ${u.story[1]}` : 'Passage', [...u.q.map(question), u.timed && timed(), (u.story || u.aloud) && aloud()]);
  }
  if (!u.review) lesson('Review', reviewOf(Math.max(1, u.n - 12), u.n - 1, 4), 'review');

  if (u.story) stories.push({ id: `t-${String(++nt).padStart(4, '0')}`, title: { ar: u.story[0], en: u.story[1] }, level: { section, afterUnit: u.id }, afterUnit: u.id, audience: 'all', sentences: passage, newWords: [],
    questions: u.q.map(([q, right, ...wrong]) => { const options = mix(rng, [right, ...wrong]); return { q, options, answer: options.indexOf(right) }; }), review: review() });

  write(`content/units/${u.id}.json`, { id: u.id, section, title: u.title, goal: u.goal, guide: u.guide, lamp: u.lamp, ...(u.unmarked && { unmarked: true }), ...(u.faces && { faces: u.faces }), teaches: { letters: [], marks: u.marks ?? [], signs: u.signs ?? [], words: u.newWords.map((w) => w.id) }, syllables: [],
    sentences: u.sentences.map(({ unit, ...s }) => s), lessons, exercises, review: review() });
}

write('content/words.json', { words });
write('content/stories.json', { stories });
const course = read('content/course.json');
for (const s of course.sections) if (s.id > 1) s.units = [...s.units.filter((id) => id < uid(from)), ...UNITS.filter((u) => sectionFor(u.n) === s.id).map((u) => u.id)];
write('content/course.json', course);
console.log(`Wrote Units ${from} to ${UNITS.at(-1).n}: ${words.length} words in total, ${ns} sentences, ${stories.length} stories, exercises up to x-${String(nx).padStart(7, '0')}.`);
