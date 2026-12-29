// Pixel dissolve between pages. Loaded in <head> (not deferred) so an arriving page is covered before its first paint.
// Runs only for normal clicks on links to another page of this site. Cards, filters, #anchors, new tabs and
// external links are left alone, and nothing runs when the visitor prefers reduced motion.
(() => {
  'use strict';
  const KEY = 'pixel-nav', OUT = 520, IN = 640, SPAN = .3;
  const rm = matchMedia('(prefers-reduced-motion: reduce)');
  const isHome = u => /\/(index\.html)?$/.test(u.pathname);
  const page = u => u.pathname.replace(/index\.html$/, '') + u.search;
  let cv = null, raf = 0, busy = false, guard = 0;

  function clear() { cancelAnimationFrame(raf); clearTimeout(guard); if (cv) cv.remove(); cv = null; busy = false; }

  // dark = colour of the page being entered; ox, oy = where the click happened (0..1)
  function overlay(dark, ox, oy) {
    cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.id = 'pixel-nav';
    const w = cv.width = innerWidth, h = cv.height = innerHeight;
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:1000;pointer-events:auto';
    document.documentElement.append(cv);
    const c = cv.getContext('2d'), s = Math.max(12, Math.ceil(Math.sqrt(w * h / 6000)));
    const bg = dark ? '#181916' : '#EFEDE6', ink = dark ? '#F5F2E9' : '#191A17';
    const x0 = ox * w, y0 = oy * h, far = Math.hypot(Math.max(x0, w - x0), Math.max(y0, h - y0));
    const cells = [];
    for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
      const dx = x + s / 2 - x0, dy = y + s / 2 - y0, d = Math.hypot(dx, dy) || 1;
      cells.push({ x, y, at: .55 * d / far + .45 * Math.random(), ux: dx / d, uy: dy / d, r: Math.random(), q: Math.random() });
    }
    // k: 0 = page fully visible, 1 = page fully covered
    return (k, arriving) => {
      c.clearRect(0, 0, w, h);
      if (k >= 1) { c.fillStyle = bg; c.fillRect(0, 0, w, h); return; }
      const p = k * (1 + SPAN);
      c.fillStyle = bg;
      for (const e of cells) {
        e.age = (p - (arriving ? 1 - e.at : e.at)) / SPAN;
        if (e.age <= 0) continue;
        const z = Math.min(1, e.age * 2) * s, o = (s - z) / 2;
        c.fillRect(e.x + o, e.y + o, z + .5, z + .5);
      }
      for (const e of cells) {
        if (e.r > .4 || e.age <= 0 || e.age >= 1) continue;
        const go = e.age * e.age * (40 + 90 * e.q), z = 2 + 3 * e.q;
        c.globalAlpha = Math.min(1, (1 - e.age) * 1.6);
        c.fillStyle = e.r < .05 ? '#F45A19' : ink;
        c.fillRect(e.x + s / 2 + e.ux * go, e.y + s / 2 + e.uy * go - 16 * e.age, z, z);
      }
      c.globalAlpha = 1;
    };
  }
  function play(draw, ms, arriving, done) {
    const t0 = performance.now();
    const step = now => {
      const t = Math.min(1, Math.max(0, (now - t0) / ms));
      draw(arriving ? 1 - t : t, arriving);
      if (t < 1) raf = requestAnimationFrame(step); else done();
    };
    raf = requestAnimationFrame(step);
  }

  // arriving
  let note = null;
  try { note = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); } catch (e) {}
  if (note && Date.now() - note.t < 8000 && !rm.matches) {
    const draw = overlay(isHome(location) && !location.hash, note.x, note.y);
    draw(1, true);
    const start = () => requestAnimationFrame(() => requestAnimationFrame(() => { if (cv) { cv.style.pointerEvents = 'none'; play(draw, IN, true, clear); } }));
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
    guard = setTimeout(clear, 5000);
  }

  // arriving with a campus from the home page (fly() in globe.js): its picture is there from the first paint, the page fades in over it
  let carried = null;
  try { carried = JSON.parse(sessionStorage.getItem('campus-nav')); sessionStorage.removeItem('campus-nav'); } catch (e) {}
  if (carried && Date.now() - carried.t < 8000 && !rm.matches && /experience\.html$/.test(location.pathname)) {
    const img = new Image(), el = document.documentElement;
    img.id = 'campus-shot'; img.alt = ''; img.src = carried.shot;
    img.style.cssText = `position:fixed;z-index:-1;left:${carried.x}px;top:${carried.y}px;width:${carried.w}px;height:${carried.w}px;opacity:.32;pointer-events:none`;
    el.append(img); el.classList.add('campus-on', 'campus-arrive');
    window.CAMPUS_CARRIED = carried.place; // globe-bg.js starts on this campus
  }

  // leaving
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rm.matches) return;
    const a = e.composedPath().find(n => n.tagName === 'A' && n.href); // also finds links inside the hero
    if (!a || a.target && a.target !== '_self' || a.hasAttribute('download')) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || !(isHome(u) || /\.html$/.test(u.pathname)) || page(u) === page(location)) return;
    e.preventDefault();
    if (busy) return;
    clear(); busy = true;
    // keyboard activation has no pointer position: start from the link itself
    const b = a.getBoundingClientRect();
    const x = (e.detail ? e.clientX : b.left + b.width / 2) / innerWidth, y = (e.detail ? e.clientY : b.top + b.height / 2) / innerHeight;
    const pre = document.createElement('link'); pre.rel = 'prefetch'; pre.href = u.pathname + u.search; document.head.append(pre);
    play(overlay(isHome(u) && !u.hash, x, y), OUT, false, () => {
      try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), x, y })); } catch (err) {}
      guard = setTimeout(clear, 5000);
      location.href = u.href;
    });
  });
  addEventListener('pageshow', e => { if (e.persisted) { clear(); try { sessionStorage.removeItem(KEY); } catch (err) {} } });
})();
