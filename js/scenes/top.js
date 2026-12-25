// The h at the top sinks back a little while the page scrolls away from it.
export function mount(el) {
  const h = el.querySelector('.stage-h');
  return { resize() {}, draw(p) { h.style.transform = `translate(-50%,-50%) translate3d(0,${(30 * p).toFixed(3)}%,0) rotate(${(5 * p).toFixed(3)}deg)`; }, destroy() { h.style.transform = ''; } };
}
