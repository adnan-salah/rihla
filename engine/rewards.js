// XP, the daily goal and streaks. Gentle by design: a missed day never shows a warning,
// and streak freezes are used up quietly.
import settings from './settings.js';

/** The learner's own calendar day, as YYYY-MM-DD. */
export const dayKey = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dayNumber = (key) => { const [y, m, d] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86_400_000); };

export const newRewards = () => ({ xp: 0, todayXp: 0, lastDay: null, streak: 0, best: 0, freezes: 0 });

export const lessonXp = ({ firstTry, total }, s = settings.rewards) => firstTry * s.xpFirstTry + (total - firstTry) * s.xpCorrected + s.xpLesson;

/** Add XP earned on `today` (a dayKey). Returns a new rewards object. */
export function addXp(rewards, xp, today, s = settings.rewards) {
  const r = { ...newRewards(), ...rewards };
  const gap = r.lastDay ? dayNumber(today) - dayNumber(r.lastDay) : null;
  if (gap === null || gap > 0) { // first XP of a new day
    const missed = gap === null ? 0 : gap - 1;
    if (gap !== null && missed <= r.freezes) { r.freezes -= missed; r.streak += 1; } else r.streak = 1;
    if (r.streak % s.freezeEvery === 0) r.freezes = Math.min(s.maxFreezes, r.freezes + 1);
    r.todayXp = 0;
    r.lastDay = today;
  } // gap < 0 means the device clock went backwards: count it as the same day
  r.xp += xp;
  r.todayXp += xp;
  r.best = Math.max(r.best, r.streak);
  return r;
}

/** The streak to show today: still alive if the missed days are covered by freezes. */
export function streakNow(rewards, today) {
  if (!rewards?.lastDay) return 0;
  const missed = dayNumber(today) - dayNumber(rewards.lastDay) - 1;
  return missed <= rewards.freezes ? rewards.streak : 0;
}
export const xpToday = (rewards, today) => (rewards?.lastDay === today ? rewards.todayXp : 0);

/** Badges earned so far, oldest kind first. Only things already done are listed: nothing is shown as locked or missed.
 *  `sections` are the titles of the course sections this learner has finished. */
export function badges({ lessons, books, sections }, s = settings.rewards) {
  const count = (n, one, many) => (n === 1 ? one : `${n} ${many}`);
  return [
    ...s.lessonBadges.filter((n) => lessons >= n).map((n) => count(n, 'First lesson', 'lessons')),
    ...s.bookBadges.filter((n) => books >= n).map((n) => count(n, 'First book read', 'books read')),
    ...sections.map((title) => `Finished: ${title}`),
  ];
}

/** The start of the week a moment falls in (local midnight on the first day of the week). */
export function weekStart(ms, firstDay = settings.family.weekStartsOn) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() - firstDay + 7) % 7));
  return d.getTime();
}

/** Lessons and practice sessions the whole family has finished since the week began. `histories` is one history list per person. */
export const familyWeek = (histories, now) => histories.flat().filter((r) => r.at >= weekStart(now) && r.at <= now).length;
