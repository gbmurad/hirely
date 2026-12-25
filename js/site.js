// The page owns the scrolling: one listener, one frame loop. Scenes only get p, 0 to 1, and draw it.
// Without this file, or with reduced motion, the page stands complete as it is in the HTML.
import { clamp } from './motion.js';
const wants = matchMedia('(prefers-reduced-motion: no-preference)');
// how to start each scene, and the pictures it needs first
const SCENES = {
  top: async () => (await import('./scenes/waves.js')).mountTop,
  apply: async () => (await import('./scenes/worded.js')).mountApply,
  resumes: async () => (await import('./scenes/worded.js')).mountResumes,
  jobs: async () => (await import('./scenes/jobs.js')).mount,
  end: async () => (await import('./scenes/waves.js')).mountEnd,
};
// whole app screens, drawn by the scenes at full size
const PICTURES = { apply: ['pick', 'cards', 'letter', 'send', 'pressing', 'checked', 'sent'], resumes: ['styles', 'letter'] }, loaded = {};
const picture = name => loaded[name] ??= new Promise((ok, no) => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), no); i.onerror = no; i.src = `img/screen-${name}.webp`; });
const slots = [...document.querySelectorAll('[data-scene]')].map(section => ({ section, name: section.dataset.scene, from: section.dataset.from || 'pin',
  el: section.querySelector('.pin') || section, start: 0, travel: 1, target: 0, p: 0, scene: null, state: 'idle', near: false }));
let frame = 0, before = 0, on = false;

function measure() {
  const y = scrollY, vh = innerHeight;
  for (const s of slots) {
    const top = s.section.getBoundingClientRect().top + y, h = s.section.offsetHeight;
    // pin: while it stands still · enter: from its first line in view until its last · leave: while it scrolls away
    [s.start, s.travel] = s.from === 'enter' ? [top - vh, h] : s.from === 'leave' ? [top, h] : [top, Math.max(1, h - s.el.offsetHeight)];
  }
}
function tick(now) {
  frame = 0; if (!on) return;
  const dt = before ? Math.min(64, now - before) : 16.7, k = 1 - Math.exp(-dt / 80), y = scrollY; let moving = false;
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

async function start(s) {
  if (s.state !== 'idle') return; s.state = 'busy';
  try {
    const mount = await SCENES[s.name](), images = {};
    await Promise.all([...s.el.querySelectorAll('img[data-name]')].map(async i => { i.loading = 'eager'; await i.decode(); images[i.dataset.name] = i; }));
    await Promise.all((PICTURES[s.name] || []).map(async n => { images[n] = await picture(n); }));
    if (!on) { s.state = 'idle'; return; }
    s.scene = mount(s.el, { images }); s.p = clamp((scrollY - s.start) / s.travel); s.fresh = true; s.state = 'on'; s.section.classList.add('live'); s.size = size(s); wake();
  } catch (e) { s.state = 'failed'; if (s.from === 'pin') s.section.classList.add('flat'); console.warn('Scene stays still:', s.name, e); }   // the still picture is already there
}
const watch = new IntersectionObserver(list => { for (const e of list) { const s = slots.find(s => s.section === e.target); s.near = e.isIntersecting; if (s.near) start(s); } wake(); }, { rootMargin: '120% 0px' });
// A phone's address bar changes the window's height while scrolling. The scenes keep theirs, so only a real change rebuilds one.
const size = s => `${s.el.clientWidth} ${s.el.clientHeight}`;
function resize() { if (!on) return; measure(); for (const s of slots) if (s.scene && s.size !== size(s)) { s.size = size(s); s.scene.resize(); s.fresh = true; } wake(); }
function setup() {
  on = wants.matches; document.documentElement.classList.toggle('motion', on);
  if (on) { measure(); slots.forEach(s => watch.observe(s.section)); wake(); return; }
  watch.disconnect(); for (const s of slots) { s.scene?.destroy(); s.scene = null; s.state = 'idle'; s.section.classList.remove('live'); }
}
addEventListener('scroll', wake, { passive: true });
new ResizeObserver(() => resize()).observe(document.body);
addEventListener('resize', resize, { passive: true });
// light to dark while the page is open: what the scenes painted has to be painted again
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { for (const s of slots) if (s.scene) { s.scene.resize(); s.fresh = true; } wake(); });
wants.addEventListener('change', setup); setup();
