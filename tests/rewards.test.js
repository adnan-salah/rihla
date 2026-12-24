import test from 'node:test';
import assert from 'node:assert/strict';
import { addXp, streakNow, xpToday, lessonXp, dayKey, newRewards } from '../engine/rewards.js';
import { makeBackup, readBackup } from '../engine/backup.js';
import { newState } from '../engine/session.js';

const s = { xpFirstTry: 10, xpCorrected: 5, xpLesson: 10, freezeEvery: 7, maxFreezes: 2 };
const days = (list, start = newRewards()) => list.reduce((r, d) => addXp(r, 10, d, s), start);

test('lesson XP: first-time answers are worth more than corrected ones', () => assert.equal(lessonXp({ firstTry: 8, total: 10 }, s), 8 * 10 + 2 * 5 + 10));
test('XP adds up over a day and starts again the next day', () => {
  const r = days(['2027-01-01', '2027-01-01', '2027-01-02']);
  assert.equal(r.xp, 30);
  assert.equal(xpToday(r, '2027-01-02'), 10);
  assert.equal(xpToday(r, '2027-01-03'), 0);
});
test('a streak grows by one per day, not per lesson', () => assert.equal(days(['2027-01-01', '2027-01-01', '2027-01-02', '2027-01-03']).streak, 3));
test('a missed day with no freeze starts the streak again, and the best is kept', () => {
  const r = days(['2027-01-01', '2027-01-02', '2027-01-04']);
  assert.equal(r.streak, 1);
  assert.equal(r.best, 2);
});
test('seven days in a row earns a freeze, which covers one missed day', () => {
  const week = days(['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07']);
  assert.equal(week.freezes, 1);
  assert.equal(streakNow(week, '2027-01-09'), 7);            // one day missed: still alive
  assert.equal(streakNow(week, '2027-01-10'), 0);            // two days missed: gone
  const back = addXp(week, 10, '2027-01-09', s);
  assert.equal(back.streak, 8);
  assert.equal(back.freezes, 0);
});
test('freezes never go above the limit', () => {
  const r = days(Array.from({ length: 28 }, (_, i) => `2027-03-${String(i + 1).padStart(2, '0')}`));
  assert.equal(r.freezes, 2);
});
test('streaks cross month and year ends', () => assert.equal(days(['2026-12-31', '2027-01-01']).streak, 2));
test('a clock that goes backwards does not break the streak', () => assert.equal(days(['2027-01-02', '2027-01-01']).streak, 1));
test('streakNow is 0 for someone who has never played', () => assert.equal(streakNow(newRewards(), '2027-01-01'), 0));
test('dayKey uses the local calendar day', () => assert.equal(dayKey(new Date(2027, 0, 5, 23, 59).getTime()), '2027-01-05'));

test('a backup can be read back', () => {
  const st = newState(); st.profile.name = 'Sam'; st.rewards = { ...st.rewards, xp: 40 };
  const out = readBackup(JSON.stringify(makeBackup({ 'p-1': st }, 0)));
  assert.equal(out.profiles['p-1'].profile.name, 'Sam');
  assert.equal(out.profiles['p-1'].rewards.xp, 40);
});
test('an old backup gains the newer fields', () => assert.equal(readBackup('{"app":"rihla","v":1,"profiles":{"p-1":{"learner":900}}}').profiles['p-1'].rewards.xp, 0));
test('files that are not backups are refused in plain English', () => {
  for (const bad of ['not json', '{}', '[]', '{"app":"other","profiles":{}}', '{"app":"rihla","profiles":[]}']) assert.throws(() => readBackup(bad), /not a Rihla backup/);
  assert.throws(() => readBackup('{"app":"rihla","v":1,"profiles":{}}'), /no people/);
  assert.throws(() => readBackup('{"app":"rihla","v":2,"profiles":{"a":{}}}'), /newer version/);
});
test('a backup cannot overwrite the device settings record', () => assert.deepEqual(Object.keys(readBackup('{"app":"rihla","v":1,"profiles":{"_app":{"pinHash":"x"},"p-1":{}}}').profiles), ['p-1']));

test('badges list only what has been earned', async () => {
  const { badges } = await import('../engine/rewards.js');
  assert.deepEqual(badges({ lessons: 0, books: 0, sections: [] }), []);
  assert.deepEqual(badges({ lessons: 12, books: 1, sections: ['Letters and short vowels'] }), ['First lesson', '10 lessons', 'First book read', 'Finished: Letters and short vowels']);
});

test('the family week starts on Monday and counts everyone together', async () => {
  const { weekStart, familyWeek } = await import('../engine/rewards.js');
  const wed = new Date(2026, 11, 23, 15, 30).getTime(), mon = new Date(2026, 11, 21).getTime();
  assert.equal(weekStart(wed), mon);
  assert.equal(weekStart(mon), mon, 'Monday midnight is its own week start');
  assert.equal(weekStart(new Date(2026, 11, 27, 23, 59).getTime()), mon, 'Sunday still belongs to the week before');
  assert.equal(familyWeek([[{ at: mon - 1 }, { at: mon + 5 }], [{ at: wed - 10 }], []], wed), 2);
});
