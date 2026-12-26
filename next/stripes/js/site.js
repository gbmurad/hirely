// The page owns the scrolling: one listener, one frame loop. Scenes only get p, 0 to 1, and draw it.
// Without this file, or with reduced motion, the page stands complete as it is in the HTML.
import { clamp } from './motion.js';
import { mount as mountOpen } from './open.js';
const wants = matchMedia('(prefers-reduced-motion: no-preference)');
// how to start each scene, and the pictures it needs first
const SCENES = {
  apply: async () => (await import('./scenes/worded.js')).mountApply,
  resumes: async () => (await import('./scenes/worded.js')).mountResumes,
  jobs: async () => (await import('./scenes/jobs.js')).mount,
  home: async () => (await import('./scenes/home.js')).mount,
};
// whole app screens, drawn by the scenes at full size; those with a dark version have a second file. The résumés are paper: the same in both.
const PICTURES = { apply: ['pick', 'cards', 'letter', 'send', 'pressing', 'checked', 'sent'], resumes: ['letter', ...Array.from({ length: 12 }, (_, i) => 'resume-' + String(i + 1).padStart(2, '0'))] };
const loaded = {}, here = {}, isDark = () => document.documentElement.dataset.look === 'dark';
const key = (s, n, dark) => dark && s.name !== 'resumes' ? n + '-dark' : n;
const load = (k, set) => loaded[k] ??= new Promise((ok, no) => { const i = new Image(); i.onload = () => i.decode().then(() => ok(here[k] = i), no); i.onerror = e => { delete loaded[k]; no(e); }; set(i); });
// every picture a scene needs in that look: those by name, and those that stand in the page as <picture>
const pictures = (s, dark) => [...(PICTURES[s.name] || []).map(n => [n, key(s, n, dark), i => { i.src = `img/screen-${key(s, n, dark)}.webp`; }]),
  ...[...s.el.querySelectorAll('img[data-name]')].map(e => [e.dataset.name, key(s, e.dataset.name, dark), i => { i.sizes = e.sizes; i.srcset = (dark && e.parentNode.querySelector('source') || e).srcset; }])];
const fetchAll = (s, dark) => Promise.all(pictures(s, dark).map(([, k, set]) => load(k, set)));
const take = s => { for (const [n, k] of pictures(s, isDark())) if (here[k]) s.images[n] = here[k]; s.images.dark = isDark(); };
const slots = [...document.querySelectorAll('[data-scene]')].map(section => ({ section, name: section.dataset.scene, from: section.dataset.from || 'pin',
  el: section.querySelector('.pin') || section, lead: 0, q: 0, start: 0, travel: 1, target: 0, p: 0, scene: null, state: 'idle', near: false }));
// the first screen lies over the first scene; its curve has gone by when the scene begins
const first = slots.find(s => s.name === 'apply'), open = mountOpen(document.querySelector('.open'));
let frame = 0, before = 0, on = false;

function measure() {
  const y = scrollY, vh = innerHeight;
  for (const s of slots) {
    const top = s.section.getBoundingClientRect().top + y, h = s.section.offsetHeight;
    // pin: while it stands still · enter: from its first line in view until its last · leave: while it scrolls away
    [s.start, s.travel] = s.from === 'enter' ? [top - vh, h] : s.from === 'leave' ? [top, h] : [top, Math.max(1, h - s.el.offsetHeight)];
    if (s === first && !s.section.classList.contains('flat')) { s.lead = s.section.querySelector('.start').offsetTop; s.start += s.lead; s.travel = Math.max(1, s.travel - s.lead); } else s.lead = 0;
  }
}
function tick(now) {
  frame = 0; if (!on) return;
  const dt = before ? Math.min(64, now - before) : 16.7, k = 1 - Math.exp(-dt / 80), y = scrollY; let moving = false;
  if (first.lead) {
    const goal = clamp((y - first.start + first.lead) / first.lead); let q = first.q + (goal - first.q) * k; if (Math.abs(goal - q) < .0004) q = goal; else moving = true;
    if (q !== first.q) { first.q = q; open?.sweep(q); first.section.style.setProperty('--clear', open ? clamp((q - .72) / .16).toFixed(3) : 1); }
  }
  for (const s of slots) {
    s.target = clamp((y - s.start) / s.travel);
    if (!s.scene) continue;
    let p = s.near ? s.p + (s.target - s.p) * k : s.target;
    if (Math.abs(s.target - p) < .0002) p = s.target; else moving = true;
    if (p !== s.p || s.fresh) { s.p = p; s.fresh = false; s.scene.draw(p); }
  }
  before = moving ? now : 0; if (moving) wake();
}
const wake = () => { if (!frame && on) frame = requestAnimationFrame(tick); };

// The first phone is on the first screen, so its still picture may not jump when the scene takes over: it glides
// to where the scene's phone stands, the cards appear beside it, and then it fades away. Half a second, once.
async function settle(s) {
  const still = s.el.querySelector('.step .phone'), stage = s.el.querySelector('.mount'), device = stage.querySelector('.apply-device'), seen = still?.getBoundingClientRect();
  if (!device || !seen.width || s.lead || s.p > .001 || seen.top > innerHeight || seen.bottom < 0) return;
  s.scene.draw(s.p);
  const css = getComputedStyle(device), [x, y] = css.transformOrigin.split(' ').map(parseFloat), a = stage.getBoundingClientRect(), b = still.offsetParent.getBoundingClientRect();
  const to = new DOMMatrix().translate(a.left - b.left - still.offsetLeft, a.top - b.top - still.offsetTop).translate(x, y).multiply(new DOMMatrix(css.transform)).translate(-x, -y)
    .scale(device.offsetWidth / still.offsetWidth, device.offsetHeight / still.offsetHeight);
  const move = (el, frames, duration, delay = 0) => el.animate(frames, { duration, delay, easing: 'cubic-bezier(.3, 0, .2, 1)', fill: 'both' });
  still.style.transformOrigin = '0 0';
  const all = [move(still, { transform: [getComputedStyle(still).transform, to.toString()] }, 320), move(stage, { opacity: [0, 1] }, 260, 140), move(still, { opacity: [1, 0] }, 160, 400)];
  await Promise.all(all.map(m => m.finished)).catch(() => {});
  if (s.scene) s.section.classList.add('live');
  for (const m of all) m.cancel(); still.style.transformOrigin = '';
}
async function start(s) {
  if (s.state !== 'idle') return; s.state = 'busy';
  try {
    const mount = await SCENES[s.name](); s.images = {};
    for (const i of s.el.querySelectorAll('img[data-name]')) i.loading = 'eager';
    let dark; do { dark = isDark(); await fetchAll(s, dark); } while (dark !== isDark());
    if (!on) { s.state = 'idle'; return; }
    take(s); s.scene = mount(s.el, { images: s.images }); s.p = clamp((scrollY - s.start) / s.travel); s.fresh = true; s.state = 'on'; s.size = size(s); wake();
    if (s.name === 'apply') await settle(s);
    if (s.scene) s.section.classList.add('live');
  } catch (e) { s.state = 'failed'; if (s.from === 'pin') s.section.classList.add('flat'); console.warn('Scene stays still:', s.name, e); }   // the still picture is already there
}
const watch = new IntersectionObserver(list => { for (const e of list) { const s = slots.find(s => s.section === e.target); s.near = e.isIntersecting; if (s.near) start(s); } wake(); }, { rootMargin: '120% 0px' });
// A phone's address bar changes the window's height while scrolling. The scenes keep theirs, so only a real change rebuilds one.
const size = s => `${s.el.clientWidth} ${s.el.clientHeight}`;
function resize() { if (!on) return; measure(); for (const s of slots) if (s.scene && s.size !== size(s)) { s.size = size(s); s.scene.resize(); s.fresh = true; } wake(); }
function setup() {
  on = wants.matches; document.documentElement.classList.toggle('motion', on); document.documentElement.classList.toggle('moves', on && !!open);   // moves: the stripes run, no still picture
  if (on) { measure(); slots.forEach(s => watch.observe(s.section)); wake(); return; }
  watch.disconnect(); first.lead = 0; first.q = 0; open?.sweep(0); first.section.style.removeProperty('--clear'); for (const s of slots) { s.scene?.destroy(); s.scene = null; s.state = 'idle'; s.section.classList.remove('live'); }
}
addEventListener('scroll', wake, { passive: true });
new ResizeObserver(() => resize()).observe(document.body);
addEventListener('resize', resize, { passive: true });
// light to dark while the page is open: what the scenes painted has to be painted again
// the other look's screens are let go: fourteen of them at full size are too much for a phone
const tidy = () => { const keep = new Set(slots.flatMap(s => s.scene ? pictures(s, isDark()).map(([, k]) => k) : [])); for (const k in here) if (!keep.has(k)) { delete here[k]; delete loaded[k]; } };
const paint = s => { take(s); s.scene.resize(); s.fresh = true; wake(); };
addEventListener('look', () => { for (const s of slots) if (s.scene) { paint(s); const dark = isDark(); if (pictures(s, dark).some(([, k]) => !here[k])) fetchAll(s, dark).then(() => { if (s.scene && dark === isDark()) paint(s); }, () => {}); } });
// the switch is about to be used: have the screens of what is in view ready, so the phone turns with the page
addEventListener('look-soon', e => { for (const s of slots) if (s.scene) { const r = s.el.getBoundingClientRect(), all = fetchAll(s, e.detail.dark); all.catch(() => {}); if (r.top < innerHeight && r.bottom > 0) e.detail.wait.push(all); } });
addEventListener('look', () => setTimeout(tidy, 1500));
wants.addEventListener('change', setup); setup();
