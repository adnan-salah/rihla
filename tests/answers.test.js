import test from 'node:test';
import assert from 'node:assert/strict';
import { checkChoice, checkArabic, checkEnglish } from '../engine/answers.js';

test('choice', () => { assert.ok(checkChoice(1, 1)); assert.ok(!checkChoice(0, 1)); });
test('typed Arabic ignores missing vowel marks', () => assert.ok(checkArabic('بلد', 'بَلَد')));
test('typed Arabic ignores stray spaces and stretching', () => assert.ok(checkArabic('  بـلـد ', 'بَلَد')));
test('typed Arabic with different letters is wrong', () => assert.ok(!checkArabic('بدل', 'بَلَد')));
test('strict marks: missing or wrong marks are wrong, right marks are right', () => {
  assert.ok(!checkArabic('بلد', 'بَلَد', { strictMarks: true }));
  assert.ok(!checkArabic('بِلَد', 'بَلَد', { strictMarks: true }));
  assert.ok(checkArabic('بَلَد', 'بَلَد', { strictMarks: true }));
});
test('English accepts any listed answer, any case, with or without "the"', () => {
  assert.ok(checkEnglish('The Country.', ['country', 'land']));
  assert.ok(checkEnglish('land', ['country', 'land']));
  assert.ok(checkEnglish('a king', ['king']));
});
test('English rejects wrong and empty answers', () => {
  assert.ok(!checkEnglish('county', ['country']));
  assert.ok(!checkEnglish('  ', ['country']));
});
