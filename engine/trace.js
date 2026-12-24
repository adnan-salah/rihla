// Tracing without hand-drawn stroke paths: the letter itself is the target.
// The letter is sampled into points; a point counts once the finger has passed close to it.

/** Points on a grid that fall inside the drawn letter. `rgba` is canvas image data. */
export function sampleTargets(rgba, width, height, step) {
  const out = [];
  for (let y = Math.floor(step / 2); y < height; y += step)
    for (let x = Math.floor(step / 2); x < width; x += step)
      if (rgba[(y * width + x) * 4 + 3] > 128) out.push([x, y]);
  return out;
}

/** Mark every target within `radius` of the finger. Returns the share of the letter covered so far (0 to 1). */
export function hitTargets(targets, hits, x, y, radius) {
  targets.forEach(([tx, ty], i) => { if (!hits.has(i) && (tx - x) ** 2 + (ty - y) ** 2 <= radius ** 2) hits.add(i); });
  return targets.length ? hits.size / targets.length : 0;
}
