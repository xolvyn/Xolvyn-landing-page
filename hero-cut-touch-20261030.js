// Touch enhancement only; the message remains readable without JavaScript.
(() => {
  const cut = document.querySelector('.hero-cut');
  const toggle = cut?.querySelector('.cut-touch-toggle');
  const path = document.getElementById('cut-message');
  if (!cut || !toggle || !path) return;
  const touch = matchMedia('(hover: none), (pointer: coarse)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function updateAvailability() {
    const enabled = touch.matches && !reduced.matches;
    cut.classList.toggle('cut-touch-ready', enabled);
    cut.classList.remove('is-open');
    toggle.hidden = !enabled;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.firstChild.nodeValue = 'Why Xolvyn? ';
    cut.setAttribute('tabindex', enabled || touch.matches ? '-1' : '0');
    if (enabled) path.setAttribute('aria-hidden', 'true');
    else path.removeAttribute('aria-hidden');
  }
  toggle.addEventListener('click', () => {
    const open = cut.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.firstChild.nodeValue = open ? 'Close ' : 'Why Xolvyn? ';
    path.setAttribute('aria-hidden', String(!open));
  });
  touch.addEventListener('change', updateAvailability);
  reduced.addEventListener('change', updateAvailability);
  updateAvailability();
})();
