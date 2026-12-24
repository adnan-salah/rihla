// How each exercise type is drawn. Each returns a list of page pieces and calls answered(correct, {...}) once.
import { h, ar, icon, shuffle, speak, D, S, audioUrl, persist, sectionOf } from './core.js';
import { clusters, joinable, stripMarks } from '../engine/arabic.js';
import { remembers } from '../engine/memory.js';
import { checkArabic } from '../engine/answers.js';
import { traceBox } from './trace.js';
import { tokens, bare, wordsPerMinute, keepsMarks } from '../engine/words.js';
import settings from '../engine/settings.js';
import { readings } from './store.js';

const sen = (id) => D.sentences.get(id);
/** A sentence as Section 6 shows it: marks only on the unit's new words and on names. Earlier sections: as written. */
const lean = (id) => { const unit = D.unitOf.get(id), s = sen(id).ar; return sectionOf(unit) < 6 ? s : tokens(s).map((t) => (keepsMarks(D.match(t), unit) ? t : stripMarks(t))).join(' '); };
/** A passage to read. From Section 4 on, the words first taught in the passage's own unit can be tapped to see what they mean.
 *  In Section 6 only new words and names keep their marks, whatever the setting.
 *  From Section 5 on it follows the reader's vowel-marks setting, and a unit marked "unmarked" always starts without marks.
 *  Whenever marks are left off, a button puts them back. */
function passage(ids) {
  const unit = D.unitOf.get(ids[0]), forced = D.units.get(unit)?.unmarked, mode = S.state.profile.marks, now = Date.now();
  const gloss = h('p', { className: 'gloss', role: 'status', textContent: 'Tap an underlined word to see what it means.' });
  const body = h('div', { className: 'passage story ar', lang: 'ar', dir: 'rtl' });
  let tappable = false, anyPlain = false, marked = false;
  const toggle = h('button', { className: 'btn', onclick: () => { marked = !marked; draw(); } });
  const draw = () => {
    body.replaceChildren(...ids.map((id) => h('p', {}, tokens(sen(id).ar).flatMap((tok) => {
      const w = sectionOf(unit) >= 4 && D.match(tok);
      const plain = forced || (sectionOf(unit) >= 6 && !keepsMarks(w, unit)) || (sectionOf(unit) >= 5 && (mode === 'off' || (mode === 'fading' && w && remembers(S.state.memory, w.id, now))));
      if (plain) anyPlain = true;
      const text = plain && !marked ? stripMarks(tok) : tok;
      if (!w || w.firstUnit !== unit) return [text, ' '];
      tappable = true;
      return [h('button', { className: 'word new', textContent: text, onclick: () => gloss.replaceChildren(ar(w.pausal), `: ${w.en.join(', ')}`) }), ' '];
    }))));
    toggle.textContent = marked ? 'Hide the marks' : 'Show the marks';
  };
  draw();
  return h('div', {}, body, anyPlain && h('div', { className: 'row marks' }, toggle), tappable && gloss);
}

/** Tiles to tap in order, with Undo and Check. `sep` goes between the chosen tiles. */
function tileBox(parts, sep, accept, answered, right) {
  const picked = [];
  const answer = h('div', { className: `answer ar ${sep ? 'line' : ''}`, lang: 'ar', dir: 'rtl', ariaLive: 'polite' });
  const check = h('button', { className: 'btn main', textContent: 'Check', disabled: true });
  const tiles = shuffle(parts).map((t) => h('button', { className: 'btn ar', lang: 'ar', textContent: t }));
  const redraw = () => { answer.textContent = picked.map((t) => t.textContent).join(sep); check.disabled = !picked.length; tiles.forEach((t) => { t.disabled = picked.includes(t); }); };
  tiles.forEach((t) => { t.onclick = () => { picked.push(t); redraw(); }; });
  const undo = h('button', { className: 'btn', textContent: 'Undo', onclick: () => { picked.pop(); redraw(); } });
  check.onclick = () => { [check, undo, ...tiles].forEach((b) => { b.disabled = true; }); answered(accept.includes(answer.textContent), { right: ar(right) }); };
  return [answer, h('div', { className: `tiles ${sep ? 'words' : ''}` }, tiles), h('div', { className: 'opts', style: 'grid-template-columns:1fr 2fr' }, undo, check)];
}

/** The instruction line. In Kid mode it is also read aloud, with a button to hear it again. */
function ask(parts, say) {
  const kid = S.state.profile.mode === 'kid';
  if (kid) speak(say);
  return h('p', { className: 'ask' }, parts, kid && h('button', { className: 'say', ariaLabel: 'Hear the instruction again', onclick: () => speak(say) }, icon('sound')));
}

/** A question with buttons to choose from. Options are shuffled every time. */
function choice(ex, answered, { text, say, prompt, arabicOptions }) {
  const d = ex.data, order = shuffle(d.options.map((_, i) => i));
  const buttons = order.map((i) => h('button', { className: `btn ${arabicOptions ? 'arabic ar' : ''}`, lang: arabicOptions ? 'ar' : '', textContent: d.options[i], onclick: (e) => {
    buttons.forEach((b) => { b.disabled = true; });
    const correct = i === d.answer;
    e.target.classList.add(correct ? 'right' : 'wrong');
    buttons[order.indexOf(d.answer)].classList.add('right');
    answered(correct, { chosenItem: d.optionItems?.[i], right: arabicOptions ? ar(d.options[d.answer]) : h('b', { textContent: d.options[d.answer] }) });
  } }));
  return [ask(text, say ?? text), prompt, h('div', { className: 'opts' }, buttons)];
}

const practiceNote = (d) => (d.practice ? 'Practice sound: it does not have to mean anything. ' : '');

export const RENDER = {
  'hear-choose-letter': (ex, answered) => {
    const clip = new Audio(audioUrl(ex.data.audio));
    clip.play().catch(() => {});
    return choice(ex, answered, { text: 'Listen. Which one did you hear?', arabicOptions: true, prompt: h('button', { className: 'btn main', textContent: 'Play the sound again', onclick: () => { clip.currentTime = 0; clip.play(); } }) });
  },
  'blend': (ex, answered) => choice(ex, answered, {
    text: `${practiceNote(ex.data)}Put the parts together. What do they make?`, arabicOptions: true,
    // a mark on its own is drawn on a short line so it can be seen
    prompt: h('div', { className: 'show' }, ex.data.parts.flatMap((p, i) => [i > 0 && h('span', { className: 'plus', textContent: '+' }), ar(/^[\u064B-\u0652]/.test(p) ? 'ـ' + p : p, 'piece')])),
  }),
  'read-choose-meaning': (ex, answered) => choice(ex, answered, { text: 'Read the word. What does it mean?', prompt: h('div', { className: 'show' }, ar(D.words.find((w) => w.id === ex.data.word).pausal)) }),

  'spot-letter': (ex, answered) => {
    const d = ex.data, raw = clusters(d.text);
    const pieces = joinable(raw).map((text, i) => h('button', { className: 'ar', lang: 'ar', textContent: text, ariaLabel: `Letter ${i + 1} from the right`, onclick: () => {
      pieces.forEach((b) => { b.disabled = true; });
      const correct = raw[i][0] === d.target;
      pieces[i].classList.add(correct ? 'right' : 'wrong');
      pieces.forEach((b, n) => { if (raw[n][0] === d.target) b.classList.add('right'); });
      answered(correct, { chosenItem: D.letters.find((l) => l.char === raw[i][0])?.id, right: h('span', {}, 'the letter shown in green.') });
    } }));
    const where = d.practice ? ' in this practice sound.' : ' in this word.';
    return [ask(['Tap the letter ', ar(d.target, 'chip'), where], `Find this letter${where}`), h('div', { className: 'show spot' }, pieces)];
  },

  'trace': (ex, answered) => {
    const skip = h('button', { className: 'btn', textContent: 'I cannot trace on this device', onclick: () => { skip.disabled = true; answered(true, { right: '' }); } });
    return [ask('Trace over the letter with your finger.', 'Trace over the letter with your finger.'), traceBox({ glyph: ex.data.glyph, onDone: () => { skip.remove(); answered(true, { right: '' }); } }), skip];
  },

  'build-word': (ex, answered) => {
    const d = ex.data, w = d.word && D.words.find((x) => x.id === d.word), p = S.state.profile;
    const byMeaning = d.prompt === 'meaning';
    const text = byMeaning ? `Build the word that means "${w.en[0]}".` : `${practiceNote(d)}Join these letters in the same order, starting from the right.`;
    const top = [ask(text, text), !byMeaning && h('div', { className: 'show' }, clusters(d.target).map((c) => ar(c, 'piece')))];

    // Adult mode types real words from memory; marks are not required.
    if (byMeaning && p.mode === 'adult' && p.typing) {
      const input = h('input', { className: 'type ar', lang: 'ar', dir: 'rtl', ariaLabel: 'Type the word in Arabic', autocomplete: 'off', autocapitalize: 'off', spellcheck: false });
      const check = h('button', { className: 'btn main', textContent: 'Check' });
      const tiles = h('button', { className: 'btn', textContent: 'Use letter tiles instead', onclick: () => { p.typing = false; persist(); box.replaceChildren(...RENDER['build-word'](ex, answered)); } });
      check.onclick = () => { if (!input.value.trim()) return input.focus(); [input, check, tiles].forEach((b) => { b.disabled = true; }); answered(checkArabic(input.value, d.target), { right: ar(d.target) }); };
      input.onkeydown = (e) => { if (e.key === 'Enter') check.click(); };
      const box = h('div', { style: 'display:contents' }, ...top.filter(Boolean), input, h('div', { className: 'opts' }, check, tiles));
      return [box];
    }

    const type = byMeaning && p.mode === 'adult' && h('button', { className: 'btn', textContent: 'Type instead', onclick: () => { p.typing = true; persist(); box.replaceChildren(...RENDER['build-word'](ex, answered)); } });
    const box = h('div', { style: 'display:contents' }, ...top.filter(Boolean), ...tileBox([...clusters(d.target), ...(d.extra ?? [])], '', [d.target], answered, d.target), type);
    return [box];
  },

  // ---------- sentences and passages ----------
  'read-sentence': (ex, answered) => choice(ex, answered, { text: 'Read this. What does it mean?', prompt: h('div', { className: 'show line' }, ar(lean(ex.data.sentence))) }),

  'order': (ex, answered) => {
    const s = sen(ex.data.sentence), text = `Put the words in order to say: "${s.en[0]}"`;
    // Tiles carry no punctuation, so a full stop cannot give away the last word.
    const plain = (a) => tokens(a).map(bare).filter(Boolean);
    return [ask(text, text), ...tileBox(plain(s.ar), ' ', [s.ar, ...(s.alt ?? [])].map((a) => plain(a).join(' ')), answered, s.ar)];
  },

  'fill-gap': (ex, answered) => {
    const s = sen(ex.data.sentence);
    const gapped = tokens(s.ar).map((t, i) => (i === ex.data.gap ? t.replace(bare(t), '\u2026\u2026') : t)).join(' ');
    return choice(ex, answered, { text: 'Which word is missing?', arabicOptions: true, prompt: [h('div', { className: 'show line' }, ar(gapped)), h('p', { className: 'muted', textContent: `It should mean: "${s.en[0]}"` })] });
  },

  'passage-questions': (ex, answered) => choice(ex, answered, { text: ex.data.question, say: `Read, then answer. ${ex.data.question}`, prompt: passage(ex.data.passage) }),

  // Reading aloud is recorded for a grown-up to mark. The app never judges pronunciation itself.
  'read-aloud': (ex, answered) => {
    let rec, stream;
    const chunks = [], text = 'Read this aloud. Your reading is recorded so a grown-up can listen to it later.';
    const status = h('p', { className: 'muted', role: 'status' });
    const finish = (note) => { [start, stop, skip].forEach((b) => { b.disabled = true; }); answered(true, { ungraded: true, note }); };
    const stop = h('button', { className: 'btn main', textContent: 'Stop recording', onclick: () => { stop.disabled = true; rec.stop(); } });
    const start = h('button', { className: 'btn main', textContent: 'Start recording', onclick: async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        rec = new MediaRecorder(stream);
      } catch { status.textContent = 'The microphone could not be used, so nothing is being recorded.'; return; }
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        status.textContent = '';
        const at = Date.now();
        try { await readings.save(`${S.id}|${at}`, { profile: S.id, ex: ex.id, passage: ex.data.passage, at, blob: new Blob(chunks, { type: rec.mimeType }) }); finish('Your reading is saved for a grown-up to listen to.'); }
        catch { finish('The recording could not be saved on this device.'); }
      };
      rec.start();
      start.replaceWith(stop);
      status.textContent = 'Recording now. Read it aloud, then press "Stop recording".';
    } });
    const skip = h('button', { className: 'btn', textContent: 'I read it aloud without recording', onclick: () => {
      if (rec?.state === 'recording') { rec.onstop = null; rec.stop(); stream.getTracks().forEach((t) => t.stop()); }
      finish('Not recorded, so nobody can check this reading.');
    } });
    return [ask(text, text), passage(ex.data.passage), status, h('div', { className: 'opts' }, start, skip)];
  },

  // Timed reading: the learner times their own reading, twice, to feel it getting smoother. Speed only; accuracy is not judged.
  'timed-reading': (ex, answered) => {
    const ids = ex.data.passage, count = ids.reduce((n, id) => n + tokens(sen(id).ar).length, 0), goes = [];
    const text = 'Timed reading. Press Start, read every word aloud, then press the button again.';
    const body = passage(ids), status = h('p', { role: 'status' });
    body.hidden = true;
    let t0 = 0;
    const btn = h('button', { className: 'btn main', textContent: 'Start reading', onclick: () => {
      if (!t0) { t0 = Date.now(); body.hidden = false; btn.textContent = 'I have finished'; status.textContent = ''; return; }
      const wpm = wordsPerMinute(count, Date.now() - t0);
      t0 = 0; body.hidden = true; btn.textContent = 'Start reading again';
      if (wpm > settings.reading.maxWpm) { status.textContent = 'That was too quick to count. Read every word aloud before you press the button.'; return; }
      goes.push(wpm);
      if (goes.length < settings.reading.goes) { status.textContent = `${wpm} words a minute. Now read it once more and see if it feels smoother.`; return; }
      btn.disabled = true;
      S.state.speeds.push({ ex: ex.id, at: Date.now(), words: count, wpm: goes });
      answered(true, { ungraded: true, note: `First go: ${goes[0]} words a minute. Second go: ${goes[1]} words a minute.` });
    } });
    return [ask(text, text), body, status, btn];
  },
};

/** Exercises that are done rather than marked right or wrong. They are left out of practice, which is driven by marks. */
export const UNGRADED = ['read-aloud', 'timed-reading'];
