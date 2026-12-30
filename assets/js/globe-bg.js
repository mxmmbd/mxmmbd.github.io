// Faint globe that always stays behind the content of Projects, Research and Work Experience.
// Hovering or focusing a card turns it to the card's data-place, with the same orange jump as on the home page.
// Opening a school card (data-school) also plays its campus there (campus-globe.js); hovering one only turns the globe.
// Opening a card keeps it there. A card without data-place leaves the globe where it is.
(() => {
  'use strict';
  const PLACES = { all: [38, -57], sc: [37.35, -121.96], ny: [40.81, -73.96], zh: [47.38, 8.54], rk: [47.14, 8.43], ch: [47.38, 8.54] };
  const MARKS = [PLACES.sc, PLACES.ny, PLACES.zh];
  const rm = matchMedia('(prefers-reduced-motion: reduce)');
  const cards = [...document.querySelectorAll('.card')];
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.id = 'globe-bg'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);

  const rad = Math.PI / 180, LAND = 480, ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const vec = ([a, o]) => [Math.cos(a * rad) * Math.cos(o * rad), Math.cos(a * rad) * Math.sin(o * rad), Math.sin(a * rad)];
  const angle = (p, q) => { const a = vec(p), b = vec(q); return Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))); };
  function between(p, q, k) { // along the great circle
    const w = angle(p, q); if (w < 1e-4) return q;
    const a = vec(p), b = vec(q), u = Math.sin((1 - k) * w) / Math.sin(w), v = Math.sin(k * w) / Math.sin(w), r = a.map((x, i) => u * x + v * b[i]);
    return [Math.atan2(r[2], Math.hypot(r[0], r[1])) / rad, Math.atan2(r[1], r[0]) / rad];
  }
  const facing = k => k === 'all' ? PLACES.all : [PLACES[k][0] - 7, PLACES[k][1]];

  let W = 0, H = 0, R = 0, X = 0, Y = 0, coast = null, raf = 0;
  let key = 'all', cur = PLACES.all, from = cur, to = cur, t0 = 0, dur = 0, hop = null, ball = null, last = null;

  function project([lat, lon], h = 0) {
    const p = lat * rad, d = (lon - cur[1]) * rad, p0 = cur[0] * rad, k = R * (1 + h);
    const x = k * Math.cos(p) * Math.sin(d), y = -k * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(d));
    const front = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(d) >= 0;
    return [X + x, Y + y, front || Math.hypot(x, y) > R];
  }
  function line(pts) { let pen = false; for (const q of pts) { const [x, y, v] = project(q); if (v) pen ? c.lineTo(x, y) : c.moveTo(x, y); pen = v; } }
  const grid = [];
  for (let o = -180; o < 180; o += 20) { const a = []; for (let l = -90; l <= 90; l += 3) a.push([l, o]); grid.push(a); }
  for (let l = -80; l <= 80; l += 20) { const a = []; for (let o = -180; o <= 180; o += 3) a.push([l, o]); grid.push(a); }
  function dot(x, y, r, fill, alpha) { c.globalAlpha = alpha; c.beginPath(); c.arc(x, y, r, 0, 7); if (fill) c.fill(); else c.stroke(); }

  function draw(now) {
    c.clearRect(0, 0, W, H);
    c.strokeStyle = '#191A17'; c.lineWidth = 1; c.lineJoin = 'round';
    c.globalAlpha = .08; c.beginPath(); grid.forEach(line); c.stroke();
    c.globalAlpha = .22; c.beginPath(); c.arc(X, Y, R, 0, 7); c.stroke();
    if (coast) { c.globalAlpha = .26; c.beginPath(); coast.forEach(line); c.stroke(); }
    for (const m of MARKS) { const [x, y, v] = project(m); if (v) dot(x, y, 6, false, .35); }
    c.strokeStyle = c.fillStyle = '#F45A19'; c.lineWidth = 1.4;
    if (hop) {
      const t = Math.min(1, (now - t0) / dur), k = ease(t), after = Math.min(1, Math.max(0, now - t0 - dur) / LAND);
      const at = q => [between(hop.a, hop.b, q), hop.h0 * (1 - q) + hop.high * Math.sin(Math.PI * q)];
      const n = Math.max(12, Math.round(hop.w / rad / 1.8));
      for (let i = 1; i < n && i / n <= k; i++) { const [x, y, v] = project(...at(i / n)); if (v) dot(x, y, 2, true, .6 * (1 - after) * i / n / Math.max(k, .01)); }
      const [p, h] = t < 1 ? at(k) : [hop.b, .07 * Math.abs(Math.sin(Math.PI * 2 * after)) * (1 - after)];
      ball = { p, h };
      const [x, y, v] = project(p, h); if (v) dot(x, y, 7 + 12 * h, true, .85);
      if (t >= 1) { const [bx, by] = project(hop.b); dot(bx, by, 8 + 34 * after, false, .7 * (1 - after)); }
    } else for (const m of key === 'all' ? MARKS : [PLACES[key]]) {
      const [x, y, v] = project(m); if (!v) continue;
      dot(x, y, W < 900 ? 5 : 7, true, W < 900 ? .4 : .5); // softer on phones, where more text sits on top
      if (key !== 'all') { c.setLineDash([3, 4]); dot(x, y, 18, false, .7); c.setLineDash([]); }
    }
    c.globalAlpha = 1;
  }
  function tick(now) {
    raf = 0;
    const t = Math.min(1, Math.max(0, (now - t0) / dur)), k = ease(t), d = ((to[1] - from[1] + 540) % 360) - 180;
    cur = [from[0] + (to[0] - from[0]) * k, from[1] + d * k];
    if (hop && now - t0 >= dur + LAND) { hop = null; ball = null; }
    draw(now);
    if (t < 1 || hop) raf = requestAnimationFrame(tick); else playCampus();
  }
  function go(k) {
    if (!PLACES[k] || k === key) return;
    const start = ball ? ball : last && { p: PLACES[last], h: 0 }, end = PLACES[k], w = start ? angle(start.p, end) : 0;
    key = last = k; cv.dataset.place = k; hop = null;
    to = facing(k);
    if (rm.matches) { ball = null; cur = to; draw(0); return; }
    from = cur; t0 = performance.now();
    if (w > 2 * rad) { dur = Math.min(1500, 850 + w / rad * 7); hop = { a: start.p, b: end, w, h0: start.h, high: Math.min(.42, .12 + w * .3) }; }
    else { ball = null; dur = Math.min(1200, 380 + Math.abs(to[1] - from[1]) * 12); }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    // centred behind the text column (60 px header above); on phones it runs slightly past both edges
    R = W < 900 ? Math.min(W * .62, H * .42) : Math.min(W * .34, (H - 60) * .48); X = Math.min(W, 1240) * .5; Y = 60 + (H - 60) / 2;
    placeCampus();
    if (!raf) draw(performance.now());
  }

  // what decides the place: the card under the pointer or focus, else the card opened last, else stay put
  let opened = [], wait = 0, target, over = null; // target = that card, over = the card under the pointer or focus
  let left = false; // the visitor has gone on to the cards above Education: plain hovering until they come back
  const soon = () => { clearTimeout(wait); wait = setTimeout(settle, 120); }; // ignore cards the pointer only crosses
  const later = card => { target = over = card; soon(); };
  const rest = () => { target = opened.at(-1); over = null; soon(); };

  // the campus of the school card opened last. It stays while the visitor is in Education, also when the other school is hovered
  let campus = null, box = null, loading = null;
  const isSchool = card => !!card && 'school' in card.dataset;
  const school = () => isSchool(opened.at(-1)) && !left ? opened.at(-1).dataset.place : null;
  const campusOn = () => !!campus && (campus.zoomed || campus.stage !== 'globe');
  // the campus that came along from the home page (transition.js): its picture stands in until the module draws
  let carried = window.CAMPUS_CARRIED;
  function dropShot() {
    if (!carried) return;
    carried = null; document.getElementById('campus-shot')?.remove();
    if (!campusOn()) document.documentElement.classList.remove('campus-on');
  }
  if (carried) { key = last = cv.dataset.place = carried; cur = from = to = facing(carried); loadCampus(); }
  function settle() {
    if (over) left = !isSchool(over);
    const s = school();
    if (campusOn()) { // when it has backed out, the 'globe' event comes back here
      if (campus.place !== s) { if (campus.zoomed) campus.hide(); } else if (!campus.zoomed) campus.show(s);
      return;
    }
    go(s || target && target.dataset.place);
    if (s) loadCampus();
    playCampus();
  }
  function playCampus() { // once the globe rests on the school
    const s = school();
    if (!campus || !s || campusOn() || raf || key !== s) return;
    campus.setView(s, { lat: cur[0], lon: cur[1] }); campus.show(s);
  }
  function placeCampus() { // same centre and radius as the globe
    if (!box) return;
    const w = R / .44;
    Object.assign(box.firstChild.style, { width: w + 'px', height: w + 'px', left: X - w / 2 + 'px', top: Y - w / 2 + 'px' });
  }
  function loadCampus() { // only when a school card is touched or opened
    if (loading) return;
    const js = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
    loading = js('assets/js/campus-globe-data.js?v=20261229f').then(() => js('assets/js/campus-globe.js?v=20261229v18')).then(() => {
      box = document.createElement('div'); box.id = 'campus-bg'; box.setAttribute('aria-hidden', 'true');
      const el = document.createElement('canvas'); box.append(el); cv.after(box); placeCampus();
      if (coast) CampusGlobe.setCoast(coast.map(l => l.map(([a, o]) => [o, a])));
      campus = CampusGlobe.mount(el, { start: 'ny', places: { sc: { lat: PLACES.sc[0], lon: PLACES.sc[1] } }, globe: false, radius: .44, tilt: -7, unit: 1.2, parallax: false });
      el.addEventListener('campusglobe', e => {
        const on = e.detail.stage !== 'globe';
        document.documentElement.classList.toggle('campus-on', on);
        if (!on) queueMicrotask(settle); // after the module's own frame has ended
      });
      if (carried && school() === carried) { // already there: no turn, no zoom
        campus.setView(carried, { lat: cur[0], lon: cur[1] }); campus.fastForward(0); campus.resume();
      }
      settle(); dropShot();
    }).catch(() => { loading = null; dropShot(); }); // without it the globe still turns
  }
  for (const card of cards) {
    const head = card.querySelector('.card-header');
    card.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') later(card); if (isSchool(card)) loadCampus(); });
    card.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') rest(); });
    if (head) head.addEventListener('focus', () => later(card));
  }
  const sync = () => {
    const now = cards.filter(x => x.classList.contains('open')), fresh = now.filter(x => !opened.includes(x));
    opened = opened.filter(x => now.includes(x)).concat(fresh);
    if (fresh.length) later(fresh.at(-1)); else if (campus) soon(); // a closed school backs out
  };
  const mo = new MutationObserver(sync); cards.forEach(x => mo.observe(x, { attributes: true, attributeFilter: ['class'] }));
  sync(); size();
  const edu = cards.find(isSchool);
  if (edu) new IntersectionObserver(es => { // scrolled above Education, or back to it
    const here = es.at(-1).isIntersecting;
    if (!here) { if (isSchool(over)) over = null; left = true; } else if (!over) left = false;
    soon();
  }, { rootMargin: '-60px 0px -15% 0px' }).observe(edu.closest('.grp'));
  addEventListener('resize', size);

  fetch('assets/data/coastline-110m.json').then(r => r.ok ? r.json() : null).then(d => { if (Array.isArray(d)) { coast = d.map(l => l.map(([o, a]) => [a, o])); if (window.CampusGlobe) CampusGlobe.setCoast(d); if (!raf) draw(performance.now()); } }).catch(() => {});
})();
