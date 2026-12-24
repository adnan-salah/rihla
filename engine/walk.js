/** Every object with an `id` anywhere inside a piece of content (letters, words, units, exercises, syllables...). */
export function* itemsIn(node) {
  if (Array.isArray(node)) { for (const n of node) yield* itemsIn(n); return; }
  if (!node || typeof node !== 'object') return;
  if (typeof node.id === 'string') yield node;
  for (const v of Object.values(node)) yield* itemsIn(v);
}
