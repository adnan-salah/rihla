// Writes the content files for Units 1-3. Run once: `node tools/seed-units-1-3.js`.
// The JSON it writes is the source of truth afterwards. IDs are handed out in a fixed order,
// so running it again without changes gives the same IDs. Do not reorder the calls below:
// that would renumber exercises and lose learners' progress on them.
import { writeFileSync, mkdirSync } from 'node:fs';

// This script rewrites the content from scratch, which would wipe review approvals and audio flags.
if (!process.argv.includes('--overwrite')) { console.log('Stopped: this rewrites Units 1-3 and resets every review approval and audio flag. Add --overwrite if that is really wanted.'); process.exit(1); }
import { clusters } from '../engine/arabic.js';

const review = () => ({ status: 'unreviewed', by: null, date: null, note: null });
const audio = (source) => ({ source, normal: false, slow: false });
const F = '\u064E', K = '\u0650', D = '\u064F', S = '\u0652';

// --- letters and marks: the whole of Section 1, so the checker knows when each is taught ---
const L = (id, char, name, unit) => ({ id: `l-${id}`, char, name, unit: `u${String(unit).padStart(3, '0')}`, review: review(), audio: audio('human') });
const letters = [
  L('ba', 'ب', 'ba', 1), L('mim', 'م', 'mim', 1), L('lam', 'ل', 'lam', 2), L('dal', 'د', 'dal', 2), L('kaf', 'ك', 'kaf', 3),
  L('ta', 'ت', 'ta', 4), L('ra', 'ر', 'ra', 4), L('sin', 'س', 'sin', 5), L('nun', 'ن', 'nun', 6), L('waw', 'و', 'waw', 8),
  L('jim', 'ج', 'jim', 8), L('fa', 'ف', 'fa', 9), L('ha', 'ه', 'ha', 9), L('ya', 'ي', 'ya', 10), L('ayn', 'ع', 'ayn', 10),
  L('shin', 'ش', 'shin', 11), L('alif', 'أ', 'alif', 11), L('hha', 'ح', 'hha', 13), L('qaf', 'ق', 'qaf', 13), L('zay', 'ز', 'zay', 14),
  L('kha', 'خ', 'kha', 14), L('sad', 'ص', 'sad', 15), L('dhal', 'ذ', 'dhal', 15), L('tta', 'ط', 'tta', 16), L('tha', 'ث', 'tha', 16),
  L('ghayn', 'غ', 'ghayn', 17), L('dad', 'ض', 'dad', 17), L('dha', 'ظ', 'dha', 18),
];
const M = (id, char, name, unit) => ({ id: `r-${id}`, char, name, unit: `u${String(unit).padStart(3, '0')}`, review: review() });
const marks = [M('fatha', F, 'fatha', 1), M('kasra', K, 'kasra', 3), M('damma', D, 'damma', 5), M('sukun', S, 'sukun', 6)];
const letterId = (ch) => letters.find((l) => l.char === ch).id;

// --- words ---
const words = [
  { id: 'w-000001', ar: 'بَلَدٌ', plain: 'بلد', pausal: 'بَلَد', en: ['country', 'land'], type: 'noun', gender: 'm', root: 'ب ل د', plural: 'بِلَادٌ', firstUnit: 'u002' },
  { id: 'w-000002', ar: 'بَدَلٌ', plain: 'بدل', pausal: 'بَدَل', en: ['substitute', 'replacement'], type: 'noun', gender: 'm', root: 'ب د ل', plural: null, firstUnit: 'u002', note: 'Plural left out: not sure of the usual one.' },
  { id: 'w-000003', ar: 'مَلِكٌ', plain: 'ملك', pausal: 'مَلِك', en: ['king'], type: 'noun', gender: 'm', root: 'م ل ك', plural: 'مُلُوكٌ', firstUnit: 'u003' },
  { id: 'w-000004', ar: 'كَبِدٌ', plain: 'كبد', pausal: 'كَبِد', en: ['liver'], type: 'noun', gender: 'f', root: 'ك ب د', plural: 'أَكْبَادٌ', firstUnit: 'u003', note: 'Gender: usually feminine; please confirm.' },
].map(({ note = null, ...w }) => ({ ...w, review: { ...review(), note }, audio: audio('tts') }));
const word = (pausal) => words.find((w) => w.pausal === pausal);

// --- exercise builders ---
let nx = 0, ny = 0;
const exercises = [];        // filled per unit, then reset
const syllables = [];
const add = (type, stage, item, skill, data) => {
  const id = `x-${String(++nx).padStart(7, '0')}`;
  exercises.push({ id, type, stage, tests: [{ item, skill }], modes: ['kid', 'adult'], data, review: review() });
  return id;
};
const syl = (ar) => {
  let s = syllables.find((x) => x.ar === ar);
  if (!s) syllables.push(s = { id: `y-${String(++ny).padStart(5, '0')}`, ar, review: review(), audio: audio('human') });
  return s.id;
};
/** Hear a letter, choose it. */
const hearLetter = (ch, others) => add('hear-choose-letter', 'recognise', letterId(ch), 'sound',
  { audio: letterId(ch), options: [ch, ...others], optionItems: [ch, ...others].map(letterId), answer: 0 });
/** Hear a syllable, choose it. `tests` is the letter or mark being practised. */
const hearSyl = (ar, others, item) => add('hear-choose-letter', 'recognise', item, 'sound', { audio: syl(ar), options: [ar, ...others], answer: 0 });
/** Tap the letter inside a word or practice sound. */
const spot = (text, ch, practice = true) => add('spot-letter', 'recognise', letterId(ch), 'reading', { text, target: ch, ...(practice ? { practice: true } : { word: word(text).id }) });
/** See the parts, choose what they make together. */
const blend = (parts, others, item, practice = true) => add('blend', 'recognise', item, 'reading', { parts, options: [parts.join(''), ...others], answer: 0, ...(practice && { practice: true }) });
/** Build a practice sound from its letters. */
const buildSound = (text, extra, item) => add('build-word', 'recall', item, 'reading', { target: text, prompt: 'letters', extra, practice: true });
/** Build a real word from its letters, or from its meaning. */
const buildWord = (pausal, extra, prompt) => add('build-word', prompt === 'meaning' ? 'independent' : 'recall', word(pausal).id, prompt === 'meaning' ? 'meaning' : 'reading', { target: pausal, word: word(pausal).id, prompt, extra });
/** Read a word, choose its meaning. No picture, no audio. */
const meaning = (pausal, others) => add('read-choose-meaning', 'recall', word(pausal).id, 'meaning', { word: word(pausal).id, options: [word(pausal).en[0], ...others], answer: 0 });

const units = [];
const unit = (n, title, goal, guide, teaches, lessonDefs) => {
  exercises.length = 0; syllables.length = 0;
  const id = `u${String(n).padStart(3, '0')}`;
  const lessons = lessonDefs.map(([ltitle, make], i) => ({ id: `${id}.${i + 1}`, title: ltitle, kind: 'lesson', exercises: make() }));
  lessons.push({ id: `${id}.${lessons.length + 1}`, title: 'Review', kind: 'review', exercises: lessons.flatMap((l) => l.exercises) });
  units.push({ id, section: 1, title, goal, guide, teaches, syllables: [...syllables], lessons, exercises: [...exercises], review: review() });
};

unit(1, 'Ba and mim', 'Hear and recognise ب and م, and blend each with fatha.',
  'Arabic is read from right to left. Most letters join to their neighbours, so a letter changes shape a little depending on where it sits in a word: at the start, in the middle or at the end. Look for the part that stays the same. ب always has one dot underneath. م always has a small round loop.\n\nThe short sloping line above a letter is called fatha. It adds a short "a" sound, like the a in "cat".\n\nIn this unit you will also read practice sounds. They are not real words. They are there to check that you are reading the letters, not guessing.',
  { letters: ['l-ba', 'l-mim'], marks: ['r-fatha'], words: [] },
  [
    ['Meet ب', () => [hearLetter('ب', ['م']), spot('بَمَمَ', 'ب'), spot('مَبَمَ', 'ب'), spot('مَمَب', 'ب')]],
    ['Meet م', () => [hearLetter('م', ['ب']), spot('مَبَبَ', 'م'), spot('بَمَبَ', 'م'), spot('بَبَم', 'م')]],
    ['Fatha', () => [blend(['ب', F], ['مَ', 'ب'], 'r-fatha'), blend(['م', F], ['بَ', 'م'], 'r-fatha'), hearSyl('بَ', ['مَ'], 'r-fatha'), hearSyl('مَ', ['بَ'], 'r-fatha')]],
    ['Joining sounds', () => [blend(['بَ', 'مَ'], ['مَبَ', 'مَمَ'], 'l-ba'), blend(['مَ', 'بَ'], ['بَمَ', 'بَبَ'], 'l-mim'), blend(['مَ', 'مَ'], ['بَمَ', 'مَبَ'], 'l-mim'), blend(['بَ', 'بَ'], ['مَبَ', 'مَمَ'], 'l-ba')]],
    ['Practice sounds', () => [buildSound('بَمَ', [], 'l-ba'), buildSound('مَبَ', [], 'l-mim'), buildSound('مَبَمَ', ['بَ'], 'l-mim'), buildSound('بَمَبَ', ['مَ'], 'l-ba')]],
  ]);

unit(2, 'Lam and dal', 'Hear and recognise ل and د, and read a first real word.',
  'ل is a tall letter with a hook. It joins on both sides.\n\nد is small and bent like an elbow. It joins to the letter before it but never to the letter after it, so a word has a small gap after د. You will meet five more letters like this later.\n\nBy the end of this unit you will read your first real Arabic words.',
  { letters: ['l-lam', 'l-dal'], marks: [], words: ['w-000001', 'w-000002'] },
  [
    ['Meet ل', () => [hearLetter('ل', ['م', 'ب']), spot('لَمَبَ', 'ل'), spot('بَلَمَ', 'ل'), spot('مَبَل', 'ل')]],
    ['Meet د', () => [hearLetter('د', ['ل', 'ب']), spot('دَبَمَ', 'د'), spot('بَدَمَ', 'د'), spot('مَبَد', 'د')]],
    ['Blending', () => [blend(['ل', F], ['دَ', 'ل'], 'l-lam'), blend(['د', F], ['لَ', 'د'], 'l-dal'), hearSyl('لَ', ['دَ', 'مَ'], 'l-lam'), hearSyl('دَ', ['لَ', 'بَ'], 'l-dal'), blend(['لَ', 'مَ'], ['مَلَ', 'دَمَ'], 'l-lam'), blend(['دَ', 'بَ'], ['بَدَ', 'لَبَ'], 'l-dal')]],
    ['First words', () => [blend(['بَ', 'لَ', 'د'], ['بَدَل', 'لَبَد'], 'w-000001', false), buildWord('بَلَد', ['م'], 'letters'), meaning('بَلَد', ['door', 'water']), spot('بَلَد', 'ل', false)]],
    ['More words', () => [blend(['بَ', 'دَ', 'ل'], ['بَلَد', 'دَبَل'], 'w-000002', false), buildWord('بَدَل', ['م'], 'letters'), meaning('بَدَل', ['country', 'moon']), meaning('بَلَد', ['substitute', 'hand']), buildWord('بَلَد', ['مَ'], 'meaning'), buildWord('بَدَل', ['مَ'], 'meaning')]],
    ['Practice sounds', () => [buildSound('دَمَلَ', ['بَ'], 'l-dal'), buildSound('لَدَمَ', ['بَ'], 'l-lam'), buildSound('مَدَبَ', ['لَ'], 'l-dal')]],
  ]);

unit(3, 'Kaf and kasra', 'Hear and recognise ك, and read the short "i" sound.',
  'ك has two looks. At the start and in the middle of a word it is a slanted stroke with a flat top. At the end, or on its own, it is a tall hook with a small mark inside.\n\nThe short sloping line under a letter is called kasra. It adds a short "i" sound, like the i in "sit". Fatha sits above the letter; kasra sits below. Check which one it is before you read.',
  { letters: ['l-kaf'], marks: ['r-kasra'], words: ['w-000003', 'w-000004'] },
  [
    ['Meet ك', () => [hearLetter('ك', ['ل', 'د']), spot('كَبَمَ', 'ك'), spot('بَكَمَ', 'ك'), spot('دَمَك', 'ك')]],
    ['Kasra', () => [blend(['ب', K], ['بَ', 'مِ'], 'r-kasra'), blend(['ك', K], ['كَ', 'لِ'], 'r-kasra'), blend(['ل', K], ['لَ', 'دِ'], 'r-kasra'), hearSyl('بِ', ['بَ'], 'r-kasra'), hearSyl('كِ', ['كَ'], 'r-kasra'), hearSyl('مَ', ['مِ'], 'r-kasra')]],
    ['Above or below', () => [blend(['بِ', 'دَ'], ['بَدَ', 'بَدِ'], 'r-kasra'), blend(['كَ', 'مِ'], ['كِمَ', 'كَمَ'], 'r-kasra'), buildSound('لِمَ', ['لَ'], 'r-kasra'), buildSound('دِبِ', ['بَ'], 'r-kasra'), buildSound('كِلَمِ', ['كَ'], 'l-kaf')]],
    ['King', () => [blend(['مَ', 'لِ', 'ك'], ['مَلَك', 'مِلَك'], 'w-000003', false), buildWord('مَلِك', ['لَ'], 'letters'), meaning('مَلِك', ['country', 'book']), spot('مَلِك', 'ك', false), buildWord('مَلِك', ['بَ'], 'meaning')]],
    ['More words', () => [blend(['كَ', 'بِ', 'د'], ['كَبَد', 'كِبَد'], 'w-000004', false), buildWord('كَبِد', ['بَ'], 'letters'), meaning('كَبِد', ['king', 'substitute']), spot('كَبِد', 'ب', false), buildWord('كَبِد', ['لِ'], 'meaning')]],
    ['All four words', () => [meaning('بَلَد', ['king', 'liver', 'substitute']), meaning('بَدَل', ['king', 'liver', 'country']), meaning('مَلِك', ['country', 'liver', 'substitute']), meaning('كَبِد', ['king', 'country', 'substitute'])]],
  ]);

// Added in Stage 3, after everything above so that no earlier ID changes: one tracing exercise per new letter.
const addTo = (unitIndex, lessonIndex, make) => {
  exercises.length = 0;
  const ids = make(), u = units[unitIndex];
  u.exercises.push(...exercises);
  u.lessons[lessonIndex].exercises.push(...ids);
  u.lessons.at(-1).exercises.push(...ids);
};
const trace = (ch) => add('trace', 'recall', letterId(ch), 'writing', { glyph: ch });
addTo(0, 0, () => [trace('ب')]); addTo(0, 1, () => [trace('م')]);
addTo(1, 0, () => [trace('ل')]); addTo(1, 1, () => [trace('د')]);
addTo(2, 0, () => [trace('ك')]);

// sanity: every build-word target splits back into its own pieces
for (const u of units) for (const x of u.exercises) if (x.type === 'build-word' && clusters(x.data.target).join('') !== x.data.target) throw new Error(x.id);

const write = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
mkdirSync('content/units', { recursive: true });
write('content/letters.json', { letters, marks });
write('content/words.json', { words });
for (const u of units) write(`content/units/${u.id}.json`, u);
write('content/course.json', { sections: [
  { id: 1, title: 'Letters and short vowels', units: units.map((u) => u.id) },
  { id: 2, title: 'Joining and reading rules', units: [] },
  { id: 3, title: 'Smooth reading', units: [] },
  { id: 4, title: 'Everyday Arabic', units: [] },
  { id: 5, title: 'Reading for meaning', units: [] },
  { id: 6, title: 'Independent reading', units: [] },
] });
console.log(units.map((u) => `${u.id}: ${u.lessons.length} lessons, ${u.exercises.length} exercises`).join('\n'));
