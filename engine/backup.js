// Backup files: every person's progress in one file. The PIN and device settings are not included.
import { migrate } from './session.js';

export const makeBackup = (profiles, now) => ({ app: 'rihla', v: 1, made: new Date(now).toISOString(), profiles });

/** Check a backup file's text and return { made, profiles }. Throws a plain-English error if it is not usable. */
export function readBackup(text) {
  let b;
  try { b = JSON.parse(text); } catch { throw new Error('This is not a Rihla backup file.'); }
  if (b?.app !== 'rihla' || !b.profiles || typeof b.profiles !== 'object' || Array.isArray(b.profiles)) throw new Error('This is not a Rihla backup file.');
  if (b.v > 1) throw new Error('This backup was made by a newer version of Rihla. Update the app, then try again.');
  const profiles = {};
  for (const [id, state] of Object.entries(b.profiles)) {
    if (id === '_app' || !state || typeof state !== 'object' || Array.isArray(state)) continue;
    profiles[id] = migrate(state);
  }
  if (!Object.keys(profiles).length) throw new Error('This backup file has no people in it.');
  return { made: b.made ?? null, profiles };
}
