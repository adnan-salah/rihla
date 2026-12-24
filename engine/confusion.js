import settings from './settings.js';

const pairKey = (a, b) => [a, b].sort().join('|');

/** Count one mix-up. "ح for ه" and "ه for ح" are the same pair. */
export function recordConfusion(map, expectedItem, chosenItem) {
  if (!chosenItem || chosenItem === expectedItem) return map;
  const k = pairKey(expectedItem, chosenItem);
  map[k] = (map[k] ?? 0) + 1;
  return map;
}

/** Pairs mixed up often enough to deserve practice, worst first: [[a, b, count], ...] */
export const topConfusions = (map, min = settings.confusion.minCount) =>
  Object.entries(map).filter(([, n]) => n >= min).sort((x, y) => y[1] - x[1]).map(([k, n]) => [...k.split('|'), n]);
