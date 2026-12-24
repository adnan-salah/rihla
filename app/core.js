// Shared by every screen: small page-building helpers, the loaded course content, and who is using the app.
import * as store from './store.js';
import { makeMatcher } from '../engine/words.js';
import { approvedByParts } from '../engine/review.js';

export const app = document.getElementById('app');
export const h = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.flat(Infinity).filter((k) => k != null && k !== false)); return e; };
// Drawn icons, so nothing depends on the device's emoji. Decorative: the button or sentence beside one carries the meaning.
const ICONS = {
  sound: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path fill="none" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>',
  play: '<path d="M8 5.5v13l11-6.5z"/>', next: '<path fill="none" d="M5 12h13M13 6l6 6-6 6"/>',
  check: '<path fill="none" d="M5 12.5l4.5 4.5L19 7.5"/>', close: '<path fill="none" d="M6 6l12 12M18 6L6 18"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z"/>',
  flame: '<path d="M12 3c.5 3-1.5 4.5-3 6.5C7.5 11.5 7 13 7 14.5a5 5 0 0 0 10 0c0-2-1-3.5-2-4.5-.3 1.2-1 2-2 2.3.5-3-.2-6.3-1-9.3z"/>',
  medal: '<circle cx="12" cy="14" r="5.5"/><path fill="none" d="M8.5 3l3.5 5.5L15.5 3"/>',
};
export const icon = (name) => { const s = h('span', { className: 'icon', ariaHidden: 'true' }); s.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[name]}</svg>`; return s; };
export const ar = (text, cls = '') => h('span', { className: `ar ${cls}`, lang: 'ar', dir: 'rtl', textContent: text });
export const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const show = (...nodes) => { app.replaceChildren(...nodes.flat(Infinity).filter(Boolean)); window.scrollTo(0, 0); };
const json = async (path) => { const r = await fetch(path); if (!r.ok) throw new Error(`Could not load ${path}`); return r.json(); };

/** The course content. */
export const D = { course: null, letters: [], marks: [], signs: [], words: [], units: new Map(), audio: new Map(), sentences: new Map(), unitOf: new Map(), stories: [], match: () => null };
/** Who is using the app. cfg = settings for the whole device (PIN, testing switch); id and state = the current learner. */
export const S = { cfg: { pinSalt: null, pinHash: null, showUnreviewed: false, lastBackup: null, theme: 'auto', familyGoal: 0, pinResetAt: null }, id: null, state: null };

/** Every reviewed item an exercise can be built from, by ID. */
const items = new Map();

export async function loadContent() {
  const [course, lm, w] = await Promise.all([json('content/course.json'), json('content/letters.json'), json('content/words.json')]);
  Object.assign(D, { course, letters: lm.letters, marks: lm.marks, signs: lm.signs ?? [], words: w.words, match: makeMatcher(w.words) });
  D.stories = (await json('content/stories.json')).stories;
  for (const x of [...D.letters, ...D.words]) D.audio.set(x.id, x.audio);
  for (const x of [...D.letters, ...D.marks, ...D.signs, ...D.words]) items.set(x.id, x);
}

/** The section a unit belongs to. */
export const sectionOf = (unitId) => D.course.sections.find((s) => s.units.includes(unitId))?.id ?? 1;
/** Sections with lessons written that are not loaded yet. */
export const sectionsToOpen = () => D.course.sections.filter((s) => s.units.length && !D.units.has(s.units[0]));

/** Loads the unit files of every section up to and including `upTo`. Lessons are fetched a section at a time,
 *  so a beginner's device only downloads Section 1. Sections load in order, which keeps the road in order.
 *  shortcut: practice needs every exercise of the sections a learner has reached, so a learner in Section 6
 *  still loads the whole course. Split exercises from unit summaries if that becomes slow. */
export async function loadSections(upTo) {
  for (const sec of sectionsToOpen().filter((s) => s.id <= upTo)) {
    const units = await Promise.all(sec.units.map((id) => json(`content/units/${id}.json`)));
    for (const u of units) {
      D.units.set(u.id, u);
      for (const s of u.sentences ?? []) { D.sentences.set(s.id, s); D.unitOf.set(s.id, u.id); items.set(s.id, s); }
      for (const x of u.syllables) { D.audio.set(x.id, x.audio); items.set(x.id, x); }
    }
  }
}

/** May a learner see this? Approved by a fluent reader, or an exercise built only from approved items. */
export const visible = (x) => x.review.status === 'approved' || S.cfg.showUnreviewed || (x.id.startsWith('x-') && approvedByParts(x, (id) => items.get(id)?.review.status));
/** Where an item's clip lives, or null when it has not been recorded. */
export const audioUrl = (id, speed = 'normal') => { const ext = D.audio.get(id)?.[speed]; return ext ? `audio/${speed}/${id}.${ext}` : null; };
/** What to show a person for an item ID. */
export const glyph = (id) => D.letters.find((l) => l.id === id)?.char ?? D.words.find((w) => w.id === id)?.pausal ?? D.marks.find((m) => m.id === id)?.name ?? id;

export const persist = () => store.save(S.id, S.state).catch((e) => console.error('Could not save progress', e));
export const saveCfg = () => store.save('_app', S.cfg);
/** Colours: 'light' or 'dark' as chosen in the grown-ups area; anything else follows the device. */
export const applyTheme = () => { if (['light', 'dark'].includes(S.cfg.theme)) document.documentElement.dataset.theme = S.cfg.theme; else delete document.documentElement.dataset.theme; };

/** Spoken English instructions, using the device's own voice. Never used for Arabic sounds. */
export function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-AU'; u.rate = 0.9;
  speechSynthesis.speak(u);
}
