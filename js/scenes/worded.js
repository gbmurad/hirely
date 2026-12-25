// Puts the page's own words beside a scene: one text hands over to the next, never two at once.
import * as apply from './apply.js';
import * as resumes from './resumes.js';
import { captionState } from './motion-core.js';
function worded(scene, changes) {
  return (el, { images }) => {
    const place = el.querySelector('.mount'), says = [...el.querySelectorAll('.say')], it = scene.mount(place, { images });
    return { resize: it.resize, draw(p) {
      it.draw(p);
      captionState(p, changes, says.length).forEach((c, i) => { says[i].style.opacity = c.opacity.toFixed(3); says[i].style.transform = `translate3d(0,${c.y.toFixed(2)}px,0)`; });
    }, destroy() { it.destroy(); for (const s of says) s.style.cssText = ''; } };
  };
}
// pick a job · tap Auto Apply, the letter writes itself · read it · Hirely sends it
export const mountApply = (el, { images }) => worded(apply, [[.15, .21], [.35, .41], [.45, .53]])(el, { images: { ...images, jobs: images.cards } });
export const mountResumes = worded(resumes, [[.37, .45], [.7, .78]]);
