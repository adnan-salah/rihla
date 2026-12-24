// The review page: a fluent Arabic reader checks every item, then saves one review file to send back.
// Work in progress is kept on this device, so the page can be closed and reopened.
import { h, ar, show, D, loadContent, loadSections, audioUrl } from './core.js';
import { itemsIn } from '../engine/walk.js';

const KEY = 'rihla-review';
const saved = JSON.parse(localStorage.getItem(KEY) ?? '{"reviewer":"","items":{}}');
const keep = () => localStorage.setItem(KEY, JSON.stringify(saved));
const word = (id) => D.words.find((w) => w.id === id);
const list = (items) => items.flatMap((t, i) => [i > 0 && ' ، ', ar(t)]);
const TYPE = { 'hear-choose-letter': 'Hear and choose', blend: 'Blend', 'spot-letter': 'Find the letter', 'build-word': 'Build', 'read-choose-meaning': 'Read and choose the meaning', trace: 'Trace', 'read-sentence': 'Read a sentence and choose the meaning', order: 'Put the words in order', 'fill-gap': 'Choose the missing word', 'passage-questions': 'Read a passage and answer', 'read-aloud': 'Read aloud (recorded for a grown-up)', 'timed-reading': 'Timed reading' };
const sen = (id) => D.sentences.get(id);
const lines = (ids) => h('div', { className: 'passage ar', lang: 'ar', dir: 'rtl' }, ids.map((id) => h('p', { textContent: sen(id).ar })));

/** What the reviewer needs to see for one item. */
function describe(x) {
  const line = (label, ...rest) => h('p', {}, h('span', { className: 'muted', textContent: `${label}: ` }), ...rest);
  if (x.id.startsWith('l-')) return [h('div', { className: 'big' }, ar(x.char)), line('Letter name', x.name)];
  if (x.id.startsWith('r-')) return [h('div', { className: 'big' }, ar('ـ' + x.char)), line('Mark', x.name)];
  if (x.id.startsWith('y-')) return [h('div', { className: 'big' }, ar(x.ar)), line('Kind', 'syllable for listening')];
  if (x.id.startsWith('w-')) return [h('div', { className: 'big' }, ar(x.ar)), line('When stopping', ar(x.pausal)), line('Without marks', ar(x.plain)), line('Meaning', x.en.join(', ')), line('Gender', x.gender ?? 'not given'), line('Root', ar(x.root ?? '')), line('Plural', x.plural ? ar(x.plural) : 'not given'), x.review.note && line('Writer\u2019s doubt', x.review.note)];
  if (x.id.startsWith('g-')) return [x.char ? h('div', { className: 'big' }, ar(x.char)) : null, line('Spelling rule', x.name), line('Taught in', `Unit ${Number(x.unit.slice(1))}`)];
  if (x.id.startsWith('s-')) return [h('div', { className: 'passage ar', lang: 'ar', dir: 'rtl' }, h('p', { textContent: x.ar })), line('Meaning', x.en.join(' / ')), x.review.note && line('Writer\u2019s doubt', x.review.note)];
  if (x.id.startsWith('t-')) return [h('h3', {}, ar(x.title.ar), ` ${x.title.en}`), lines(x.sentences), ...x.questions.map((q) => line(q.q, q.options[q.answer]))];
  if (x.id.startsWith('u')) return [h('h3', { textContent: x.title }), line('Goal', x.goal), ...x.guide.split('\n\n').map((p) => h('p', { textContent: p }))];
  const d = x.data;
  const body = {
    'hear-choose-letter': () => [line('Plays the sound of', ar(d.options[d.answer])), line('Choices', list(d.options))],
    blend: () => [line('Parts', list(d.parts.map((p) => (/^[\u064B-\u0652]/.test(p) ? 'ـ' + p : p)))), line('Answer', ar(d.options[d.answer])), line('Wrong choices', list(d.options.filter((_, i) => i !== d.answer)))],
    'spot-letter': () => [line('Find', ar(d.target)), line('In', ar(d.text))],
    'build-word': () => [line('Build', ar(d.target)), d.prompt === 'meaning' && line('Shown as the meaning', word(d.word).en[0]), d.extra?.length > 0 && line('Extra tiles', list(d.extra))],
    'read-choose-meaning': () => [line('Reads', ar(word(d.word).pausal)), line('Answer', d.options[d.answer]), line('Wrong choices', d.options.filter((_, i) => i !== d.answer).join(', '))],
    trace: () => [line('Traces', ar(d.glyph))],
    'read-sentence': () => [lines([d.sentence]), line('Answer', d.options[d.answer]), line('Wrong choices', d.options.filter((_, i) => i !== d.answer).join(' / '))],
    order: () => [lines([d.sentence]), line('Shown as the meaning', sen(d.sentence).en[0])],
    'fill-gap': () => [lines([d.sentence]), line('Missing word', ar(d.options[d.answer])), line('Wrong choices', list(d.options.filter((_, i) => i !== d.answer)))],
    'passage-questions': () => [lines(d.passage), line('Question', d.question), line('Answer', d.options[d.answer]), line('Wrong choices', d.options.filter((_, i) => i !== d.answer).join(' / '))],
    'read-aloud': () => [lines(d.passage)],
    'timed-reading': () => [lines(d.passage)],
  }[x.type]();
  return [h('p', {}, h('b', { textContent: TYPE[x.type] }), d.practice && ' (practice sound, not a real word)'), ...body];
}

function card(x, refresh) {
  const mine = saved.items[x.id] ?? {};
  const set = (patch) => { saved.items[x.id] = { ...saved.items[x.id], ...patch }; keep(); refresh(); };
  const radio = (status, label) => h('label', { className: 'switch' }, h('input', { type: 'radio', name: x.id, checked: mine.status === status, onchange: () => set({ status }) }), label);
  const url = x.audio && audioUrl(x.id);
  return h('section', { className: `card rv ${mine.status ?? ''}`, id: x.id },
    h('p', { className: 'muted', textContent: x.id }),
    ...describe(x).filter(Boolean),
    x.audio && (url ? h('audio', { controls: true, src: url }) : h('p', { className: 'muted', textContent: 'No audio yet.' })),
    h('div', { className: 'row', style: 'justify-content:flex-start' }, radio('approved', 'Correct'), radio('needs-fix', 'Needs fixing')),
    h('textarea', { rows: 2, placeholder: 'Correction or comment (optional)', ariaLabel: `Comment on ${x.id}`, value: mine.note ?? '', onchange: (e) => { saved.items[x.id] = { ...saved.items[x.id], note: e.target.value }; keep(); } }));
}

const done = (items) => items.filter((x) => saved.items[x.id]?.status).length;

/** The work in short sittings: the letters, then each unit with the words, sentences and stories it brings in.
 *  `main` is what a reader must check. `extra` is the exercises built only from it: those become approved by
 *  themselves once `main` is approved (see engine/review.js), so marking them is optional. */
function sittings() {
  const list = [
    { title: "Letters, marks and spelling rules", section: 1, main: [...D.letters, ...D.marks, ...D.signs], extra: [] },
    ...[...D.units.values()].map((u) => ({
      title: `Unit ${Number(u.id.slice(1))}: ${u.title}`, section: u.section,
      main: [u, ...D.words.filter((w) => w.firstUnit === u.id), ...u.syllables, ...(u.sentences ?? []), ...D.stories.filter((t) => t.afterUnit === u.id), ...u.exercises.filter((x) => x.data.practice)],
      extra: u.exercises.filter((x) => !x.data.practice),
    })),
  ];
  const shown = new Set(list.flatMap((s) => [...s.main, ...s.extra]));
  const rest = [...D.words, ...D.stories].filter((x) => !shown.has(x));
  if (rest.length) list.push({ title: "Other words and stories", section: D.course.sections.at(-1).id, main: rest, extra: [] });
  if ([...itemsIn([...D.units.values()])].some((x) => x.review && !shown.has(x))) console.warn("Some reviewable items are not shown");
  return list;
}

/** The list of sittings, with what is left in each. */
function page() {
  const list = sittings(), all = list.flatMap((s) => s.main);
  const left = (s) => s.main.length - done(s.main);
  const next = list.find((s) => left(s) > 0);
  const name = h("input", { placeholder: "Your name", ariaLabel: "Your name", value: saved.reviewer, onchange: (e) => { saved.reviewer = e.target.value; keep(); } });
  const save = h("button", { className: "btn main", textContent: "Save review file", onclick: () => {
    const items = Object.fromEntries(Object.entries(saved.items).filter(([, r]) => r.status));
    const date = new Date().toISOString().slice(0, 10);
    const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify({ reviewer: saved.reviewer, date, items }, null, 2)], { type: "application/json" })), download: `review-${date}.json` });
    a.click();
  } });
  show(
    h("h1", { textContent: "Review the Arabic" }),
    h("p", { textContent: "Thank you for helping. The work is split into short sittings, one per unit. Do as many or as few as you like: your marks are kept on this device, so you can close the page and come back. Whenever you stop, press \u201cSave review file\u201d and send that file back. A file with only some sittings in it is still useful." }),
    h("div", { className: "row" }, name, save),
    h("p", { role: "status", textContent: `${done(all)} of ${all.length} checked. ${list.length - list.filter(left).length} of ${list.length} sittings finished.` }),
    next ? h("button", { className: "btn main", textContent: `${done(all) ? "Carry on" : "Start"}: ${next.title}`, onclick: () => sitting(next) })
      : h("p", { className: "notice", textContent: "Everything is checked. Thank you. Please save the review file and send it back." }),
    D.course.sections.map((sec) => {
      const mine = list.filter((s) => s.section === sec.id);
      return mine.length > 0 && h("details", { className: "group", open: mine.includes(next) },
        h("summary", {}, h("h2", { textContent: `Section ${sec.id}: ${sec.title} (${mine.length - mine.filter(left).length} of ${mine.length} finished)` })),
        mine.map((s) => h("button", { className: "btn", textContent: `${left(s) ? "" : "\u2713 "}${s.title} \u2013 ${left(s) ? `${left(s)} left` : "finished"}`, onclick: () => sitting(s) })));
    }));
}

/** One sitting: only its own items are on the page, so it stays quick on a phone. */
function sitting(s) {
  const items = s.main;
  const count = h("p", { role: "status" });
  const refresh = () => {
    count.textContent = `${done(items)} of ${items.length} checked in this sitting.`;
    document.querySelectorAll(".rv").forEach((c) => { c.className = `card rv ${saved.items[c.id]?.status ?? ""}`; });
  };
  const markRest = (group, label) => h("button", { className: "btn", textContent: label, onclick: () => { group.forEach((x) => { if (!saved.items[x.id]?.status) saved.items[x.id] = { ...saved.items[x.id], status: "approved" }; }); keep(); refresh(); } });
  const back = () => h("button", { className: "btn", textContent: "Back to the list", onclick: page });
  show(
    back(),
    h("h1", { textContent: s.title }),
    h("p", { textContent: "Please check each item for spelling, vowel marks, meaning and natural wording. Mark it correct or needing a fix, and add a correction if you can. Some items are practice sounds: made-up sounds for reading practice. If one happens to be a real word, or an unsuitable one, please mark it as needing a fix." }),
    count,
    s.main.map((x) => card(x, refresh)),
    markRest(s.main, "Everything above that I have not marked is correct"),
    s.extra.length > 0 && h("details", { className: "group" },
      h("summary", {}, h("h2", { textContent: `Optional: exercises made from the items above (${s.extra.length})` })),
      h("p", { className: "muted", textContent: "You do not need to mark these. They only reuse what you have checked above, and become approved by themselves once everything above is marked correct. If you have time, look through them for a wrong choice that could also be right, and mark any problem as needing a fix." }),
      s.extra.map((x) => card(x, refresh)),),
    h("button", { className: "btn main", textContent: "Finished for now \u2013 back to the list", onclick: page }));
  refresh();
}

loadContent().then(() => loadSections(Infinity)).then(page).catch((e) => show(h('p', { className: 'notice', textContent: e.message })));
