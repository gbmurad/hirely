// Curves and small helpers shared by every scene. Pure: no page, no clock.
export const clamp = v => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));
export const mix = (a, b, t) => a + (b - a) * t;
export const phase = (p, a, b) => clamp((p - a) / (b - a));
// One curve for everything: a quick start and a long soft landing, with no speed at either end.
export function ease(p, a = 0, b = 1) { const t = phase(p, a, b); return 1 - (1 - t) ** 4 * (1 + 4 * t); }

// The CSS matrix that lays a w by h box exactly onto four corners (upper left, upper right, lower right, lower left).
export function onto(w, h, [[ax, ay], [bx, by], [cx, cy], [dx, dy]]) {
  const px = ax - bx + cx - dx, py = ay - by + cy - dy, e = bx - cx, f = dx - cx, g = by - cy, i = dy - cy, n = e * i - f * g;
  const u = (px * i - f * py) / n, v = (e * py - px * g) / n;
  return `matrix3d(${[(bx - ax + u * bx) / w, (by - ay + u * by) / w, 0, u / w, (dx - ax + v * dx) / h, (dy - ay + v * dy) / h, 0, v / h, 0, 0, 1, 0, ax, ay, 0, 1].map(x => +x.toFixed(8)).join(',')})`;
}
