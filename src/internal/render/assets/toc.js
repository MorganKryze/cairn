(() => {
  const toc = document.querySelector('.toc');
  if (!toc) return;

  const links = new Map();
  // html/template percent-encodes accented category ids in href
  for (const a of toc.querySelectorAll('a')) links.set(decodeURIComponent(a.hash).slice(1), a);
  const sections = Array.from(document.querySelectorAll('.cat'));
  let current;

  // A row that scrolls sideways has to say so. Left to itself it can cut a chip
  // exactly at the edge and read as a complete list, which is how a reader
  // misses two thirds of the categories. The edge with more behind it fades.
  //
  // Measured from the rectangles rather than from scrollLeft: that value is
  // negative in a right-to-left page in some engines and positive in others,
  // and what the fade needs is the physical side either way.
  const rail = toc.querySelector('ul');
  const edges = () => {
    const r = rail.getBoundingClientRect();
    let left = false, right = false;
    for (const li of rail.children) {
      const b = li.getBoundingClientRect();
      if (b.right < r.left + 1) left = true;
      if (b.left > r.right - 1) right = true;
    }
    const v = [left && 'left', right && 'right'].filter(Boolean).join(' ');
    if (v) rail.setAttribute('data-more', v); else rail.removeAttribute('data-more');
    // The rail above 88rem scrolls the other way, on .toc itself, under a
    // short window: the same fade, on the edge with links behind it. Below
    // 88rem .toc does not scroll, so it never carries one.
    const top = toc.scrollTop > 1;
    const bottom = toc.scrollTop + toc.clientHeight < toc.scrollHeight - 1;
    const w = [top && 'top', bottom && 'bottom'].filter(Boolean).join(' ');
    if (w) toc.setAttribute('data-more', w); else toc.removeAttribute('data-more');
  };
  rail.addEventListener('scroll', edges, { passive: true });
  toc.addEventListener('scroll', edges, { passive: true });
  addEventListener('resize', edges, { passive: true });
  edges();

  // The current link brought inside the rail's box, by the least that does it
  // and clear of the fade, which scroll-padding measures. .toc is scrolled
  // itself: scrollIntoView would scroll the window too, and below 88rem drag
  // the page up to the chip row.
  const reveal = (a) => {
    if (toc.scrollHeight <= toc.clientHeight + 1) return;
    const cs = getComputedStyle(toc);
    const box = toc.getBoundingClientRect(), l = a.getBoundingClientRect();
    const top = box.top + (parseFloat(cs.scrollPaddingTop) || 0);
    const bottom = box.bottom - (parseFloat(cs.scrollPaddingBottom) || 0);
    if (l.top < top) toc.scrollTop += l.top - top;
    else if (l.bottom > bottom) toc.scrollTop += l.bottom - bottom;
  };
  // A window made shorter shrinks the box round a current link that stays put.
  addEventListener('resize', () => { if (current) reveal(current); }, { passive: true });
  // Tab into a link half under the rail's edge: Chromium scrolls it clear,
  // WebKit leaves its ring cut by the box, so the rail does it itself.
  toc.addEventListener('focusin', (e) => { if (e.target.matches('a')) reveal(e.target); });

  const spy = () => {
    const visible = sections.filter(s => !s.hidden);
    // Nothing until a section has actually crossed: at the top of the page the
    // reader is in the tagline and the note, not in the first category, and
    // marking it there says they are somewhere they are not.
    let active = null;
    for (const s of visible) {
      if (s.getBoundingClientRect().top <= innerHeight * 0.4) active = s;
    }
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
      active = visible[visible.length - 1];
    }
    const next = active && links.get(active.getAttribute('aria-labelledby'));
    if (next === current) return;
    if (current) current.removeAttribute('aria-current');
    if (next) { next.setAttribute('aria-current', 'true'); reveal(next); }
    current = next;
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { spy(); ticking = false; });
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });

  // search hides sections; mirror that on their trail entries
  const mo = new MutationObserver(() => {
    for (const s of sections) {
      const a = links.get(s.getAttribute('aria-labelledby'));
      if (a) a.parentElement.hidden = s.hidden;
    }
    edges();
    spy();
  });
  for (const s of sections) mo.observe(s, { attributes: true, attributeFilter: ['hidden'] });

  spy();
})();

// A screenshot strip on a phone says it continues the way the trail does: the
// side with more picture behind it fades. Its own block, since the trail's
// returns early on a page without a trail, and a detail page has none. The
// strip is always left to right, so scrollLeft reads the same in every engine
// here, unlike in the trail.
//
// Chromium and Firefox make a strip that scrolls a Tab stop of its own; WebKit
// does not, and a keyboard there went from the status pill straight to the
// link under the strip, never able to scroll it. So the strip is a stop while
// it scrolls and only then: a wide screen, where nothing scrolls, does not
// stop on every screenshot.
for (const strip of document.querySelectorAll('.shot-scroll')) {
  const edges = () => {
    const left = strip.scrollLeft > 1;
    const right = strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 1;
    const v = [left && 'left', right && 'right'].filter(Boolean).join(' ');
    if (v) strip.setAttribute('data-more', v); else strip.removeAttribute('data-more');
    if (strip.scrollWidth > strip.clientWidth) strip.tabIndex = 0; else strip.removeAttribute('tabindex');
  };
  strip.addEventListener('scroll', edges, { passive: true });
  addEventListener('resize', edges, { passive: true });
  edges();
}
