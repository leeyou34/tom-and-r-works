'use strict';
(() => {
  const box = document.querySelector('.showcase');
  if (!box) return;
  const slides = [...box.querySelectorAll('.visual')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = box.querySelector('.film-toggle');
  const display = box.querySelector('.showcase-slides');
  const stops = [...box.querySelectorAll('[data-scene]')];
  const careful = () => motion.matches || !!navigator.connection?.saveData;
  let active = 0, running = !careful(), inView = !('IntersectionObserver' in window);
  let frame = null, since = 0, elapsed = 0, firstPlay = true;
  const slide = () => slides[active];
  const clip = () => slide().querySelector('video');
  const duration = () => Number(slide().dataset.ms);
  const permitted = () => running && inView && !document.hidden && !held;
  const paint = amount => {
    stops[active].firstElementChild.style.transform = 'scaleX(' + amount + ')';
  };
  function refresh() {
    toggle.classList.toggle('playing', running);
    toggle.querySelector('span').textContent = running ? 'Pause' : 'Play';
    toggle.setAttribute('aria-label', (running ? 'Pause' : 'Play') + ' slideshow');
    display.setAttribute('aria-live',running ? 'off' : 'polite');
    if (!permitted()) {
      if (frame !== null) {
        elapsed += performance.now() - since;
        cancelAnimationFrame(frame);
        frame = null;
      }
      clip()?.pause();
      return;
    }
    if (frame !== null) return;
    const video = clip();
    if (video) {
      video.muted = true;
      if (firstPlay) video.currentTime = Number(video.dataset.cue || 0);
      firstPlay = false;
      // Keep rotating through the poster and stills if autoplay is unavailable.
      video.play().catch(() => {});
    }
    since = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    const ratio = Math.max(0, elapsed + now - since) / duration();
    if (ratio >= 1) return select(active + 1);
    paint(ratio);
    frame = requestAnimationFrame(tick);
  }
  function select(index) {
    const next = (index + slides.length) % slides.length;
    if (next === active) return;
    cancelAnimationFrame(frame);
    frame = null;
    elapsed = 0;
    firstPlay = true;
    const old = clip();
    if (old) {
      old.pause();
      if (old.readyState) old.currentTime = Number(old.dataset.cue || 0);
    }
    paint(0);
    const refocus = slide().contains(document.activeElement);
    slide().hidden = true;
    stops[active].removeAttribute('aria-current');
    active = next;
    slide().hidden = false;
    stops[active].setAttribute('aria-current','true');
    if (refocus) slide().querySelector('a').focus({preventScroll:true});
    refresh();
  }
  // Do not advance while a finger or mouse is pressing a product photo.
  let held = false;
  display.addEventListener('pointerdown',e => {
    if (e.target.closest('a') && running) { held=true; refresh(); }
  });
  const release = () => { if (held) { held=false; refresh(); } };
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  window.addEventListener('blur',release);
  function changePlayback() { running = !running; refresh(); }
  toggle.addEventListener('click',changePlayback);
  for (const el of box.querySelectorAll('[data-step]')) {
    el.addEventListener('click', () => select(active + Number(el.dataset.step)));
  }
  stops.forEach((el,i) => el.addEventListener('click', () => select(i)));
  box.querySelectorAll('video').forEach(el => {
    el.addEventListener('click',changePlayback);
    el.addEventListener('ended', () => { if (clip() === el && permitted()) select(active + 1); });
  });
  box.addEventListener('keydown',e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    select(active + (e.key==='ArrowLeft' ? -1 : 1));
    if (e.target.hasAttribute('data-scene')) stops[active].focus();
  });
  // Keep the destination steady for keyboard users reading a slide link.
  display.addEventListener('focusin',() => { if (running) changePlayback(); });
  let start = null;
  display.addEventListener('touchstart',e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  display.addEventListener('touchcancel',()=>{start=null;});
  display.addEventListener('touchend',e => {
    if (!start || e.touches.length || !e.changedTouches.length) return;
    const dx=e.changedTouches[0].clientX-start.clientX, dy=e.changedTouches[0].clientY-start.clientY;
    start=null;
    if (Math.abs(dx)>46 && Math.abs(dx)>1.5*Math.abs(dy)) {
      if (e.cancelable) e.preventDefault();
      select(active + (dx>0 ? -1 : 1));
    }
  },{passive:false});
  document.addEventListener('visibilitychange',refresh);
  function adapt() { if (careful()) { running = false; refresh(); } }
  motion.addEventListener('change',adapt);
  navigator.connection?.addEventListener('change',adapt);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      inView = e.isIntersecting && e.intersectionRatio >= .2;
      refresh();
    },{threshold:[0,.2]}).observe(display);
  }
  box.querySelectorAll('[data-control]').forEach(el => el.hidden = false);
  refresh();
})();
