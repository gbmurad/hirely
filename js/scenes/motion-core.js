// Shared geometry only at module scope. Safe to import in Node: no DOM, I/O or clocks.
export const BLUE = '#1662E0';
export const clamp = v => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));
export const mix = (a, b, t) => a + (b - a) * t;
export const phase = (p, a, b) => clamp((p - a) / (b - a));
// Beta(2,4) integral: zero velocity at both ends, early acceleration, long landing.
export function ease(p, a = 0, b = 1) {
  const t = phase(p, a, b);
  return 1 - (1 - t) ** 4 * (1 + 4 * t);
}
export const pulse = (p, a, b) => Math.sin(Math.PI * ease(p, a, b)) ** 2;
export const radians = d => d * Math.PI / 180;
export function poseTrack(p, keys) {
  let i = 0;
  while (i < keys.length - 2 && p > keys[i + 1].p) i++;
  const a = keys[i], b = keys[i + 1], t = ease(p, a.p, b.p);
  return Object.fromEntries(Object.keys(a).filter(k => k !== 'p').map(k => [k, mix(a[k], b[k], t)]));
}
// CSS order: translate3d, rotateZ, rotateY, rotateX. Positive z approaches the eye.
export function corners(o, perspective = 1200, origin = [o.x, o.y]) {
  const [sx, cx, sy, cy, sz, cz] = [Math.sin(radians(o.rx)), Math.cos(radians(o.rx)),
    Math.sin(radians(o.ry)), Math.cos(radians(o.ry)), Math.sin(radians(o.rz)), Math.cos(radians(o.rz))];
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]) => {
    const x = u * o.w / 2, y = v * o.h / 2;
    const xx = x * cy + y * sx * sy, yy = y * cx, zz = -x * sy + y * sx * cy + o.z;
    const xx2 = xx * cz - yy * sz + o.x, yy2 = xx * sz + yy * cz + o.y;
    const k = perspective / (perspective - zz);
    return [origin[0] + (xx2 - origin[0]) * k, origin[1] + (yy2 - origin[1]) * k];
  });
}
export function bounds(points) {
  return {left: Math.min(...points.map(p => p[0])), right: Math.max(...points.map(p => p[0])),
    top: Math.min(...points.map(p => p[1])), bottom: Math.max(...points.map(p => p[1]))};
}
export function captionState(p, changes, count) {
  const slide=(a,b)=>{const u=phase(p,a,b);return u*u*(3-2*u);};
  return Array.from({length:count}, (_,i) => {
    const previous=changes[i-1],next=changes[i];
    const enter=previous?slide((previous[0]+previous[1])/2,previous[1]):1;
    const exit=next?slide(next[0],(next[0]+next[1])/2):0;
    return {opacity:enter*(1-exit),y:18*(1-enter)-18*exit};
  });
}
export function element(tag, className, parent) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (parent) parent.append(el);
  return el;
}
export function makeCaptions(parent, eyebrow, lines) {
  const box = element('div', 'scene-copy', parent);
  const label = element('p', 'scene-eyebrow', box); label.textContent = eyebrow;
  const well = element('div', 'scene-copy-well', box);
  const nodes = lines.map(line => { const h = element('h2', '', well); h.textContent = line; return h; });
  return {box, nodes};
}
export function updateCaptions(captions, states, box) {
  Object.assign(captions.box.style, {left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`});
  captions.nodes.forEach((el,i) => {
    el.style.opacity = states[i].opacity;
    el.style.transform = `translate3d(0,${states[i].y}px,0)`;
    el.setAttribute('aria-hidden', String(states[i].opacity < .5));
  });
}
export function canvasSize(canvas, w, h, density) {
  canvas.width = Math.round(w * density); canvas.height = Math.round(h * density);
  canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  return ctx;
}
export function transform(el, o) {
  el.style.transform = `translate3d(${o.x-o.w/2}px,${o.y-o.h/2}px,${o.z}px) rotateZ(${o.rz}deg) rotateY(${o.ry}deg) rotateX(${o.rx}deg)`;
  el.style.opacity = o.opacity ?? 1;
}
export function rounded(g,x,y,w,h,r,fill) {
  g.beginPath(); g.roundRect(x,y,w,h,r); if(fill){g.fillStyle=fill;g.fill();}
}
// images is a map of decoded HTMLImageElement/ImageBitmap values, owned by the host.
export function imageSize(img) {return [img.naturalWidth || img.width, img.naturalHeight || img.height];}
export function sourceImage(g,img,rect,dest) {
  if (!img) return;
  const [iw,ih] = imageSize(img);
  const [x,y,w,h] = rect || [0,0,iw,ih];
  g.drawImage(img,x,y,w,h,...dest);
}
export function reducedList(el, steps, images) {
  const root = element('div','scene-stills',el);
  for (const step of steps) {
    const article = element('article','',root), h = element('h2','',article);
    h.textContent = step.title;
    const text = element('p','',article); text.textContent = step.description;
    const source = images[step.image];
    if(source) {
      const picture=element('canvas','',article);
      const [w,h]=step.crop?step.crop.slice(2):imageSize(source);
      const g=canvasSize(picture,360,360*h/w,Math.min(2,globalThis.devicePixelRatio||1));
      sourceImage(g,source,step.crop,[0,0,360,360*h/w]);picture.setAttribute('role','img');picture.setAttribute('aria-label',step.alt);
    }
  }
  return {draw(){},resize(){},destroy(){root.remove();}};
}
