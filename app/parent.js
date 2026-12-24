// The grown-ups' area, behind a PIN. The PIN keeps children out; it is not strong security.
import { h, ar, show, D, S, glyph, saveCfg, applyTheme } from './core.js';
import { readings } from './store.js';
import * as store from './store.js';
import settings from '../engine/settings.js';
import { newState, migrate } from '../engine/session.js';
import { recallChance } from '../engine/memory.js';
import { topConfusions } from '../engine/confusion.js';
import { dayKey, streakNow, xpToday } from '../engine/rewards.js';
import { makeBackup, readBackup } from '../engine/backup.js';

const hash = async (pin, salt) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + pin)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const pinBox = (label) => h('label', { className: 'field' }, label, h('input', { type: 'password', inputMode: 'numeric', pattern: '[0-9]*', maxLength: 8, autocomplete: 'off' }));
const mins = (ms) => `${Math.round(ms / 60000)} min`;

export function parentGate(leave) {
  const first = !S.cfg.pinHash;
  const a = pinBox(first ? 'Choose a PIN (4 to 8 digits)' : 'PIN'), b = first && pinBox('Type it again');
  const msg = h('p', { className: 'bad', role: 'alert' });
  const go = async () => {
    const pin = a.lastChild.value;
    if (first) {
      if (!/^\d{4,8}$/.test(pin)) return (msg.textContent = 'Use 4 to 8 digits.');
      if (pin !== b.lastChild.value) return (msg.textContent = 'The two PINs do not match.');
      S.cfg.pinSalt = crypto.randomUUID();
      S.cfg.pinHash = await hash(pin, S.cfg.pinSalt);
      await saveCfg();
    } else if (await hash(pin, S.cfg.pinSalt) !== S.cfg.pinHash) { a.lastChild.value = ''; return (msg.textContent = 'That PIN is not right.'); }
    parentArea(leave);
  };
  const form = h('form', { className: 'stack', onsubmit: (e) => { e.preventDefault(); go(); } }, a, b, msg, h('button', { className: 'btn main', textContent: first ? 'Save PIN' : 'Open' }), h('button', { className: 'btn', type: 'button', textContent: 'Back', onclick: leave }),
    !first && h('button', { className: 'btn', type: 'button', textContent: 'Forgot the PIN?', onclick: () => forgotPin(leave) }));
  show(h('h1', { textContent: 'Grown-ups' }), first && h('p', { className: 'muted', textContent: 'The PIN keeps children out of this area. If you forget it, you can reset it from this screen. Nobody\u2019s progress is lost, and the grown-ups\u2019 area shows when a reset happened.' }), form);
  a.lastChild.focus();
}

/** Resets a forgotten PIN. The PIN only keeps small children out, so the check is a typed word, not a secret:
 *  what stops quiet misuse is that the date of the reset stays on show in the grown-ups' area. */
function forgotPin(leave) {
  const box = h('input', { ariaLabel: 'Type RESET', autocomplete: 'off', autocapitalize: 'characters' }), msg = h('p', { className: 'bad', role: 'alert' });
  show(h('h1', { textContent: 'Reset the PIN' }),
    h('p', { textContent: 'This removes the PIN so you can choose a new one. Everyone\u2019s progress, recordings and settings stay exactly as they are. The date of the reset is shown in the grown-ups\u2019 area from then on.' }),
    h('form', { className: 'stack', onsubmit: async (e) => {
      e.preventDefault();
      if (box.value.trim().toUpperCase() !== 'RESET') return (msg.textContent = 'Type the word RESET to go ahead.');
      Object.assign(S.cfg, { pinSalt: null, pinHash: null, pinResetAt: Date.now() });
      await saveCfg();
      parentGate(leave);
    } }, h('label', { className: 'field' }, 'To go ahead, type the word RESET', box), msg,
      h('button', { className: 'btn main', textContent: 'Reset the PIN' }), h('button', { className: 'btn', type: 'button', textContent: 'Back', onclick: () => parentGate(leave) })));
}

async function parentArea(leave) {
  const ids = (await store.list()).filter((k) => k !== '_app');
  const people = await Promise.all(ids.map(async (id) => ({ id, st: migrate(await store.load(id)) })));
  const again = () => parentArea(leave);

  const name = h('input', { ariaLabel: 'Name', placeholder: 'Name', maxLength: 20 });
  const mode = h('select', { ariaLabel: 'Mode' }, h('option', { value: 'little', textContent: 'Little (3 to 5)' }), h('option', { value: 'kid', textContent: 'Kid (6 to 10)' }), h('option', { value: 'adult', textContent: 'Adult' }));
  const add = h('form', { className: 'row', onsubmit: async (e) => {
    e.preventDefault();
    if (!name.value.trim()) return name.focus();
    const st = newState();
    st.profile = { ...st.profile, name: name.value.trim(), mode: mode.value };
    await store.save(`p-${Date.now().toString(36)}`, st);
    again();
  } }, name, mode, h('button', { className: 'btn main', textContent: 'Add' }));

  show(
    h('div', { className: 'row' }, h('h1', { textContent: 'Grown-ups' }), h('button', { className: 'btn', textContent: 'Close', onclick: leave })),
    h('h2', { textContent: 'People' }),
    people.length ? people.map((p) => report(p, again)) : h('p', { className: 'notice', textContent: 'Nobody yet. Add each person below.' }),
    h('h2', { textContent: 'Add a person' }), add,
    h('h2', { textContent: 'Settings' }),
    S.cfg.pinResetAt && h('p', { className: 'notice', textContent: `The PIN was last reset on ${new Date(S.cfg.pinResetAt).toLocaleDateString('en-AU')}. If that was not a grown-up, choose a PIN the children do not know.` }),
    h('label', { className: 'switch' }, h('input', { type: 'checkbox', checked: S.cfg.showUnreviewed, onchange: (e) => { S.cfg.showUnreviewed = e.target.checked; saveCfg(); } }), 'Show lessons that have not been reviewed yet (for testing)'),
    h('label', { className: 'field' }, 'Colours', h('select', { onchange: (e) => { S.cfg.theme = e.target.value; saveCfg(); applyTheme(); } },
      ...[['auto', 'Follow this device'], ['dark', 'Dark'], ['light', 'Light']].map(([v, t]) => h('option', { value: v, textContent: t, selected: (S.cfg.theme ?? 'auto') === v })))),
    h('label', { className: 'field' }, 'Family goal', h('select', { onchange: (e) => { S.cfg.familyGoal = Number(e.target.value); saveCfg(); } },
      ...settings.family.goalChoices.map((g) => h('option', { value: g, textContent: g ? `${g} lessons a week, all together` : 'No family goal', selected: (S.cfg.familyGoal ?? 0) === g })))),
    h('p', { className: 'muted', textContent: 'The family goal counts everyone\u2019s lessons and practice together, from Monday. It shows on the \u201cWho is reading?\u201d screen as one shared total, never person by person, and nothing happens if a week falls short.' }),
    h('h2', { textContent: 'Backup' }),
    h('p', { className: 'muted', textContent: `Progress lives only on this device. A backup file holds everyone's progress (not the PIN). Keep it somewhere safe, such as your email or cloud drive. Last backup: ${S.cfg.lastBackup ? new Date(S.cfg.lastBackup).toLocaleDateString('en-AU') : 'never'}.` }),
    h('button', { className: 'btn main', textContent: 'Save a backup file', disabled: !people.length, onclick: async () => {
      const now = Date.now(), blob = new Blob([JSON.stringify(makeBackup(Object.fromEntries(people.map((p) => [p.id, p.st])), now))], { type: 'application/json' });
      h('a', { href: URL.createObjectURL(blob), download: `rihla-backup-${dayKey(now)}.json` }).click();
      S.cfg.lastBackup = now; await saveCfg(); again();
    } }),
    h('label', { className: 'field' }, 'Restore from a backup file', h('input', { type: 'file', accept: '.json,application/json', onchange: async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const { made, profiles } = readBackup(await file.text()), names = Object.values(profiles).map((p) => p.profile.name || 'Learner').join(', ');
        if (confirm(`Restore ${names} from the backup made on ${made ? new Date(made).toLocaleDateString('en-AU') : 'an unknown date'}? Their progress on this device will be replaced by the backup. Other people are not changed.`)) {
          for (const [id, st] of Object.entries(profiles)) await store.save(id, st);
          again();
        }
      } catch (err) { alert(err.message); }
      e.target.value = '';
    } })),
    h('h2', { textContent: 'Offline and installing' }),
    h('p', { className: 'muted', textContent: 'After the app has been opened once with an internet connection, lessons work offline on this device. To install it like an app: on iPhone or iPad use Share, then "Add to Home Screen"; on Android or a computer use the browser menu, then "Install" or "Add to Home screen".' }),
    h('h2', { textContent: 'For the fluent reader' }),
    h('p', {}, h('a', { href: 'review.html', textContent: 'Open the review page' }), ' to check and approve the Arabic.'),
    h('p', {}, h('a', { href: 'record.html', textContent: 'Open the recording page' }), ' to record letter sounds.'),
  );
}

function report({ id, st }, again) {
  const now = Date.now(), week = now - 7 * 86_400_000;
  const time = (from) => st.history.filter((r) => r.at >= from).reduce((a, r) => a + (r.ms ?? 0), 0);
  const lessons = new Set(st.history.map((r) => r.lesson).filter((l) => l && l !== 'little')).size;
  const mem = Object.entries(st.memory);
  const strong = mem.filter(([, r]) => recallChance(r, now) >= settings.memory.dueBelow).length;
  const weak = mem.filter(([, r]) => r.wrong > 0).sort((a, b) => b[1].wrong / (b[1].wrong + b[1].right) - a[1].wrong / (a[1].wrong + a[1].right)).slice(0, 8);
  const mixups = topConfusions(st.confusions, 1).slice(0, 5);
  const item = (key) => { const [itemId, skill] = key.split(':'); return h('li', {}, ar(glyph(itemId)), ` ${skill}`); };
  const today = dayKey(now), streak = streakNow(st.rewards, today);
  const goalSel = h('select', { ariaLabel: `Daily goal for ${st.profile.name}`, onchange: async (e) => { st.profile.dailyGoal = Number(e.target.value); await store.save(id, st); } },
    ...settings.rewards.goalChoices.map((g) => h('option', { value: g, textContent: `${g} XP a day`, selected: st.profile.dailyGoal === g })));
  const modeSel = h('select', { ariaLabel: `Mode for ${st.profile.name}`, onchange: async (e) => { st.profile.mode = e.target.value; await store.save(id, st); } },
    ...[['little', 'Little'], ['kid', 'Kid'], ['adult', 'Adult']].map(([v, t]) => h('option', { value: v, textContent: t, selected: st.profile.mode === v })));
  const speeds = st.speeds ?? [], day = (at) => new Date(at).toLocaleDateString('en-AU');
  // Recordings waiting to be listened to. A person marks them; the app never does.
  const heard = h('dd', { textContent: 'Checking for recordings…' });
  const listen = async () => {
    const keys = (await readings.list()).filter((k) => String(k).startsWith(`${id}|`));
    const marked = st.readAloud ?? [], well = marked.filter((m) => m.mark === 'well').length;
    const recs = await Promise.all(keys.map(async (key) => ({ key, ...(await readings.load(key)) })));
    const mark = (r, value) => async () => { if (value) { st.readAloud = [...marked, { ex: r.ex, at: r.at, mark: value }]; await store.save(id, st); } await readings.remove(r.key); listen(); };
    heard.replaceChildren(
      h('p', { textContent: `${marked.length} marked so far${marked.length ? `: ${well} read well, ${marked.length - well} to practise again` : ''}. ${recs.length ? 'Listen, then say how it went:' : 'No recordings are waiting.'}` }),
      ...recs.map((r) => h('div', { className: 'card' },
        h('p', { className: 'muted', textContent: day(r.at) }),
        h('div', { className: 'passage ar', lang: 'ar', dir: 'rtl' }, r.passage.map((sid) => h('p', { textContent: D.sentences.get(sid)?.ar ?? '' }))),
        h('audio', { controls: true, src: URL.createObjectURL(r.blob) }),
        h('div', { className: 'opts' }, h('button', { className: 'btn main', textContent: 'Read well', onclick: mark(r, 'well') }), h('button', { className: 'btn', textContent: 'Needs more practice', onclick: mark(r, 'again') }), h('button', { className: 'btn', textContent: 'Delete without marking', onclick: mark(r, null) })))));
  };
  listen().catch(() => { heard.textContent = 'Recordings could not be read on this device.'; });
  return h('section', { className: 'card' },
    h('div', { className: 'row' }, h('h3', { textContent: st.profile.name || 'Learner' }), modeSel),
    h('dl', {},
      h('dt', { textContent: 'Time' }), h('dd', { textContent: `${mins(time(week))} in the last 7 days, ${mins(time(0))} in total` }),
      h('dt', { textContent: 'Daily goal' }), h('dd', {}, goalSel, ` ${xpToday(st.rewards, today)} XP today, ${st.rewards.xp} XP in total. ${streak} day${streak === 1 ? '' : 's'} in a row (best ${st.rewards.best}).`),
      h('dt', { textContent: 'Progress' }), h('dd', { textContent: `${lessons} lesson${lessons === 1 ? '' : 's'} finished. ${strong} of ${mem.length} practised items are well remembered right now.` }),
      h('dt', { textContent: 'Reading speed' }), h('dd', { textContent: speeds.length ? `Latest: ${Math.max(...speeds.at(-1).wpm)} words a minute on ${day(speeds.at(-1).at)}. Best: ${Math.max(...speeds.flatMap((r) => r.wpm))}. ${speeds.length} timed reading${speeds.length === 1 ? '' : 's'}. The learner times these themselves, so treat the numbers as a rough guide.` : 'No timed readings yet. They start in Unit 45.' }),
      h('dt', { textContent: 'Reading aloud' }), heard,
      h('dt', { textContent: 'Needs work' }), h('dd', {}, weak.length ? h('ul', { className: 'chips' }, weak.map(([k]) => item(k))) : 'Nothing yet.'),
      h('dt', { textContent: 'Mixes up' }), h('dd', {}, mixups.length ? h('ul', { className: 'chips' }, mixups.map(([a, b, n]) => h('li', {}, ar(glyph(a)), ' and ', ar(glyph(b)), ` (${n})`))) : 'Nothing yet.')),
    h('button', { className: 'btn', textContent: `Delete ${st.profile.name || 'this person'}`, onclick: async () => { if (confirm(`Delete ${st.profile.name || 'this person'} and all of their progress? This cannot be undone.`)) { await store.remove(id); for (const k of await readings.list()) if (String(k).startsWith(`${id}|`)) await readings.remove(k); again(); } } }));
}
