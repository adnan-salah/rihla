// Small celebrations. Pure decoration: nothing here changes what the app does, and it all stays still when the device asks for less motion.
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLOURS = ['#ffbe3d', '#ff6f61', '#3fd6a8', '#6cc8ff', '#fff8e7'];

/** A burst of sparks from the middle of an element. */
export function burst(el, count = 14) {
  if (!el || still()) return;
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  for (let i = 0; i < count; i++) {
    const s = document.createElement('i'), a = (i / count) * 2 * Math.PI + Math.random() * 0.5, d = 60 + Math.random() * 70;
    s.className = 'spark';
    s.style.cssText = `left:${x - 5}px;top:${y - 5}px;background:${COLOURS[i % COLOURS.length]}`;
    document.body.append(s);
    s.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 30}px) scale(.2)`, opacity: 0 }],
      { duration: 650 + Math.random() * 250, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
    setTimeout(() => s.remove(), 1000); // a timer, not onfinish: animations stall in a background tab and the sparks would pile up
  }
}

/** Counts a number up inside an element, e.g. "+12 XP". The final text is set at once for screen readers and reduced motion. */
export function countUp(el, n, text = (v) => String(v)) {
  el.textContent = text(n);
  if (still() || n < 2) return;
  const t0 = performance.now(), ms = 700;
  const step = (t) => { const k = Math.min(1, (t - t0) / ms); el.textContent = text(Math.round(n * (1 - (1 - k) ** 3))); if (k < 1) requestAnimationFrame(step); };
  el.textContent = text(0);
  requestAnimationFrame(step);
}
