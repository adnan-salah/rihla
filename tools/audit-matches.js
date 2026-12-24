// Lists, for a range of units, every sentence word that was matched to a different-looking dictionary word,
// any new word no sentence uses, and the size of each lesson. For the writer's review pass after a batch.
//   node tools/audit-matches.js 66 70
import { readFileSync } from 'node:fs';
import { makeMatcher, tokens, bare } from '../engine/words.js';
import { stripMarks } from '../engine/arabic.js';
const [from, to] = process.argv.slice(2).map(Number);
const words = JSON.parse(readFileSync('content/words.json', 'utf8')).words, match = makeMatcher(words), byId = new Map(words.map((w) => [w.id, w]));
const peel = (p) => p.replace(/^(و|ف|ب)?(ال|لل)?/, '').replace(/(ها|كم|نا|ي|ك|ه|ة|ت|ا)$/, '');
for (let n = from; n <= to; n++) {
  const u = JSON.parse(readFileSync(`content/units/u${String(n).padStart(3, '0')}.json`, 'utf8')), used = new Set(), odd = new Set();
  for (const s of u.sentences) for (const t of tokens(s.ar)) {
    const w = match(t, (x) => x.firstUnit <= u.id);
    if (!w) continue;
    used.add(w.id);
    const p = stripMarks(bare(t)), q = stripMarks(w.pausal);
    if (p !== q && !p.includes(q.replace(/ة$/, ''))) odd.add(`${bare(t)}→${w.pausal}`);
    if (s.words && !s.words.includes(w.id)) odd.add(`STORED LIST DIFFERS: ${bare(t)}→${w.pausal}`);
  }
  console.log(`${u.id} ${u.lessons.map((l) => `${l.title}:${l.exercises.length}`).join(' | ')}`);
  console.log(`  matched to a different-looking word: ${[...odd].join('  ') || 'none'}`);
  console.log(`  new words no sentence uses: ${words.filter((w) => w.firstUnit === u.id && !used.has(w.id)).map((w) => w.pausal).join(' ') || 'none'}`);
}
