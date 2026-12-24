import test from 'node:test';
import assert from 'node:assert/strict';
import { applyReview } from '../tools/apply-review.js';
import { planImport } from '../tools/import-recordings.js';

const content = () => [{ words: [{ id: 'w-1', review: { status: 'unreviewed' } }], units: [{ id: 'u001', review: { status: 'unreviewed' }, lessons: [{ id: 'u001.1' }], exercises: [{ id: 'x-1', review: { status: 'unreviewed' } }] }] }];

test('a review file sets status, reviewer, date and comment', () => {
  const c = content();
  const out = applyReview(c, { reviewer: 'Amal', date: '2027-01-05', items: { 'w-1': { status: 'approved' }, 'x-1': { status: 'needs-fix', note: ' wrong vowel ' }, 'x-999': { status: 'approved' } } });
  assert.deepEqual(c[0].words[0].review, { status: 'approved', by: 'Amal', date: '2027-01-05', note: null });
  assert.deepEqual(c[0].units[0].exercises[0].review, { status: 'needs-fix', by: 'Amal', date: '2027-01-05', note: 'wrong vowel' });
  assert.equal(c[0].units[0].review.status, 'unreviewed');
  assert.deepEqual(out.unknown, ['x-999']);
});
test('an unrecognised status changes nothing', () => {
  const c = content();
  const out = applyReview(c, { items: { 'w-1': { status: 'fine' } } });
  assert.equal(c[0].words[0].review.status, 'unreviewed');
  assert.deepEqual(out.invalid, ['w-1']);
});
test('recordings go to the right place with the right name', () => {
  const { files, rejected } = planImport({ clips: [{ id: 'l-ba', speed: 'normal', mime: 'audio/webm;codecs=opus', data: 'AAEC' }, { id: 'l-ba', speed: 'slow', mime: 'audio/mp4', data: 'AAEC' }] }, new Set(['l-ba']));
  assert.deepEqual(files.map((f) => f.path), ['audio/normal/l-ba.webm', 'audio/slow/l-ba.mp4']);
  assert.deepEqual([...files[0].bytes], [0, 1, 2]);
  assert.deepEqual(rejected, []);
});
test('a recordings file cannot write outside the audio folders', () => {
  const known = new Set(['l-ba']);
  const bad = [{ id: '../../index', speed: 'normal', mime: 'audio/webm', data: 'AA' }, { id: 'l-ba', speed: '../x', mime: 'audio/webm', data: 'AA' }, { id: 'l-ba', speed: 'normal', mime: 'text/html', data: 'AA' }, { id: 'l-ba', speed: 'normal', mime: 'audio/webm', data: '' }];
  const { files, rejected } = planImport({ clips: bad }, known);
  assert.equal(files.length, 0);
  assert.equal(rejected.length, 4);
});
