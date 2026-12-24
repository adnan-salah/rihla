import { h } from './core.js';
import { sampleTargets, hitTargets } from '../engine/trace.js';

const N = 320; // the drawing area is N x N canvas pixels whatever size it is shown at

/** A box with a faint letter to trace over. Calls onDone once enough of the letter is covered. */
export function traceBox({ glyph, threshold = 0.9, onDone }) {
  const c = h('canvas', { width: N, height: N, className: 'trace', role: 'img', ariaLabel: 'Tracing area' });
  const g = c.getContext('2d'), css = getComputedStyle(document.documentElement);
  let targets = [], last = null, done = false;
  const hits = new Set();

  document.fonts.load('190px "Scheherazade New"', glyph).then(() => {
    g.font = '190px "Scheherazade New", serif'; g.textAlign = 'left';
    const m = g.measureText(glyph);
    g.fillStyle = css.getPropertyValue('--unlit');
    // centre the letter's own outline in the box
    g.fillText(glyph, N / 2 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (N + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    targets = sampleTargets(g.getImageData(0, 0, N, N).data, N, N, 8);
    g.strokeStyle = css.getPropertyValue('--accent'); g.lineWidth = 20; g.lineCap = g.lineJoin = 'round';
  });

  const at = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * N / r.width, (e.clientY - r.top) * N / r.height]; };
  const draw = (e) => {
    const [x, y] = at(e), [px, py] = last ?? [x, y];
    g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
    const steps = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / 6));
    let covered = 0;
    for (let i = 0; i <= steps; i++) covered = hitTargets(targets, hits, px + (x - px) * i / steps, py + (y - py) * i / steps, 16);
    last = [x, y];
    if (!done && covered >= threshold) { done = true; c.classList.add('done'); onDone(); }
  };
  c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); last = null; draw(e); };
  c.onpointermove = (e) => { if (last) draw(e); };
  c.onpointerup = c.onpointercancel = () => { last = null; };
  return c;
}
