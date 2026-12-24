import settings from './settings.js';

/** Chance (0 to 1) that a learner with this rating gets an exercise with that rating right. */
export const expected = (learner, exercise) => 1 / (1 + 10 ** ((exercise - learner) / 400));

/** After an answer the learner and the exercise move in opposite directions by the same amount. */
export function updateRatings(learner, exercise, correct, k = settings.elo.k) {
  const d = k * ((correct ? 1 : 0) - expected(learner, exercise));
  return { learner: learner + d, exercise: exercise - d };
}
