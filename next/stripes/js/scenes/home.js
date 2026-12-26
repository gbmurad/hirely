// The end of the page is how the app begins: the stripes fill the window with the h on them, then the window closes round
// them to the blue tile on Home. Steps and shares are the app's own. The phone and the words lie underneath the whole time;
// they are uncovered, never faded in.
import { clamp, mix } from '../motion.js';
import { mount as stripes } from '../open.js';
const TILE = { x: 16, y: 148, w: 408, h: 120, r: 34.2 };   // on a screen 440 wide
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function mount(el) {
  const glass = el.querySelector('.glass'), close = document.createElement('div');
  close.className = 'close'; close.setAttribute('aria-hidden', 'true'); close.innerHTML = '<div class="close-art"><canvas></canvas></div><span class="open-h"></span><span class="open-h over"></span>';
  el.append(close);
  const art = close.querySelector('.close-art'), [under, over] = close.querySelectorAll('.open-h'), run = stripes(close);
  if (!run) { close.remove(); throw new Error('no stripes here'); }
  let W, H, tile, h, last = -1;
  const box = e => { let x = 0, y = 0; for (let n = e; n && n !== el; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return { x, y, w: e.offsetWidth, h: e.offsetHeight }; };
  function resize() {
    W = el.clientWidth; H = el.clientHeight; const s = box(glass), u = s.w / 440;
    tile = { x: s.x + TILE.x * u, y: s.y + TILE.y * u, w: TILE.w * u, h: TILE.h * u, r: TILE.r * u, u }; h = box(under);
    const p = last; last = -1; if (p >= 0) draw(p);
  }
  function draw(p) {
    if (p === last) return; last = p;
    const m = clamp((p - .16) / .62), side = smooth(0, .66, m), foot = smooth(0, .90, m), go = smooth(.02, .92, m);
    const top = tile.y * side, left = tile.x * side, right = (W - tile.x - tile.w) * side, low = (H - tile.y - tile.h) * foot;
    art.style.clipPath = m > 0 ? `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${low.toFixed(1)}px ${left.toFixed(1)}px round ${(mix(0, tile.r, smooth(0, .2, m)) + 30 * smooth(0, .2, m) * (1 - side)).toFixed(1)}px)` : '';
    const c = run.close(m, [tile.x + tile.w, tile.y + tile.h]);
    // the h goes to the middle of the tile and sinks into it, never over the window's edge; it is white exactly where the blue has come by
    const k = mix(1, 66 * tile.u * .94 / h.w, go), x = mix(h.x + h.w / 2, tile.x + tile.w / 2, go), y = Math.max(mix(h.y + h.h / 2, tile.y + tile.h / 2, go), top + h.h * k * .5 + 24 * tile.u * side), ox = x - h.w / 2, oy = y - h.h / 2;
    const dx = (c.x - x) / k + h.w / 2, dy = (c.y - y) / k + h.h / 2, r = c.r / k, sink = 1 - smooth(.72, .88, m);
    for (const e of [under, over]) { e.style.transform = `translate3d(${(ox - h.x).toFixed(2)}px,${(oy - h.y).toFixed(2)}px,0) scale(${k.toFixed(4)})`; e.style.opacity = sink.toFixed(3); }
    over.style.clipPath = m > 0 ? `circle(${r.toFixed(1)}px at ${dx.toFixed(1)}px ${dy.toFixed(1)}px)` : 'circle(0)';
    art.style.opacity = (1 - smooth(.88, 1, m)).toFixed(3); close.style.visibility = m >= 1 ? 'hidden' : '';
  }
  resize(); return { draw, resize, destroy() { run.stop(); close.remove(); } };
}
