// Puts the page's own words beside a scene: one text hands over to the next, never two at once.
import * as apply from './apply.js';
import * as resumes from './resumes.js';
import { words as applyWords, geometry } from './phone.js';
import { captionState } from './motion-core.js';
// how far down the longest text reaches, measured inside the scene
const end = (says, place) => Math.max(...says.map(e => { let y = e.offsetHeight; for (let n = e; n && n !== place.offsetParent; n = n.offsetParent) y += n.offsetTop; return y; })) - place.offsetTop;
function worded(scene, words, changes) {
  return (el, { images }) => {
    const place = el.querySelector('.mount'), says = [...el.querySelectorAll('.say')];
    const measure = () => {
      words.end = end(says, place); if (words !== applyWords) return;
      const { copy } = geometry(0, place.clientWidth, place.clientHeight); el.style.setProperty('--copy-x', copy.x + 'px'); el.style.setProperty('--copy-w', copy.w + 'px');   // words and phone stand as one centred pair
    }; measure();
    const it = scene.mount(place, { images });
    return { resize() { measure(); it.resize(); }, draw(p) {
      it.draw(p);
      captionState(p, changes, says.length).forEach((c, i) => { says[i].style.opacity = c.opacity.toFixed(3); says[i].style.transform = `translate3d(0,${c.y.toFixed(2)}px,0)`; });
    }, destroy() { it.destroy(); for (const s of says) s.style.cssText = ''; } };
  };
}
// pick a job · tap Auto Apply, the letter writes itself · read it · Hirely sends it
export const mountApply = (el, { images }) => worded(apply, applyWords, [[.16, .23], [.35, .405], [.48, .55]])(el, { images: { ...images, jobs: images.cards } });
export const mountResumes = worded(resumes, resumes.words, [[.37, .45], [.7, .78]]);
