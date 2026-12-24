import test from 'node:test';
import assert from 'node:assert/strict';
import { makeMatcher, tokens, bare } from '../engine/words.js';

const W = (id, pausal, forms) => ({ id, pausal, plain: pausal, forms });
const match = makeMatcher([W('from', 'مِنْ'), W('who', 'مَنْ'), W('house', 'بَيْت'), W('bag', 'حَقِيبَة'), W('grandfather', 'جَدّ'), W('grandmother', 'جَدَّة'),
  W('went', 'ذَهَبَ'), W('big', 'كَبِير'), W('boy', 'وَلَد', ['أَوْلَاد']), W('book', 'كِتَاب'), W('books', 'كُتُب'), W('wrote', 'كَتَبَ'), W('and', 'وَ'), W('this', 'هٰذَا'), W('meat', 'لَحْم')]);
const id = (t) => match(t)?.id ?? null;

test('sentences split into words, and punctuation comes off', () => {
  assert.deepEqual(tokens('مَا هٰذَا؟  هٰذَا كِتَابٌ.'), ['مَا', 'هٰذَا؟', 'هٰذَا', 'كِتَابٌ.']);
  assert.equal(bare('«هَيَّا!»'), 'هَيَّا');
});
test('case endings and punctuation do not matter', () => assert.equal(id('بَيْتٌ.'), 'house'));
test('"the", "and" and "in" are peeled off the front', () => {
  assert.equal(id('الْبَيْتِ'), 'house');
  assert.equal(id('وَالْبَيْتُ'), 'house');
  assert.equal(id('وَهٰذَا'), 'this');
  assert.equal(id('وَاللَّحْمَ'), 'meat');
});
test('"my" and "your" are peeled off the end, and ة comes back', () => {
  assert.equal(id('بَيْتِي'), 'house');
  assert.equal(id('حَقِيبَتُكَ'), 'bag');
  assert.equal(id('جَدَّتِي'), 'grandmother');
  assert.equal(id('جَدِّي'), 'grandfather');
});
test('"she did", "they did" and the extra alif', () => {
  assert.equal(id('ذَهَبَتْ'), 'went');
  assert.equal(id('كَتَبُوا'), 'wrote');
  assert.equal(id('كِتَابًا'), 'book');
});
test('the feminine of a describing word', () => assert.equal(id('كَبِيرَةٌ'), 'big'));
test('extra forms listed on a word', () => assert.equal(id('الْأَوْلَادُ'), 'boy'));
test('words with the same letters are told apart by their vowels', () => {
  assert.equal(id('مَنْ'), 'who');
  assert.equal(id('مِنَ'), 'from');
  assert.equal(id('كُتُبٍ'), 'books');
  assert.equal(id('كَتَبَ'), 'wrote');
});
test('a word may be ruled out, for example because it is taught later', () => assert.equal(match('مَنْ', (w) => w.id !== 'who').id, 'from'));
test('an unknown word gives nothing', () => assert.equal(id('سَيَّارَةٌ'), null));
import { wordsPerMinute, keepsMarks } from '../engine/words.js';
test('Section 6 keeps marks only on new words, names and unknown words', () => {
  assert.equal(keepsMarks({ firstUnit: 'u151', type: 'noun' }, 'u151'), true);
  assert.equal(keepsMarks({ firstUnit: 'u021', type: 'name' }, 'u151'), true);
  assert.equal(keepsMarks(undefined, 'u151'), true);
  assert.equal(keepsMarks({ firstUnit: 'u021', type: 'noun' }, 'u151'), false);
});
test('reading speed in words a minute', () => { assert.equal(wordsPerMinute(30, 60_000), 30); assert.equal(wordsPerMinute(12, 20_000), 36); });

test('when several words fit the letters, the vowel marks decide', () => {
  const m = makeMatcher([W('grandfather', 'جَدّ'), W('found', 'وَجَدَ'), W('brother', 'أَخ'), W('sister', 'أُخْت'), W('grandmother', 'جَدَّة')]);
  assert.equal(m('وَجَدَتْ').id, 'found');          // not "and" + grandfather
  assert.equal(m('وَجَدِّي').id, 'grandfather');    // "and my grandfather"
  assert.equal(m('أُخْتِي').id, 'sister');          // not brother with a ة
  assert.equal(m('جَدَّتِي').id, 'grandmother');
  const n = makeMatcher([W('stairs', 'دَرَج'), W('drawer', 'دُرْج')]);
  assert.equal(n('الدُّرْجِ').id, 'drawer');         // the doubled sun letter after ال does not get in the way
  assert.equal(n('الدَّرَجِ').id, 'stairs');
});

test('"will" (سَـ) is peeled off the front of a doing word', () => {
  const m = makeMatcher([W('went', 'ذَهَبَ', ['يَذْهَبُ', 'أَذْهَبُ']), W('fish', 'سَمَك'), W('happy', 'سَعِيد'), W('eid', 'عِيد')]);
  assert.equal(m('سَأَذْهَبُ')?.id, 'went');
  assert.equal(m('وَسَيَذْهَبُ')?.id, 'went');
  assert.equal(m('السَّمَكُ')?.id, 'fish');
  assert.equal(m('سَعِيدَةٌ')?.id, 'happy');
});

test('of two look-alikes, the one whose last vowel does not clash wins', () => {
  const m = makeMatcher([W('hurried', 'أَسْرَعَ'), W('faster', 'أَسْرَع')]);
  assert.equal(m('أَسْرَعُ')?.id, 'faster');
  assert.equal(m('أَسْرَعَ')?.id, 'hurried');
  assert.equal(m('أَسْرَعَتْ')?.id, 'hurried');
});
