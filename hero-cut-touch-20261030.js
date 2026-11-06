// Static content is the fallback if JavaScript or motion is unavailable.
(() => {
  const cut = document.querySelector('.hero-cut');
  if (!cut) return;
  const touch = matchMedia('(hover: none), (pointer: coarse)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let opened = false;
  let ticking = false;
  function measureMobileFrame() {
    if (!matchMedia('(max-width: 700px)').matches) return;
    const art = cut.querySelector('.cut-art')?.viewBox.baseVal;
    const message = cut.querySelector('.cut-reveal');
    if (!art?.width || !message) return;
    cut.style.setProperty('--cut-art-height', (cut.clientWidth * art.height / art.width) + 'px');
    cut.style.setProperty('--cut-message-height', message.offsetHeight + 'px');
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      if (!cut.classList.contains('cut-touch-ready') || opened) return;
      const bounds = cut.getBoundingClientRect();
      const visible = Math.max(0, Math.min(bounds.bottom, innerHeight) - Math.max(bounds.top, 0));
      // Wait until the visitor scrolls and most of the artwork is in view.
      if (visible >= Math.min(bounds.height, innerHeight) * 0.55) {
        opened = true;
        cut.classList.add('is-open');
        window.removeEventListener('scroll', onScroll);
      }
    });
  }
  function updateAvailability() {
    window.removeEventListener('scroll', onScroll);
    cut.setAttribute('tabindex', touch.matches ? '-1' : '0');
    cut.classList.remove('cut-touch-ready', 'is-open');
    measureMobileFrame();
    if (!touch.matches || reduced.matches) return;
    if (opened) { cut.classList.add('cut-touch-ready', 'is-open'); return; }
    cut.classList.add('cut-touch-ready');
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  touch.addEventListener('change', updateAvailability);
  reduced.addEventListener('change', updateAvailability);
  window.addEventListener('resize', measureMobileFrame, { passive: true });
  document.fonts?.ready.then(measureMobileFrame);
  updateAvailability();
})();
