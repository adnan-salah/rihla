import settings from './settings.js';
import { newRewards } from './rewards.js';
import { memKey, recallChance, updateMemory } from './memory.js';
import { expected, updateRatings } from './difficulty.js';
import { recordConfusion, topConfusions } from './confusion.js';

const STAGES = ['recognise', 'recall', 'independent'];
export const needsAudio = (ex) => ex.type.startsWith('hear-');
const keyOf = (ex) => memKey(ex.tests[0].item, ex.tests[0].skill);

export const newState = () => ({
  v: 1, learner: settings.elo.start, memory: {}, ratings: {}, confusions: {}, mistakes: [], history: [],
  settings: { showUnreviewed: false },
  profile: { name: '', mode: 'adult', typing: true, dailyGoal: settings.rewards.dailyGoal, marks: 'full' },   // marks: vowel marks in the story library (full, fading, off)
  speeds: [],      // timed readings: { ex, at, words, wpm: [first go, second go] }
  readAloud: [],   // recordings a grown-up has marked: { ex, at, mark }
  books: {},       // library stories finished: id -> when
  rewards: newRewards(),
  little: { level: 2 },   // how many letters Little mode has opened so far
});

/** Fill in anything a state saved by an older version is missing, without touching what it has. */
export function migrate(saved) {
  const fresh = newState(), out = { ...fresh, ...saved };
  for (const k of ['settings', 'profile', 'little', 'rewards']) out[k] = { ...fresh[k], ...saved?.[k] };
  return out;
}

const wouldRun = (list, pos, type, max) => {
  let n = 1;
  for (let i = pos - 1; i >= 0 && list[i].type === type; i--) n++;
  for (let i = pos; i < list.length && list[i].type === type; i++) n++;
  return n > max;
};

/** Reorder so that no type appears more than maxSameTypeRun times in a row, where the pool allows it. */
function spread(list, max) {
  const rest = [...list], out = [];
  while (rest.length) {
    let i = rest.findIndex((ex) => !wouldRun(out, out.length, ex.type, max));
    if (i < 0) i = 0; // only one type left: nothing better is possible
    out.push(rest.splice(i, 1)[0]);
  }
  return out;
}

/**
 * Choose and order the exercises for one lesson.
 * pool: exercises this lesson may use. hasAudio(ex): whether its clip exists.
 * Returns { queue, skipped } where skipped counts listening exercises left out for lack of audio.
 */
export function buildSession({ pool, state, now, rng = Math.random, hasAudio = () => false, practice = false, s = settings }) {
  const playable = pool.filter((ex) => !needsAudio(ex) || hasAudio(ex));
  const skipped = pool.length - playable.length;
  const confused = new Set(topConfusions(state.confusions, s.confusion.minCount).flatMap(([a, b]) => [a, b]));

  const scored = playable.map((ex) => {
    const rec = state.memory[keyOf(ex)];
    const recall = recallChance(rec, now);
    const bucket = !rec ? 'new' : state.mistakes.includes(keyOf(ex)) ? 'mistake' : recall < s.memory.dueBelow ? 'due' : 'known';
    const fit = Math.abs(expected(state.learner, state.ratings[ex.id] ?? s.elo.start) - s.session.targetSuccess);
    return { ex, bucket, recall, fit, tie: rng() };
  });

  let candidates = scored;
  if (practice) candidates = scored.filter((c) => c.bucket === 'mistake' || c.bucket === 'due' || (c.bucket !== 'new' && confused.has(c.ex.tests[0].item)));

  const byFit = (a, b) => a.fit - b.fit || a.tie - b.tie;
  const order = { new: byFit, mistake: byFit, due: (a, b) => a.recall - b.recall || a.tie - b.tie };
  const picked = new Set();
  for (const [bucket, share] of Object.entries(s.session.mix)) {
    candidates.filter((c) => c.bucket === bucket).sort(order[bucket]).slice(0, Math.round(share * s.session.length)).forEach((c) => picked.add(c));
  }
  for (const c of [...candidates].sort(byFit)) {
    if (picked.size >= s.session.length) break;
    picked.add(c);
  }

  const chosen = [...picked].slice(0, s.session.length)
    .sort((a, b) => STAGES.indexOf(a.ex.stage) - STAGES.indexOf(b.ex.stage) || a.tie - b.tie)
    .map((c) => c.ex);
  return { queue: spread(chosen, s.session.maxSameTypeRun), skipped };
}

/** Put a missed exercise back into the lesson a few places later. */
export function requeue(queue, ex, s = settings.session) {
  const out = [...queue];
  let pos = Math.min(s.mistakeGap, out.length);
  while (pos < out.length && wouldRun(out, pos, ex.type, s.maxSameTypeRun)) pos++;
  out.splice(pos, 0, ex);
  return out;
}

/** Record one answer: memory, difficulty ratings, recent mistakes and mix-ups. Changes state in place and returns it. */
export function applyAnswer(state, ex, { correct, chosenItem = null, hinted = false }, now) {
  for (const t of ex.tests) {
    const k = memKey(t.item, t.skill);
    state.memory[k] = updateMemory(state.memory[k], { correct, stage: ex.stage, hinted }, now);
  }
  const r = updateRatings(state.learner, state.ratings[ex.id] ?? settings.elo.start, correct);
  state.learner = r.learner;
  state.ratings[ex.id] = r.exercise;
  const k = keyOf(ex);
  state.mistakes = state.mistakes.filter((m) => m !== k);
  if (!correct) {
    state.mistakes.push(k);
    recordConfusion(state.confusions, ex.tests[0].item, chosenItem);
  }
  return state;
}
