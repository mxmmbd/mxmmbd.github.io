// Shared by projects.html, research.html, experience.html.
// Cards open in place (mouse and keyboard), deep links (?open=id or #id) open and scroll,
// embeds load only when their card opens, and the original lightbox (openLb/closeLb) works.
{
  const loadEmbeds = card => card.querySelectorAll('iframe[data-src]').forEach(f => { f.src = f.dataset.src; f.removeAttribute('data-src'); });
  const setOpen = (card, on) => {
    card.classList.toggle('open', on);
    const h = card.querySelector('.card-header'); if (h) h.setAttribute('aria-expanded', String(on));
    if (on) loadEmbeds(card);
    else { // nothing keeps playing inside a closed card
      card.querySelectorAll('video').forEach(v => v.pause());
      card.querySelectorAll('.media-video iframe[src]').forEach(f => { f.dataset.src = f.src; f.removeAttribute('src'); });
    }
  };
  for (const card of document.querySelectorAll('.card')) {
    const h = card.querySelector('.card-header'); if (!h) continue;
    h.setAttribute('role', 'button'); h.setAttribute('tabindex', '0'); h.setAttribute('aria-expanded', 'false');
    const title = card.querySelector('.card-title'), plus = card.querySelector('.card-toggle');
    if (title) { title.id = 'title-' + card.id; h.setAttribute('aria-labelledby', title.id); }
    if (plus) plus.setAttribute('aria-hidden', 'true');
    card.querySelectorAll('iframe').forEach(f => { const cap = f.parentElement.querySelector('.vid-cap,.media-pdf-bar span'); if (cap) f.title = cap.textContent.trim(); });
    h.addEventListener('click', () => setOpen(card, !card.classList.contains('open')));
    h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); h.click(); } });
  }
  const reveal = id => {
    const target = id && document.getElementById(id);
    if (target && target.classList.contains('card')) { setOpen(target, true); requestAnimationFrame(() => target.scrollIntoView({ block: 'start' })); }
  };
  const fromHash = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ''; } };
  reveal(new URLSearchParams(location.search).get('open') || fromHash());
  addEventListener('hashchange', () => reveal(fromHash()));

  // Google Drive sometimes refuses a picture for a moment: try again, then use the local copy if there is one
  const retry = img => {
    const n = Number(img.dataset.tries || 0) + 1; img.dataset.tries = n;
    if (n <= 3) setTimeout(() => { const u = new URL(img.src); u.searchParams.set('try', n); img.src = u.href; }, 700 * n * n);
    else if (img.dataset.fallback) { img.src = img.dataset.fallback; img.removeAttribute('data-fallback'); }
  };
  document.querySelectorAll('.card img[src*="drive.google.com"]').forEach(img => {
    img.addEventListener('error', () => retry(img));
    if (img.complete && img.currentSrc && !img.naturalWidth) retry(img);
  });

  // lightbox: the pages call openLb(src, caption) from their image tiles
  const lb = document.getElementById('lb');
  let last = null, shownAt = 0;
  window.openLb = (src, cap) => {
    if (!lb) return;
    last = document.activeElement;
    const big = document.getElementById('lb-img');
    big.onerror = () => { // large version refused: show the picture already on the page
      big.onerror = null;
      const tile = [...document.querySelectorAll('.media-img[onclick]')].find(t => t.getAttribute('onclick').includes(src)), img = tile && tile.querySelector('img');
      if (img && img.naturalWidth) big.src = img.currentSrc;
    };
    big.src = src;
    document.getElementById('lb-img').alt = cap || '';
    document.getElementById('lb-cap').textContent = cap || '';
    lb.classList.add('show'); shownAt = performance.now(); document.documentElement.style.overflow = 'hidden';
    const x = lb.querySelector('.lb-close'); if (x) x.focus();
  };
  window.closeLb = now => {
    if (!lb) return;
    if (now !== true && performance.now() - shownAt < 400) { lb.querySelector('.lb-close').focus(); return; } // the second half of a double click must not close it
    document.documentElement.style.overflow = '';
    lb.classList.remove('show'); document.getElementById('lb-img').onerror = null; document.getElementById('lb-img').removeAttribute('src');
    if (last && last.focus) last.focus();
  };
  document.querySelectorAll('.media-img[onclick]').forEach(t => {
    t.setAttribute('tabindex', '0'); t.setAttribute('role', 'button');
    t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t.click(); } });
  });
  addEventListener('keydown', e => {
    if (!lb || !lb.classList.contains('show')) return;
    if (e.key === 'Escape') window.closeLb(true);
    if (e.key === 'Tab') e.preventDefault(); // Close is the only control
  });
}
