import { stripMarks } from './arabic.js';

export const checkChoice = (chosen, answer) => chosen === answer;

const tidyArabic = (s) => s.replace(/\u0640/g, '').replace(/\s+/g, ' ').trim().normalize('NFC');

/** Typed Arabic. Missing vowel marks are ignored unless strictMarks is on. */
export function checkArabic(input, expected, { strictMarks = false } = {}) {
  const a = tidyArabic(input), b = tidyArabic(expected);
  return strictMarks ? a === b : stripMarks(a) === stripMarks(b);
}

const tidyEnglish = (s) => s.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(a|an|the) /, '');

/** Typed English meaning. Any accepted answer counts; case, punctuation and a/an/the are ignored. */
export const checkEnglish = (input, accepted) => {
  const a = tidyEnglish(input);
  return a !== '' && accepted.some((x) => tidyEnglish(x) === a);
};
