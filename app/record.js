// The recording page: a fluent speaker records each letter and syllable, at normal and slow speed.
// Clips are kept on this device until "Save recordings file" packs them into one file to send back.
import { h, ar, show, D, loadContent, loadSections, audioUrl } from './core.js';
import { makeStore } from './store.js';

const clips = makeStore('rihla-recordings');
let stream = null, active = null;

async function toggle(item, speed, refresh) {
  if (active) { active.stop(); return; }
  try { stream ??= await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch { return alert('The microphone could not be used. Check that this page is allowed to use it.'); }
  const rec = new MediaRecorder(stream), chunks = [];
  rec.ondataavailable = (e) => chunks.push(e.data);
  rec.onstop = async () => { active = null; await clips.save(`${speed}/${item.id}`, new Blob(chunks, { type: rec.mimeType })); refresh(); };
  active = rec;
  rec.start();
  refresh();
}

async function row(item, text) {
  const box = h('section', { className: 'card', id: item.id });
  const refresh = async () => {
    const parts = await Promise.all(['normal', 'slow'].map(async (speed) => {
      const blob = await clips.load(`${speed}/${item.id}`), inApp = audioUrl(item.id, speed);
      const busy = active && box.dataset.rec === speed;
      return h('div', { className: 'row', style: 'justify-content:flex-start' },
        h('button', { className: `btn ${busy ? 'main' : ''}`, textContent: busy ? 'Stop' : blob ? `Record ${speed} again` : `Record ${speed}`, disabled: Boolean(active) && !busy, onclick: () => { box.dataset.rec = speed; toggle(item, speed, refresh); } }),
        blob ? h('audio', { controls: true, src: URL.createObjectURL(blob) }) : h('span', { className: 'muted', textContent: inApp ? 'Already in the app.' : 'Not recorded yet.' }));
    }));
    box.replaceChildren(h('div', { className: 'row' }, h('div', { className: 'big' }, ar(text)), h('span', { className: 'muted', textContent: item.id })), ...parts);
  };
  await refresh();
  return box;
}

async function page() {
  const groups = [['Letters', D.letters.map((l) => [l, l.char])], ...[...D.units.values()].map((u) => [`Unit ${Number(u.id.slice(1))} syllables`, u.syllables.map((s) => [s, s.ar])])];
  const save = h('button', { className: 'btn main', textContent: 'Save recordings file', onclick: async () => {
    const out = [];
    for (const key of await clips.list()) {
      const blob = await clips.load(key), [speed, id] = key.split('/');
      const data = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result.split(',')[1]); r.readAsDataURL(blob); });
      out.push({ id, speed, mime: blob.type, data });
    }
    if (!out.length) return alert('Nothing has been recorded yet.');
    const date = new Date().toISOString().slice(0, 10);
    h('a', { href: URL.createObjectURL(new Blob([JSON.stringify({ made: date, clips: out })], { type: 'application/json' })), download: `recordings-${date}.json` }).click();
  } });
  show(
    h('h1', { textContent: 'Record sounds' }),
    h('p', { textContent: 'For each item, record it once at normal speed and once slowly and clearly. For a letter, say its sound, not its name. Listen back and record again if it is not clean. Find a quiet room and hold the device a hand\u2019s width from your mouth. Your recordings stay on this device until you press "Save recordings file"; then send that one file back.' }),
    save,
    ...(await Promise.all(groups.map(async ([title, items]) => [h('h2', { textContent: title }), ...(await Promise.all(items.map(([item, text]) => row(item, text))))]))).flat());
}

loadContent().then(() => loadSections(Infinity)).then(page).catch((e) => show(h('p', { className: 'notice', textContent: e.message })));
