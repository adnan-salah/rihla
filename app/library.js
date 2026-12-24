// The story library: short books made only of words the reader has met. Tap a word to see its meaning.
import { h, ar, show, D, S, visible, persist } from './core.js';
import { tokens, bare } from '../engine/words.js';
import { stripMarks } from '../engine/arabic.js';
import { remembers } from '../engine/memory.js';
import { addXp, dayKey } from '../engine/rewards.js';
import settings from '../engine/settings.js';

const MARKS = [['full', 'Full'], ['fading', 'Fading'], ['off', 'Off']];

export function library(leave, unitDone, open) {
  const list = D.stories.filter(visible), again = () => library(leave, unitDone, open);
  show(
    h('header', { className: 'row' }, h('h1', { textContent: 'Story library' }), h('button', { className: 'btn', textContent: 'Back', onclick: leave })),
    h('p', { className: 'muted', textContent: 'Each book uses only words from the lessons before it.' }),
    h('div', { className: 'stack' }, list.map((t) => h('button', { className: 'btn book', onclick: () => open(t.level.section, () => story(t, again)) },
      h('span', {}, ar(t.title.ar), h('span', { className: 'muted', textContent: ` ${t.title.en}` })),
      S.state.books[t.id] ? h('span', { className: 'done', textContent: 'Read' }) : !unitDone(t.afterUnit) && h('span', { className: 'muted', textContent: `Best after Unit ${Number(t.afterUnit.slice(1))}` })))));
}

function story(t, back) {
  const p = S.state.profile, now = Date.now();
  const remembered = (w) => remembers(S.state.memory, w.id, now);
  const gloss = h('p', { className: 'gloss', role: 'status', textContent: 'Tap a word to see what it means.' });
  const text = h('div', { className: 'passage story ar', lang: 'ar', dir: 'rtl' });
  const draw = () => text.replaceChildren(...t.sentences.map((id) => h('p', {}, tokens(D.sentences.get(id).ar).flatMap((tok) => {
    const w = D.match(tok), plain = p.marks === 'off' || (p.marks === 'fading' && w && remembered(w));
    return [h('button', { className: `word ${t.newWords?.includes(w?.id) ? 'new' : ''}`, textContent: plain ? stripMarks(tok) : tok,
      onclick: () => gloss.replaceChildren(ar(w ? w.pausal : bare(tok)), w ? `: ${w.en.join(', ')}` : ': this word is not in the word list') }), ' '];
  }))));
  const marks = MARKS.map(([v, label]) => h('button', { className: 'btn', textContent: label, ariaPressed: String(p.marks === v), onclick: () => { p.marks = v; persist(); marks.forEach((b, i) => { b.ariaPressed = String(MARKS[i][0] === v); }); draw(); } }));
  const question = (q) => {
    const opts = q.options.map((o, i) => h('button', { className: 'btn', textContent: o, onclick: () => { opts.forEach((b) => { b.disabled = true; }); opts[i].classList.add(i === q.answer ? 'right' : 'wrong'); opts[q.answer].classList.add('right'); } }));
    return h('section', { className: 'card' }, h('p', { textContent: q.q }), h('div', { className: 'opts' }, opts));
  };
  draw();
  show(
    h('header', { className: 'row' }, h('h1', {}, ar(t.title.ar)), h('button', { className: 'btn', textContent: 'Back', onclick: back })),
    h('p', { className: 'muted', textContent: t.title.en }),
    h('div', { className: 'row marks', role: 'group', ariaLabel: 'Vowel marks' }, h('span', { textContent: 'Vowel marks' }), marks),
    p.marks === 'fading' && h('p', { className: 'muted', textContent: 'Fading: words you remember well are shown without their marks.' }),
    text, gloss,
    h('details', {}, h('summary', { textContent: 'Show the English' }), t.sentences.map((id) => h('p', { textContent: D.sentences.get(id).en[0] }))),
    (t.questions ?? []).length > 0 && h('h2', { textContent: 'Questions' }), (t.questions ?? []).map(question),
    h('button', { className: 'btn main', textContent: S.state.books[t.id] ? 'Back to the library' : 'I have read this book', onclick: () => {
      if (!S.state.books[t.id]) { S.state.books[t.id] = Date.now(); S.state.rewards = addXp(S.state.rewards, settings.rewards.xpLesson, dayKey(Date.now())); persist(); }
      back();
    } }));
}
