// Reads and writes every content file, for the tools that update review status and audio flags.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';

export function readAll(dir = 'content') {
  const paths = [`${dir}/letters.json`, `${dir}/words.json`, ...(existsSync(`${dir}/stories.json`) ? [`${dir}/stories.json`] : []), ...readdirSync(`${dir}/units`).filter((f) => f.endsWith('.json')).map((f) => `${dir}/units/${f}`)];
  return paths.map((path) => ({ path, json: JSON.parse(readFileSync(path, 'utf8')) }));
}
export const writeAll = (files) => files.forEach(({ path, json }) => writeFileSync(path, JSON.stringify(json, null, 2) + '\n'));
