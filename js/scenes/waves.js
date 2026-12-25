// The waves at the top while the page scrolls away from them, and the waves that come back at the end.
import { ease, mix } from '../motion.js';
export function mountTop(el) {
  const layers = [...el.querySelectorAll('.layer')], h = el.querySelector('.stage-h');
  return { resize() {}, draw(p) {
    // The nearest sheet, the page itself, scrolls as it is; every sheet behind it, and the h, stays back a little more.
    for (const l of layers) l.style.transform = `translate3d(0,${(l.dataset.depth * 2.2 * p).toFixed(3)}%,0)`;
    h.style.transform = `translate(-50%,-50%) translate3d(0,${(p * 30).toFixed(3)}%,0)`;
  }, destroy() { for (const l of layers) l.style.transform = ''; h.style.transform = ''; } };
}
export function mountEnd(el) {
  const layers = [...el.querySelectorAll('.layer')], h = el.querySelector('.end-h'), more = el.querySelector('.end-more');
  return { resize() {}, draw(p) {
    for (const l of layers) { const i = +l.dataset.depth; l.style.transform = `translate3d(0,${((1 - ease(p, .06 + i * .07, .74 + i * .07)) * (46 + i * 16)).toFixed(3)}%,0)`; }
    const t = ease(p, .3, .98); h.style.transform = `translate3d(0,${((1 - t) * 190).toFixed(3)}%,0) rotate(${((1 - t) * -14).toFixed(3)}deg) scale(${mix(.8, 1, t).toFixed(4)})`;
    more.style.transform = `translate3d(0,${((1 - ease(p, .4, 1)) * 260).toFixed(2)}%,0)`;
  }, destroy() { for (const e of [...layers, h, more]) e.style.transform = ''; } };
}
