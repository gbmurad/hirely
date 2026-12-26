// A row of pictures that scrolling runs through, such as the turning phone.
//
// The list (JSON) next to the pictures:
//   { "count": 60, "sizes": { "700": [450, 700], "1100": [707, 1100] }, "file": "{size}/{n}.webp",
//     "frames": [ { "corners": [[x, y], [x, y], [x, y], [x, y]], "radius": 0.06, "glass": 0.2 }, … ] }
// Corners are parts of the picture's width and height (0 to 1), from the screen's upper left, clockwise. n starts at 0.
//
// Order: the first picture, the last, the middle, then the middles between those. So however fast someone scrolls, a picture
// close to the right one is there, and it fills in. at(p) always returns a finished picture together with its own corners.
export function order(count) {
  const out = [0], seen = new Set(out), add = n => { if (!seen.has(n)) { seen.add(n); out.push(n); } };
  add(count - 1);
  for (let parts = 2; out.length < count; parts *= 2) for (let k = 1; k < parts; k += 2) add(Math.round(k / parts * (count - 1)));
  return out;
}
export function nearest(have, count, p) {
  const want = Math.round(Math.min(1, Math.max(0, p)) * (count - 1));
  for (let d = 0; d < count; d++) { if (have[want - d]) return want - d; if (have[want + d]) return want + d; }
  return -1;
}
export async function sequence(url, { height, lanes = 5, onpicture = () => {} } = {}) {
  const base = new URL(url, document.baseURI), list = await (await fetch(base)).json();
  // the smallest size that is sharp enough at this height on this screen, never more than one size
  const sizes = Object.keys(list.sizes).map(Number).sort((a, b) => a - b), need = height * Math.min(2, devicePixelRatio || 1);
  const size = sizes.find(s => s >= need * .8) ?? sizes.at(-1), have = Array(list.count), queue = order(list.count);
  let stopped = false;
  const one = n => new Promise((done, fail) => {
    const img = new Image(); img.decoding = 'async'; img.onerror = () => fail(new Error('missing picture ' + n));
    img.onload = () => img.decode().catch(() => {}).then(() => { have[n] = img; done(); });
    img.src = new URL(list.file.replace('{size}', size).replace('{n}', n), base).href;
  });
  await one(queue.shift());
  const lane = async () => { while (queue.length && !stopped) { try { await one(queue.shift()); if (!stopped) onpicture(); } catch { /* the nearest finished picture stands in */ } } };
  const all = Promise.all(Array.from({ length: lanes }, lane));
  return { size: list.sizes[size], all, at(p) { const n = nearest(have, list.count, p); return { n, img: have[n], ...list.frames[n] }; }, stop() { stopped = true; queue.length = 0; } };
}
