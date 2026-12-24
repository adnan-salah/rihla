import test from 'node:test';
import assert from 'node:assert/strict';
import { stripMarks, clusters, joinable, lettersOf, marksOf } from '../engine/arabic.js';

test('stripMarks removes vowel marks and stretching', () => {
  assert.equal(stripMarks('كَتَبَ'), 'كتب');
  assert.equal(stripMarks('بـَـلَد'), 'بلد');
});
test('clusters keeps each mark with its letter', () => {
  assert.deepEqual(clusters('بِنْت'), ['بِ', 'نْ', 'ت']);
  assert.deepEqual(clusters('أُمّ'), ['أُ', 'مّ']);
});
test('joinable pieces rebuild to the same visible word', () => {
  const p = joinable(clusters('بَلَد'));
  assert.equal(p.join('').replace(/\u200D/g, ''), 'بَلَد');
  assert.ok(p[0].endsWith('\u200D') && p[1].startsWith('\u200D'), 'ba joins to lam');
});
test('joinable adds no joiner after a letter that never joins forward', () => {
  const p = joinable(clusters('دَرَسَ'));
  assert.equal(p.join(''), 'دَرَسَ');
});
test('lettersOf and marksOf', () => {
  assert.deepEqual(lettersOf('مَلِك'), ['م', 'ل', 'ك']);
  assert.deepEqual(marksOf('مَلِك'), ['\u064E', '\u0650']);
});
