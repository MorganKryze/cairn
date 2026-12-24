// An exported site has no server behind it to poll the monitor, so the
// visitor's browser reads it: a Gatus or a Kuma status page, published and
// open to this origin (CORS, or the same domain). The verdicts mirror
// src/internal/status, gatus.go and kuma.go, and both are held to the same
// fixture in src/internal/status/testdata.
//
// The pills are cloned from a <template> the page carries, rendered by cairn
// in the page's language. Only attributes are set here, never markup built
// from a string, so nothing the monitor answers can become HTML.
(function () {
  var me = document.currentScript.dataset;
  var tpl = document.getElementById('status-pills');
  // A 404 page carries the template and no slot: nothing to ask the monitor for.
  if (!tpl || !document.querySelector('.status-slot')) return;
  var every = (Number(me.poll) || 60) * 1000;

  function get(addr) {
    return fetch(addr, { credentials: 'omit', cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }

  // Keyed by endpoint name, which is the service id; the last result decides.
  function gatus() {
    return get(me.url + '/api/v1/endpoints/statuses').then(function (list) {
      var out = {};
      list.forEach(function (e) {
        var r = e.results || [];
        if (!r.length) return;
        out[String(e.name).toLowerCase()] = { level: r[r.length - 1].success ? 'up' : 'down', key: e.key || '' };
      });
      return out;
    });
  }

  // Two documents joined on the monitor id. Pending (2) is left out, the way
  // a monitor nobody has looked at yet is; 1 is up, 3 maintenance, the rest
  // down. A page with no monitor at all is an error, not an empty verdict.
  function kuma() {
    var base = me.url + '/api/status-page/';
    var slug = encodeURIComponent(me.slug || '');
    return Promise.all([get(base + slug), get(base + 'heartbeat/' + slug)]).then(function (a) {
      var out = {};
      var seen = 0;
      var beats = (a[1] && a[1].heartbeatList) || {};
      (a[0].publicGroupList || []).forEach(function (g) {
        (g.monitorList || []).forEach(function (m) {
          seen++;
          var h = beats[String(m.id)];
          if (!h || !h.length) return;
          var st = h[h.length - 1].status;
          if (st === 2) return;
          out[String(m.name).toLowerCase()] = { level: st === 1 ? 'up' : st === 3 ? 'maintenance' : 'down', key: '' };
        });
      });
      if (!seen) throw new Error('no monitor on the status page');
      return out;
    });
  }

  function pill(slot, level, key) {
    var src = tpl.content.querySelector('[data-level="' + level + '"]');
    if (!src) return null;
    var el = src.cloneNode(true);
    el.removeAttribute('data-level');
    if (el.tagName === 'A') {
      // Gatus names a page per endpoint; Kuma has one page for the set.
      el.href = me.provider === 'gatus' ? me.base + '/endpoints/' + encodeURIComponent(key || slot.dataset.key) : me.base;
      el.setAttribute('aria-label', slot.dataset.name + el.dataset.a11y);
      el.removeAttribute('data-a11y');
    }
    return el;
  }

  // statuses null: the monitor did not answer, every pill is unknown. An
  // answer that names nobody is the same. Otherwise a service the monitor
  // does not know gets no pill, as on the server.
  function draw(statuses) {
    var none = !statuses || !Object.keys(statuses).length;
    document.querySelectorAll('.status-slot[data-status]').forEach(function (slot) {
      var st = none ? { level: 'unknown', key: '' } : statuses[slot.dataset.status];
      var el = st ? pill(slot, st.level, st.key) : null;
      var now = slot.firstElementChild;
      if ((now ? now.outerHTML : '') === (el ? el.outerHTML : '')) return;
      // A pill is a link: pulling it out from under the keyboard drops focus
      // to the top of the document mid-read.
      if (now && now.contains(document.activeElement)) return;
      slot.replaceChildren();
      if (el) slot.appendChild(el);
    });
  }

  function refresh() {
    (me.provider === 'kuma' ? kuma() : gatus()).then(draw, function () {
      draw(null);
    });
  }

  refresh();
  setInterval(function () {
    if (!document.hidden) refresh();
  }, every);
})();
