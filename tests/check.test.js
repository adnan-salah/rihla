import test from 'node:test';
import assert from 'node:assert/strict';
import { checkContent, loadContent } from '../tools/check.js';

const review = { status: 'unreviewed' };
const audio = { source: 'human', normal: false, slow: false };
/** A tiny course with nothing wrong in it. Each test breaks one thing. */
const good = () => ({
  letters: [{ id: 'l-ba', char: 'ب', unit: 'u001', audio }, { id: 'l-lam', char: 'ل', unit: 'u001', audio }, { id: 'l-dal', char: 'د', unit: 'u001', audio }, { id: 'l-kaf', char: 'ك', unit: 'u002', audio }],
  marks: [{ id: 'r-fatha', char: '\u064E', name: 'fatha', unit: 'u001' }, { id: 'r-kasra', char: '\u0650', name: 'kasra', unit: 'u002' }],
  words: [{ id: 'w-1', ar: 'بَلَدٌ', plain: 'بلد', pausal: 'بَلَد', en: ['country'], firstUnit: 'u001', review, audio }],
  units: [{
    id: 'u001', title: 'T', goal: 'G', guide: 'Guide', review,
    lessons: [{ id: 'u001.1', exercises: ['x-1', 'x-2', 'x-3', 'x-4', 'x-5'] }],
    exercises: [
      { id: 'x-1', type: 'hear-choose-letter', tests: [{ item: 'l-ba', skill: 'sound' }], review, data: { audio: 'l-ba', options: ['ب', 'ل'], answer: 0 } },
      { id: 'x-2', type: 'spot-letter', tests: [{ item: 'l-lam', skill: 'reading' }], review, data: { text: 'بَلَد', target: 'ل', word: 'w-1' } },
      { id: 'x-3', type: 'blend', tests: [{ item: 'l-ba', skill: 'reading' }], review, data: { parts: ['بَ', 'لَ'], options: ['بَلَ', 'لَبَ'], answer: 0, practice: true } },
      { id: 'x-4', type: 'build-word', tests: [{ item: 'w-1', skill: 'reading' }], review, data: { target: 'بَلَد', word: 'w-1', prompt: 'letters', extra: [] } },
      { id: 'x-5', type: 'read-choose-meaning', tests: [{ item: 'w-1', skill: 'meaning' }], review, data: { word: 'w-1', options: ['country', 'door'], answer: 0 } },
    ],
  }],
});
const broken = (change) => { const c = good(); change(c, c.units[0].exercises); return checkContent(c).join('\n'); };

test('a correct course has no problems', () => assert.deepEqual(checkContent(good()), []));
test('letter not yet taught', () => assert.match(broken((c, x) => { x[2].data.parts[0] = 'كَ'; }), /uses the letter ك, not taught/));
test('mark not yet taught', () => assert.match(broken((c, x) => { x[2].data.options[1] = 'لِبَ'; }), /mark not taught/));
test('missing vowel mark', () => assert.match(broken((c, x) => { x[2].data.options[0] = 'بلَ'; }), /missing a vowel mark/));
test('spelled differently from the word list', () => assert.match(broken((c, x) => { x[3].data.target = 'بَلَدَ'; }), /spelled differently|not spelled as in the word list/));
test('made-up text not marked as a practice sound', () => assert.match(broken((c, x) => { delete x[2].data.practice; }), /not marked as a practice sound/));
test('duplicate ID', () => assert.match(broken((c, x) => { x[1].id = 'x-1'; }), /already used/));
test('missing ID', () => assert.match(broken((c, x) => { delete x[4].id; }), /has no ID/));
test('missing answer', () => assert.match(broken((c, x) => { delete x[0].data.answer; }), /no valid answer/));
test('repeated option', () => assert.match(broken((c, x) => { x[0].data.options = ['ب', 'ب']; }), /same option twice/));
test('missing translation', () => assert.match(broken((c) => { c.words[0].en = []; }), /no English meaning/));
test('answer is not a meaning of the word', () => assert.match(broken((c, x) => { x[4].data.answer = 1; }), /not a listed meaning/));
test('missing audio entry', () => assert.match(broken((c) => { delete c.letters[0].audio; }), /no audio entry/));
test('English letters where Arabic should be', () => assert.match(broken((c, x) => { x[0].data.options = ['ba', 'ل']; }), /English letters/));
test('banned topic', () => assert.match(broken((c, x) => { x[4].data.options[1] = 'wine'; }), /banned-topic/));
test('letter to find is not in the text', () => assert.match(broken((c, x) => { x[1].data.target = 'م'; }), /not in the text/));
test('exercise not used by any lesson', () => assert.match(broken((c) => { c.units[0].lessons[0].exercises.pop(); }), /not used by any lesson/));
test('word used before its unit', () => assert.match(broken((c) => { c.words[0].firstUnit = 'u002'; c.units.push({ ...c.units[0], id: 'u002', lessons: [{ id: 'u002.1', exercises: ['z'] }], exercises: [{ ...c.units[0].exercises[4], id: 'z' }] }); }), /before it is taught|not spelled as in the word list/));
test('tracing a letter not yet taught', () => assert.match(broken((c, x) => { x[1] = { id: 'x-2', type: 'trace', tests: [{ item: 'l-kaf', skill: 'writing' }], review, data: { glyph: 'ك' } }; }), /uses the letter ك, not taught/));
test('the real content passes', () => assert.deepEqual(checkContent(loadContent()), []));

// ---- Section 2 onwards: signs, sentences and stories ----
import { knownShare } from '../tools/check.js';
import { makeMatcher } from '../engine/words.js';
const withSentence = (ar, change = () => {}) => {
  const c = good();
  c.marks.push({ id: 'r-damma', char: '\u064F', name: 'damma', unit: 'u001' });
  c.signs = [{ id: 'g-alif', char: 'ا', name: 'alif as a long vowel', unit: 'u001' }, { id: 'g-ta', char: 'ة', name: 'ta marbuta', unit: 'u002' }, { id: 'g-lam-alif', pattern: 'ل[\u064B-\u0652]*ا', name: 'lam-alif', unit: 'u002' }];
  c.words.push({ id: 'w-2', ar: 'بَابٌ', plain: 'باب', pausal: 'بَاب', en: ['door'], firstUnit: 'u001', review, audio });
  c.units[0].sentences = [{ id: 's-1', ar, en: ['a door'], review }];
  c.units[0].exercises.push({ id: 'x-6', type: 'read-sentence', tests: [{ item: 'w-2', skill: 'meaning' }], review, data: { sentence: 's-1', options: ['a door', 'a country'], answer: 0 } });
  c.units[0].lessons[0].exercises.push('x-6');
  change(c);
  return checkContent(c).join('\n');
};
test('a sentence of known words passes, and a long vowel needs no mark', () => assert.equal(withSentence('بَابُ بَلَد.'), ''));
test('a sentence word that is not in the word list', () => assert.match(withSentence('بَابُ مَلِك.'), /"مَلِك" is not a word taught by u001/));
test('a sign that has not been taught yet', () => assert.match(withSentence('بَابَة.'), /uses the letter ة, not taught/));
test('a spelling pattern that has not been taught yet', () => assert.match(withSentence('بَلَادُ بَلَد.'), /uses lam-alif, not taught until u002/));
test('a word inside a sentence must keep its last vowel', () => assert.match(withSentence('بَاب بَلَد.'), /"بَاب" is missing a vowel mark/));
test('the answer to a sentence question must be one of its meanings', () => assert.match(withSentence('بَابُ بَلَد.', (c) => { c.units[0].exercises.at(-1).data.answer = 1; }), /not a listed meaning of the sentence/));
test('an exercise cannot use a sentence that does not exist', () => assert.match(withSentence('بَابُ بَلَد.', (c) => { c.units[0].exercises.at(-1).data.sentence = 's-9'; }), /sentence s-9, which has not appeared/));
test('a story must be at least 95% known words', () => {
  const story = { id: 't-1', title: { ar: 'بَاب', en: 'A door' }, afterUnit: 'u001', sentences: ['s-1'], questions: [{ q: 'What is it?', options: ['A door', 'A boy'], answer: 0 }], review };
  assert.equal(withSentence('بَابُ بَلَد.', (c) => { c.stories = [story]; }), '');
  assert.match(withSentence('بَابُ بَلَد.', (c) => { c.stories = [{ ...story, title: { ar: 'مَلِك', en: 'A king' } }]; }), /only 67% of its words are known/);
  assert.match(withSentence('بَابُ بَلَد.', (c) => { c.stories = [{ ...story, sentences: ['s-7'] }]; }), /sentence s-7, which does not exist/);
});
test('known share counts words, not punctuation', () => {
  const m = makeMatcher([{ id: 'a', pausal: 'بَاب' }]);
  assert.deepEqual(knownShare(['بَابٌ . بَابٌ مَلِكٌ'], m, () => true), { share: 1 - 1 / 3, unknown: ['مَلِكٌ'] });
});
