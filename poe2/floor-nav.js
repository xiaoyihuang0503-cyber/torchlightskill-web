(() => {
  'use strict';

  const nav = document.querySelector('.floor-nav');
  if (!nav || !nav.getClientRects().length) return;

  const rail = nav.querySelector('.floor-nav__rail');
  const header = document.querySelector('[data-editorial-nav]');
  const entries = [...rail.querySelectorAll('a')].map(link => ({
    link,
    target: document.getElementById(link.hash.slice(1))
  })).filter(entry => entry.target);
  if (!entries.length) return;

  const root = document.documentElement;
  const topLinks = new Map(
    [...header.querySelectorAll('a[data-poe-tab][href^="#"]')].map(link => [link.hash, link])
  );
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const gap = 12;
  let line = 0;
  let observer;
  let current;
  let frame;

  function highlight(entry) {
    if (entry === current) return;
    current?.link.removeAttribute('aria-current');
    entry.link.setAttribute('aria-current', 'location');
    topLinks.get(current?.link.hash)?.removeAttribute('aria-current');
    topLinks.get(entry.link.hash)?.setAttribute('aria-current', 'location');
    current = entry;

    const viewport = rail.getBoundingClientRect();
    const pill = entry.link.getBoundingClientRect();
    if (pill.left < viewport.left || pill.right > viewport.right) {
      rail.scrollTo({
        left: rail.scrollLeft + (pill.left + pill.right - viewport.left - viewport.right) / 2,
        behavior: reduceMotion.matches ? 'instant' : 'smooth'
      });
    }
  }

  function sync() {
    let entry = entries[0];
    for (const item of entries) {
      if (item.target.getBoundingClientRect().top > line) break;
      entry = item;
    }
    const bottom = root.scrollHeight - window.innerHeight;
    if (bottom > 0 && window.scrollY >= bottom - 2) entry = entries.at(-1);
    highlight(entry);
  }

  function measure() {
    const top = Math.ceil(header?.getBoundingClientRect().height || 0);
    const floor = Math.ceil(nav.getBoundingClientRect().height);
    root.style.setProperty('--floor-header-height', top + 'px');
    root.style.setProperty('--floor-nav-offset', floor + gap + 'px');
    root.classList.add('has-floor-nav');

    line = top + floor + gap + 2;
    observer?.disconnect();
    // Observe a narrow band immediately below the two sticky bars.
    observer = new IntersectionObserver(sync, {
      rootMargin: '-' + line + 'px 0px -' + Math.max(0, window.innerHeight - line - 2) + 'px 0px'
    });
    for (const entry of entries) observer.observe(entry.target);
    sync();
  }

  function scheduleSync() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      sync();
    });
  }

  // Also cover gaps between sections, fast jumps and the bottom of short pages.
  window.addEventListener('scroll', scheduleSync, { passive: true });
  window.addEventListener('resize', measure);
  const resize = new ResizeObserver(measure);
  resize.observe(nav);
  if (header) resize.observe(header);
  measure();

  const hash = location.hash;
  const params = new URLSearchParams(location.search);
  const requested = params.get(nav.dataset.floorQuery);
  const target = hash
    ? document.getElementById(hash.slice(1))
    : entries.find(({ link }) => link.dataset.floorView === requested)?.target
      || (nav.dataset.floorQuery === 'guide' ? document.getElementById(requested) : null);

  if (!target?.matches('[data-floor], [data-guide], [data-route-section]')) return;

  function openInitialFloor() {
    if (hash === location.hash && target.getClientRects().length) {
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
      sync();
    }
  }

  if (nav.dataset.floorQuery === 'view') {
    // Data rendered above the destination changes its position during market startup.
    window.addEventListener('poe2:market-loaded', openInitialFloor, { once: true });
  } else if (nav.dataset.floorQuery === 'guide') {
    window.addEventListener('poe2:home-loaded', openInitialFloor, { once: true });
  } else {
    openInitialFloor();
  }
})();
