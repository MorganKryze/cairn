// The two cookies a page writes for itself. The pre-paint script in <head>
// hides a dismissed note before first render; this wires its button.
//
// The other is the language pinned from the switcher, whose links carry
// ?choose. cairn's server turns that into the locale cookie and redirects the
// query away, so a page it serves never sees one. A static host hands the page
// the query as it came, and this writes the cookie the export's root page reads.
(() => {
  const secure = location.protocol === 'https:' ? '; secure' : '';
  // scoped to the mount point, so a sub-path install does not write across
  // the whole domain (data-base mirrors -base-path)
  const path = (document.documentElement.dataset.base || '') + '/';

  if (new URLSearchParams(location.search).has('choose')) {
    document.cookie = `locale=${document.documentElement.lang}; path=${path}; max-age=31536000; samesite=lax${secure}`;
    history.replaceState(null, '', location.pathname + location.hash);
  }

  const x = document.getElementById('about-x');
  if (!x) return;
  x.hidden = false;
  x.addEventListener('click', () => {
    const root = document.documentElement;
    const h = root.getAttribute('data-about') || 'off';
    document.cookie = `about=${h}; path=${path}; max-age=31536000; samesite=lax${secure}`;
    // The button goes with the note, and a focused element that leaves the
    // page drops focus back to the top of it. <main> takes it instead, so the
    // next Tab lands on what followed the note.
    const hide = () => {
      const had = document.activeElement === x;
      root.setAttribute('data-noabout', '');
      const main = document.getElementById('main');
      if (had && main) { main.tabIndex = -1; main.focus({ preventScroll: true }); }
    };
    const note = x.closest('.about');
    if (!note || !note.animate) return hide();
    // Fade, then close the gap, so the page below rises into the space rather
    // than jumping up by the note's height. Every box edge goes to zero, which
    // is what display:none leaves, so the last frame and the hidden note lay
    // out the same. Reduced motion keeps the fade and drops the travel.
    const fade = note.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out', fill: 'forwards' });
    let done = fade;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const cs = getComputedStyle(note);
      const edges = ['height', 'paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth', 'marginTop', 'marginBottom'];
      const from = {};
      const to = {};
      for (const k of edges) { from[k] = cs[k]; to[k] = '0px'; }
      note.style.overflow = 'hidden';
      done = note.animate([from, to], { duration: 280, easing: 'cubic-bezier(.77, 0, .175, 1)', fill: 'forwards' });
    }
    done.finished.then(() => {
      hide();
      note.getAnimations().forEach((a) => a.cancel());
      note.style.overflow = '';
    });
  }, { once: true });
})();
