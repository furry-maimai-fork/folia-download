/* Keep supporting text readable at 100% zoom without rewriting every component. */
(() => {
  const floorForViewport = () => (window.innerWidth >= 961 ? 14 : 12);
  let scheduled = 0;

  const apply = () => {
    const floor = floorForViewport();
    document.querySelectorAll('[data-text-floor]').forEach((el) => {
      el.style.fontSize = '';
      el.removeAttribute('data-text-floor');
    });
    document.querySelectorAll('body *').forEach((el) => {
      if (el.children.length > 0) return;
      if (el.closest('svg, .sprite')) return;
      const tag = el.tagName;
      if (tag === 'H1' || tag === 'H2' || tag === 'H3' || tag === 'H4' || tag === 'OPTION') return;
      const text = (el.textContent || '').trim();
      if (!text) return;
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (!Number.isFinite(size) || size >= floor) return;
      el.style.fontSize = `${floor}px`;
      el.setAttribute('data-text-floor', '1');
      if (parseFloat(getComputedStyle(el).lineHeight) < floor * 1.35) {
        el.style.lineHeight = '1.45';
      }
    });
  };

  const schedule = () => {
    window.cancelAnimationFrame(scheduled);
    scheduled = window.requestAnimationFrame(apply);
  };

  window.applyTextFloor = schedule;
  window.addEventListener('load', schedule);
  window.addEventListener('resize', schedule, { passive: true });
  window.setTimeout(schedule, 0);
  window.setTimeout(schedule, 800);
})();
