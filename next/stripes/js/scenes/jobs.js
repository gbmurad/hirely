// "Every application in one place": jobs glide from To apply into the phone and stand there as Applied.
// Cards are the app's own, cut out of the real screen with CSS. At the end the phone shows that screen exactly.
import { ease, mix, clamp } from '../motion.js';

// Places in the real screen, 1320 by 2868
export const APP = { w: 1320, h: 2868, x: 48, cw: 1224, tops: [371, 817, 1263, 1709, 2155], body: 266, card: 408, round: 74, list: [352, 2600] };
const COMING = [1, 0], FLIGHTS = [[.03, .52], [.44, .93]];   // card numbers, newest is 0; when each one flies

// Everything the picture depends on: how far (p) and the measured places. Same input, same picture.
export function state(p, { u, screen, pile, side }) {
  p = clamp(p);
  const room = FLIGHTS.map(([a, b]) => ease(p, mix(a, b, .5), b));       // the list makes room only as the card comes down on it, so no hole shows
  const gone = FLIGHTS.map(([a, b]) => ease(p, a, mix(a, b, .7)));
  return APP.tops.map((_, i) => {
    const n = COMING.indexOf(i), newer = COMING.reduce((s, c, k) => s + (c < i ? room[k] : 0), Math.max(0, i - COMING.length));
    const slotY = screen.y + (APP.tops[0] + newer * (APP.tops[1] - APP.tops[0])) * u, slotX = screen.x + APP.x * u;
    if (n < 0) return { x: slotX, y: slotY, scale: 1, turn: 0, lift: 0, band: 1, order: 1 };
    const [a, b] = FLIGHTS[n], t = ease(p, a, b), wait = n - gone.slice(0, n).reduce((s, v) => s + v, 0), arc = Math.sin(Math.PI * t);
    const from = side
      ? { x: pile.x + wait * pile.step, y: slotY + 14, scale: pile.scale }                         // phones: a row coming in from the right
      : { x: pile.x + wait * 9, y: pile.y - wait * 17, scale: pile.scale * (1 - wait * .045) };    // wide screens: a pile under the words
    // Beside the words a card first glides across below them and then rises into the list, so it never covers a line.
    const tx = side ? t : ease(p, a, mix(a, b, .74)), ty = side ? t : ease(p, mix(a, b, .34), b);
    return { x: mix(from.x, slotX, tx), y: mix(from.y, slotY, ty) - (side ? arc * 6 : 0), scale: mix(from.scale, 1, t), turn: (side ? 1.6 : -2.4) * arc,
      lift: mix(1, 0, ease(p, mix(a, b, .5), b)), band: ease(p, mix(a, b, .3), mix(a, b, .95)), order: p > a ? 10 + n : 6 - n };   // waiting: the next to go lies on top; on its way: over everything
  });
}

export function mount(el, { images }) {
  const phone = el.querySelector('.phone'), glass = phone.querySelector('.glass'), words = el.querySelector('.words');
  const layer = document.createElement('div'), cover = document.createElement('div');
  layer.className = 'jobs-layer'; layer.setAttribute('aria-hidden', 'true'); cover.className = 'jobs-cover'; glass.append(cover);
  const cards = APP.tops.map(() => {
    const c = document.createElement('div'); c.className = 'job';
    c.innerHTML = '<i class="job-shadow"></i><i class="job-band"><b></b></i><i class="job-body"></i>';
    layer.append(c); return { c, shadow: c.children[0], band: c.children[1].firstChild, body: c.children[2] };
  });
  el.append(layer);
  let L, last = -1;
  const box = e => { let x = 0, y = 0, n = e; while (n && n !== el) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { x, y, w: e.offsetWidth, h: e.offsetHeight }; };
  function resize() {
    const src = `url("${images.jobs.currentSrc || images.jobs.src}")`; for (const { band, body } of cards) if (band.style.backgroundImage !== src) band.style.backgroundImage = body.style.backgroundImage = src;
    const screen = box(glass), w = box(words), W = el.clientWidth, u = screen.w / APP.w, cw = APP.cw * u, side = w.y + w.h <= screen.y;
    const scale = side ? 1.1 : Math.min(1.34, w.w / cw), ch = APP.card * u;
    L = { u, screen, side, pile: side ? { x: W - cw * .1, step: cw * 1.24, scale } : { x: w.x, y: Math.min(w.y + w.h + 74, screen.y + screen.h - ch * scale), scale } };
    cover.style.top = `${APP.list[0] / APP.h * 100}%`; cover.style.height = `${(APP.list[1] - APP.list[0]) / APP.h * 100}%`;
    cards.forEach(({ c, band, body }, i) => {
      const r = APP.round * u, set = (e, y) => { e.style.backgroundSize = `${APP.w * u}px auto`; e.style.backgroundPosition = `${-APP.x * u}px ${-y * u}px`; };
      c.style.width = `${cw}px`; c.style.height = `${ch}px`; c.style.setProperty('--r', `${r}px`); c.style.setProperty('--body', `${APP.body * u}px`);
      set(body, APP.tops[i]); set(band, APP.tops[i] + APP.body);
    });
    const p = last; last = -1; if (p >= 0) draw(p);
  }
  function draw(p) {
    if (p === last) return; last = p;
    state(p, L).forEach((s, i) => {
      const { c, shadow, band, body } = cards[i];
      c.style.transform = `translate3d(${s.x.toFixed(2)}px,${s.y.toFixed(2)}px,0) rotate(${s.turn.toFixed(3)}deg) scale(${s.scale.toFixed(4)})`;
      c.style.zIndex = s.order; shadow.style.opacity = s.lift.toFixed(3); shadow.style.height = `calc(var(--body) + (100% - var(--body)) * ${s.band.toFixed(3)})`;
      band.style.transform = `translate3d(0,${((s.band - 1) * 100).toFixed(2)}%,0)`; body.style.setProperty('--low', (1 - ease(s.band, .1, .9)).toFixed(3));
    });
  }
  resize(); return { draw, resize, destroy() { layer.remove(); cover.remove(); } };
}
