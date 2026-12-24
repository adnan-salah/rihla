// Writes the content files for Units 4-20 (the rest of Section 1): `node tools/seed-units-4-20.js [last unit]`.
// Units 1-3 are never touched. The word list and guides below are written by hand; the exercises are
// built from them by fixed patterns, with a seeded shuffle, so running it again gives the same result.
// IDs carry on from Units 1-3 and are handed out in unit order. Do not reorder units or words.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { clusters, lettersOf, stripMarks } from '../engine/arabic.js';

const args = process.argv.slice(2);
const upto = Number(args.find((a) => /^\d+$/.test(a))) || 20;
// Rewriting resets review approvals for Units 4-20, so it has to be asked for.
if (existsSync('content/units/u004.json') && !args.includes('--overwrite')) { console.log('Stopped: Units 4-20 already exist. Rewriting them resets their review approvals. Add --overwrite if that is really wanted.'); process.exit(1); }

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const pad = (n) => `u${String(n).padStart(3, '0')}`;
const review = () => ({ status: 'unreviewed', by: null, date: null, note: null });
const audio = (source) => ({ source, normal: false, slow: false });
const F = '\u064E', K = '\u0650', D = '\u064F', S = '\u0652', TN = '\u064C';

const { letters, marks } = read('content/letters.json');
const base = [1, 2, 3].map((n) => read(`content/units/${pad(n)}.json`));
const words = read('content/words.json').words.filter((w) => w.firstUnit <= 'u003');
let nx = Math.max(...base.flatMap((u) => u.exercises.map((x) => Number(x.id.slice(2)))));
let ny = Math.max(...base.flatMap((u) => u.syllables.map((s) => Number(s.id.slice(2)))));
let nw = words.length;
const letterId = (ch) => letters.find((l) => l.char === ch).id;

// ---------- the word list for Units 4-20 (stopping forms; verbs keep their final vowel) ----------
const W = (unit, pausal, en, type, o = {}) => words.push({
  id: `w-${String(++nw).padStart(6, '0')}`, ar: o.ar ?? (type === 'noun' || type === 'adjective' ? pausal + TN : pausal), plain: stripMarks(pausal), pausal, en, type,
  gender: o.g === undefined ? (type === 'noun' ? 'm' : null) : o.g, root: o.root ?? null, plural: o.pl ?? null, firstUnit: pad(unit),
  review: { ...review(), note: o.note ?? null }, audio: audio('tts'),
});
const n = (u, p, en, root, pl, o = {}) => W(u, p, en, 'noun', { root, pl, ...o });
const v = (u, p, en, root, o = {}) => W(u, p, en, 'verb', { root, ...o });

v(4, 'كَتَبَ', ['he wrote'], 'ك ت ب');
v(4, 'تَرَكَ', ['he left behind'], 'ت ر ك');
n(4, 'بَرَد', ['hail', 'hailstones'], 'ب ر د', null, { note: 'Means hail (ice from the sky), not "cold". Please confirm it suits beginners.' });
v(4, 'كَبِرَ', ['he grew up', 'he grew older'], 'ك ب ر');
v(4, 'رَكِبَ', ['he rode', 'he got on'], 'ر ك ب');

v(5, 'دَرَسَ', ['he studied'], 'د ر س');
n(5, 'كُتُب', ['books'], 'ك ت ب', null, { g: null, note: 'A plural. Its singular has a long vowel, so it is taught later.' });
n(5, 'رُسُل', ['messengers'], 'ر س ل', null, { g: null, note: 'A plural. Its singular has a long vowel, so it is taught later.' });
v(5, 'سَكَتَ', ['he went quiet', 'he fell silent'], 'س ك ت');
v(5, 'كَسَرَ', ['he broke'], 'ك س ر');

n(6, 'بِنْت', ['girl'], null, 'بَنَاتٌ', { g: 'f' });
n(6, 'كَلْب', ['dog'], 'ك ل ب', 'كِلَابٌ');
n(6, 'دَرْس', ['lesson'], 'د ر س', 'دُرُوسٌ');
W(6, 'مِنْ', ['from'], 'particle');
v(6, 'كُنْتُ', ['I was'], 'ك و ن');
v(6, 'سَكَنَ', ['he lived (somewhere)', 'he settled'], 'س ك ن', { note: 'English wording: "lived" in the sense of having a home somewhere.' });

n(8, 'وَلَد', ['boy'], 'و ل د', 'أَوْلَادٌ');
n(8, 'جَبَل', ['mountain'], 'ج ب ل', 'جِبَالٌ');
n(8, 'رَجُل', ['man'], 'ر ج ل', 'رِجَالٌ');
v(8, 'جَلَسَ', ['he sat'], 'ج ل س');
v(8, 'وَجَدَ', ['he found'], 'و ج د');
n(8, 'وَرْد', ['roses', 'flowers'], 'و ر د', null, { note: 'A group word. Please confirm the best English: roses or flowers.' });
n(8, 'جِسْم', ['body'], 'ج س م', 'أَجْسَامٌ');

v(9, 'فَهِمَ', ['he understood'], 'ف ه م');
n(9, 'نَهْر', ['river'], 'ن ه ر', 'أَنْهَارٌ');
n(9, 'فَم', ['mouth'], null, 'أَفْوَاهٌ');
n(9, 'وَجْه', ['face'], 'و ج ه', 'وُجُوهٌ');
W(9, 'هُوَ', ['he'], 'pronoun');
W(9, 'سَهْل', ['easy'], 'adjective', { root: 'س ه ل' });

n(10, 'يَد', ['hand'], null, 'أَيْدٍ', { g: 'f' });
n(10, 'عَمَل', ['work'], 'ع م ل', 'أَعْمَالٌ');
W(10, 'مَعَ', ['with'], 'particle');
W(10, 'عِنْدَ', ['at', 'near'], 'particle', { note: 'Also used for "has". Only "at / near" is taught here.' });
v(10, 'يَلْعَبُ', ['he plays', 'he is playing'], 'ل ع ب');
n(10, 'عَسَل', ['honey'], 'ع س ل');
n(10, 'يَوْم', ['day'], 'ي و م', 'أَيَّامٌ');

n(11, 'شَمْس', ['sun'], 'ش م س', 'شُمُوسٌ', { g: 'f' });
v(11, 'شَرِبَ', ['he drank'], 'ش ر ب');
n(11, 'شَجَر', ['trees'], 'ش ج ر', null, { note: 'A group word for trees.' });
v(11, 'أَكَلَ', ['he ate'], 'أ ك ل');
n(11, 'أَسَد', ['lion'], 'أ س د', 'أُسُودٌ');
n(11, 'أَرْنَب', ['rabbit'], null, 'أَرَانِبُ');
n(11, 'أَب', ['father'], null, 'آبَاءٌ');

n(13, 'بَحْر', ['sea'], 'ب ح ر', 'بِحَارٌ');
n(13, 'حَبْل', ['rope'], 'ح ب ل', 'حِبَالٌ');
n(13, 'لَحْم', ['meat'], 'ل ح م', 'لُحُومٌ');
n(13, 'مِلْح', ['salt'], 'م ل ح');
n(13, 'قَلَم', ['pen'], 'ق ل م', 'أَقْلَامٌ');
n(13, 'قَمَر', ['moon'], 'ق م ر', 'أَقْمَارٌ');
n(13, 'قَلْب', ['heart'], 'ق ل ب', 'قُلُوبٌ');
n(13, 'قِرْد', ['monkey'], 'ق ر د', 'قُرُودٌ');
v(13, 'فَتَحَ', ['he opened'], 'ف ت ح');

n(14, 'خُبْز', ['bread'], 'خ ب ز');
v(14, 'خَرَجَ', ['he went out'], 'خ ر ج');
v(14, 'دَخَلَ', ['he went in', 'he entered'], 'د خ ل');
v(14, 'زَرَعَ', ['he planted'], 'ز ر ع');
n(14, 'مَنْزِل', ['house', 'home'], 'ن ز ل', 'مَنَازِلُ');
n(14, 'أَخ', ['brother'], null, 'إِخْوَةٌ');
n(14, 'خَشَب', ['wood'], 'خ ش ب', 'أَخْشَابٌ');

v(15, 'ذَهَبَ', ['he went'], 'ذ ه ب');
n(15, 'مِصْر', ['Egypt'], null, null, { g: 'f', ar: 'مِصْرُ' });
n(15, 'قَصْر', ['palace'], 'ق ص ر', 'قُصُورٌ');
n(15, 'صَبْر', ['patience'], 'ص ب ر');
n(15, 'ذَنَب', ['tail'], 'ذ ن ب', 'أَذْنَابٌ');
n(15, 'صَدْر', ['chest'], 'ص د ر', 'صُدُورٌ');

n(16, 'طِفْل', ['child'], 'ط ف ل', 'أَطْفَالٌ');
n(16, 'مَطَر', ['rain'], 'م ط ر', 'أَمْطَارٌ');
n(16, 'بَطَل', ['hero'], 'ب ط ل', 'أَبْطَالٌ');
n(16, 'ثَلْج', ['snow', 'ice'], 'ث ل ج', 'ثُلُوجٌ');
n(16, 'ثَمَر', ['fruit'], 'ث م ر', 'ثِمَارٌ', { note: 'A group word for fruit.' });
n(16, 'ثَوْب', ['garment', 'robe'], 'ث و ب', 'ثِيَابٌ', { note: 'Please confirm the best everyday English.' });
n(16, 'مَثَل', ['example', 'proverb'], 'م ث ل', 'أَمْثَالٌ');

n(17, 'غَنَم', ['sheep'], 'غ ن م', null, { g: 'f', note: 'A group word. Gender: usually treated as feminine; please confirm.' });
n(17, 'غُصْن', ['branch'], 'غ ص ن', 'أَغْصَانٌ');
n(17, 'غَرْب', ['west'], 'غ ر ب');
n(17, 'أَرْض', ['earth', 'ground'], 'أ ر ض', 'أَرَاضٍ', { g: 'f' });
v(17, 'ضَحِكَ', ['he laughed'], 'ض ح ك');
n(17, 'بَيْض', ['eggs'], 'ب ي ض', null, { note: 'A group word for eggs.' });
v(17, 'مَرِضَ', ['he got sick', 'he fell ill'], 'م ر ض');
W(17, 'أَبْيَض', ['white'], 'adjective', { root: 'ب ي ض', ar: 'أَبْيَضُ' });

n(18, 'ظَهْر', ['back'], 'ظ ه ر', 'ظُهُورٌ', { note: 'The back of the body. Can also mean midday (as ظُهْر); only "back" is taught.' });
n(18, 'ظَرْف', ['envelope'], 'ظ ر ف', 'ظُرُوفٌ');
v(18, 'حَفِظَ', ['he memorised', 'he kept safe'], 'ح ف ظ');
v(18, 'نَظَرَ', ['he looked'], 'ن ظ ر');
n(18, 'عَظْم', ['bone'], 'ع ظ م', 'عِظَامٌ');

// ---------- units: title, goal and guide are written by hand ----------
const SPEC = {
  4: { title: 'Ta and ra', goal: 'Hear and recognise ت and ر, and read short action words.', letters: ['ت', 'ر'],
    guide: 'ت has the same shape as ب, but with two dots above instead of one dot below. Always check the dots first.\n\nر is a small curved stroke that dips below the line. It has no dots. Like د, it never joins to the letter after it, so there is a small gap after ر.\n\nMany of the words in this unit are action words. In Arabic the simplest action word means "he did it": one word can mean "he wrote".' },
  5: { title: 'Sin and damma', goal: 'Hear and recognise س, and read the short "u" sound.', letters: ['س'], mark: D,
    guide: 'س has three small teeth in a row. At the end of a word, or on its own, the teeth are followed by a deep bowl.\n\nThe small loop above a letter, like a tiny و, is called damma. It adds a short "u" sound, like the u in "put".\n\nYou now know three short vowels: fatha above the letter, kasra below it, and damma above it. Look at the mark before you read the letter.' },
  6: { title: 'Nun and sukun', goal: 'Hear and recognise ن, and read a letter that has no vowel.', letters: ['ن'], mark: S,
    guide: 'ن has one dot above. At the start and in the middle of a word it is a small tooth, like ب and ت, so the dot tells you which letter it is. At the end, or on its own, it is a deep bowl with the dot above it.\n\nThe small circle above a letter is called sukun. It means "no vowel here". The letter closes the sound before it. So بَنْ is one beat, not two.\n\nSukun lets you read many more real words.' },
  7: { title: 'Review: Units 1 to 6', goal: 'Read the letters and words from Units 1 to 6 without help.', review: [1, 6],
    guide: 'No new letters in this unit. You will read the words you have met so far, and some new practice sounds.\n\nPractice sounds do not have to mean anything. They show that you are reading each letter and each mark, not remembering the shape of a word.\n\nIf something feels hard, that is useful to know. The app will bring it back for more practice.' },
  8: { title: 'Waw and jim', goal: 'Hear and recognise و and ج in longer words.', letters: ['و', 'ج'],
    guide: 'و has a small round head and a tail that dips below the line. Here it makes the sound "w". It never joins to the letter after it.\n\nج has a flat top stroke and one dot underneath. At the end of a word it has a large round belly below the line. It sounds like the j in "jam".\n\nو has a second job as a long vowel. You will learn that in a later section.' },
  9: { title: 'Fa and ha', goal: 'Hear and recognise ف and ه.', letters: ['ف', 'ه'],
    guide: 'ف has a small loop with one dot above it. It sounds like "f".\n\nه changes shape more than any other letter. At the start it has two small loops side by side. In the middle it looks like a small bow. At the end it is a small loop, joined or standing alone. It is a light, breathy "h", like the h in "hat".\n\nTake your time with ه: look at each shape until you know it.' },
  10: { title: 'Ya and ayn', goal: 'Hear and recognise ي and ع.', letters: ['ي', 'ع'],
    guide: 'ي has two dots below. At the start and in the middle it is a small tooth, like ب, so count the dots. At the end it is a wide curve that swings below the line. Here it makes the sound "y", as in "yes".\n\nع has no dots. At the start it looks like a small open curve. In the middle it is a small closed loop. At the end it has a long tail. Its sound comes from deep in the throat and English has nothing like it, so listen to the recording carefully.\n\nLike و, ي also has a job as a long vowel, which comes later.' },
  11: { title: 'Shin and alif', goal: 'Hear and recognise ش, and read words that begin with a vowel.', letters: ['ش', 'أ'],
    guide: 'ش is the same shape as س with three dots above. It sounds like "sh".\n\nأ is a tall straight stroke called alif, carrying a small mark called hamza. At the start of a word it lets the word begin with a vowel: أَ starts like "at", أُ starts like "up" said with rounded lips. Alif never joins to the letter after it.\n\nAlif has other jobs too. In this section you will only meet it at the start of a word.' },
  12: { title: 'Review: Units 8 to 11', goal: 'Read the letters and words from Units 8 to 11 without help.', review: [8, 11], pairs: [['ع', 'أ']],
    guide: 'No new letters in this unit. You are half way through the alphabet.\n\nYou will read words from the last four units and some new practice sounds.\n\nYou will also practise telling ع from أ by ear. أ is a small catch in the throat. ع is squeezed, from deeper down.' },
  13: { title: 'Strong ha and qaf', goal: 'Hear and recognise ح and ق, and tell them from ه and ك.', letters: ['ح', 'ق'], pairs: [['ح', 'ه'], ['ق', 'ك']],
    guide: 'ح has the same shape as ج but no dot. It is a strong, breathy "h" from the throat, like breathing on glass to clean it. ه is the light "h" you already know.\n\nق has a loop with two dots above. At the end of a word its bowl is deep and round. It is like "k", but made further back in the throat. ك is the light one made at the front.\n\nThe listening exercises in this unit compare ح with ه, and ق with ك.' },
  14: { title: 'Zay and kha', goal: 'Hear and recognise ز and خ.', letters: ['ز', 'خ'],
    guide: 'ز is the same shape as ر with one dot above. It sounds like "z". Like ر, it never joins to the letter after it.\n\nخ is the same shape as ج and ح, with one dot above. It is a rough sound from the back of the mouth, like the end of the Scottish word "loch".\n\nYou now know three letters with this shape: ج has a dot below, ح has no dot, خ has a dot above.' },
  15: { title: 'Sad and dhal', goal: 'Hear and recognise ص and ذ, and tell ص from س.', letters: ['ص', 'ذ'], pairs: [['ص', 'س']],
    guide: 'ص has a long flat loop followed by one small tooth. At the end of a word it has a deep bowl. It is a heavy "s": the tongue is low and the sound is deeper and fuller than س.\n\nذ is the same shape as د with one dot above. It sounds like the "th" in "this". Like د, it never joins to the letter after it.\n\nHeavy letters change the vowel next to them a little: fatha sounds deeper. Listen for it.' },
  16: { title: 'Heavy ta and tha', goal: 'Hear and recognise ط and ث, and tell ط from ت.', letters: ['ط', 'ث'], pairs: [['ط', 'ت']],
    guide: 'ط has a flat loop like ص with a tall upright stroke on it. It is a heavy "t", deeper and fuller than ت.\n\nث is the same shape as ب and ت, with three dots above. It sounds like the "th" in "think".\n\nYou now know four letters with this shape: ب one dot below, ت two dots above, ث three dots above, and ن one dot above.' },
  17: { title: 'Ghayn and dad', goal: 'Hear and recognise غ and ض, and tell ض from د.', letters: ['غ', 'ض'], pairs: [['ض', 'د']],
    guide: 'غ is the same shape as ع with one dot above. It is a soft gargling sound from the back of the mouth.\n\nض is the same shape as ص with one dot above. It is a heavy "d", deeper and fuller than د.\n\nOnly one letter is left after this unit.' },
  18: { title: 'Heavy dha: the last letter', goal: 'Hear and recognise ظ, the last letter of the alphabet to learn.', letters: ['ظ'], pairs: [['ظ', 'ذ']],
    guide: 'ظ is the same shape as ط with one dot above. It is the heavy partner of ذ: the "th" of "this", said deeper and fuller.\n\nThat is every letter. Here is the whole alphabet in its usual order, read from right to left:\n\nأ ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي\n\nNotice how letters with the same shape sit next to each other. The next unit puts those look-alikes side by side.' },
  19: { title: 'Look-alike letters', goal: 'Tell look-alike letters apart by their dots and shape.', lookalikes: true,
    guide: 'Many Arabic letters share a shape and differ only in their dots. Reading well means checking the dots every time.\n\nIn this unit each family of look-alikes appears together: ب ت ث ن ي, then ج ح خ and ع غ, then د ذ and ر ز, then س ش and ص ض, then ط ظ and ف ق.\n\nGo slowly. Count the dots, check whether they are above or below, then read.' },
  20: { title: 'Checkpoint 1', goal: 'Show that you can read every letter with the short vowels and sukun.', checkpoint: true,
    guide: 'This is a check, not a test you can fail. It uses practice sounds you have not seen before, and words from the whole section.\n\nIf some letters or words still feel hard, the app notes which ones and brings them back in practice. You can do the checkpoint again whenever you like, and you can carry on either way.' },
};
const FAMILIES = ['بتثني', 'جحخ', 'دذ', 'رز', 'سش', 'صض', 'طظ', 'عغ', 'فق'];
// Practice sounds that turned out to be real words, or unsuitable, are listed here and never used.
const BLOCK = new Set(['رَبِكِ', 'بُلْ', 'لَكْ', 'لُمْ', 'كَتَم', 'يَنِعَ', 'أَلِهَ', 'شُتَمُ', 'رَبَتَ', 'مَنْ']);

// ---------- seeded shuffle, so the same run always gives the same exercises ----------
let rnd;
const rngFor = (seed) => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const pick = (list) => list[Math.floor(rnd() * list.length)];
const sample = (list, count) => { const a = [...list], out = []; while (out.length < count && a.length) out.push(a.splice(Math.floor(rnd() * a.length), 1)[0]); return out; };

// ---------- exercise builders (same shapes as Units 1-3) ----------
const exercises = [], syllables = [], usedText = new Set();
let T; // the unit being built: { id, taught, vowels, known }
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
const hearLetter = (ch, others) => add('hear-choose-letter', 'recognise', letterId(ch), 'sound', { audio: letterId(ch), options: [ch, ...others], optionItems: [ch, ...others].map(letterId), answer: 0 });
const hearSyl = (ar, others, item) => add('hear-choose-letter', 'recognise', item, 'sound', { audio: syl(ar), options: [ar, ...others], answer: 0, ...(clusters(ar).length > 1 && { practice: true }) });
const spot = (text, ch, wordId) => add('spot-letter', 'recognise', letterId(ch), 'reading', { text, target: ch, ...(wordId ? { word: wordId } : { practice: true }) });
const blend = (parts, others, item, practice = true) => add('blend', 'recognise', item, 'reading', { parts, options: [parts.join(''), ...others], answer: 0, ...(practice && { practice: true }) });
const trace = (ch) => add('trace', 'recall', letterId(ch), 'writing', { glyph: ch });

// --- making practice sounds ---
const vFor = (ch) => (ch === 'أ' ? T.vowels.filter((m) => m !== K) : T.vowels); // أ with kasra is written differently, so never here
const cv = (ch) => ch + pick(vFor(ch));
/** Letters that join on both sides and are plain consonants: safe to put anywhere in a practice sound. */
const fillers = (not = []) => T.taught.filter((c) => !'أدذرزوي'.includes(c) && !not.includes(c));
const fresh = (make) => {
  for (let i = 0; i < 500; i++) { const s = make(); if (!usedText.has(s) && !BLOCK.has(s)) { usedText.add(s); return s; } }
  throw new Error(`ran out of practice sounds in ${T.id}`);
};
/** A three-letter practice sound with `ch` at the start (0), middle (1) or end (2). */
const spotText = (ch, pos) => fresh(() => {
  const [a, b] = sample(fillers([ch]), 2).map(cv);
  if (ch === 'أ' || pos === 0) return cv(ch) + a + b;
  return pos === 1 ? a + cv(ch) + b : a + b + ('وي'.includes(ch) ? ch + F : ch);
});
/** A practice sound that contains every letter in `must`, padded to `len` letters. */
const freeSound = (must, len = 3) => fresh(() => {
  const ls = sample([...must, ...sample(fillers(must), Math.max(0, len - must.length))], len);
  return [...ls.filter((c) => c === 'أ'), ...ls.filter((c) => c !== 'أ')].map(cv).join('');
});
const buildSound = (text, item) => add('build-word', 'recall', item, 'reading', { target: text, prompt: 'letters', extra: [extraTile(text)], practice: true });
const extraTile = (text) => { for (;;) { const t = cv(pick(fillers())); if (!clusters(text).includes(t)) return t; } };
const alike = (ch) => [...(FAMILIES.find((f) => f.includes(ch)) ?? '')].filter((c) => c !== ch && T.taught.includes(c));
/** Wrong choices for a letter: its look-alikes first, then any others. */
const others = (ch, count = 2) => [...alike(ch), ...sample(T.taught.filter((c) => c !== ch && c !== 'أ' && !alike(ch).includes(c)), count)].slice(0, count);

// --- wrong choices made from a right answer ---
const vowelSwap = (text) => {
  const cs = clusters(text);
  for (let i = 0; i < cs.length; i++) {
    const m = [F, K, D].find((x) => cs[i].includes(x)), alt = m && vFor(cs[i][0]).filter((x) => x !== m);
    if (alt?.length) { cs[i] = cs[i].replace(m, alt[0]); return cs.join(''); }
  }
  throw new Error(`no vowel to change in ${text}`);
};
const letterSwap = (text, i) => { const cs = clusters(text); cs[i] = pick(fillers(lettersOf(text))) + cs[i].slice(1); return cs.join(''); };

// --- real words ---
const wordBlend = (w) => blend(clusters(w.pausal), [vowelSwap(w.pausal), letterSwap(w.pausal, clusters(w.pausal).length - 1)], w.id, false);
const meaning = (w) => {
  const wrong = [...new Set(sample(T.known.filter((k) => k !== w), 12).map((k) => k.en[0]))].filter((e) => !w.en.includes(e)).slice(0, 3);
  return add('read-choose-meaning', 'recall', w.id, 'meaning', { word: w.id, options: [w.en[0], ...wrong], answer: 0 });
};
const buildWord = (w) => add('build-word', 'independent', w.id, 'meaning', { target: w.pausal, word: w.id, prompt: 'meaning', extra: [extraTile(w.pausal)] });

// --- lessons ---
const meet = (ch) => {
  const id = letterId(ch), o = others(ch), alt = vFor(ch).filter((m) => m !== F);
  return [hearLetter(ch, o), trace(ch), ...[0, 1, 2].map((p) => spot(spotText(ch, p), ch)),
    blend([ch, F], [o[0] + F, ch], id), ...(alt.length ? [blend([ch, alt[0]], [ch + F, o[0] + alt[0]], id)] : []), hearSyl(ch + F, [o[0] + F], id)];
};
const dammaLesson = () => [
  ...sample(fillers(), 3).map((c) => blend([c, D], [c + F, c + K], 'r-damma')),
  ...sample(fillers(), 2).map((c) => hearSyl(c + D, [c + F], 'r-damma')),
  ...[0, 1, 2].map(() => buildSound(fresh(() => { const [a, b] = sample(fillers(), 2); return a + D + cv(b); }), 'r-damma')),
];
const sukunLesson = () => {
  const closed = () => fresh(() => { const [a, b] = sample(fillers(), 2); return cv(a) + b + S; });
  const open = (t) => t.slice(0, -1) + F; // the same letters with a vowel instead of sukun
  return [
    ...[0, 1, 2, 3].map(() => { const t = closed(); return blend(clusters(t), [open(t), vowelSwap(t)], 'r-sukun'); }),
    ...[0, 1].map(() => { const t = closed(); return hearSyl(t, [open(t)], 'r-sukun'); }),
    ...[0, 1, 2].map(() => buildSound(closed(), 'r-sukun')),
  ];
};
/** For a unit with one new letter and no new mark: tell the letter from its look-alikes. */
const tellApart = (ch) => {
  const a = alike(ch);
  return [
    ...[0, 1, 2].map(() => spot(fresh(() => sample([ch, a[0], pick(fillers([ch, a[0]]))], 3).map(cv).join('')), ch)),
    blend([ch, F], [a[0] + F, others(ch, 3).at(-1) + F], letterId(ch)),
    ...[0, 1, 2].map(() => buildSound(freeSound([ch]), letterId(ch))),
  ];
};
const wordsLesson = (ws, news) => {
  const star = ws.find((w) => news.some((c) => w.pausal.includes(c)));
  return [...ws.flatMap((w) => [wordBlend(w), meaning(w)]), ...(star ? [spot(star.pausal, news.find((c) => star.pausal.includes(c)), star.id)] : [])];
};
const pairs = (list = []) => list.flatMap(([a, b]) => [hearLetter(a, [b]), hearLetter(b, [a]), hearSyl(a + F, [b + F], letterId(a)), hearSyl(b + F, [a + F], letterId(b))]);
const famText = (fam, ch) => fresh(() => sample([ch, ...sample(fam.filter((c) => c !== ch), 2)], 3).map(cv).join(''));
const famLesson = (fams) => fams.flatMap((f) => { const fam = [...f]; return fam.flatMap((ch) => {
  const rest = fam.filter((c) => c !== ch);
  return [spot(famText(fam, ch), ch), blend([ch, F], rest.slice(0, 2).map((c) => c + F), letterId(ch)), hearLetter(ch, rest.slice(0, 3))];
}); });
/** Put together a new practice sound; the wrong choices differ by one look-alike letter or one vowel. */
const blendSound = () => {
  const t = freeSound([pick(T.taught.filter((c) => c !== 'أ'))]), cs = clusters(t);
  const i = cs.findIndex((c) => alike(c[0]).length), swapped = i < 0 ? letterSwap(t, 0) : cs.map((c, k) => (k === i ? alike(c[0])[0] + c.slice(1) : c)).join('');
  return blend(cs, [swapped, vowelSwap(t)], letterId(cs[Math.max(i, 0)][0]));
};

function lessonsFor(num, spec) {
  const mine = T.known.filter((w) => w.firstUnit === T.id), half = Math.ceil(mine.length / 2);
  if (spec.letters) {
    const [a, b] = spec.letters;
    const second = b ? [`Meet ${b}`, () => meet(b)]
      : spec.mark === D ? ['Damma', dammaLesson] : spec.mark === S ? ['Sukun', sukunLesson] : [`${a} and its look-alike`, () => tellApart(a)];
    return [
      [`Meet ${a}`, () => meet(a)], second,
      ['Words', () => wordsLesson(mine.slice(0, half), spec.letters)],
      ['More words', () => wordsLesson(mine.slice(half), spec.letters)],
      ['Practice sounds', () => [...[0, 1, 2].map(() => buildSound(freeSound(spec.letters), letterId(pick(spec.letters)))), ...mine.map(buildWord), ...pairs(spec.pairs)]],
    ];
  }
  if (spec.review) {
    const [from, to] = spec.review.map(pad);
    const range = T.known.filter((w) => w.firstUnit >= from && w.firstUnit <= to);
    const ls = letters.filter((l) => l.unit >= from && l.unit <= to).map((l) => l.char);
    return [
      ['Words you know', () => sample(range, 10).map(meaning)],
      ['Read the parts', () => sample(range, 8).map(wordBlend)],
      ['Build the word', () => sample(range, 8).map(buildWord)],
      ['New practice sounds', () => [...Array(8)].map(() => { const ch = pick(ls.filter((c) => c !== 'أ')); return buildSound(freeSound([ch]), letterId(ch)); })],
      ['Find the letter', () => [...sample(ls, 8).map((ch) => spot(spotText(ch, pick([0, 1, 2])), ch)), ...sample(ls, 4).map((ch) => hearLetter(ch, others(ch))), ...pairs(spec.pairs)]],
    ];
  }
  if (spec.lookalikes) return [
    ['ب ت ث ن ي', () => famLesson(['بتثني'])], ['ج ح خ and ع غ', () => famLesson(['جحخ', 'عغ'])], ['د ذ and ر ز', () => famLesson(['دذ', 'رز'])],
    ['س ش and ص ض', () => famLesson(['سش', 'صض'])], ['ط ظ and ف ق', () => famLesson(['طظ', 'فق'])],
  ];
  return [ // the checkpoint
    ['Read new sounds', () => [...Array(10)].map(blendSound)],
    ['Build new sounds', () => [...Array(8)].map(() => { const ch = pick(T.taught.filter((c) => c !== 'أ')); return buildSound(freeSound([ch]), letterId(ch)); })],
    ['Word meanings', () => sample(T.known, 12).map(meaning)],
    ['Words from their meaning', () => sample(T.known, 10).map(buildWord)],
    ['Look-alike letters', () => sample(FAMILIES.flatMap((f) => [...f]), 10).map((ch) => spot(famText([...FAMILIES.find((f) => f.includes(ch))], ch), ch))],
  ];
}

const units = [];
for (let num = 4; num <= upto; num++) {
  const id = pad(num), spec = SPEC[num];
  rnd = rngFor(num * 7919);
  exercises.length = 0; syllables.length = 0; usedText.clear();
  T = { id, taught: letters.filter((l) => l.unit <= id).map((l) => l.char), vowels: [F, K, D].filter((m) => marks.some((k) => k.char === m && k.unit <= id)), known: words.filter((w) => w.firstUnit <= id) };
  const kind = spec.checkpoint ? 'checkpoint' : 'lesson';
  const lessons = lessonsFor(num, spec).map(([title, make], i) => ({ id: `${id}.${i + 1}`, title, kind, exercises: make() }));
  lessons.push({ id: `${id}.${lessons.length + 1}`, title: 'Review', kind: 'review', exercises: lessons.flatMap((l) => l.exercises) });
  units.push({ id, section: 1, title: spec.title, goal: spec.goal, guide: spec.guide,
    teaches: { letters: (spec.letters ?? []).map(letterId), marks: spec.mark ? [marks.find((m) => m.char === spec.mark).id] : [], words: T.known.filter((w) => w.firstUnit === id).map((w) => w.id) },
    syllables: [...syllables], lessons, exercises: [...exercises], review: review() });
}

// sanity: every build-word target splits back into its own pieces, and no choice appears twice
for (const u of units) for (const x of u.exercises) {
  if (x.type === 'build-word' && clusters(x.data.target).join('') !== x.data.target) throw new Error(x.id);
  if (x.data.options && new Set(x.data.options).size !== x.data.options.length) throw new Error(`${x.id} repeats a choice: ${x.data.options.join(' ')}`);
}

if (args.includes('--list')) { // every practice sound, for a person to read through
  for (const u of units) console.log(u.id, [...new Set(u.exercises.filter((x) => x.data.practice).flatMap((x) => [x.data.text, x.data.target, x.data.options?.[0]]).filter((s) => s && clusters(s).length > 1))].join(' '));
  process.exit(0);
}
const write = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
write('content/words.json', { words: words.filter((w) => w.firstUnit <= pad(upto)) });
for (const u of units) write(`content/units/${u.id}.json`, u);
const course = read('content/course.json');
course.sections[0].units = [...base.map((u) => u.id), ...units.map((u) => u.id)];
write('content/course.json', course);
console.log(units.map((u) => `${u.id}: ${u.lessons.length} lessons, ${u.exercises.length} exercises, ${u.teaches.words.length} new words`).join('\n'));
