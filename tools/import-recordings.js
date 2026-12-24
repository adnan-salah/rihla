// Unpacks a recordings file saved from the recording page into audio/normal and audio/slow with the right
// names, and marks those clips as present in the content: `node tools/import-recordings.js recordings-2027-01-05.json`
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { itemsIn } from '../engine/walk.js';
import { readAll, writeAll } from './content-files.js';

const EXT = [['webm', 'webm'], ['mp4', 'mp4'], ['ogg', 'ogg'], ['mpeg', 'mp3'], ['wav', 'wav']];

/** Checks every clip and works out where it goes. Nothing from the file is trusted as a path. */
export function planImport(bundle, knownIds) {
  const files = [], rejected = [];
  for (const clip of bundle.clips ?? []) {
    const ext = EXT.find(([m]) => String(clip.mime).includes(m))?.[1];
    const why = !knownIds.has(clip.id) ? 'no item has this ID' : !['normal', 'slow'].includes(clip.speed) ? 'speed must be normal or slow' : !ext ? `sound format not recognised (${clip.mime})` : !clip.data ? 'no sound data' : null;
    if (why) rejected.push(`${clip.id} ${clip.speed}: ${why}`);
    else files.push({ id: clip.id, speed: clip.speed, ext, path: `audio/${clip.speed}/${clip.id}.${ext}`, bytes: Buffer.from(clip.data, 'base64') });
  }
  return { files, rejected };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) { console.log('Usage: node tools/import-recordings.js <recordings file>'); process.exit(1); }
  const contents = readAll();
  const items = contents.flatMap((c) => [...itemsIn(c.json)]).filter((i) => i.audio);
  const { files, rejected } = planImport(JSON.parse(readFileSync(file, 'utf8')), new Set(items.map((i) => i.id)));
  for (const f of files) {
    mkdirSync(`audio/${f.speed}`, { recursive: true });
    writeFileSync(f.path, f.bytes);
    items.filter((i) => i.id === f.id).forEach((i) => { i.audio[f.speed] = f.ext; });
  }
  writeAll(contents);
  console.log(`Saved ${files.length} clips.`);
  if (rejected.length) console.log(`Left out:\n- ${rejected.join('\n- ')}`);
}
