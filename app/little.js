// Little mode (ages 3-5): no reading needed, spoken instructions, short sessions, no way to fail.
import { h, ar, icon, shuffle, show, speak, D, S, visible, audioUrl, persist } from './core.js';
import { applyAnswer } from '../engine/session.js';
import { traceBox } from './trace.js';
import { burst } from './fx.js';
import settings from '../engine/settings.js';
import { addXp, dayKey } from '../engine/rewards.js';

const MAX_MS = 3 * 60_000, STEPS = 6;
const play = (id) => { const url = audioUrl(id); if (url) new Audio(url).play().catch(() => {}); };
const record = (type, letter, correct) => applyAnswer(S.state, { id: `little-${type}-${letter.id}`, type, stage: 'recognise', tests: [{ item: letter.id, skill: type === 'trace' ? 'writing' : 'reading' }] }, { correct }, Date.now());

export function littleHome(leave) {
  const letters = D.letters.filter(visible);
  const open = letters.slice(0, S.state.little.level);
  const exit = h('button', { className: 'btn corner', ariaLabel: 'Back to the list of people', onclick: () => { speechSynthesis?.cancel(); leave(); } }, icon('close'));
  if (!open.length) return show(exit, h('p', { className: 'notice', textContent: 'No letters are ready yet. They appear here once a fluent reader has approved them.' }));
  show(exit, h('div', { className: 'little' },
    h('div', { className: 'lamp lit big' }, ar(open.at(-1).char)),
    h('button', { className: 'btn main huge', ariaLabel: 'Start', onclick: () => session(open, leave) }, icon('play'))));
  speak('Press the big button to play.');
}

function session(open, leave) {
  const t0 = Date.now(), newest = open.slice(-2);
  // Newest letters get most of the turns; older ones come back now and then.
  const turns = Array.from({ length: STEPS }, (_, i) => ({ letter: i % 3 === 2 && open.length > 2 ? shuffle(open.slice(0, -2))[0] : newest[i % newest.length], kind: i % 2 ? 'match' : 'trace' }));
  let i = 0;
  const exit = () => h('button', { className: 'btn corner', ariaLabel: 'Stop', onclick: () => { speechSynthesis?.cancel(); littleHome(leave); } }, icon('close'));
  const next = () => {
    if (i >= turns.length || Date.now() - t0 > MAX_MS) return finish();
    const { letter, kind } = turns[i++];
    const forward = h('button', { className: 'btn main huge', ariaLabel: 'Next', hidden: true, onclick: next }, icon('next'));
    play(letter.id);
    if (kind === 'trace') {
      const reveal = () => { forward.hidden = false; };
      setTimeout(reveal, 25_000); // never stuck: the arrow appears anyway
      show(exit(), h('div', { className: 'little' }, traceBox({ glyph: letter.char, threshold: 0.6, onDone: () => { record('trace', letter, true); speak('Lovely tracing.'); reveal(); } }), forward));
      speak('Trace the letter with your finger.');
    } else {
      const others = shuffle(open.filter((l) => l !== letter)).slice(0, open.length > 3 ? 2 : 1);
      let firstTry = true;
      const buttons = shuffle([letter, ...others]).map((l) => h('button', { className: 'btn ar pick', lang: 'ar', textContent: l.char, onclick: (e) => {
        if (l === letter) { buttons.forEach((b) => { b.disabled = true; }); e.target.classList.add('right'); burst(e.target); record('match', letter, firstTry); speak('You found it.'); forward.hidden = false; }
        else { firstTry = false; e.target.disabled = true; speak('Try another one.'); } // no wrong-answer screen
      } }));
      show(exit(), h('div', { className: 'little' }, h('div', { className: 'lamp lit big' }, ar(letter.char)), h('div', { className: 'picks' }, buttons), forward));
      speak('Find the same letter.');
    }
  };
  const finish = () => {
    // Open the next letter once every open letter has been done right three times.
    const steady = open.every((l) => (S.state.memory[`${l.id}:reading`]?.right ?? 0) >= 3);
    if (steady && S.state.little.level < D.letters.filter(visible).length) S.state.little.level++;
    S.state.rewards = addXp(S.state.rewards, settings.rewards.xpLesson, dayKey(Date.now())); // counted for the grown-ups' area; never shown to a little one
    S.state.history.push({ lesson: 'little', at: Date.now(), ms: Date.now() - t0 });
    persist();
    show(h('div', { className: 'little' }, h('div', { className: 'lamp lit big' }, icon('star')), h('button', { className: 'btn main huge', ariaLabel: 'Finish', onclick: () => littleHome(leave) }, icon('check'))));
    burst(document.querySelector('.lamp.big'), 24);
    speak('All done. Well done.');
  };
  next();
}
