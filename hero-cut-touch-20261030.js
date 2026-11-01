// Static content is the fallback if JS, observation or motion is unavailable.
(() => {
  const cut = document.querySelector('.hero-cut');
  if (!cut) return;
  const touch = matchMedia('(hover: none), (pointer: coarse)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let observer;
  let opened = false;
  function updateAvailability() {
    if (observer) observer.disconnect();
    cut.setAttribute('tabindex', touch.matches ? '-1' : '0');
    cut.classList.remove('cut-touch-ready', 'is-open');
    if (!touch.matches || reduced.matches || !('IntersectionObserver' in window)) return;
    if (opened) { cut.classList.add('cut-touch-ready', 'is-open'); return; }
    try {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          opened = true;
          cut.classList.add('is-open');
          observer.disconnect();
        }
      }, { threshold: 0.2 });
      cut.classList.add('cut-touch-ready');
      observer.observe(cut);
    } catch (_) { cut.classList.remove('cut-touch-ready'); }
  }
  touch.addEventListener('change', updateAvailability);
  reduced.addEventListener('change', updateAvailability);
  updateAvailability();
})();
