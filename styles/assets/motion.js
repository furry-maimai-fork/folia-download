/* One clock per degree of freedom. Retarget from the last presented position
   and velocity. A stop never leaves a delayed callback from the old target. */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));
  const ease = 'cubic-bezier(.18,.78,.18,1)';
  function track(start, present, finish) {
    let value = start,
      goal = start,
      velocity = 0,
      last = 0,
      frame = 0,
      frequency = 0;
    const halt = () => {
      cancelAnimationFrame(frame);
      frame = last = 0;
      velocity = 0;
    };
    function commit() {
      halt();
      value = goal;
      present(value);
      finish?.(value);
    }
    function step(time) {
      // Analytic critically damped response. Clamp stalls after backgrounding.
      const dt = Math.min(54, Math.max(0, time - last));
      last = time;
      const error = value - goal;
      const a = velocity + frequency * error;
      const falloff = Math.exp(-frequency * dt);
      value = goal + (error + a * dt) * falloff;
      velocity = (velocity - frequency * a * dt) * falloff;
      if (reduced.matches || (Math.abs(value - goal) < 0.0009 && Math.abs(velocity) < 0.000018)) {
        commit();
        return;
      }
      frame = requestAnimationFrame(step);
      present(value);
    }
    return {
      get value() {
        return value;
      },
      get goal() {
        return goal;
      },
      get running() {
        return Boolean(frame);
      },
      set(n) {
        halt();
        value = goal = n;
        present(n);
      },
      stop() {
        halt();
        goal = value;
      },
      to(n, duration = 500, speed) {
        if (n === goal && frame && speed === undefined && frequency === 8 / duration) return;
        goal = n;
        if (reduced.matches || !duration || n === value) return commit();
        frequency = 8 / duration;
        // Preserve a little momentum on reversal without overshooting bounds.
        const distance = Math.abs(n - value);
        const limit = frequency * distance;
        if (speed !== undefined) velocity = speed;
        if (!frame && speed === undefined) velocity = (n - value) * frequency * 0.38;
        if (velocity * (n - value) < 0) velocity *= 0.18;
        velocity = clamp(velocity, -limit, limit);
        if (!frame) {
          last = performance.now();
          frame = requestAnimationFrame(step);
        }
      },
    };
  }

  // Read the layout box, not the transformed screen rectangle. When new
  // content arrives mid-resize, start from the height already on screen.
  const sizing = new WeakMap();
  function fitHeight(panel, edit, duration = 390) {
    if (!panel) return edit();
    const previous = sizing.get(panel);
    const start = panel.offsetHeight;
    previous?.cancel();
    sizing.delete(panel);
    panel.removeAttribute('data-sizing');
    edit();
    if (!start || reduced.matches || getComputedStyle(panel).visibility === 'hidden') return;
    const end = panel.offsetHeight;
    if (!end || start === end) return;
    panel.setAttribute('data-sizing', '');
    const animation = panel.animate(
      { height: [start + 'px', end + 'px'] },
      {
        duration,
        easing: Math.abs(end - start) > innerHeight ? 'cubic-bezier(.38,0,.24,1)' : ease,
      }
    );
    sizing.set(panel, animation);
    animation.onfinish = () => {
      if (sizing.get(panel) !== animation) return;
      panel.removeAttribute('data-sizing');
      sizing.delete(panel);
    };
  }

  // For content that is replaced in place, close the aperture before the DOM
  // edit. Repeated requests share this aperture and apply the last edit only.
  const apertures = new WeakMap();
  function replace(panel, change, side = 1, duration = 320) {
    let pending = apertures.get(panel);
    if (!panel || reduced.matches || !panel.getClientRects().length) {
      pending?.anim.cancel();
      if (panel) apertures.delete(panel);
      change();
      return;
    }
    if (pending?.closing) {
      pending.change = change;
      return;
    }
    const full = 'inset(0% 0% 0% 0%)';
    const left = 'inset(0% 100% 0% 0%)';
    const right = 'inset(0% 0% 0% 100%)';
    const start = pending ? getComputedStyle(panel).clipPath : full;
    pending?.anim.cancel();
    pending = { change, closing: true };
    apertures.set(panel, pending);
    const conceal = side > 0 ? left : right;
    const expose = side > 0 ? right : left;
    pending.anim = panel.animate([{ clipPath: start }, { clipPath: conceal }], {
      duration: duration * 0.37,
      easing: 'cubic-bezier(.42,0,.82,.68)',
      fill: 'both',
    });
    pending.anim.onfinish = () => {
      if (apertures.get(panel) !== pending) return;
      pending.anim.cancel();
      pending.closing = false;
      pending.change();
      pending.anim = panel.animate([{ clipPath: expose }, { clipPath: full }], {
        duration: duration * 0.63,
        easing: ease,
      });
      pending.anim.onfinish = () => {
        if (apertures.get(panel) === pending) apertures.delete(panel);
      };
    };
  }

  // A single piece of ink travels between selected items. No duplicated labels.
  function indicator(group, activeSelector, solid = false) {
    if (!group) return;
    const mark = document.createElement('i');
    mark.className = solid ? 'selection-pad' : 'selection-line';
    mark.setAttribute('aria-hidden', 'true');
    group.classList.add('tracked');
    group.prepend(mark);
    let queued;
    function layout() {
      queued = 0;
      const target = group.querySelector(activeSelector);
      if (!target?.offsetWidth) {
        mark.removeAttribute('data-placed');
        return;
      }
      const parent = group.getBoundingClientRect();
      const rect = target.getBoundingClientRect();
      const w = solid ? rect.width : Math.min(28, rect.width * 0.65);
      const h = solid ? rect.height : 2;
      const x = rect.left - parent.left - group.clientLeft + group.scrollLeft + (rect.width - w) / 2;
      const y = rect.bottom - parent.top - group.clientTop + group.scrollTop - h;
      mark.style.width = w + 'px';
      mark.style.height = h + 'px';
      mark.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      if (!mark.hasAttribute('data-placed')) {
        mark.getBoundingClientRect();
        mark.setAttribute('data-placed', '');
      }
    }
    const schedule = () => {
      if (!queued) queued = requestAnimationFrame(layout);
    };
    const resize = new ResizeObserver(schedule);
    resize.observe(group);
    group.querySelectorAll('button').forEach((btn) => resize.observe(btn));
    new MutationObserver(schedule).observe(group, {
      attributes: true,
      subtree: true,
      attributeFilter: ['class', 'aria-pressed', 'aria-selected'],
    });
    layout();
  }
  window.FoliaMotion = { reduced, clamp, smooth, mix, ease, track, replace, fitHeight, indicator };
})();
