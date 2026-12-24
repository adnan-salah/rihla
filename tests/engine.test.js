import test from 'node:test';
import assert from 'node:assert/strict';
import settings from '../engine/settings.js';
import { recallChance, updateMemory, memKey, remembers } from '../engine/memory.js';
import { expected, updateRatings } from '../engine/difficulty.js';
import { recordConfusion, topConfusions } from '../engine/confusion.js';
import { buildSession, requeue, applyAnswer, newState, migrate } from '../engine/session.js';

const DAY = 86_400_000, NOW = 1_800_000_000_000;
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const ex = (id, type, item, stage = 'recognise') => ({ id, type, stage, tests: [{ item, skill: 'reading' }] });
const rng = () => { let x = 7; return () => (x = (x * 16807) % 2147483647) / 2147483647; };
const maxRun = (q) => q.reduce((a, e, i) => { a.n = i && q[i - 1].type === e.type ? a.n + 1 : 1; a.max = Math.max(a.max, a.n); return a; }, { n: 0, max: 0 }).max;

test('recall chance follows 2^(-days/h)', () => {
  const rec = { last: NOW, right: 1, wrong: 0, h: 2 };
  close(recallChance(rec, NOW), 1);
  close(recallChance(rec, NOW + 2 * DAY), 0.5);
  close(recallChance(rec, NOW + 4 * DAY), 0.25);
  assert.equal(recallChance(undefined, NOW), 0);
});
test('unaided correct doubles the half-life, wrong halves it', () => {
  const rec = { last: NOW, right: 0, wrong: 0, h: 4 };
  close(updateMemory(rec, { correct: true, stage: 'independent' }, NOW).h, 8);
  close(updateMemory(rec, { correct: false, stage: 'independent' }, NOW).h, 2);
});
test('recognition and hinted answers gain less than unaided reading', () => {
  const rec = { last: NOW, right: 0, wrong: 0, h: 4 };
  const ind = updateMemory(rec, { correct: true, stage: 'independent' }, NOW).h;
  const recog = updateMemory(rec, { correct: true, stage: 'recognise' }, NOW).h;
  const hint = updateMemory(rec, { correct: true, stage: 'independent', hinted: true }, NOW).h;
  assert.ok(4 < hint && hint < recog && recog < ind);
});
test('half-life stays inside its limits and counts are kept', () => {
  let r = { last: NOW, right: 0, wrong: 0, h: settings.memory.maxHalfLife };
  r = updateMemory(r, { correct: true, stage: 'independent' }, NOW);
  assert.equal(r.h, settings.memory.maxHalfLife);
  r = { last: NOW, right: 0, wrong: 0, h: settings.memory.minHalfLife };
  r = updateMemory(r, { correct: false }, NOW + 5);
  assert.equal(r.h, settings.memory.minHalfLife);
  assert.deepEqual([r.right, r.wrong, r.last], [0, 1, NOW + 5]);
});
test('a first answer creates the record', () => {
  const r = updateMemory(undefined, { correct: true, stage: 'independent' }, NOW);
  close(r.h, settings.memory.startHalfLife * 2);
  assert.equal(r.right, 1);
});

test('difficulty: equal ratings give 50%, and updates mirror each other', () => {
  close(expected(1000, 1000), 0.5);
  assert.ok(expected(1200, 1000) > 0.5);
  const r = updateRatings(1000, 1000, true);
  close(r.learner - 1000, 1000 - r.exercise);
  assert.ok(r.learner > 1000);
  assert.ok(updateRatings(1000, 1000, false).learner < 1000);
});

test('confusions: both directions count as one pair', () => {
  const m = {};
  recordConfusion(m, 'l-ha', 'l-hha');
  recordConfusion(m, 'l-hha', 'l-ha');
  recordConfusion(m, 'l-ba', 'l-ba');
  recordConfusion(m, 'l-ba', null);
  assert.deepEqual(topConfusions(m, 2), [['l-ha', 'l-hha', 2]]);
});

test('session never has three of the same type in a row when the pool allows', () => {
  const pool = [];
  for (let i = 0; i < 8; i++) pool.push(ex(`a${i}`, 'blend', `i${i}`), ex(`b${i}`, 'spot-letter', `i${i}`), ex(`c${i}`, 'build-word', `i${i}`));
  const { queue } = buildSession({ pool, state: newState(), now: NOW, rng: rng() });
  assert.equal(queue.length, settings.session.length);
  assert.ok(maxRun(queue) <= 2);
});
test('session mixes new, due and mistake items', () => {
  const state = newState();
  const pool = [];
  for (let i = 0; i < 10; i++) pool.push(ex(`n${i}`, i % 2 ? 'blend' : 'spot-letter', `new${i}`));
  for (let i = 0; i < 10; i++) {
    pool.push(ex(`d${i}`, i % 2 ? 'blend' : 'build-word', `due${i}`));
    state.memory[memKey(`due${i}`, 'reading')] = { last: NOW - 30 * DAY, right: 1, wrong: 0, h: 1 };
  }
  for (let i = 0; i < 5; i++) {
    pool.push(ex(`m${i}`, 'spot-letter', `miss${i}`));
    state.memory[memKey(`miss${i}`, 'reading')] = { last: NOW, right: 0, wrong: 1, h: 0.25 };
    state.mistakes.push(memKey(`miss${i}`, 'reading'));
  }
  const ids = buildSession({ pool, state, now: NOW, rng: rng() }).queue.map((e) => e.id[0]);
  for (const kind of ['n', 'd', 'm']) assert.ok(ids.includes(kind), `missing ${kind}`);
});
test('a small pool gives a short session and stops', () => {
  const { queue } = buildSession({ pool: [ex('a', 'blend', 'x'), ex('b', 'blend', 'y'), ex('c', 'blend', 'z')], state: newState(), now: NOW, rng: rng() });
  assert.equal(queue.length, 3);
  assert.deepEqual(buildSession({ pool: [], state: newState(), now: NOW }).queue, []);
});
test('listening exercises are skipped and counted when audio is missing', () => {
  const pool = [ex('h1', 'hear-choose-letter', 'x'), ex('h2', 'hear-choose-letter', 'y'), ex('b1', 'blend', 'x')];
  const none = buildSession({ pool, state: newState(), now: NOW, rng: rng() });
  assert.deepEqual([none.queue.map((e) => e.id), none.skipped], [['b1'], 2]);
  const all = buildSession({ pool, state: newState(), now: NOW, rng: rng(), hasAudio: () => true });
  assert.deepEqual([all.queue.length, all.skipped], [3, 0]);
  const onlyAudio = buildSession({ pool: pool.slice(0, 2), state: newState(), now: NOW });
  assert.deepEqual([onlyAudio.queue.length, onlyAudio.skipped], [0, 2]);
});
test('easier stages come before harder ones', () => {
  const pool = [ex('a', 'build-word', 'x', 'recall'), ex('b', 'blend', 'x', 'recognise'), ex('c', 'spot-letter', 'y', 'recognise')];
  assert.equal(buildSession({ pool, state: newState(), now: NOW, rng: rng() }).queue.at(-1).id, 'a');
});
test('practice mode uses only weak, due or mixed-up items', () => {
  const state = newState();
  state.memory[memKey('strong', 'reading')] = { last: NOW, right: 5, wrong: 0, h: 30 };
  state.memory[memKey('due', 'reading')] = { last: NOW - 10 * DAY, right: 1, wrong: 0, h: 1 };
  state.memory[memKey('mixed', 'reading')] = { last: NOW, right: 5, wrong: 0, h: 30 };
  state.confusions['mixed|other'] = 3;
  const pool = [ex('1', 'blend', 'strong'), ex('2', 'blend', 'due'), ex('3', 'blend', 'never'), ex('4', 'blend', 'mixed')];
  const ids = buildSession({ pool, state, now: NOW, rng: rng(), practice: true }).queue.map((e) => e.id).sort();
  assert.deepEqual(ids, ['2', '4']);
});
test('a missed exercise comes back a few places later without making a run of three', () => {
  const q = [ex('1', 'blend', 'a'), ex('2', 'spot-letter', 'b'), ex('3', 'blend', 'c'), ex('4', 'blend', 'd'), ex('5', 'spot-letter', 'e')];
  const out = requeue(q, ex('x', 'blend', 'z'));
  assert.ok(out.findIndex((e) => e.id === 'x') >= settings.session.mistakeGap);
  assert.ok(maxRun(out) <= 2);
  assert.deepEqual(requeue([], ex('x', 'blend', 'z')).map((e) => e.id), ['x']);
});
test('applyAnswer records memory, ratings, mistakes and mix-ups', () => {
  const state = newState();
  const e = ex('x1', 'blend', 'l-ba');
  applyAnswer(state, e, { correct: false, chosenItem: 'l-ta' }, NOW);
  assert.equal(state.memory['l-ba:reading'].wrong, 1);
  assert.deepEqual(state.mistakes, ['l-ba:reading']);
  assert.equal(state.confusions['l-ba|l-ta'], 1);
  assert.ok(state.learner < 1000 && state.ratings.x1 > 1000);
  applyAnswer(state, e, { correct: true }, NOW);
  assert.deepEqual(state.mistakes, []);
  assert.equal(state.memory['l-ba:reading'].right, 1);
});
test('an older saved state loads without losing progress', () => {
  const s = migrate({ learner: 1100, memory: { 'a:reading': { last: 1, right: 2, wrong: 0, h: 3 } } });
  assert.equal(s.learner, 1100);
  assert.equal(s.memory['a:reading'].right, 2);
  assert.deepEqual(s.mistakes, []);
  assert.equal(s.settings.showUnreviewed, false);
  assert.equal(migrate(undefined).learner, 1000);
  assert.deepEqual(migrate({ profile: { name: 'Sam' } }).profile, { name: 'Sam', mode: 'adult', typing: true, dailyGoal: 50, marks: 'full' });
});

test('a word is remembered when any of its skills is recalled well enough', () => {
  const memory = { 'w-1:meaning': { last: NOW, right: 3, wrong: 0, h: 4 }, 'w-2:reading': { last: NOW - 30 * DAY, right: 1, wrong: 0, h: 1 }, 'w-10:reading': { last: NOW, right: 1, wrong: 0, h: 4 } };
  assert.equal(remembers(memory, 'w-1', NOW, 0.85), true);
  assert.equal(remembers(memory, 'w-2', NOW, 0.85), false);
  assert.equal(remembers(memory, 'w-3', NOW, 0.85), false);
  assert.equal(remembers({ 'w-10:reading': memory['w-10:reading'] }, 'w-1', NOW, 0.85), false);   // w-10 is not w-1
});

test('an unmarked exercise is approved once everything it is built from is approved', async () => {
  const { partsOf, approvedByParts } = await import('../engine/review.js');
  const x = (data, status = 'unreviewed') => ({ id: 'x-1', tests: [{ item: 'w-1', skill: 'meaning' }], data, review: { status } });
  const ok = new Set(['w-1', 's-1', 's-2']), statusOf = (id) => (ok.has(id) ? 'approved' : 'unreviewed');
  assert.deepEqual(partsOf(x({ sentence: 's-1', passage: ['s-1', 's-2'] })), ['w-1', 's-1', 's-2']);
  assert.equal(approvedByParts(x({ passage: ['s-1', 's-2'] }), statusOf), true);
  assert.equal(approvedByParts(x({ passage: ['s-1', 's-3'] }), statusOf), false, 'one part is not approved');
  assert.equal(approvedByParts(x({ sentence: 's-1' }, 'needs-fix'), statusOf), false, 'a reviewer said it needs fixing');
  assert.equal(approvedByParts(x({ target: 'بَمَ', practice: true }), statusOf), false, 'practice sounds need a person');
  assert.equal(approvedByParts(x({ word: 'w-9' }), () => undefined), false, 'unknown items are never approved');
});
