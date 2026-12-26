// Light and dark, for all four pages. Loaded in the head, before anything is drawn. The page follows the phone or computer
// until somebody uses the switch at the top right; that choice is kept on their own device and nowhere else.
(() => {
  const root = document.documentElement, system = matchMedia('(prefers-color-scheme: dark)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  root.classList.add('js'); if (!calm.matches) root.classList.add('moves');
  let chosen = null; try { chosen = localStorage.look; } catch {}
  const dark = () => chosen ? chosen === 'dark' : system.matches;
  // every rule and color tag that asks for light or dark gets the answer from here
  const asks = [], find = rules => { for (const r of rules) { if (r.media && /prefers-color-scheme/.test(r.media.mediaText)) asks.push([r.media, r.media.mediaText]); if (r.cssRules) find(r.cssRules); } };
  for (const s of document.styleSheets) try { find(s.cssRules); } catch {}
  const tags = [...document.querySelectorAll('meta[name=theme-color][media]')].map(m => [m, m.media]);
  const answer = (text, d) => text.replace(/\(prefers-color-scheme:\s*(\w+)\)/g, (_, w) => (w === 'dark') === d ? '(min-width: 0px)' : '(max-width: 0px)');
  function apply() {
    const d = dark(); root.dataset.look = d ? 'dark' : 'light'; root.style.colorScheme = root.dataset.look;
    for (const [m, text] of asks) m.mediaText = answer(text, d); for (const [m, text] of tags) m.media = answer(text, d);
    for (const b of document.querySelectorAll('.look')) b.setAttribute('aria-pressed', d);
    dispatchEvent(new Event('look'));
  }
  apply(); system.addEventListener('change', () => { if (!chosen) apply(); });
  addEventListener('storage', e => { if (e.key === 'look') { chosen = e.newValue; apply(); } });

  // The ink: the new look runs out of the switch, a wavy edge with drops ahead of it. Lengths as on a phone 440 wide, scaled to the window.
  const LONG = 800, DROPS = [[2.95, .02, 190, 14], [2.55, .05, 285, 22], [2.05, .02, 175, 10], [1.72, .04, 262, 17], [2.3, .03, 222, 20], [2.78, .06, 250, 11], [1.9, .15, 470, 25], [2.42, .14, 400, 12], [2.15, .22, 560, 16]];
  const clamp = x => Math.min(1, Math.max(0, x));
  function ink(t, cx, cy, W, H) {
    const most = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)), S = most / 960, e = .45 * t + .55 * t * t * (3 - 2 * t), r = 6 + 960 * 1.13 * e, a = Math.min(.17 * r, 30), { sin, cos, min, max, hypot, atan2 } = Math;
    const drops = DROPS.filter(d => t > d[1]).map(([way, t0, far, size]) => { const u = min((t - t0) / .3, 1), D = 10 + far * (1 - (1 - u) ** 3) + 26 * (t - t0); return [D * cos(way), D * sin(way), size * min(1, .35 + 1.1 * u)]; });
    const inside = (X, Y) => {   // below 0: covered
      const x = (X - cx) / S, y = (Y - cy) / S, R = hypot(x, y), th = atan2(y, x); let d = R - (r + a * (.5 * sin(5 * th + .6 + 2.2 * t) + .32 * min(1, r / 120) * sin(8 * th + 2.1 - 3 * t) + .22 * min(1, r / 260) * sin(13 * th + 4 + 2 * t)));
      for (const [dx, dy, size] of drops) { const c = hypot(x - dx, y - dy) - size, h = clamp(.5 + .5 * (c - d) / 15); d = c + (d - c) * h - 15 * h * (1 - h); }
      return d;
    };
    // walk along the edge on a fine net: corners 1 2 4 8, sides top 0, right 1, bottom 2, left 3
    const N = max(7, 9 * S * .8), nx = Math.ceil(W / N) + 3, ny = Math.ceil(H / N) + 3, v = new Float32Array(nx * ny), next = new Map(), spot = new Map();
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = i && j && i < nx - 1 && j < ny - 1 ? inside((i - 1) * N, (j - 1) * N) : 9;
    const WAYS = [, [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2], [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3]];
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const k = j * nx + i, [A, B, C, D] = [v[k], v[k + 1], v[k + nx + 1], v[k + nx]], ways = WAYS[(A < 0) + 2 * (B < 0) + 4 * (C < 0) + 8 * (D < 0)]; if (!ways) continue;
      const side = s => { const key = s === 0 ? 2 * k : s === 2 ? 2 * (k + nx) : s === 3 ? 2 * k + 1 : 2 * (k + 1) + 1;
        if (!spot.has(key)) { const [p, q] = [[A, B], [B, C], [D, C], [A, D]][s], f = p / (p - q); spot.set(key, s === 0 || s === 2 ? [(i + f - 1) * N, (j + (s === 2) - 1) * N] : [(i + (s === 1) - 1) * N, (j + f - 1) * N]); } return key; };
      for (let s = 0; s < ways.length; s += 2) next.set(side(ways[s]), side(ways[s + 1]));
    }
    let path = ''; const f = n => n.toFixed(1);
    while (next.size) { const loop = []; let k = next.keys().next().value; while (next.has(k)) { loop.push(spot.get(k)); const n = next.get(k); next.delete(k); k = n; }
      const mid = i => { const [p, q] = [loop[i], loop[(i + 1) % loop.length]]; return `${f((p[0] + q[0]) / 2)} ${f((p[1] + q[1]) / 2)}`; };
      path += `M${mid(0)}` + loop.map((_, i) => { const p = loop[(i + 1) % loop.length]; return `Q${f(p[0])} ${f(p[1])} ${mid((i + 1) % loop.length)}`; }).join('') + 'Z'; }
    return path || 'M0 0Z';
  }
  // The plain fade, for every case where the ink can't run: a sheet in the page's own color closes over it and opens again
  // with the look changed underneath. Given a color and a part, it only opens: for ink that was cut off halfway.
  const rest = ms => new Promise(ok => setTimeout(ok, ms)), paper = () => getComputedStyle(root).getPropertyValue('--page').trim();
  async function fade(change, color, part = 0) {
    const sheet = document.createElement('div'); sheet.className = 'cover'; sheet.style.background = color || SHEETS[dark() ? 'light' : 'dark'];
    const go = (from, to, ms) => { sheet.style.opacity = to; const a = sheet.animate([{ opacity: from }, { opacity: to }], { duration: ms, easing: 'ease-in-out' }); return Promise.race([a.finished.catch(() => {}), rest(ms + 400)]); };
    try {
      sheet.style.opacity = part; root.append(sheet);
      if (!part) { await go(0, 1, 150); change(); await new Promise(ok => { requestAnimationFrame(() => requestAnimationFrame(ok)); setTimeout(ok, 300); }); }
      await go(part || 1, 0, 220);
    } finally { sheet.remove(); }
  }
  const SHEETS = { light: '#ffffff', dark: '#0b0d12' };   // --page in css/site.css
  let busy = false;
  async function turn(button) {
    if (busy) return; busy = true;
    const before = chosen, next = dark() ? 'light' : 'dark', color = paper(), set = () => { chosen = next; try { localStorage.look = chosen; } catch {} apply(); };
    try {
      await soon();
      if (!document.startViewTransition || calm.matches) return await fade(set);
      const b = button.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, wet = p => root.style.setProperty('--ink-edge', `path("${p}")`);
      root.classList.add('ink'); wet('M0 0Z'); let over = false, t = 0, end = () => {};
      const vt = document.startViewTransition(set); vt.finished.catch(() => {}).then(() => { over = true; end(); });
      try { await vt.ready; } catch {   // the browser won't: put the old look back before anything is drawn, then fade
        await vt.updateCallbackDone.catch(() => {}); chosen = before; apply(); root.classList.remove('ink'); return await fade(set);
      }
      let last = null;   // one long pause must not make the ink skip ahead: it goes on where it was
      await new Promise(done => { end = done; requestAnimationFrame(function step(now) { t += Math.min(100, now - (last ?? now)) / LONG; last = now; if (t >= 1 || over) return done(); wet(ink(Math.max(t, .001), x, y, innerWidth, innerHeight)); requestAnimationFrame(step); }); });
      if (over && t < 1) return await fade(null, color, Math.max(.05, 1 - t));   // the window was turned or resized meanwhile
      wet(`M0 0H${innerWidth}V${innerHeight}H0Z`); vt.skipTransition(); await vt.finished.catch(() => {});
    } finally { root.classList.remove('ink'); root.style.removeProperty('--ink-edge'); busy = false; }
  }
  // the app's screens in the other look: whoever paints them (js/site.js) loads them before the ink starts
  const soon = () => { const wait = []; dispatchEvent(new CustomEvent('look-soon', { detail: { dark: !dark(), wait } })); return Promise.race([Promise.all(wait).catch(() => {}), rest(1200)]); };
  addEventListener('DOMContentLoaded', () => {
    for (const s of document.querySelectorAll('source[media]')) { const text = s.media; tags.push([s, text]); s.media = answer(text, dark()); }
    for (const b of document.querySelectorAll('.look')) { b.setAttribute('aria-pressed', dark()); b.addEventListener('pointerdown', soon); b.addEventListener('click', () => turn(b)); }
  });
})();
