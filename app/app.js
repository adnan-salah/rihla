import { migrate, buildSession, requeue, applyAnswer } from '../engine/session.js';
import settings from '../engine/settings.js';
import { addXp, lessonXp, streakNow, xpToday, dayKey, badges, familyWeek } from '../engine/rewards.js';
import { h, ar, icon, show, D, S, loadContent, loadSections, sectionOf, sectionsToOpen, visible, audioUrl, persist, applyTheme } from './core.js';
import * as store from './store.js';
import { RENDER, UNGRADED } from './exercises.js';
import { library } from './library.js';
import { littleHome } from './little.js';
import { parentGate } from './parent.js';
import { burst, countUp } from './fx.js';

const hasAudio = (ex) => audioUrl(ex.data.audio) !== null;
const lessonDone = (id) => S.state.history.some((r) => r.lesson === id);

async function start() {
  // Keeps a copy of the app and lessons on the device so it works offline (see sw.js).
  navigator.serviceWorker?.register('sw.js').catch((e) => console.error('Offline mode could not be set up', e));
  await loadContent();
  Object.assign(S.cfg, await store.load('_app'));
  applyTheme();
  navigator.storage?.persist?.(); // ask the browser not to clear saved progress
  who();
}

// ---------- who is reading? ----------
async function who() {
  delete document.body.dataset.mode;
  S.id = S.state = null;
  const ids = (await store.list()).filter((k) => k !== '_app');
  const people = await Promise.all(ids.map(async (id) => ({ id, st: migrate(await store.load(id)) })));
  const days = S.cfg.lastBackup ? Math.floor((Date.now() - S.cfg.lastBackup) / 86_400_000) : null;
  // A shared goal the family reaches together. No one's own share is shown, so nobody is the one who 'let the family down'.
  const goal = S.cfg.familyGoal ?? 0, together = familyWeek(people.map((p) => p.st.history), Date.now());
  const remind = people.some((p) => p.st.history.length) && (days === null || days >= settings.backup.remindAfterDays);
  show(
    h('h1', { textContent: 'Who is reading?' }),
    people.length ? h('div', { className: 'people' }, people.map(({ id, st }, i) => h('button', { className: 'btn person', onclick: () => enter(id, st) }, h('span', { className: `lamp lit s${i % 7 + 1}` }, (st.profile.name || 'L')[0].toUpperCase()), h('span', { textContent: st.profile.name || 'Learner' }))))
      : h('p', { className: 'notice', textContent: 'Nobody has been added yet. Ask a grown-up to set up Rihla.' }),
    goal > 0 && people.length > 0 && h('div', { className: 'today' },
      h('p', { textContent: together >= goal ? `Family goal reached: ${together} lessons together this week.` : `Family goal: ${together} of ${goal} lessons together this week.` }),
      h('div', { className: 'bar', role: 'progressbar', ariaLabel: 'Family goal', ariaValueNow: String(Math.min(100, Math.round(100 * together / goal))) }, h('i', { style: `width:${Math.min(100, 100 * together / goal)}%` }))),
    h('div', { className: 'spacer' }),
    remind && h('p', { className: 'notice', textContent: `For grown-ups: ${days === null ? 'progress has never been backed up' : `the last backup was ${days} days ago`}. You can save a backup file in the grown-ups' area.` }),
    // The grown-ups' area shows passages from any lesson, so it loads them all; it still opens if they cannot be fetched.
    h('button', { className: 'btn', textContent: 'Grown-ups', onclick: () => loadSections(Infinity).catch(() => {}).then(() => parentGate(who)) }));
}

/** Loads lessons up to a section, then carries on. Says so plainly if they cannot be fetched. */
const open = (section, then) => loadSections(section).then(then, () => show(h('h1', { textContent: 'These lessons are not on this device yet' }),
  h('p', { className: 'notice', textContent: 'Connect to the internet once and open this section again. After that it works offline.' }), h('button', { className: 'btn main', textContent: 'Back', onclick: who })));

function enter(id, st) {
  S.id = id; S.state = st;
  document.body.dataset.mode = st.profile.mode;
  // Load as far as this person has got. Lesson IDs start with their unit: "u021.3".
  const reached = Math.max(1, ...st.history.map((r) => sectionOf(r.lesson.split('.')[0])));
  open(reached, () => (st.profile.mode === 'little' ? littleHome(who) : home()));
}

// ---------- home ----------
function home() {
  const list = [...D.units.values()].filter(visible);
  const r = S.state.rewards, today = dayKey(Date.now()), goal = S.state.profile.dailyGoal, got = xpToday(r, today), streak = streakNow(r, today);
  const current = list.find((u) => lessonsOf(u).some((l) => !lessonDone(l.id)));
  const books = D.stories.filter(visible);
  const earned = badges({ lessons: new Set(S.state.history.map((r) => r.lesson).filter((l) => /^u\d/.test(l))).size, books: Object.keys(S.state.books).length, sections: D.course.sections.filter(sectionDone).map((s) => s.title) });
  show(
    h('header', { className: 'row' }, h('div', {}, h('h1', { textContent: S.state.profile.name || 'Rihla' }), h('p', { className: 'muted', textContent: D.course.sections.find((s) => s.units.includes(current?.id))?.title ?? '' })), h('button', { className: 'btn small', textContent: 'Switch person', onclick: who })),
    h('div', { className: 'today card' },
      h('div', { className: `ring ${got >= goal ? 'full' : ''}`, style: `--p:${Math.min(100, 100 * got / goal)}`, role: 'progressbar', ariaLabel: 'Daily goal', ariaValueNow: String(Math.min(100, Math.round(100 * got / goal))) }, got >= goal ? icon('check') : h('span', { textContent: String(got) })),
      h('div', {}, streak > 0 && h('p', { className: 'streak' }, icon('flame'), `${streak} day${streak === 1 ? '' : 's'} in a row`), h('p', { textContent: got >= goal ? `Daily goal reached: ${got} XP today.` : `${got} of ${goal} XP today.` }))),
    earned.length > 0 && h('details', { className: 'medals' }, h('summary', {}, icon('medal'), `Badges: ${earned.length}`), h('ul', { className: 'chips' }, earned.map((b) => h('li', { textContent: b })))),
    courseDone() && h('p', { className: 'notice', textContent: 'You have finished every unit of the course. Practice and the story library are still here to keep your reading strong.' }),
    S.cfg.showUnreviewed && h('p', { className: 'notice', textContent: 'Testing view. The Arabic in these lessons has not been checked by a fluent reader yet.' }),
    list.length ? list.map((u) => unitCard(u, u === current)) : h('p', { className: 'notice', textContent: 'No lessons are ready yet. Every lesson waits here until a fluent Arabic reader has approved it.' }),
    sectionsToOpen().map((s) => h('button', { className: 'btn', textContent: `Open Section ${s.id}: ${s.title}`, onclick: () => open(s.id, home) })),
    list.length > 0 && h('button', { className: 'btn', textContent: 'Practise what needs it', onclick: practise }),
    books.length > 0 && h('button', { className: 'btn', textContent: `Story library: ${books.filter((t) => S.state.books[t.id]).length} of ${books.length} books read`, onclick: () => library(home, unitDone, open) }));
  if (current !== list[0]) document.querySelector('.unit.current')?.scrollIntoView({ block: 'start' }); // keep the top of the page in view for a beginner
}

const unitDone = (id) => { const u = D.units.get(id); return !!u && lessonsOf(u).every((l) => lessonDone(l.id)); };
const sectionDone = (sec) => sec.units.length > 0 && sec.units.every((id) => D.units.has(id) && visible(D.units.get(id)) && lessonsOf(D.units.get(id)).length > 0 && unitDone(id));
/** Every unit of every section is loaded, on show and finished. */
const courseDone = () => sectionsToOpen().length === 0 && D.course.sections.every((s) => !s.units.length || sectionDone(s));
const lessonsOf = (unit) => unit.lessons.filter((l) => l.exercises.some((id) => visible(unit.exercises.find((x) => x.id === id))));

function unitCard(unit, isCurrent) {
  const chars = [...unit.teaches.letters.map((id) => D.letters.find((l) => l.id === id).char), ...unit.teaches.marks.map((id) => 'ـ' + D.marks.find((m) => m.id === id).char)];
  const lessons = lessonsOf(unit), done = lessons.filter((l) => lessonDone(l.id)).length;
  const next = lessons.find((l) => !lessonDone(l.id));
  return h('section', { className: `unit s${sectionOf(unit.id)} ${isCurrent ? 'current' : ''}` },
    h('div', { className: `lamp ${next ? '' : 'lit'}` }, unit.lamp ? ar(unit.lamp) : chars.length ? ar(chars.slice(0, 2).join(' ')) : icon('star')),
    h('div', { className: 'body' },
      h('div', {}, h('h2', { textContent: `Unit ${Number(unit.id.slice(1))}: ${unit.title}` }), h('p', { className: 'muted', textContent: unit.goal })),
      // Only the unit being worked on is open, so the road stays short. Any unit can be opened: nothing is locked.
      h('details', { open: isCurrent }, h('summary', { textContent: `${done} of ${lessons.length} lessons done` }),
        h('details', {}, h('summary', { textContent: 'Read the guide' }), unit.guide.split('\n\n').map((p) => h('p', { textContent: p }))),
        h('ol', { className: 'lessons' }, lessons.map((l, i) => h('li', {}, h('button', { className: `btn ${l === next ? 'main' : ''}`, onclick: () => startLesson(unit, l) },
          h('span', { textContent: `${i + 1}. ${l.title}` }), lessonDone(l.id) && h('span', { className: 'done' }, icon('check'), 'Done')))))),
    ));
}

// ---------- choosing what goes in a lesson ----------
const allExercises = () => [...D.units.values()].filter(visible).flatMap((u) => u.exercises.filter((x) => visible(x) && !UNGRADED.includes(x.type)));

function startLesson(unit, lesson) {
  const now = Date.now(), state = S.state;
  const core = lesson.exercises.map((id) => unit.exercises.find((x) => x.id === id)).filter(visible);
  // Add a few earlier exercises whose items are weak or due, so old material keeps coming back.
  const earlier = allExercises().filter((x) => !core.includes(x));
  const extra = buildSession({ pool: earlier, state, now, hasAudio, practice: true }).queue.slice(0, 4);
  const { queue, skipped } = buildSession({ pool: [...core, ...extra], state, now, hasAudio });
  run({ title: lesson.title, queue, skipped, lessonId: lesson.id, checkpoint: lesson.kind === 'checkpoint', faces: unit.faces });
}

function practise() {
  const { queue } = buildSession({ pool: allExercises(), state: S.state, now: Date.now(), hasAudio, practice: true });
  if (!queue.length) return show(h('h1', { textContent: 'Nothing needs practice right now' }), h('p', { className: 'muted', textContent: 'Practice fills up as you do lessons and as time passes.' }), h('button', { className: 'btn main', textContent: 'Back', onclick: home }));
  run({ title: 'Practice', queue, skipped: 0, lessonId: 'practice' });
}

// ---------- running a lesson ----------
const FACES = { print2: 'a second print style', hand: 'a handwriting style' };
function run({ title, queue, skipped, lessonId, checkpoint = false, faces }) {
  const skippedNote = skipped > 0 && `${skipped} listening exercise${skipped === 1 ? ' was' : 's were'} left out because the audio has not been recorded yet.`;
  if (!queue.length) return show(h('h1', { textContent: title }), h('p', { className: 'notice', textContent: skippedNote || 'This lesson has no exercises yet.' }), h('button', { className: 'btn main', textContent: 'Back', onclick: home }));
  let done = 0, firstTry = 0, shown = 0;
  const total = queue.length, missed = new Set(), t0 = Date.now();
  const leave = () => { speechSynthesis?.cancel(); home(); };
  // The top bar stays on the page for the whole lesson, so the progress bar can grow instead of jumping.
  const fill = h('i', { style: 'width:0' }), bar = h('div', { className: 'bar', role: 'progressbar', ariaLabel: 'Lesson progress' }, fill), stage = h('div', { className: 'stage' });
  show(h('div', { className: 'lesson-top' }, h('button', { className: 'btn small', textContent: 'Leave', onclick: leave }), bar), stage);

  const next = () => {
    if (!queue.length) return finish();
    const ex = queue.shift();
    const body = h('div', { className: 'ex' });
    const answered = (correct, { chosenItem = null, right, ungraded = false, note = '' }) => {
      if (!ungraded) applyAnswer(S.state, ex, { correct, chosenItem }, Date.now());   // reading aloud is never marked by the app
      persist();
      if (correct) { done++; if (!missed.has(ex.id)) firstTry++; } else { missed.add(ex.id); queue = requeue(queue, ex); }
      body.append(h('div', { className: `fb ${correct ? '' : 'no'}`, role: 'status' },
        h('p', {}, h('b', {}, correct && icon('check'), ungraded ? 'Done.' : correct ? "That's right." : 'Not quite.'), correct ? ` ${note}` : ' The answer is ', !correct && right),
        !correct && h('p', { className: 'muted', textContent: 'You will see this one again in a moment.' }),
        h('button', { className: 'btn main', textContent: 'Continue', onclick: next })));
      body.querySelector('.fb button').focus();
      if (correct && !ungraded) burst(body.querySelector('.right') ?? body.querySelector('.fb b'));
    };
    body.append(...RENDER[ex.type](ex, answered).flat(Infinity).filter(Boolean));
    // A unit with "faces" shows its Arabic in other writing styles, taking turns. The button is the way out for a stuck reader.
    if (faces) {
      const face = faces[shown++ % faces.length], note = h('p', { className: 'muted', textContent: `Shown in ${FACES[face]}. ` });
      body.dataset.face = face;
      note.append(h('button', { className: 'btn', textContent: 'Show the usual print', onclick: () => { delete body.dataset.face; note.remove(); } }));
      body.prepend(note);
    }
    const share = 100 * done / (done + queue.length + 1);
    fill.style.width = `${share}%`; bar.ariaValueNow = String(Math.round(share));
    stage.replaceChildren(...[done === 0 && missed.size === 0 && skippedNote && h('p', { className: 'notice', textContent: skippedNote }), body].filter(Boolean));
    window.scrollTo(0, 0);
  };

  const finish = () => {
    const xp = lessonXp({ firstTry, total }), wasDone = courseDone();
    S.state.rewards = addXp(S.state.rewards, xp, dayKey(Date.now()));
    S.state.history.push({ lesson: lessonId, at: Date.now(), ms: Date.now() - t0, firstTry, total });
    persist();
    const lamp = h('div', { className: 'lamp lit' }, icon('star')), xpLine = h('p', { className: 'xp' });
    setTimeout(() => burst(lamp, 24), 550); // as the lantern lights
    if (!wasDone && courseDone()) return show(h('div', { className: 'finish' }, lamp, h('h1', { textContent: 'You have finished the course' })),
      h('p', { textContent: `That was the last lesson of the last unit: ${D.units.size} units, ${new Set(S.state.history.map((r) => r.lesson).filter((l) => /^u\d/.test(l))).size} lessons and ${S.state.rewards.xp} XP.` }),
      h('p', { textContent: 'You have met every letter, every reading rule and about ' + D.words.length + ' words. That is a real achievement.' }),
      h('p', { className: 'notice', textContent: 'What the app cannot tell you is how smoothly you read aloud: only a person listening can. From here, real reading is the best practice: Arabic children\u2019s books, signs and simple news. \u201cPractise what needs it\u201d and the story library stay open to keep it fresh.' }),
      h('div', { className: 'spacer' }), h('button', { className: 'btn main', textContent: 'Back to the road', onclick: home }));
    const ready = firstTry / total >= settings.checkpointPass;
    countUp(xpLine, xp, (v) => `+${v} XP`);
    show(h('div', { className: 'finish' }, lamp, h('h1', { textContent: checkpoint ? 'Checkpoint part finished' : 'Lesson finished' }), xpLine, h('p', { textContent: `${firstTry} of ${total} right first time.` })),
      checkpoint && h('p', { className: 'notice', textContent: ready ? 'You read these well.' : 'Some of these need more practice. "Practise what needs it" on the home screen brings back exactly the ones you missed. Try this part again whenever you like. Nothing is locked: you can carry on either way.' }),
      skippedNote && h('p', { className: 'notice', textContent: skippedNote }), h('button', { className: 'btn main', textContent: 'Back to the road', onclick: home }));
  };
  next();
}

start().catch((e) => show(h('h1', { textContent: 'Rihla could not start' }), h('p', { className: 'notice', textContent: `${e.message}. If you opened the file directly, start the app with "node tools/serve.js" instead.` })));
