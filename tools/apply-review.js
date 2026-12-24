// Merges a review file saved from the review page into the content: `node tools/apply-review.js review-2027-01-05.json`
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { itemsIn } from '../engine/walk.js';
import { readAll, writeAll } from './content-files.js';

const STATUSES = ['approved', 'needs-fix'];

/** Sets the review status on every item named in the review file. Returns what was changed and what was not found. */
export function applyReview(contents, review) {
  const applied = [], unknown = new Set(Object.keys(review.items ?? {})), invalid = [];
  for (const content of contents) for (const item of itemsIn(content)) {
    const r = review.items?.[item.id];
    if (!r || !item.review) continue;
    unknown.delete(item.id);
    if (!STATUSES.includes(r.status)) { invalid.push(item.id); continue; }
    item.review = { status: r.status, by: review.reviewer || null, date: review.date || null, note: r.note?.trim() || null };
    applied.push(item.id);
  }
  return { applied, unknown: [...unknown], invalid };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) { console.log('Usage: node tools/apply-review.js <review file>'); process.exit(1); }
  const review = JSON.parse(readFileSync(file, 'utf8')), files = readAll();
  const { applied, unknown, invalid } = applyReview(files.map((f) => f.json), review);
  writeAll(files);
  const fixes = Object.entries(review.items).filter(([, r]) => r.status === 'needs-fix');
  console.log(`Reviewer: ${review.reviewer || '(no name)'}. Updated ${applied.length} items: ${applied.length - fixes.length} approved, ${fixes.length} need fixing.`);
  for (const [id, r] of fixes) console.log(`- ${id}: ${r.note || '(no comment)'}`);
  if (unknown.length) console.log(`Not found in the content (ignored): ${unknown.join(', ')}`);
  if (invalid.length) console.log(`Ignored, status not recognised: ${invalid.join(', ')}`);
}
