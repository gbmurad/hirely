Hirely's website: plain HTML, CSS and a little JavaScript. No build step, no framework, no trackers, no cookies, nothing loaded from other companies.

- `index.html`, `privacy.html`, `terms.html`, `support.html`; one stylesheet, `css/site.css`
- `js/site.js` reads the scrolling and gives each scene a number from 0 to 1; the scenes are in `js/scenes/`
- Without JavaScript, or with reduced motion, every page is complete as it stands in the HTML
- All links are relative. The site's own address stands in one place, at the top of `index.html`

To look at it: `python3 -m http.server 8000` in this folder.
