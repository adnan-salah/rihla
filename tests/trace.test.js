import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleTargets, hitTargets } from '../engine/trace.js';
import { itemsIn } from '../engine/walk.js';

test('targets are only the points inside the letter', () => {
  const w = 4, h = 4, px = new Uint8ClampedArray(w * h * 4);
  px[(1 * w + 1) * 4 + 3] = 255; // one solid pixel at (1,1)
  assert.deepEqual(sampleTargets(px, w, h, 1), [[1, 1]]);
});
test('coverage grows as the finger passes each point, and never counts a point twice', () => {
  const targets = [[0, 0], [10, 0], [20, 0], [30, 0]], hits = new Set();
  assert.equal(hitTargets(targets, hits, 0, 0, 3), 0.25);
  assert.equal(hitTargets(targets, hits, 1, 0, 3), 0.25);
  assert.equal(hitTargets(targets, hits, 15, 0, 6), 0.75);
  assert.equal(hitTargets([], new Set(), 0, 0, 5), 0);
});
test('itemsIn finds every item with an ID, however deep', () => {
  const ids = [...itemsIn({ letters: [{ id: 'a' }], units: [{ id: 'u', exercises: [{ id: 'x', data: { n: 1 } }] }] })].map((i) => i.id);
  assert.deepEqual(ids, ['a', 'u', 'x']);
});
