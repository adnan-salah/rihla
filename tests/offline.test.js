import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const sw = readFileSync('sw.js', 'utf8');
const shell = [...sw.slice(sw.indexOf('const SHELL'), sw.indexOf('];')).matchAll(/'([^']+)'/g)].map((m) => m[1]);

test('every file the app needs is saved for offline use', () => {
  const needed = ['index.html', 'review.html', 'record.html', 'manifest.webmanifest', ...['app', 'engine', 'icons'].flatMap((d) => readdirSync(d).map((f) => `${d}/${f}`)), ...readdirSync('fonts').filter((f) => f.endsWith('.ttf')).map((f) => `fonts/${f}`)];
  assert.deepEqual(needed.filter((f) => !shell.includes(f)), [], 'add these to SHELL in sw.js');
});
test('the offline list has no files that do not exist', () => assert.deepEqual(shell.filter((f) => f !== './' && !existsSync(f)), []));
test('the install file points at icons that exist', () => {
  for (const icon of JSON.parse(readFileSync('manifest.webmanifest', 'utf8')).icons) assert.ok(existsSync(icon.src), icon.src);
});
