// The waves at the top while the page scrolls away from them, and the same waves gathering again at the end.
// A layer is anything with class "layer" and data-depth (0 is the page itself, 3 the farthest): drawn shapes now, pictures
// just as well. Each one is moved and turned as a whole, so nothing has to be drawn again while scrolling.
import { ease } from '../motion.js';
const px = v => v.toFixed(3);
function mount(el, pose) {
  const layers = [...el.querySelectorAll('.layer')].map(e => [e, +e.dataset.depth]), h = el.querySelector('.stage-h');
  return { resize() {}, draw(p) {
    const a = pose(p);
    for (const [e, depth] of layers) e.style.transform = `translate3d(0,${px(depth * a.apart)}%,0) rotate(${px(depth * a.turn)}deg)`;
    h.style.transform = `translate(-50%,-50%) translate3d(0,${px(a.y)}%,0) rotate(${px(a.tilt)}deg) scale(${px(a.size)})`;
  }, destroy() { for (const [e] of layers) e.style.transform = ''; h.style.transform = ''; } };
}
export const mountTop = el => mount(el, p => ({ apart: 2.2 * p, turn: .55 * p, y: 30 * p, tilt: 5 * p, size: 1 }));
export const mountEnd = el => mount(el, p => { const t = ease(p, .2, .98), o = 1 - t; return { apart: 3.4 * o, turn: -1.1 * o, y: 46 * o, tilt: -13 * o, size: 1 - .16 * o }; });
