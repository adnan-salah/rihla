import settings from './settings.js';

const DAY = 86_400_000;
export const memKey = (itemId, skill) => `${itemId}:${skill}`;

/** Chance the learner still remembers: 2^(-days since last seen / half-life). Never-seen items are 0. */
export function recallChance(rec, now) {
  if (!rec) return 0;
  return 2 ** (-(Math.max(0, now - rec.last) / DAY) / rec.h);
}

/** Returns a new record after one answer. Easier kinds of answer grow the half-life less. */
export function updateMemory(rec, { correct, stage = 'recognise', hinted = false }, now, s = settings.memory) {
  const r = rec ? { ...rec } : { last: now, right: 0, wrong: 0, h: s.startHalfLife };
  const w = hinted ? s.weight.hinted : s.weight[stage] ?? s.weight.recognise;
  r.h = Math.min(s.maxHalfLife, Math.max(s.minHalfLife, r.h * (correct ? 2 ** w : s.wrongFactor)));
  r[correct ? 'right' : 'wrong']++;
  r.last = now;
  return r;
}

/** True when any skill of this item is remembered at least as well as `level`: such words can be shown without vowel marks. */
export const remembers = (memory, itemId, now, level = settings.fading.recall) => Object.entries(memory).some(([k, r]) => k.startsWith(`${itemId}:`) && recallChance(r, now) >= level);
