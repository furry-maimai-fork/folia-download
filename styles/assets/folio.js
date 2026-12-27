/* Navigation follows the currently visible scene, including the pinned wall. */
(() => {
  const $ = (selector) => document.querySelector(selector);
  const root = document.documentElement;
  const body = document.body;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const theme = $('[data-theme-switch]');
  const menu = $('[data-mobile-nav]');
  const toggle = $('[data-menu-toggle]');
  const nav = [...document.querySelectorAll('.nav-links a')];
  const cursor = $('.nav-cursor');
  let embedded = '',
    active;
  const locations = nav.map((a) => $(a.hash));
  const releases = $('#versions');

  // Let the wordmark react like a short line of type. One player per
  // letter, so moving the pointer back and forth never stacks animations.
  const letters = [...document.querySelectorAll('.word i')];
  letters.forEach((glyph, index) => {
    glyph.dataset.glyph = glyph.textContent;
    glyph.style.setProperty('--index', index);
    let wave;
    function lift(delay) {
      if (
        motion.matches ||
        wave?.playState === 'running' ||
        glyph.getAnimations().some((a) => a.animationName === 'letter-in')
      )
        return;
      wave = glyph.animate(
        [
          { transform: 'none' },
          { transform: 'translateY(-.085em) scaleY(1.06)', offset: 0.32 },
          { transform: 'translateY(.014em) scaleY(.988)', offset: 0.67 },
          { transform: 'none' },
        ],
        { duration: 660, delay, easing: 'cubic-bezier(.27,.55,.34,1)' }
      );
    }
    glyph.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') lift(0);
    });
    $('.word').addEventListener('pointerdown', (e) => {
      if (e.isPrimary) lift(Math.abs(index - letters.indexOf(e.target)) * 65);
    });
  });

  const { track, indicator, clamp, mix, smooth } = window.FoliaMotion;
  const word = $('.word > span');
  // Resolve artwork by ID against the shipped styles, including preview events.
  const builtins = new Map(window.FOLIA_STYLES.filter(s => s.kind === 'builtin').map(s => [
    s.id, new URL(s.image, document.baseURI).href,
  ]));
  const initialArt = builtins.get('hanabi') || builtins.values().next().value;
  const artwork = [initialArt, ...['machi', 'pendolo', 'lumiere'].map(id => builtins.get(id)).filter(Boolean)];
  let artIndex = 0,
    point = 0.5,
    releaseWord,
    metrics = [],
    introTimer;
  const typeInk = track(0, revealWord);
  function measureWord() {
    const full = word.offsetWidth;
    if (!full) return;
    metrics = letters.map((glyph) => {
      glyph.style.setProperty('--art-width', full + 'px');
      glyph.style.setProperty('--art-left', -glyph.offsetLeft + 'px');
      return { left: glyph.offsetLeft / full, width: glyph.offsetWidth / full };
    });
    revealWord(typeInk.value);
  }
  function revealWord(p) {
    const left = (1 - p) * point,
      right = 1 - (1 - p) * (1 - point);
    metrics.forEach(({ left: x, width: w }, index) => {
      const entry = clamp((left - x) / w) * 100;
      const exit = clamp((x + w - right) / w) * 100;
      letters[index].style.setProperty('--art-window', 'inset(0 ' + exit + '% 0 ' + entry + '%)');
    });
  }
  function expose(e) {
    clearTimeout(introTimer);
    if (motion.matches) return;
    clearTimeout(releaseWord);
    if (typeInk.value < 0.01) {
      const r = word.getBoundingClientRect();
      point = clamp((e.clientX - r.x) / r.width);
      word.style.setProperty('--art', 'url("' + artwork[artIndex++ % artwork.length] + '")');
    }
    typeInk.to(1, 725);
  }
  function hideInk() {
    clearTimeout(releaseWord);
    typeInk.to(0, 525);
  }
  word.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') expose(e);
  });
  word.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') hideInk();
  });
  word.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    expose(e);
    releaseWord = setTimeout(hideInk, 1750);
  });
  new ResizeObserver(measureWord).observe(word);
  measureWord();
  if (!motion.matches && (!location.hash || location.hash === '#top')) {
    introTimer = setTimeout(() => {
      if (scrollY > 20 || typeInk.running || document.hidden || body.className.includes('open')) return;
      word.style.setProperty('--art', 'url("' + artwork[0] + '")');
      point = 0.08;
      typeInk.to(1, 1120);
      releaseWord = setTimeout(hideInk, 1700);
    }, 610);
  }

  function setMenu(open) {
    body.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', open);
    if (!open && menu.contains(document.activeElement)) toggle.focus({ preventScroll: true });
    menu.inert = !open;
    menu.setAttribute('aria-hidden', !open);
  }
  toggle.addEventListener('click', () => setMenu(menu.inert));
  document.addEventListener(
    'click',
    (e) => {
      if (!menu.inert && !toggle.contains(e.target) && (!menu.contains(e.target) || e.target.closest('a')))
        setMenu(false);
    },
    true
  );
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.inert && !menu.querySelector('.lang-switch.open')) setMenu(false);
  });
  document.addEventListener('focusin', (e) => {
    if (!menu.inert && !toggle.contains(e.target) && !menu.contains(e.target)) setMenu(false);
  });

  function locate(force) {
    const threshold = innerHeight * 0.48;
    let section = locations.findLastIndex((el) => el.getBoundingClientRect().top <= threshold);
    if (releases.getBoundingClientRect().top <= threshold) section = 3;
    if (embedded) section = embedded === 'mods' ? 4 : -1;
    if (!force && active === section) return;
    active = section;
    body.classList.toggle('on-exhibit', active === 0 || active === 1);
    nav.forEach((a, i) => {
      a.classList.toggle('is-active', active === i);
      if (active === i) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
    cursor.style.scale = active < 0 ? '0' : '1';
    const a = nav[active];
    if (a) {
      const rect = a.getBoundingClientRect();
      const x = rect.x - a.parentElement.getBoundingClientRect().x + rect.width / 2;
      cursor.style.transform = 'translateX(' + x + 'px)';
    }
  }
  document.addEventListener('folia:embed', (e) => {
    embedded = e.detail;
    locate(true);
  });
  const navObserver = new ResizeObserver(() => locate(true));
  navObserver.observe($('.nav-links'));
  document.addEventListener('folia:language', () => {
    locate(true);
    measureWord();
  });
  window.addEventListener('scroll', () => locate(false), { passive: true });
  window.addEventListener('resize', () => locate(true), { passive: true });
  locate(true);

  function syncTheme() {
    theme.setAttribute('aria-pressed', root.dataset.theme === 'dark');
    const frame = $('[data-embed-frame]');
    if (frame?.getAttribute('src')?.startsWith('qa.html?'))
      frame.contentWindow?.postMessage({ foliaTheme: root.dataset.theme }, '*');
    $('meta[name=theme-color]').content = root.dataset.theme === 'dark' ? '#09090a' : '#ffffff';
  }
  syncTheme();
  let iris = null;
  function paintTheme(next) {
    root.dataset.theme = next;
    try {
      localStorage.setItem('folia-appearance', next);
    } catch {}
    syncTheme();
  }
  function settleIris(state) {
    if (iris !== state) return;
    iris = null;
    if (root.dataset.theme !== state.desired) paintTheme(state.desired);
    if (state.anim) state.anim.onfinish = null;
    root.removeAttribute('data-theme-changing');
  }
  function animateIris(state) {
    if (iris !== state) return;
    const { x, y, r } = state;
    const circle = (radius) => 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)';
    const anim = root.animate(
      { clipPath: [circle(0), circle(r)] },
      {
        pseudoElement: '::view-transition-new(root)',
        duration: 710,
        easing: 'cubic-bezier(.18,.72,.2,1)',
        fill: 'both',
      }
    );
    state.anim = anim;
    anim.onfinish = () => {
      if (iris !== state) return;
      settleIris(state);
      state.view.skipTransition();
    };
  }
  theme.addEventListener('click', () => {
    const desired = (iris?.desired || root.dataset.theme) === 'dark' ? 'light' : 'dark';
    if (iris) {
      const state = iris;
      state.desired = desired;
      // reverse() at time zero seeks to the far end. If the new theme
      // has no exposed pixels yet, the original is already the final frame.
      if (desired === state.original && !(state.anim?.currentTime > 0)) {
        settleIris(state);
        state.view.skipTransition();
      } else if (state.anim) {
        state.anim.updatePlaybackRate(desired === state.original ? -1 : 1);
      }
      return;
    }
    if (!document.startViewTransition || motion.matches) return paintTheme(desired);
    const { left, top, width, height } = theme.getBoundingClientRect();
    const x = left + width / 2,
      y = top + height / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 2;
    const state = (iris = { original: root.dataset.theme, desired, x, y, r });
    root.setAttribute('data-theme-changing', '');
    state.view = document.startViewTransition(() => {
      if (iris === state) paintTheme(state.desired);
    });
    state.view.ready.then(() => animateIris(state)).catch(() => state.view.skipTransition());
    state.view.finished.then(
      () => settleIris(state),
      () => settleIris(state)
    );
  });

  const devices = [...document.querySelectorAll('[data-device]')];
  const pages = [...document.querySelectorAll('[data-copy]')];
  const productTitle = $('.product-title');
  const editionName = $('.product-title span span');
  const screen = $('[data-screen]'),
    desktop = $('.screen-desktop img');
  const phones = [...document.querySelectorAll('.screen-lite > *')];
  const clip = $('[data-guide-clip]');
  let inView = false;
  // Keep the original still in the same phone until a decoded frame exists.
  // The full guide takes over playback while its sheet is in front.
  function syncClip() {
    if (
      !inView || document.hidden || motion.matches || screen.dataset.screen !== 'lite' || clip.hasAttribute('data-held') ||
      document.body.matches('.embed-open,.group-open,.dlm-open,.ios-warning-open') || document.querySelector('dialog[open]')
    ) {
      clip.pause();
      return;
    }
    if (!clip.src) {
      clip.muted = true;
      clip.src = 'styles/assets/qa-guide.mp4';
      const reveal = () => clip.parentElement.classList.add('has-frame');
      if (clip.requestVideoFrameCallback) clip.requestVideoFrameCallback(reveal);
      else clip.addEventListener('playing', reveal, {once:true});
    }
    if (!clip.ended && clip.paused) clip.play().catch(() => { /* Keep the still and direct link. */ });
  }
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting && entry.intersectionRatio >= 0.32;
    syncClip();
  }, { threshold: [0, 0.32] }).observe(screen);
  document.addEventListener('visibilitychange', syncClip);
  motion.addEventListener('change', syncClip);
  new MutationObserver(syncClip).observe(body, { attributes:true, attributeFilter:['class'] });
  clip.addEventListener('error', () => clip.parentElement.classList.remove('has-frame'));
  // Each pair of rows shares a centre, including when the two editions
  // have different expanded answers. Only the front face is readable.
  const faces = pages.map((page) => [...page.querySelectorAll('details, .product-actions')]);
  let rows = [];
  function measureRows() {
    rows = faces[0].map((_, i) =>
      faces.map((side) => {
        const el = side[i];
        const height = el.offsetHeight;
        return { el, height, centre: el.offsetTop + height / 2 };
      })
    );
  }
  function turnRows(p) {
    rows.forEach(([front, back], i) => {
      const turn = smooth((p - i * 0.115) / 0.655);
      const [shown, hidden] = turn < 0.5 ? [front, back] : [back, front];
      hidden.el.style.visibility = 'hidden';
      shown.el.style.visibility = 'visible';
      const y = mix(front.centre, back.centre, p) - shown.centre;
      const angle = turn < 0.5 ? turn * -180 : (1 - turn) * 180;
      const k = mix(front.height, back.height, p) / Math.max(1, shown.height);
      shown.el.style.transform =
        p === 0 || p === 1 ? '' : 'translate3d(0,' + y + 'px,0) rotateX(' + angle + 'deg) scaleY(' + k + ')';
    });
  }
  measureRows();
  // The smaller frames emerge from the centre of the desktop capture. Each
  // has its own crop and travel, all tied to a single reversible coordinate.
  const deviceAxis = track(0, (p) => {
    p = clamp(p);
    const fold = smooth(p / 0.84),
      paper = clamp((p - 0.06) / 0.88);
    desktop.style.clipPath =
      'inset(' +
      fold * 14 +
      '% ' +
      fold * 50 +
      '% round ' +
      mix(2.7, 13, fold) +
      '% / ' +
      mix(4.32, 7, fold) +
      '%)';
    desktop.style.transform =
      'perspective(1200px) rotateX(' + -fold * 6 + 'deg) scale(' + (1 - fold * 0.18) + ')';
    phones.forEach((phone, i) => {
      const q = smooth((p - 0.085 - i * 0.08) / (0.915 - i * 0.08)),
        sign = i ? 1 : -1;
      phone.style.clipPath = 'inset(' + (1 - q) * 21 + '% ' + (1 - q) * 50 + '% round 12% / 5.6%)';
      phone.style.transform =
        'translate3d(' +
        -sign * (1 - q) * 54 +
        '%,' +
        sign * mix(-9, 5, q) +
        '%,0) rotate(' +
        sign * 4 * q +
        'deg) scale(' +
        mix(0.82, 1, q) +
        ')';
    });
    editionName.style.transform = 'rotateY(' + -90 * (1 - paper) + 'deg)';
    turnRows(paper);
  });
  const device = (name) => {
    const portable = name === 'lite';
    productTitle.setAttribute('aria-label', portable ? 'Folia Lite' : 'Folia');
    for (const b of devices) b.setAttribute('aria-pressed', b.dataset.device === name);
    for (const panel of pages) {
      panel.inert = panel.dataset.copy !== name;
      panel.setAttribute('aria-hidden', panel.inert);
    }
    $('.screen-desktop').setAttribute('aria-hidden', portable);
    $('.screen-lite').setAttribute('aria-hidden', !portable);
    $('.screen-lite').inert = !portable;
    if (portable && screen.dataset.screen !== name) {
      clip.removeAttribute('data-held');
      if (clip.ended) clip.currentTime = 0;
    }
    screen.dataset.screen = name;
    syncClip();
    deviceAxis.to(portable ? 1 : 0, 735);
  };
  deviceAxis.set(0);
  $('.product-pages').setAttribute('data-ready', '');
  const rowObserver = new ResizeObserver(() => {
    measureRows();
    const p = deviceAxis.value;
    if (p > 0 && p < 1) turnRows(clamp((p - 0.06) / 0.88));
  });
  for (const element of faces.flat()) rowObserver.observe(element);
  devices.forEach((b) => b.addEventListener('click', () => device(b.dataset.device)));
  indicator($('.device-controls'), '[aria-pressed=true]');
  indicator($('.console-tabs'), '.is-active', true);
  indicator($('.archive-tabs'), '.is-active', true);
  indicator($('.branch-grid'), '.is-active', true);
  let pan = null;
  screen.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    pan = { x: e.clientX, y: e.clientY, p: deviceAxis.value, id: e.pointerId, active: false };
  });
  screen.addEventListener('pointermove', (e) => {
    if (!pan || pan.id !== e.pointerId || motion.matches) return;
    const dx = pan.x - e.clientX;
    if (!pan.active && (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(pan.y - e.clientY))) return;
    if (!pan.active) screen.setPointerCapture(e.pointerId);
    pan.active = true;
    deviceAxis.set(clamp(pan.p + dx / (screen.clientWidth * 0.55)));
  });
  function stopPan(e) {
    if (e.type === 'lostpointercapture' && e.target !== screen) return;
    if (!pan || pan.id !== e.pointerId) return;
    if (pan.active) {
      const dx = pan.x - e.clientX;
      const portable =
        e.type === 'pointercancel'
          ? screen.dataset.screen === 'lite'
          : Math.abs(dx) > 35
            ? dx > 0
            : deviceAxis.value > 0.5;
      device(portable ? 'lite' : 'desktop');
    }
    pan = null;
  }
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((event) =>
    screen.addEventListener(event, stopPan)
  );

  for (const list of document.querySelectorAll('.features-list')) {
    const rows = [...list.querySelectorAll('details')];
    const states = rows.map((row) => {
      row.removeAttribute('name');
      const summary = row.querySelector('summary'),
        text = row.querySelector('p');
      const state = { row, summary, open: row.open, anim: null };
      const reveal = (on) => {
        state.open = on;
        const start = row.offsetHeight;
        if (state.anim) {
          state.anim.onfinish = null;
          state.anim.cancel();
        }
        row.open = true;
        row.toggleAttribute('data-collapsing', !on);
        summary.setAttribute('aria-expanded', on);
        const end = row.offsetHeight - (on ? 0 : text.offsetHeight);
        const finish = () => {
          row.open = on;
          row.removeAttribute('data-collapsing');
          state.anim = null;
        };
        if (motion.matches) return finish();
        state.anim = row.animate(
          { height: [start + 'px', end + 'px'] },
          { duration: 410, easing: window.FoliaMotion.ease }
        );
        state.anim.onfinish = finish;
      };
      summary.setAttribute('aria-expanded', row.open);
      state.reveal = reveal;
      summary.addEventListener('click', (e) => {
        e.preventDefault();
        for (const other of states) if (other !== state && other.open) other.reveal(false);
        reveal(!state.open);
      });
      return state;
    });
  }

  // Community previews never displace the last built-in selection.
  const cut = $('[data-sleeve]');
  const closeWord = $('.footer-word');
  function printSleeve(url) {
    cut.style.setProperty('--sleeve', 'url("' + url + '")');
    closeWord.style.setProperty('--sleeve', 'url("' + url + '")');
  }
  printSleeve(initialArt);
  document.addEventListener('folia:style', (e) => {
    const url = builtins.get(e.detail?.id);
    if (!url) return;
    printSleeve(url);
    artwork[0] = url;
    artIndex = 0;
  });
  const packageButton = $('.download-big');
  let pointer = 0,
    follow = 0;
  function centrePackage() {
    cancelAnimationFrame(follow);
    follow = 0;
    cut.style.setProperty('--press-x', '0px');
  }
  packageButton.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || motion.matches) return;
    pointer = e.clientX;
    if (!follow)
      follow = requestAnimationFrame(() => {
        const rect = cut.getBoundingClientRect();
        follow = 0;
        cut.style.setProperty(
          '--press-x',
          clamp((pointer - rect.x) / rect.width - 0.5, -0.5, 0.5) * 20 + 'px'
        );
      });
  });
  packageButton.addEventListener('pointerleave', centrePackage);

  // Move the release section with its own scroll coordinate. This also keeps
  // the reveal reversible when scrolling back up, including in a tall panel.
  const movements = [
    ...document.querySelectorAll('[data-fly],.product-visual,.product-info,.mod-exhibit,.footer-top'),
  ];
  let scrollFrame = 0;
  const visible = new Set();
  const observeSections = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) visible.add(target);
        else visible.delete(target);
      }
      runSections();
    },
    { rootMargin: '160px 0px' }
  );
  function sectionFrame() {
    scrollFrame = 0;
    const H = innerHeight;
    const readings = [];
    for (const target of visible) {
      const top = target.getBoundingClientRect().top - (Number(target.dataset.drift) || 0);
      const reveal = clamp((H - top) / Math.min(H * 0.37, 320));
      const strength = target.matches('.product-visual,.mod-exhibit')
        ? 57
        : target.dataset.fly === 'right'
          ? 42
          : 25;
      const amount = motion.matches ? 0 : strength * (1 - reveal) ** 2;
      readings.push([target, amount]);
    }
    for (const [target, amount] of readings) {
      const prior = Number(target.dataset.drift) || 0;
      if (Math.abs(prior - amount) < 0.08 && amount !== 0) continue;
      if (prior === amount) continue;
      target.dataset.drift = String(amount);
      target.style.translate = amount ? '0 ' + amount + 'px' : '';
    }
  }
  function runSections() {
    if (!scrollFrame && visible.size) scrollFrame = requestAnimationFrame(sectionFrame);
  }
  for (const el of movements) observeSections.observe(el);
  window.addEventListener('scroll', runSections, { passive: true });
  window.addEventListener('resize', runSections, { passive: true });
  motion.addEventListener('change', runSections);

  // Keyboard, trackpad and touch take control immediately. Snap is paused
  // only for the duration of an explicit jump between sections.
  let routeFrame = 0;
  function interruptRoute() {
    if (!routeFrame) return;
    cancelAnimationFrame(routeFrame);
    routeFrame = 0;
    root.removeAttribute('data-navigating');
  }
  function go(hash) {
    const target = $(hash);
    if (!target) return;
    interruptRoute();
    const from = scrollY,
      distance = target.getBoundingClientRect().top;
    const d = Math.abs(distance) / Math.max(1, innerHeight);
    const time = motion.matches ? 0 : clamp(580 + 90 * Math.sqrt(d), 480, 890);
    const began = performance.now();
    root.setAttribute('data-navigating', '');
    function scroll(now) {
      const t = time ? clamp((now - began) / time) : 1;
      // A quick but continuous departure, with a long, quiet landing.
      const p = t * t * (6 - 8 * t + 3 * t * t);
      const targetY = target.getBoundingClientRect().top + scrollY;
      window.scrollTo({ top: mix(from, targetY, p), behavior: 'instant' });
      if (t < 1) routeFrame = requestAnimationFrame(scroll);
      else {
        root.removeAttribute('data-navigating');
        routeFrame = 0;
        if (hash !== location.hash) {
          try {
            history.pushState(null, '', hash);
          } catch {}
        }
      }
    }
    if (time && Math.abs(distance) > 1) routeFrame = requestAnimationFrame(scroll);
    else scroll(began + time);
  }
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const hash = link.hash;
    if (
      ![
        '#main',
        '#top',
        '#styles',
        '#interface',
        '#features',
        '#lite',
        '#download',
        '#mods',
        '#versions',
      ].includes(hash)
    )
      return;
    if (link.matches('[aria-disabled=true]')) return;
    e.preventDefault();
    if (hash === '#lite' || hash === '#features') device(hash === '#lite' ? 'lite' : 'desktop');
    go(hash === '#lite' || hash === '#features' ? '#interface' : hash);
  });
  for (const name of ['wheel', 'touchstart', 'pointerdown'])
    window.addEventListener(name, interruptRoute, { passive: true, capture: true });
  document.addEventListener('keydown', (e) => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'End', 'Home', ' '].includes(e.key)) interruptRoute();
  });

  function followLink() {
    if (!['#lite', '#features'].includes(location.hash)) return;
    device(location.hash === '#lite' ? 'lite' : 'desktop');
    $('#interface').scrollIntoView({ behavior: 'instant' });
  }
  window.addEventListener('hashchange', followLink);
  followLink();
})();
