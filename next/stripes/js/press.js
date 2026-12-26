// Presses and page changes, for all four pages. Loaded in the head, before anything is drawn, so a page change can start with the first frame.
// Without this file every link still works and the pages simply open.
(() => {
  const HOLD = 120, TAPS = 'a[href], button, summary', root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = ms => new Promise(ok => setTimeout(ok, ms)), now = () => performance.now();
  const place = url => url.origin + url.pathname.replace(/index\.html$/, '');

  // Down with the finger, up on a spring. Even a quick tap stays down long enough to be seen.
  let held = null;
  const press = (el, id) => { if (held?.el !== el) release(); held = { el, id, since: now(), inside: true }; el.classList.add('down'); };
  async function release() {
    const h = held; if (!h) return; held = null;
    if (h.inside) await wait(HOLD - (now() - h.since));
    if (held?.el !== h.el) h.el.classList.remove('down');
  }
  addEventListener('pointerdown', e => { const el = e.button === 0 && e.target.closest?.(TAPS); if (el) press(el, e.pointerId); }, { passive: true });
  addEventListener('pointermove', e => {   // sliding off lets it come up, sliding back presses it again
    if (!held || held.id !== e.pointerId) return;
    const b = held.el.getBoundingClientRect(), near = 12, inside = e.clientX > b.left - near && e.clientX < b.right + near && e.clientY > b.top - near && e.clientY < b.bottom + near;
    if (inside !== held.inside) { held.inside = inside; held.el.classList.toggle('down', inside); }
  }, { passive: true });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => { if (held?.id === e.pointerId) { if (type === 'pointercancel') held.inside = false; release(); } }, { passive: true });
  addEventListener('keydown', e => { const el = document.activeElement; if (!e.repeat && el?.matches?.(TAPS) && (e.key === 'Enter' || (e.key === ' ' && !el.matches('a')))) press(el, 'key'); });
  addEventListener('keyup', () => { if (held?.id === 'key') release(); });
  addEventListener('blur', () => release());
  addEventListener('pageshow', () => { leaving = false; for (const el of document.querySelectorAll('.down')) el.classList.remove('down'); });

  // Links inside a page glide. Any touch, wheel or key takes over at once.
  function glide(to) {
    const from = scrollY, way = to - from; if (calm.matches || Math.abs(way) < 2) return scrollTo({ top: to, behavior: 'instant' });
    const long = Math.min(1100, 620 + Math.abs(way) * .32), start = now(); let on = true;
    const stop = () => { on = false; for (const t of ['wheel', 'touchstart', 'keydown']) removeEventListener(t, stop); };
    for (const t of ['wheel', 'touchstart', 'keydown']) addEventListener(t, stop, { passive: true });
    requestAnimationFrame(function step() {
      if (!on) return; const t = Math.min(1, (now() - start) / long), e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      scrollTo({ top: from + way * e, behavior: 'instant' }); if (t < 1) requestAnimationFrame(step); else stop();
    });
  }

  let leaving = false;
  addEventListener('click', async e => {
    const a = e.target.closest?.('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.classList.contains('skip')) return;
    const url = new URL(a.href), here = place(url) === place(location);
    e.preventDefault(); if (leaving) return;
    if (!a.classList.contains('down')) { press(a, 'click'); release(); }   // opened by a screen reader: the same press
    const goal = here && (url.hash ? document.getElementById(url.hash.slice(1)) : document.body);
    if (goal) {
      await wait(HOLD * .6); glide(url.hash ? (goal.closest('.scene')?.querySelector(goal.dataset.top || null) || goal).getBoundingClientRect().top + scrollY : 0);
      if (url.hash) { goal.tabIndex = -1; goal.focus({ preventScroll: true }); }
      return;
    }
    leaving = true; const box = a.getBoundingClientRect(), x = e.clientX || box.left + box.width / 2;
    try { sessionStorage.way = (x < innerWidth / 2 ? 'left' : 'right') + ' new'; } catch {}
    await wait(HOLD); location.href = a.href; setTimeout(() => { leaving = false; }, 1500);
  });

  // The new page slides in from the side of the tap, like a sheet of paper. Going back, that sheet slides off again.
  addEventListener('pagereveal', e => {
    const vt = e.viewTransition; if (!vt || calm.matches) return;
    let [side, fresh] = ['right', '']; try { [side, fresh] = (sessionStorage.way || 'right').split(' '); sessionStorage.way = side; } catch {}
    const turn = window.navigation?.activation, on = turn?.from && turn.entry.index > turn.from.index;   // the browser's Forward button brings the sheet in again
    root.dataset.way = side; if (!fresh && !on) root.dataset.back = '';
    vt.ready.catch(() => {});   // a hidden page skips the change and simply opens
    vt.finished.catch(() => {}).finally(() => { delete root.dataset.way; delete root.dataset.back; });
  });

  // The other pages are small. They are fetched once this one is done, so nobody waits for them.
  addEventListener('load', () => (window.requestIdleCallback || setTimeout)(() => {
    if (navigator.connection?.saveData) return;
    for (const url of new Set([...document.querySelectorAll('.bar a[href], .foot a[href]')].map(a => a.href))) if (place(new URL(url)) !== place(location)) fetch(url, { priority: 'low' }).catch(() => {});
  }));
})();
