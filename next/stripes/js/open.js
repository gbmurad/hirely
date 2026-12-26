// The first screen: live stripes, and the big blue curve that sweeps over them when the scrolling starts and brings in
// the first scene. One light pass, no textures: every pixel works out which stripe it is in. Lengths are in units: the
// width of a phone, or a good half of a wide window. Outside the curve the picture is solid; inside it only the curve's
// own blue is painted and the rest is clear, so the scene itself shows through.
const SHADER = `#version 300 es
precision highp float;
uniform vec2 size;    // the window, in units
uniform float px;     // one pixel, in units
uniform float t;      // seconds since the page opened
uniform float morph;  // 0 the stripes, 1 all swept away
uniform float light;  // 0 dark, 1 light
uniform vec3 logo;    // middle of the logo and its width
uniform vec4 words;   // middle of the words and half their size
uniform float goal;   // 0, or how far the curve goes at the end of the page, where its blue stays and becomes the app's blue tile
out vec4 o;
const vec2 PIVOT = vec2(-.42, -.10);   // the middle of all the curves
const vec3 NIGHT = vec3(.010, .020, .062);
const vec3 BLUE = vec3(.086, .384, .878);

// x along the curve, 0 bottom left to 1 top right. y across it, counted in stripes.
vec2 lanes(vec2 p) {
  vec2 c = p - PIVOT;
  float a = 1. - clamp((atan(c.y, c.x) + .12) / 1.62, 0., 1.);
  float middle = 1.33 - .30 * a + .030 * sin(a * 3.4 - t * .33);
  float wide = mix(.155, .215, smoothstep(.0, .6, a)) * (1. + .09 * sin(a * 2.4 + t * .27));
  float across = (length(c) - middle) / wide;
  across += .28 * sin(across * .9 + a * 1.5 + t * .41);
  return vec2(a, across - t * .19 - 1.1 * (1. - exp(-t * 2.4)) - 1.3 * morph * morph * (3. - 2. * morph));
}
// how far the curve has come. js/open.js cuts the words along the same line.
float front() { if (goal > 0.) return mix(length(PIVOT) - .01, goal, morph); float x = clamp((morph - .03) / .93, 0., 1.); return mix(length(PIVOT) - .01, length(size - PIVOT) + .02, x * (.5 + x * (.8 - .3 * x))); }

// eleven stripes, then again: blue, light blue, one coral
vec3 paint(float id) {
  float k = mod(id, 11.);
  if (light > .5) return k == 8. ? vec3(1., .38, .25) : k == 1. || k == 6. ? vec3(.20, .58, 1.) : k == 5. || k == 10. ? vec3(.10, .68, 1.) : BLUE;
  return k == 8. ? vec3(1., .45, .32) : k == 1. || k == 6. ? vec3(.43, .70, 1.) : k == 5. || k == 10. ? vec3(.24, .72, 1.) : BLUE;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x * px, size.y - gl_FragCoord.y * px), q = lanes(p);
  float soft = length(vec2(lanes(p + vec2(px, 0.)).y, lanes(p + vec2(0., px)).y) - q.y) * 1.2;   // one pixel, in stripes
  float id = floor(q.y), back = 1. - (q.y - id);                                                 // 0 at the sharp edge

  // each stripe shoots in along the curve with a pointed tip, and runs out to a point round the logo
  float n = fract(sin(id * 12.99) * 43758.5);
  float full = clamp((1.45 * (1. - pow(1. - clamp((t - .05 - .22 * n) / .72, 0., 1.), 4.)) - q.x) / .34, 0., 1.);
  float near = length((p - logo.xy) * vec2(1., .95)) * .273 / logo.z;
  float slim = light > .5 ? smoothstep(.165, .70, near) : 1.;
  float x = back / max(full * mix(.62, 1., n) * slim, .001);
  float edge = smoothstep(0., soft, back) * step(.001, full), body = pow(clamp(1. - x, 0., 1.), 1.7), sheen = .5 + .5 * sin(q.x * 5.2 + id * 2.1 - t * .62);

  // calm where words stand
  vec2 away = max(abs(p - words.xy) - words.zw, 0.);
  float calm = smoothstep(.02, .36, length(away));
  vec3 c = paint(id), col;
  if (light > .5) {   // full color at the edge, then through a brighter tone straight into white
    float ink = clamp(body * (.72 + .50 * sheen) + exp(-x * 14.) * .40, 0., 1.) * edge * mix(.055, 1., calm);
    vec3 thin = min(c * vec3(.9, 1., 1.) + vec3(0., .13, .13), 1.);
    col = mix(vec3(1.), mix(mix(thin, c, ink), c * vec3(.94, .80, .97), exp(-x * 9.) * .8), ink);
  } else {            // every stripe sinks into blue
    vec3 far = mix(c, vec3(.10, .24, .86), .85);
    col = (mix(far, c, smoothstep(.12, .80, body * (.35 + .9 * sheen))) * body * (.34 + .78 * sheen) + mix(c, vec3(1.), .55) * exp(-x * 17.) * (.25 + .75 * sheen) * .75) * edge;
    col = NIGHT + col * mix(.10, 1., calm) * mix(.16, 1., smoothstep(.12, .42, near));
  }
  float a = 1.;
  if (morph > 0.) {   // the curve: one very wide blue stripe that runs out into the scene behind it
    float d = front() - length(p - PIVOT), over = smoothstep(-px, px, d), late = 1. - smoothstep(.70, 1., morph), lead = (1. - smoothstep(.55, 1.15, d)) * late, e = max(d, 0.);
    vec3 band;
    if (light > .5) band = mix(mix(vec3(.30, .66, 1.), mix(BLUE, vec3(.13, .47, 1.), exp(-e * 5.)), lead), vec3(.55, .86, 1.), .8 * exp(-e * 40.));
    else {
      band = mix(mix(vec3(.045, .200, .640), vec3(.085, .330, .880), exp(-e * 5.)), vec3(.62, .87, 1.), .92 * exp(-e * 34.));
      col += vec3(.09, .30, .78) * exp(min(d, 0.) * 9.) * .50 * smoothstep(0., .10, morph) * late;
    }
    if (goal > 0.) band = mix(mix(BLUE, vec3(.13, .47, 1.), .6 * exp(-e * 7.)), vec3(.60, .86, 1.), .85 * exp(-e * 36.) * (1. - smoothstep(.8, 1., morph)));
    col = mix(col, band, over); a = goal > 0. ? 1. : mix(1., lead, over);
  }
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5) - .5) / 255.;   // no bands in the dark
  o = vec4(clamp(col, 0., 1.) * a, a);
}`;
const PIVOT = [-.42, -.10], far = Math.hypot(...PIVOT), lim = x => Math.min(1, Math.max(0, x));
const reach = (morph, w, h) => { const x = lim((morph - .03) / .93), k = x * (.5 + x * (.8 - .3 * x)); return (far - .01) * (1 - k) + (Math.hypot(w - PIVOT[0], h - PIVOT[1]) + .02) * k; };

// el is .open. Gives back sweep(0..1), or null where the graphics chip can't be used; then the still picture stays.
// js/scenes/home.js uses the same stripes for the end of the page, without words: there el is .close and close(0..1, reach) moves the curve.
export function mount(el) {
  const canvas = el.querySelector('canvas'), text = el.querySelector('.open-words'), logo = el.querySelector('.open-h'), low = el.querySelector('.open-low');
  const g = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!g) return null;
  let asked = 0, goal = 0, at, W, H, unit, spots, seconds = 0, last = 0, frame = 0, morph = 0, seen = true, lost = false, sharp = 1, slow = 0;
  function build() {
    const program = g.createProgram();
    for (const [type, source] of [[g.VERTEX_SHADER, '#version 300 es\nin vec2 v; void main() { gl_Position = vec4(v, 0., 1.); }'], [g.FRAGMENT_SHADER, SHADER]]) { const s = g.createShader(type); g.shaderSource(s, source); g.compileShader(s); g.attachShader(program, s); }
    g.bindAttribLocation(program, 0, 'v'); g.linkProgram(program); if (!g.getProgramParameter(program, g.LINK_STATUS)) { console.warn('Stripes stay still:', g.getProgramInfoLog(program)); return false; }
    g.useProgram(program); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    at = Object.fromEntries(['size', 'px', 't', 'morph', 'light', 'logo', 'words', 'goal'].map(n => [n, g.getUniformLocation(program, n)])); return true;
  }
  if (!build()) return null;
  function measure() {
    W = el.clientWidth; H = el.clientHeight; if (!W || !H) return;
    unit = Math.max(Math.min(W, H / 1.7), W * .62);
    const dots = Math.min(2, devicePixelRatio || 1) * sharp; canvas.width = Math.round(W * dots); canvas.height = Math.round(H * dots); g.viewport(0, 0, canvas.width, canvas.height);
    // where things stand once they have arrived, so without the way they come in
    const place = e => { let x = 0, y = 0; for (let n = e; n && n !== el; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return [x + e.offsetWidth / 2, y + e.offsetHeight / 2, e.offsetWidth / 2, e.offsetHeight / 2].map(v => v / unit); };
    spots = { logo: place(logo), words: low ? place(low) : [9, 9, 0, 0] };
  }
  function draw() {
    if (lost || !W) return;
    g.uniform2f(at.size, W / unit, H / unit); g.uniform1f(at.px, W / unit / canvas.width); g.uniform1f(at.t, seconds); g.uniform1f(at.morph, morph); g.uniform1f(at.light, document.documentElement.dataset.look === 'dark' ? 0 : 1);
    g.uniform3f(at.logo, spots.logo[0], spots.logo[1], spots.logo[2] * 2); g.uniform4f(at.words, ...spots.words); g.uniform1f(at.goal, goal); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  const wake = () => { if (!frame && seen && morph < 1 && !document.hidden) frame = requestAnimationFrame(tick); else if (!frame) last = 0; };
  function tick(now) {
    frame = 0; const step = last ? now - last : 0; last = now; seconds += Math.min(100, step) / 1000; draw();
    // a chip that can't keep up gets fewer dots, once or twice; the edges stay soft, never jagged
    if (seconds > 1.5 && step > 24 && step < 100) { if (++slow > 40 && sharp > .6) { sharp *= .8; slow = 0; measure(); } } else if (slow) slow -= .5;
    wake();
  }
  function sweep(x) {
    asked = x; x += .4 * x * (1 - x);   // the curve answers the very first bit of scrolling
    morph = x; const cut = x > 0 ? `radial-gradient(circle at ${PIVOT[0] * unit}px ${PIVOT[1] * unit}px, transparent ${(reach(x, W / unit, H / unit) * unit - .5).toFixed(1)}px, #000 ${(reach(x, W / unit, H / unit) * unit + .5).toFixed(1)}px)` : '';
    text.style.webkitMaskImage = cut; text.style.maskImage = cut; el.style.pointerEvents = x > .5 ? 'none' : ''; canvas.style.visibility = x >= 1 ? 'hidden' : '';
    if (x < 1) { if (!frame) draw(); wake(); }
  }
  // far: a point the blue has to cover, in the window's own lengths. Gives back the circle that is blue by now.
  function close(x, [fx, fy]) { morph = x; goal = Math.hypot(fx / unit - PIVOT[0], fy / unit - PIVOT[1]) + .30; if (!frame) draw(); wake(); return { x: PIVOT[0] * unit, y: PIVOT[1] * unit, r: ((far - .01) * (1 - x) + goal * x) * unit }; }
  const again = () => { measure(); if (text) sweep(asked); draw(); }, size = new ResizeObserver(again);
  size.observe(el); document.fonts?.ready.then(again);
  new IntersectionObserver(l => { seen = l.at(-1).isIntersecting; wake(); }).observe(el);
  document.addEventListener('visibilitychange', () => { last = 0; wake(); }); addEventListener('look', draw);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; }); canvas.addEventListener('webglcontextrestored', () => { lost = !build(); again(); wake(); });
  text?.addEventListener('focusin', () => { if (morph > 0) scrollTo({ top: 0, behavior: 'instant' }); });   // reached with the keyboard after it was swept away
  measure(); draw(); el.classList.add('live'); wake();
  return { sweep, close, stop() { seen = false; size.disconnect(); cancelAnimationFrame(frame); g.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
