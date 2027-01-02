/* A single set of DOM buttons moves between the opening composition and
   the cylindrical wall.  Panning wraps each row, never the page scroll. */
(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const wrap = (x, n) => ((x % n) + n) % n;
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (v) => ((v = clamp(v)), v * v * (3 - 2 * v));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-aspect-ratio: 1/1), (max-width:700px) and (min-height:501px)');
  const pin = $('.exhibit-pin'),
    wall = $('[data-wall]'),
    plane = $('[data-plane]');
  const cover = $('[data-cover]'),
    tools = $('[data-tools]'),
    motion = $('[data-motion]');
  const viewer = $('[data-viewer]'),
    catalog = $('[data-catalog]');
  const manifest = window.FOLIA_STYLES;
  const priority = [
    'pendolo',
    'machi',
    'tempera',
    'lumiere',
    'hanabi',
    'nebbia',
    'sonnet',
    'metaphor',
    'partita',
  ];
  const sequence = [
    ...new Set([...priority.map((id) => manifest.find((s) => s.id === id)).filter(Boolean), ...manifest]),
  ];
  const tiles = sequence.map((style, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wall-card';
    button.setAttribute('aria-label', style.label);
    button.hidden = true;
    button.innerHTML =
      '<span><img alt="" draggable="false"><b class="wall-caption"><span></span><svg class="line-icon"><use href="#f-expand"/></svg></b></span>';
    const img = button.querySelector('img');
    img.decoding = 'async';
    img.fetchPriority = i < 9 ? 'high' : 'low';
    // Versioned URL so a refreshed background render isn't hidden behind an old browser cache entry.
    img.src = style.image + '?v=2027-01-03.1';
    button.querySelector('.wall-caption span').textContent = style.label;
    const tile = { style, button, img, ribbonCell: manifest.indexOf(style), row: 0, col: 0, count: 0 };
    button.addEventListener('click', (e) => {
      if (e.detail && performance.now() < suppressUntil) return;
      showStyle(tile, null, e.detail === 0);
    });
    wall.append(button);
    return tile;
  });

  let width,
    height,
    rows,
    portrait,
    unit,
    face,
    gutter,
    opening,
    progress = 0,
    wallProgress = 0;
  let category = 'builtin',
    visible = [],
    shift = 0,
    speed = 0,
    delayUntil = 0;
  let frame = 0,
    prev = 0,
    paused = reduced.matches,
    isNear = true;
  let drag = null,
    hover = null,
    suppressUntil = 0,
    pointerX = 0,
    pointerY = 0,
    dx = 0,
    dy = 0;
  const { track, indicator } = window.FoliaMotion;
  const coverContent = $('.cover-content');
  const links = $('.cover-links');
  const wordmark = $('h1.word'),
    descriptor = $('.descriptor'),
    actions = $('.cover-actions');
  let wallTime = 0;
  const initialCover = !location.hash || ['#main', '#top'].includes(location.hash);
  let arrangement = null,
    flight = null,
    activeCard = null;
  let caption = 0;
  function distribute() {
    visible = tiles.filter((t) => category === 'all' || t.style.kind === category);
    for (const t of tiles) t.count = 0;
    const bands = Array.from({ length: rows }, () => []);
    visible.forEach((t, i) => {
      t.row = i % rows;
      const band = bands[t.row];
      t.col = band.length % 2 ? band.length / 2 : -(band.length + 1) / 2;
      band.push(t);
    });
    for (const band of bands) for (const t of band) t.count = band.length;
  }
  function resize() {
    width = pin.clientWidth;
    height = pin.clientHeight;
    portrait = mobile.matches;
    rows = portrait ? 4 : 3;
    distribute();
    const minWidth = width / Math.max(1, Math.floor(visible.length / rows) - 1);
    unit = Math.max(
      minWidth,
      portrait
        ? Math.min(width * 0.69, height * 0.393)
        : Math.max(width * 0.275, Math.min(height * 0.465, width * 0.39))
    );
    face = portrait ? Math.min(height * 0.3, width * 0.56) : Math.min(width * 0.244, height * 0.398);
    gutter = clamp(width * 0.012, 9, 24);
    opening = coverContent.offsetHeight * 0.5 + Math.min(24, height * 0.028) + Math.min(34, width * 0.055);
    wall.style.setProperty('--thumb-size', unit + 'px');
    scrollState();
    if (flight) requestAnimationFrame(refreshView);
  }

  // Scroll is the only clock between the cover and wall. All type passes
  // behind physical edges, including when a swipe reverses halfway through.
  function scrollState() {
    const p = clamp(scrollY / height);
    progress = reduced.matches ? Math.round(p) : smooth(p);
    // Finish the camera move just before horizontal dragging becomes active.
    // Reassigning a cover slot during a drag can no longer move a visible tile.
    wallProgress = reduced.matches ? progress : smooth(p / 0.817);
    const expanded = progress > 0.52;
    pin.classList.toggle('is-wall', expanded);
    tools.inert = !expanded;
    cover.inert = progress > 0.32;
    const title = smooth(progress / (portrait ? 0.69 : 0.64));
    const foot = smooth(progress / 0.43);
    // Retract whole pieces of type. At no point is an action label bisected
    // by the moving edge of a mask. Independent scale composes with hover.
    const controlsOut = smooth(progress / 0.286);
    const descriptionOut = smooth(progress / 0.41);
    wordmark.style.scale = 1 - title;
    wordmark.style.translate = '0 ' + title * 55 + '%';
    wordmark.style.rotate = -title * 7 + 'deg';
    descriptor.style.scale = 1 - descriptionOut;
    descriptor.style.translate = '0 ' + -descriptionOut * 64 + '%';
    actions.style.scale = 1 - controlsOut;
    actions.style.translate = '0 ' + -controlsOut * 110 + '%';
    coverContent.style.pointerEvents = progress > 0.36 ? 'none' : '';
    links.style.transform = 'translateY(' + foot * Math.max(115, height * 0.18) + 'px)';
    const controls = smooth((progress - 0.44) / 0.55);
    tools.style.transform = 'translateY(' + (1 - controls) * Math.max(height * 0.24, 161) + 'px)';
    caption = smooth((progress - 0.49) / 0.44);
    wall.style.setProperty('--caption-y', (1 - caption) * 101 + '%');
    schedule();
  }
  const near = new IntersectionObserver(
    ([entry]) => {
      isNear = entry.isIntersecting;
      if (isNear) {
        prev = 0;
        schedule();
      }
    },
    { rootMargin: '55% 0px' }
  );
  near.observe(pin);
  function schedule() {
    if (!frame && isNear && !document.hidden) frame = requestAnimationFrame(paint);
  }

  const poseKeys = ['x', 'y', 'w', 'rz', 'ry', 'rx', 'lens', 'crop'];
  function tweenPose(from, to, p) {
    const out = {};
    for (const key of poseKeys) out[key] = mix(from[key], to[key], p);
    return out;
  }
  // A common space for the gallery, lifted frame and cinema. Perspective
  // remains in screen pixels, including when a thumbnail is hovered.
  function poseTransform(p, baseWidth, ox = 0, oy = 0) {
    return (
      'translate3d(' +
      (p.x - ox - baseWidth / 2) +
      'px,' +
      (p.y - oy - baseWidth * 0.28125) +
      'px,0) ' +
      'perspective(' +
      p.lens +
      'px) rotateZ(' +
      p.rz +
      'deg) rotateY(' +
      p.ry +
      'deg) rotateX(' +
      p.rx +
      'deg) scale(' +
      p.w / baseWidth +
      ')'
    );
  }
  const stagger = (row) => (row % 2 ? 0.43 : -0.09);
  function position(t, geo) {
    const { p, angle, sn, cs, arc, drift, intro } = geo;
    const band = t.row - (rows - 1) / 2;
    // Wrap once, including the stagger. The cover and the cylinder must use
    // the same copy of this periodic row. A second modulo can put a card on
    // opposing offscreen edges and send it across the entire viewport.
    const u = wrap(t.col + shift + stagger(t.row) + t.count / 2, t.count) - t.count / 2;
    const cell = Math.floor(u) + 0.5;
    const phi = (u * (unit + gutter)) / arc;
    const bend = Math.asinh(phi) * arc;
    const ay = band * (unit * 0.5625 + gutter);
    const bx = bend * cs - ay * sn,
      by = bend * sn + ay * cs;
    let hx = 0,
      hy = 0,
      ry = 0,
      rx = 0,
      rz = 0;
    if (p < 1 && portrait) {
      const sign = Math.sign(band);
      hx = (cell + sign * 0.21) * (face + gutter) + sign * (drift + dx * 9);
      hy =
        sign * (opening + face * 0.3 + Math.floor(Math.abs(band)) * (face * 0.57 + gutter)) -
        hx * 0.086 +
        dy * 6 +
        7;
      ry = (-hx / width) * 11;
      rx = sign * 9;
      rz = -5;
    } else if (p < 1) {
      const sign = Math.sign(cell);
      const rank = Math.abs(cell) - 0.5;
      const sep = Math.max(width * 0.241, Math.min(239, width * 0.304));
      hx = sign * (sep + face * 0.47 + rank * (face * 0.957 + gutter)) + band * face * 0.129 + dx * 15;
      hy =
        band * (face * 0.5625 + gutter) * 1.06 -
        sign * face * 0.045 +
        sign * drift +
        dy * 10 -
        sign * rank * face * 0.163;
      ry = sign * -22;
      rx = -band * 4;
      rz = -9;
    }
    const x = mix(hx, bx, p),
      y = mix(hy, by, p);
    const turn = intro * 0.065,
      span = 1 + intro * 0.52;
    return {
      x: width / 2 + (x - y * turn) * span,
      y: height * 0.497 + (y + x * turn) * span,
      w: mix(face, unit, p) * span,
      rz: mix(rz, (angle * 180) / Math.PI, p) + intro * 3.7,
      ry: mix(ry, (Math.atan(phi) * 180) / Math.PI, p),
      rx: rx * (1 - p),
      lens: unit * mix(2.8, 9, p),
      crop: 0,
    };
  }
  function onScreen(p, margin = 0.7) {
    const pad = p.w * margin;
    return p.x > -pad && p.x < width + pad && p.y > -pad && p.y < height + pad;
  }
  function applyPose(t, p) {
    const b = t.button;
    t.pose = p;
    if (!p || !onScreen(p) || p.crop >= 0.9999) {
      if (!b.hidden) b.hidden = true;
      return;
    }
    if (b.hidden) b.hidden = false;
    b.style.transform = poseTransform(p, unit);
    const crop = p.crop ? 'inset(' + p.crop * 50 + '% 0 round 4% / 8%)' : '';
    if (b.style.clipPath !== crop) b.style.clipPath = crop;
  }
  function drawWall(now) {
    const angle = portrait ? -0.105 : -0.142;
    const intro = initialCover && !reduced.matches ? (1 - clamp(wallTime / 1130)) ** 4 * (1 - progress) : 0;
    const geo = {
      p: wallProgress,
      intro,
      angle,
      sn: Math.sin(angle),
      cs: Math.cos(angle),
      arc: width * (portrait ? 1.45 : 1.05),
      drift: reduced.matches ? 0 : Math.sin(wallTime * 0.00065) * 5,
    };
    // If Home is reached faster than the filter can settle, finish its
    // movement with the scroll. No outgoing mod may linger on the cover.
    const cycle = arrangement && Math.max(clamp((now - arrangement.time) / 565),
      arrangement.home ? smooth((arrangement.home - progress) / arrangement.home) : 0);
    for (const t of tiles) {
      const dest = t.count ? position(t, geo) : null;
      if (!arrangement || cycle === 1) {
        applyPose(t, dest);
        continue;
      }
      const start = arrangement.before.get(t);
      const delay = 0.044 * t.row;
      if (start && dest && onScreen(dest)) {
        // Reuse the same card and preserve its exact location on a second filter.
        const f = 1 - (1 - clamp((cycle - delay * 0.25) / 0.94)) ** 3.2;
        applyPose(t, tweenPose(start, dest, f));
      } else if (start) {
        const f = smooth(cycle / 0.51);
        applyPose(t, tweenPose(start, { ...start, w: start.w * 0.86, y: start.y - 22, crop: 1 }, f));
      } else if (dest && onScreen(dest)) {
        const f = 1 - (1 - clamp((cycle - 0.12 - delay) / 0.73)) ** 3;
        applyPose(t, tweenPose({ ...dest, w: dest.w * 0.84, y: dest.y + unit * 0.12, crop: 1 }, dest, f));
      } else applyPose(t, null);
    }
    if (cycle === 1) arrangement = null;
  }
  function paint(now) {
    frame = 0;
    if (!isNear || document.hidden || viewer.open || flight || catalog.open) return;
    const dt = prev ? Math.min(48, now - prev) : 16;
    prev = now;
    // Pause the cover's floating motion while reading. Its first frame after
    // landing must follow the pose at which the card was picked up.
    const changingTheme = document.documentElement.hasAttribute('data-theme-changing');
    if (!changingTheme) wallTime += dt;
    const inWall = progress > 0.995;
    const blocked =
      changingTheme ||
      scrollY >= height * 2 ||
      document.body.matches('.nav-open,.embed-open,.group-open,.dlm-open,.ios-warning-open');
    const moving = inWall && !paused && !hover && !drag && !blocked && !arrangement && now >= delayUntil;
    if (!inWall) speed = 0;
    if (!drag) {
      const decay = Math.exp(-dt / 230);
      shift += (speed * 230 * (1 - decay) + (moving ? 0.019 : 0) * dt) / (unit + gutter);
      speed *= decay;
      if (Math.abs(speed) < 0.001) speed = 0;
    }
    const follow = 1 - Math.exp(-dt / 165);
    dx += follow * (pointerX - dx);
    dy += follow * (pointerY - dy);
    drawWall(now);
    if (
      moving ||
      speed ||
      arrangement ||
      (!reduced.matches && progress < 1 && !blocked) ||
      Math.abs(dx - pointerX) + Math.abs(dy - pointerY) > 0.004
    )
      schedule();
  }
  function autoState() {
    const title = window.__siteI18n.translate(paused ? '自动滚动' : '暂停滚动');
    motion.setAttribute('aria-label', title);
    motion.title = title;
    motion.querySelector('use').setAttribute('href', paused ? '#f-play' : '#f-pause');
    schedule();
  }
  motion.addEventListener('click', () => {
    paused = !paused;
    speed = 0;
    delayUntil = 0;
    autoState();
  });
  function selectKind(next, animate = true, home = 0) {
    if (next === category) return;
    const before = new Map(tiles.filter((t) => !t.button.hidden && t.pose).map((t) => [t, t.pose]));
    const anchor = [...before.keys()]
      .filter((t) => next === 'all' || t.style.kind === next)
      .sort((a, b) => Math.abs(a.pose.x - width / 2) - Math.abs(b.pose.x - width / 2))[0];
    category = next;
    speed = 0;
    shift = 0;
    hold(1500);
    for (const b of $$('[data-kind]')) b.setAttribute('aria-pressed', b.dataset.kind === category);
    resize();
    if (anchor) {
      // Keep the nearest surviving frame under the same part of the viewport.
      const a = portrait ? -0.105 : -0.142,
        arc = width * (portrait ? 1.45 : 1.05);
      const ay = (anchor.row - (rows - 1) / 2) * (unit * 0.5625 + gutter);
      shift =
        (Math.sinh((anchor.pose.x - width / 2 + ay * Math.sin(a)) / Math.cos(a) / arc) * arc) /
          (unit + gutter) -
        anchor.col -
        stagger(anchor.row);
    }
    arrangement = animate && !reduced.matches ? { time: performance.now(), before, home } : null;
    drawWall(performance.now());
    schedule();
  }
  indicator($('.wall-pick'), '[aria-pressed=true]');
  for (const b of $$('[data-kind]')) {
    b.querySelector('span').textContent = tiles.filter(
      (t) => b.dataset.kind === 'all' || b.dataset.kind === t.style.kind
    ).length;
    b.addEventListener('click', () => selectKind(b.dataset.kind));
  }
  function hold(ms = 2400) {
    clearTimeout(hold.timer);
    delayUntil = performance.now() + ms;
    hold.timer = setTimeout(schedule, ms + 20);
  }
  // A tile passing beneath a resting mouse must not acquire a new hover,
  // especially when its neighbour is returning from the reader.
  function aimAt(tile) {
    if (hover === tile) return;
    hover?.classList.remove('pointed');
    hover = tile;
    hover?.classList.add('pointed');
    schedule();
  }
  plane.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || wallProgress < 1) return;
    speed = 0;
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      prior: e.clientX,
      stamp: e.timeStamp,
      active: false,
    };
  });
  plane.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && !e.buttons && !flight) aimAt(e.target.closest('.wall-card'));
    if (!reduced.matches && e.pointerType !== 'touch' && progress < 1) {
      pointerX = e.clientX / width - 0.5;
      pointerY = e.clientY / height - 0.5;
      schedule();
    }
    if (!drag || drag.id !== e.pointerId) return;
    const dist = e.clientX - drag.x;
    if (!drag.active) {
      if (Math.abs(dist) < 6 || Math.abs(dist) < Math.abs(e.clientY - drag.y)) return;
      plane.setPointerCapture(e.pointerId);
      aimAt(null);
      pin.classList.add('is-dragging');
      drag.active = true;
    }
    const delta = e.clientX - drag.prior;
    const elapsed = Math.max(e.timeStamp - drag.stamp, 4);
    shift += delta / (unit + gutter);
    speed = clamp(0.4 * speed + (0.6 * delta) / elapsed, -2.3, 2.3);
    drag.prior = e.clientX;
    drag.stamp = e.timeStamp;
    schedule();
  });
  const release = (e) => {
    // Moving implicit touch capture from a child to the plane fires a
    // bubbling lostpointercapture on that child while the finger is down.
    if (e.type === 'lostpointercapture' && e.target !== plane) return;
    if (!drag || drag.id !== e.pointerId) return;
    if (drag.active) {
      suppressUntil = performance.now() + 90;
      if (e.timeStamp - drag.stamp > 75 || reduced.matches || e.type === 'pointercancel') speed = 0;
      pin.classList.remove('is-dragging');
      hold();
    }
    drag = null;
    schedule();
  };
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    window.addEventListener(event, release);
  plane.addEventListener('pointerleave', () => {
    pointerX = pointerY = 0;
    aimAt(null);
    schedule();
  });
  plane.addEventListener('pointerout', (e) => {
    if (hover && !hover.contains(e.relatedTarget)) aimAt(null);
  });
  plane.addEventListener(
    'wheel',
    (e) => {
      if (wallProgress < 1 || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || e.ctrlKey) return;
      e.preventDefault();
      shift -= e.deltaX / (unit + gutter);
      speed = 0;
      hold();
      schedule();
    },
    { passive: false }
  );
  document.addEventListener('visibilitychange', schedule);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(pin);
  resizeObserver.observe($('.cover-content'));
  window.addEventListener(
    'scroll',
    () => {
      // The cover and wall share live buttons. Return to the built-in set
      // while the wall still fills the viewport, before the wordmark arrives.
      if (!flight && category !== 'builtin' && scrollY < height * 0.69 &&
          (reduced.matches || smooth(scrollY / height) < progress)) {
        selectKind('builtin', scrollY > 0 && !reduced.matches, progress);
        return;
      }
      if (progress === 1 && scrollY >= height) {
        if (scrollY < height * 2) schedule();
        return;
      }
      scrollState();
    },
    { passive: true }
  );
  reduced.addEventListener('change', () => {
    paused = reduced.matches;
    autoState();
    scrollState();
  });
  new MutationObserver(schedule).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(schedule).observe(document.documentElement, {
    attributeFilter: ['data-theme-changing'],
  });
  resize();
  autoState();

  // A view has a single target. A second gesture retargets the pending reveal
  // without making a screenshot of a half-composited transition.
  const picture = $('[data-picture]'),
    canvas = picture.querySelector('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const names = $('[data-names]'),
    list = $('[data-list]'),
    search = $('.catalog input');
  const back = $('[data-back]');
  const tones = {
    'lizi-559-highway-stage': '#e876a3',
    machi: '#6cb9c6',
    'lizi-628-paperflash-stage': '#d3aa68',
    hanabi: '#a083fa',
    'lizi-621-overpass-stage': '#ed8750',
    pendolo: '#699aca',
    'lizi-561-popart-stage': '#eeac3e',
    'lizi-604-noir-stage': '#9da3b0',
    'room-room': '#7bd9bd',
    'lizi-563-arcade-stage': '#8488e0',
    lumiere: '#c79758',
    nebbia: '#a7a8cc',
    metaphor: '#abb1b3',
    'lizi-582-tunnel-stage': '#ea9d50',
    'lizi-629-motionpath-stage': '#bcb2cb',
    'sweet-lyrics-sweet-lyrics': '#8595e8',
    'lizi-614-portal-stage': '#fa9979',
    'go-code-lyrics': '#779dd2',
    'letterpress-letterpress': '#8ea46f',
    sonnet: '#b2a1ab',
    tempera: '#a2a2b1',
    classic: '#d28187',
    cadenza: '#de757b',
    partita: '#dc777a',
    'visualizer-prompt-prompt': '#a1a1b2',
    fume: '#b49fa5',
    'zichao-zichao': '#979fbc',
    tilt: '#aca2b1',
    claddagh: '#a6a1b2',
    monet: '#d97a7e',
    cappella: '#a7a2b1',
    diorama: '#aaa1b2',
    still: '#9e9eb6',
    'cinerama-cinerama-screen': '#b49fa5',
    'iron-time-iron-time': '#b89c9f',
    'miside-drop-miside-drop': '#e17279',
    'vinyl-disc-disc': '#c19299',
    'visualizer52hz-rings': '#b99a9e',
    'wave-light-wave-light': '#d97a7d',
    'visualizer-jump-jump-course': '#db787e',
    'wenflash-wenflash': '#b69ea5',
    'stardrift-stardrift': '#d67d80',
    'lizi-067-etch-stage': '#9fa6b4',
    'lizi-083-frost-stage': '#9da4b6',
    'lizi-031-cube-stage': '#b195be',
    'lizi-010-embers-stage': '#d18287',
    'lizi-002-starfield-stage': '#a1a1b2',
    'lizi-001-particles-stage': '#9bacb8',
    'lizi-099-bioluma-stage': '#a0a4b3',
    'lizi-510-blockwall-stage': '#a59fb4',
    'lizi-542-thunderhead-stage': '#9c9db8',
    'lizi-617-underwater-stage': '#9cacb8',
    'lizi-631-startrack-stage': '#d281a1',
    'lizi-imessage-504-delivered': '#7eaad5',
    kotonoha: '#b0a3a3',
  };
  let chosen = null,
    current = null,
    fromButton = null,
    imageTicket = 0;
  const w = canvas.width,
    h = canvas.height;
  const exhibit = $('.exhibit'),
    header = $('.site-header'),
    paper = $('.reader-paper');
  const cinema = $('.cinema-field'),
    viewport = $('.viewer-surface');
  const slot = $('.preview'),
    previewFrame = $('.preview-frame'),
    enlarge = $('.enlarge'),
    head = $('.viewer-head'),
    meta = $('.preview-meta');
  const captionClone = $('.lift-caption'),
    buttons = $('.viewer-steps'),
    exitZoom = $('[data-unzoom]');
  const number = $('[data-position]'),
    tag = $('[data-tag]'),
    download = $('[data-mod-action]');
  const nameButtons = new Map(
    tiles.map((t) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'name-option';
      const label = document.createElement('span');
      label.textContent = t.style.label;
      b.append(label);
      b.hidden = true;
      b.addEventListener('click', () => moveTo(t));
      names.append(b);
      return [t, b];
    })
  );
  function fitNames() {
    const pen = document.createElement('canvas').getContext('2d');
    pen.font = '700 100px ' + getComputedStyle(names).fontFamily;
    for (const b of nameButtons.values()) {
      b.style.setProperty('--measured', Math.max(1, pen.measureText(b.textContent).width / 100).toFixed(3));
    }
  }
  document.addEventListener('DOMContentLoaded', () => document.fonts.ready.then(fitNames));
  document.addEventListener('folia:language', () => {
    autoState();
    document.fonts.ready.then(fitNames);
    if (viewer.open && chosen) describe(chosen);
  });
  const at = (i) => visible[wrap(i, visible.length)];
  const distance = (start, end) =>
    wrap(end - start + visible.length / 2, visible.length) - visible.length / 2;
  // The index is one continuous coordinate. Its spacing, type size and colour
  // are functions of that coordinate, even on a wrap or a direction reversal.
  const ink = { light: [16, 16, 17], dark: [250, 250, 250] };
  // Each bar is cropped from a real work, in exactly the same order as the
  // typographic wheel. Capture the hit regions at pointer-down so their
  // changing widths cannot pull the playhead away from a stationary finger.
  const ribbon = $('[data-ribbon]'),
    strip = ribbon.querySelector('canvas');
  const tape = strip.getContext('2d');
  const hint = $('[data-scrub-label]');
  let axisValue = 0,
    regions = [],
    scrub = null,
    hot = -1,
    repaintId = 0;
  // Decode one small contact sheet before the reader opens. The thumbnail
  // strip no longer has to decode 56 full-size images in its first layout.
  const sheetImage = new Image();
  const cellWidth = 192,
    cellHeight = 108,
    perRow = 8;
  sheetImage.decoding = 'async';
  sheetImage.src = new URL('style-ribbon.webp', document.currentScript.src).href;
  let sheetReady = false;
  const finishSheet = () => {
    sheetReady = true;
    if (viewer.open) drawRibbon(axisValue);
  };
  sheetImage.decode().then(finishSheet, finishSheet);
  function drawRibbon(position) {
    axisValue = position;
    const W = strip.width,
      H = strip.height;
    if (!W || !H) return;
    const density = H / 56,
      n = visible.length;
    const extra = Math.min(64 * density, W * 0.237);
    const gap = Math.min(3 * density, W / (n * 3.3));
    const stride = (W - extra) / n;
    const cursor = wrap(position, n);
    const next = wrap(Math.floor(cursor) + 1, n),
      share = cursor - Math.floor(cursor);
    regions = [];
    tape.clearRect(0, 0, W, H);
    let x = 0;
    for (let i = 0; i < n; i++) {
      const weight = i === Math.floor(cursor) ? 1 - share : i === next ? share : 0;
      const end = x + stride + weight * extra;
      const x1 = Math.round(x + gap * 0.5),
        x2 = Math.round(end - gap * 0.5);
      const focus = Math.exp(-Math.abs(hot - i) * 0.58);
      const curve = 8 + 5 * Math.sin(i * 0.81 + 1.7) + 3 * Math.cos(i * 0.41);
      const slope = 8 * Math.exp(-Math.abs(i - cursor) * 0.34);
      const height = Math.round(
        density *
          mix(10 + curve + slope + (hot < 0 ? 0 : focus * 12), Math.min(42, (extra / density) * 0.64), weight)
      );
      const y = Math.round((H - height) * 0.5),
        width = Math.max(1, x2 - x1);
      const r = Math.min(width / 2, 2.2 * density + weight * 5 * density);
      regions.push({ left: x / W, end: end / W, center: (x + end) / 2 / W });
      x = end;
      if (!sheetReady) continue;
      const t = visible[i];
      const row = Math.floor(t.ribbonCell / perRow);
      const packed =
        sheetImage.naturalWidth === perRow * cellWidth && (row + 1) * cellHeight <= sheetImage.naturalHeight;
      const img = packed ? sheetImage : t.img;
      tape.save();
      tape.beginPath();
      if (tape.roundRect) tape.roundRect(x1, y, width, height, r);
      else tape.rect(x1, y, width, height);
      tape.clip();
      if (img.naturalWidth) {
        const imageWidth = packed ? cellWidth : img.naturalWidth;
        const imageHeight = packed ? cellHeight : img.naturalHeight;
        const zoom = Math.max(width / imageWidth, height / imageHeight);
        const sx = width / zoom,
          sy = height / zoom;
        const focusX = (imageWidth - sx) * (0.46 + 0.12 * Math.sin(i * 2.2));
        const tx = packed ? (t.ribbonCell % perRow) * cellWidth : 0;
        const ty = packed ? row * cellHeight : 0;
        tape.drawImage(img, tx + focusX, ty + (imageHeight - sy) / 2, sx, sy, x1, y, width, height);
      } else {
        tape.fillStyle = tones[t.style.id] || '#a0a0aa';
        tape.fillRect(x1, y, width, height);
      }
      tape.restore();
      if (weight > 0) {
        tape.fillStyle = darkMode() ? '#f0f0f1' : '#171719';
        const marker = weight * width * 0.55;
        tape.fillRect((x1 + x2 - marker) / 2, H - density * 2.8, marker, Math.ceil(density * 1.8));
      }
    }
  }
  function resizeRibbon() {
    const ratio = Math.min(devicePixelRatio || 1, 3);
    const width = Math.round(strip.clientWidth * ratio);
    const height = Math.round(strip.clientHeight * ratio);
    if (!width || !height || (strip.width === width && strip.height === height)) return;
    strip.width = width;
    strip.height = height;
    drawRibbon(axisValue);
  }
  new ResizeObserver(resizeRibbon).observe(strip);
  const hit = (x, parts) => {
    const r = ribbon.getBoundingClientRect();
    const f = clamp((x - r.left) / r.width);
    const i = parts.findIndex((part) => f <= part.end);
    return i < 0 ? visible.length - 1 : i;
  };
  function showHint(i, position) {
    if (hot !== i) {
      hot = i;
      hint.textContent = nameButtons.get(visible[i]).textContent;
      drawRibbon(axisValue);
    }
    const r = ribbon.getBoundingClientRect();
    const centre = clamp(position - r.left, 24, r.width - 24);
    hint.style.left = centre + 'px';
    ribbon.classList.add('scrubbing');
  }
  function tickRibbon(e) {
    const i = hit(e.clientX, scrub?.parts || regions);
    showHint(i, e.clientX);
    if (!scrub || scrub.last === i) return;
    scrub.last = i;
    cancelAnimationFrame(repaintId);
    repaintId = requestAnimationFrame(() => {
      if (scrub) moveTo(visible[scrub.last]);
    });
  }
  ribbon.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    ribbon.setPointerCapture(e.pointerId);
    scrub = { parts: regions, id: e.pointerId, last: -1 };
    tickRibbon(e);
  });
  ribbon.addEventListener('pointermove', (e) => {
    if (scrub?.id === e.pointerId || (!scrub && e.pointerType === 'mouse')) tickRibbon(e);
  });
  function endScrub(e) {
    if (e.type === 'lostpointercapture' && e.target !== ribbon) return;
    if (scrub && e.pointerId !== scrub.id) return;
    if (scrub && e.type === 'pointerup') {
      const t = visible[hit(e.clientX, scrub.parts)];
      if (t !== chosen) moveTo(t);
    }
    cancelAnimationFrame(repaintId);
    scrub = null;
    hot = -1;
    ribbon.classList.remove('scrubbing');
    drawRibbon(axisValue);
  }
  ribbon.addEventListener('pointerleave', (e) => {
    if (!scrub) endScrub(e);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    ribbon.addEventListener(event, endScrub);
  ribbon.addEventListener('keydown', (e) => {
    if (!['Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    moveTo(e.key === 'Home' ? visible[0] : visible.at(-1));
  });

  function turnNames(position) {
    drawRibbon(position);
    const dark = document.documentElement.dataset.theme === 'dark';
    const base = dark ? ink.dark : ink.light;
    const paper = dark ? [36, 36, 38] : [242, 242, 244];
    for (let i = 0; i < visible.length; i++) {
      const btn = nameButtons.get(visible[i]);
      const d = distance(position, i),
        rank = Math.abs(d);
      if (rank > 3.65) {
        if (!btn.hidden) btn.hidden = true;
        continue;
      }
      if (btn.hidden) btn.hidden = false;
      const emphasis = 1 - Math.exp(-rank * rank * 0.9);
      const margin = portrait ? 1.84 : 2.73;
      const exit = smooth((margin - rank) / 0.56);
      const scale = (1 - 0.36 * emphasis - 0.064 * rank) * exit;
      const amount = Math.min(0.82, 0.4 * emphasis + rank * 0.19);
      const colour = base.map((b, j) => Math.round(mix(b, paper[j], amount)));
      btn.style.color = 'rgb(' + colour.join(',') + ')';
      btn.style.transform = 'translate3d(0,' + (-50 + d * 94) + '%,0) scale(' + scale + ')';
    }
  }
  const namesAxis = track(0, turnNames);
  let selectedIndex = 0;

  const darkMode = () => document.documentElement.dataset.theme === 'dark';
  // Opaque swatches for each piece. The fill is painted behind the frame.
  const swatch = (t) => {
    const hex = tones[t.style.id] || '#a6a6b2';
    const base = darkMode() ? [9, 9, 10] : [255, 255, 255];
    return base.map((v, i) =>
      Math.round(mix(v, parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16), darkMode() ? 0.22 : 0.255))
    );
  };
  let paperTone = null;
  function tintPaper(p) {
    if (!paperTone) return;
    const base = darkMode() ? [9, 9, 10] : [255, 255, 255];
    const amount = smooth((p - 0.32) / 0.68);
    const colour = base.map((v, i) => Math.round(mix(v, paperTone[i], amount)));
    paper.style.setProperty('--paper-tone', 'rgb(' + colour.join(',') + ')');
  }
  function wash(a, b, p) {
    paperTone = a.map((v, i) => mix(v, b[i], p));
    tintPaper(aperture.value);
  }

  // The first and last frames use the actual decoded thumbnail. A search
  // result or a different style leaves its own wall thumbnail in place.
  // Only expose the canvas after its entire first frame has been drawn.
  let print = null;
  function showPrint(t) {
    if (print && print.tile !== t) {
      if (print.node === print.tile.img) print.tile.button.firstElementChild.prepend(print.node);
      else print.node.remove();
      print = null;
    }
    if (t && !print) {
      const node = t === activeCard ? t.img : t.img.cloneNode();
      // On a style change the edge has already drawn the destination.
      // Keep that exact frame in front of a new DOM image until it decodes.
      const keepFrame = node !== t.img && !canvas.hidden;
      if (node !== t.img) node.decoding = 'sync';
      picture.prepend(node);
      print = { tile: t, node };
      if (keepFrame) {
        node.decode().then(
          () => {
            if (print?.node === node) canvas.hidden = true;
          },
          () => {
            /* The fully rendered canvas remains visible. */
          }
        );
        return;
      }
    }
    canvas.hidden = !!t;
  }
  // All 80 x 36 cells have integral pixel bounds. A cell always contains
  // precisely one source image. Scrubbing backwards uses the same thresholds.
  const columns = 80,
    lines = 36,
    cellW = w / columns,
    cellH = h / lines;
  const edgeMap = Array.from({ length: lines }, (_, y) =>
    Array.from({ length: columns }, (_, x) => {
      const seed = Math.sin(41.74 * x + y * 94.673) * 119.13;
      return (seed - Math.floor(seed) - 0.5) * 8.8;
    })
  );
  function blit(t) {
    const img = t.img;
    if (!img.naturalWidth) return;
    const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * k,
      dh = img.naturalHeight * k;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }
  let pair = null,
    waiting = null;
  function renderEdge(p) {
    if (!pair) return;
    const { a, b, dir, first, second } = pair;
    p = clamp(p);
    wash(first, second, p);
    if (p === 1 || p === 0) {
      blit(p === 1 ? b : a);
      return;
    }
    blit(a);
    const frontier = (columns + 9) * p - 4.5;
    const left = Math.max(0, Math.floor(frontier) - 5);
    ctx.save();
    ctx.beginPath();
    if (left > 0) ctx.rect(dir > 0 ? w - left * cellW : 0, 0, left * cellW, h);
    for (let y = 0; y < lines; y++) {
      for (let x = left; x < Math.min(columns, frontier + 5); x++) {
        if (x + edgeMap[y][x] < frontier)
          ctx.rect((dir > 0 ? columns - 1 - x : x) * cellW, y * cellH, cellW, cellH);
      }
    }
    ctx.clip();
    blit(b);
    ctx.restore();
  }
  function settleEdge(p) {
    if (!pair) return;
    current = p === 1 ? pair.b : pair.a;
    pair = null;
    showPrint(current);
    const next = waiting;
    waiting = null;
    if (next) transitionTo(next.t, next.dir);
  }
  const edge = track(0, renderEdge, settleEdge);
  function startPair(t, dir) {
    edge.stop();
    pair = { a: current, b: t, dir, first: swatch(current), second: swatch(t) };
    edge.set(0);
    showPrint(null);
  }
  function transitionTo(t, dir) {
    if (reduced.matches || !current) {
      edge.stop();
      pair = waiting = null;
      current = t;
      showPrint(t);
      const c = swatch(t);
      wash(c, c, 1);
    } else if (pair) {
      // A reverse gesture rolls the same edge back. During a burst only the
      // final destination is kept, and an in-flight edge takes the short exit.
      if (t === pair.a || t === pair.b) {
        waiting = null;
        edge.to(t === pair.a ? 0 : 1, 405);
      } else {
        waiting = { t, dir };
        edge.to(edge.value > 0.43 ? 1 : 0, 99);
      }
    } else if (current !== t) {
      startPair(t, dir);
      edge.to(1, flight === 'down' ? 185 : scrub ? 255 : 590);
    }
  }
  function describe(t) {
    const index = visible.indexOf(t);
    const item = t.style;
    ribbon.setAttribute('aria-valuenow', index + 1);
    ribbon.setAttribute('aria-valuemax', visible.length);
    ribbon.setAttribute('aria-valuetext', nameButtons.get(t).textContent);
    number.textContent = String(index + 1).padStart(2, '0') + ' / ' + visible.length;
    const community = item.kind === 'mod';
    tag.classList.toggle('community', community);
    tag.firstElementChild.setAttribute('aria-hidden', community);
    tag.lastElementChild.setAttribute('aria-hidden', !community);
    $('[data-announcement]').textContent = nameButtons.get(t).textContent;
    const url = community && window.FoliaPackages.forStyle(item);
    if (!url && document.activeElement === download) $('[data-experience]').focus({ preventScroll: true });
    download.inert = !url;
    download.setAttribute('aria-hidden', !url);
    if (url) download.href = url;
    else download.removeAttribute('href');
    for (const [entry, b] of nameButtons) {
      if (entry !== t && b.tabIndex !== 0) continue;
      b.setAttribute('aria-current', entry === t);
      b.tabIndex = entry === t ? 0 : -1;
    }
  }
  function moveTo(t, reset = false) {
    if (!t) return;
    if (!visible.includes(t)) {
      selectKind('all', false);
      selectedIndex = visible.indexOf(chosen);
      namesAxis.set(selectedIndex);
    }
    const i = visible.indexOf(t);
    const delta = distance(selectedIndex, i);
    const dir = delta < 0 ? -1 : 1;
    if (reset) {
      selectedIndex = i;
      for (const b of nameButtons.values()) b.hidden = true;
      namesAxis.set(i);
    } else {
      selectedIndex += delta;
      namesAxis.to(selectedIndex, scrub ? 205 : Math.min(630, 495 + Math.abs(delta) * 15));
    }
    chosen = t;
    describe(t);
    const ticket = ++imageTicket;
    const present = () => {
      if (ticket !== imageTicket || flight !== 'up') return;
      if (t.img.naturalWidth) transitionTo(t, dir);
      else {
        edge.stop();
        pair = waiting = current = null;
        ctx.fillStyle = '#101011';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'white';
        ctx.font = '32px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(window.__siteI18n.translate('预览图加载失败'), w / 2, h / 2);
        showPrint(null);
      }
    };
    if (t.img.complete) present();
    else t.img.decode().then(present, present);
  }
  const step = (n) => moveTo(at(selectedIndex + n));

  // One lifted picture, with two independent coordinates: wall/reader and
  // reader/cinema. Neither the viewer nor the picture is ever cross-faded.
  let layout,
    origin,
    livePose,
    pickup,
    releasePose,
    labelSize,
    arrowScale = 0,
    controlLimit = 1;
  const captionArrow = captionClone.querySelector('svg');
  const aperture = track(0, renderView, (p) => {
    if (p === 1) {
      pickup = releasePose = null;
      if (flight === 'down') {
        // A new destination was chosen before its row cleared the screen.
        // Reposition that row only now, behind the reader.
        landingPose();
        aperture.to(0, 690);
      }
    }
    if (p === 0) landed();
  });
  const cinemaAxis = track(0, renderView);
  function refreshView() {
    if (!flight) return;
    drawWall(arrangement ? arrangement.time + (arrangement.elapsed || 0) : performance.now());
    prepareBanks();
    const pos = slotFromCard(activeCard);
    if (pos) origin = { ...pos, caption: origin.caption };
    measureView();
  }
  function measureView() {
    if (!viewer.open && !flight) return;
    const bounds = slot.getBoundingClientRect(),
      box = viewport.getBoundingClientRect();
    const middle = {
      x: bounds.x + bounds.width / 2,
      y: bounds.y + bounds.height / 2,
      w: bounds.width,
      rx: 0,
      ry: 0,
      rz: 0,
      lens: 3000,
      crop: 0,
    };
    const full = {
      ...middle,
      x: box.width * 0.5,
      y: box.height * 0.5,
      w: Math.min(box.width, (box.height * 16) / 9),
    };
    layout = {
      box,
      bounds,
      middle,
      full,
      nameEdge: names.offsetLeft + names.offsetWidth + 2,
      stripWidth: ribbon.offsetWidth,
      rad: clamp(box.width * 0.0135, 12, 24),
    };
    captionClone.style.fontSize = (labelSize * bounds.width) / Math.max(1, unit) + 'px';
    renderView();
  }
  function slotFromCard(t, hovered = false) {
    if (!t?.pose || t.button.hidden) return null;
    const bank = hovered && banks.find((item) => item.tile === t);
    const src = { ...(bank?.current || t.pose) };
    const r = pin.getBoundingClientRect();
    src.x += r.x + (bank?.dx || 0);
    src.y += r.y + (bank?.dy || 0);
    if (hovered) {
      const matrix = getComputedStyle(t.button.firstElementChild).transform;
      if (matrix !== 'none') src.w *= new DOMMatrixReadOnly(matrix).a;
    }
    return src;
  }
  function captionPosition(t) {
    const label = t.button.querySelector('.wall-caption');
    const matrix = getComputedStyle(label).transform;
    if (matrix === 'none' || !label.offsetHeight) return caption;
    return clamp(1 - new DOMMatrixReadOnly(matrix).m42 / (label.offsetHeight * 1.01));
  }
  function park(t) {
    if (activeCard && activeCard !== t) activeCard.button.removeAttribute('data-lifted');
    activeCard = t;
    if (t) t.button.setAttribute('data-lifted', '');
  }
  // Keep the paper behind the gallery. The two banks of thumbnails travel
  // out along their existing rails, leaving the selected artwork in front.
  let banks = [],
    lastSpread = -1;
  function prepareBanks() {
    for (const { button } of banks) button.style.removeProperty('translate');
    const span = portrait ? height : width;
    const travel = [0, 0];
    banks = [];
    for (const tile of tiles) {
      const { button, pose } = tile;
      if (button.hidden || !pose) continue;
      const axis = portrait ? pose.y : pose.x;
      const side = axis < span / 2 ? 0 : 1;
      const clearance = pose.w * (portrait ? 0.47 : 0.68);
      travel[side] = Math.max(travel[side], (side ? span - axis : axis) + clearance);
      banks.push({ tile, button, side });
    }
    for (const item of banks) {
      const d = (item.side ? 1 : -1) * travel[item.side];
      item.x = portrait ? d * 0.086 : d;
      item.y = portrait ? d : -d * 0.142;
    }
    lastSpread = -1;
  }
  // A second click during the return can be on the other side of the
  // screen. Return the old print to its own rail at its displayed pose.
  // Both paths keep the existing clock, including a second reversal.
  function handOff(src) {
    const at = clamp(aperture.value);
    if (!at || at === 1) return;
    const old = banks.find((item) => item.tile === activeCard);
    if (old) {
      const r = pin.getBoundingClientRect();
      const pose = { ...livePose, x: livePose.x - r.x - old.dx, y: livePose.y - r.y - old.dy };
      old.release = { at, pose };
    }
    pickup = { at, pose: src };
    lastSpread = -1;
  }
  function spread(p) {
    if (p === lastSpread) return;
    lastSpread = p;
    const f = smooth(p / 0.86);
    for (const item of banks) {
      item.dx = item.x * f;
      item.dy = item.y * f;
      item.button.style.translate = item.dx + 'px ' + item.dy + 'px';
      if (item.release) {
        const { at, pose } = item.release;
        const remaining = p < at ? p / at : (1 - p) / (1 - at);
        item.current = tweenPose(item.tile.pose, pose, remaining);
        item.button.style.transform = poseTransform(item.current, unit);
        if (!remaining) item.release = item.current = null;
      }
    }
    header.style.translate = '0 ' + -150 * smooth(p / 0.56) + '%';
    coverContent.style.scale = 1 - smooth(p / 0.57);
    links.style.translate = tools.style.translate =
      '0 ' + Math.max(height * 0.24, 170) * smooth(p / 0.56) + 'px';
    plane.style.setProperty('--edge-zoom', 1 + f * 1.5);
    tintPaper(p);
  }
  function restoreGallery() {
    for (const { button } of banks) button.style.removeProperty('translate');
    banks = [];
    for (const element of [header, links, tools]) element.style.removeProperty('translate');
    coverContent.style.removeProperty('scale');
    plane.style.removeProperty('--edge-zoom');
    paper.style.removeProperty('--paper-tone');
    paperTone = null;
    exhibit.classList.remove('in-reader');
  }
  function renderView() {
    if (!layout || !origin || !flight) return;
    const { box, bounds, middle, full, rad } = layout;
    const p = clamp(aperture.value),
      z = clamp(cinemaAxis.value);
    const showUI = 1 - smooth(z / 0.65);
    const controls = Math.min(p, controlLimit);
    const text = smooth((controls - 0.4) / 0.6) * showUI;
    const lift = pickup ? clamp((p - pickup.at) / (1 - pickup.at)) : p;
    // Esc can land in the middle of the lift. Keep the hovered size and
    // caption at the turning point, then resolve to the resting thumbnail.
    const carry = releasePose ? smooth(p / releasePose.at) : 0;
    const base = releasePose ? tweenPose(origin, releasePose.origin, carry) : origin;
    const label = releasePose ? mix(origin.caption, releasePose.origin.caption, carry) : origin.caption;
    const icon = releasePose ? mix(arrowScale, releasePose.arrowScale, carry) : arrowScale;
    const start = pickup ? tweenPose(base, pickup.pose, clamp(p / pickup.at)) : base;
    const r = tweenPose(start, middle, lift);
    livePose = tweenPose(r, full, z);
    const H = box.height;
    spread(p);
    cinema.style.setProperty('--shutter', smooth(z / 0.94));
    // Move the picture and its caption in a single coordinate system. No
    // part of the caption can cross the moving edge of the picture.
    previewFrame.style.transform = poseTransform(livePose, bounds.width, bounds.left, bounds.top);
    picture.style.borderRadius = mix(bounds.width * 0.046, rad, lift) * (1 - z) + 'px';
    picture.style.clipPath = livePose.crop ? 'inset(' + livePose.crop * 50 + '% 0)' : 'none';
    captionClone.style.transform = 'translateY(' + (1 - (1 - smooth(lift / 0.45)) * label) * 101 + '%)';
    captionArrow.style.transform = 'scale(' + icon * (1 - smooth(lift / 0.45)) + ')';
    // Bring in the entire index from the edge. All baselines stay intact,
    // even if the user reverses halfway through the reveal.
    const line = smooth((controls - 0.62) / 0.38) * showUI;
    names.style.transform = 'translate3d(' + (text - 1) * layout.nameEdge + 'px,0,0)';
    meta.style.setProperty('--info-offset', (1 - line) * 155 + '%');
    head.style.transform = 'translate3d(0,' + -135 * (1 - text) + '%,0)';
    buttons.style.transform =
      'translate3d(0,' + (1 - smooth((controls - 0.4) / 0.6)) * Math.max(175, H * 0.2) + 'px,0)';
    exitZoom.style.transform = 'translateY(' + (1 - smooth((z - 0.25) / 0.75)) * -175 + '%)';
    enlarge.style.setProperty('--tool-offset', (line - 1) * 155 + '%');
    strip.style.clipPath = 'inset(' + 50 * z + '% 0)';
    const space = ((layout.stripWidth + 13) / 2) * z;
    buttons.firstElementChild.style.translate = space + 'px 0';
    buttons.lastElementChild.style.translate = -space + 'px 0';
  }
  function fallback(t) {
    return {
      x: width / 2,
      y: height / 2,
      w: Math.min(width * 0.25, 220),
      rz: 0,
      rx: 0,
      ry: 0,
      lens: 2600,
      crop: 1,
      caption: 0,
    };
  }
  function showStyle(t, source = null, keyboard = false) {
    if (viewer.open) {
      moveTo(t);
      return;
    }
    speed = 0;
    const returning = flight === 'down';
    const src = source || slotFromCard(t, true) || fallback(t);
    const sourceCaption = source ? 0 : captionPosition(t);
    const icon = getComputedStyle(t.button.querySelector('.wall-caption svg')).transform;
    aimAt(null);
    labelSize = parseFloat(getComputedStyle(t.button.querySelector('.wall-caption')).fontSize);
    const changeCard = returning && t !== activeCard;
    if (changeCard) {
      handOff(src);
      releasePose = null;
      edge.stop();
      pair = waiting = current = null;
    }
    fromButton = t.button;
    if (arrangement && !returning) arrangement.elapsed = performance.now() - arrangement.time;
    viewer.inert = false;
    head.inert = names.inert = meta.inert = ribbon.inert = false;
    exitZoom.inert = true;
    viewer.classList.remove('leaving');
    // Populate the hidden dialog before its first layout and native focus.
    // Reading its bounds between individual content edits forces extra layouts.
    flight = 'up';
    controlLimit = 1;
    if (!returning || changeCard) {
      if (!returning) {
        exhibit.classList.add('in-reader');
        prepareBanks();
        aperture.set(0);
      }
      origin = { ...(changeCard && !source ? slotFromCard(t) || src : src), caption: sourceCaption };
      arrowScale = !source && icon !== 'none' ? new DOMMatrixReadOnly(icon).a : 0;
      park(source ? null : t);
      showPrint(t);
      captionClone.querySelector('span').textContent = nameButtons.get(t).textContent;
      cinemaAxis.set(0);
      moveTo(t, true);
    } else {
      moveTo(t);
    }
    viewer.showModal();
    measureView();
    // A pointer opening the reader does not select its back button. Tab
    // still starts with Back, as does keyboard activation of a thumbnail.
    const focus = keyboard ? back : viewer;
    if (document.activeElement !== focus) focus.focus({ preventScroll: true });
    aperture.to(1, changeCard ? 690 : returning ? 495 : 775);
  }
  function landingPose() {
    // Travel back to the selected artwork. Reposition the wall behind a fully
    // open reader only if this artwork has been panned beyond the viewport.
    const t = chosen;
    const at = aperture.value;
    releasePose = at > 0 && at < 1 ? { at, origin, arrowScale } : null;
    arrowScale = 0;
    // A search started on the cover may explicitly open a community style.
    // Return that artwork to the full library, never to a branding slot.
    if (category !== 'builtin' && scrollY < height * 0.69) {
      window.scrollTo({ top: height, behavior: 'instant' });
      scrollState();
      arrangement = null;
      drawWall(performance.now());
      prepareBanks();
    }
    if (t === activeCard && t.pose && !t.button.hidden) {
      origin = { ...slotFromCard(t), caption };
      return;
    }
    arrangement = null;
    if (!t.pose || t.button.hidden || !onScreen(t.pose, -0.12) || t.pose.crop > 0) {
      shift = -t.col - stagger(t.row);
    }
    drawWall(performance.now());
    prepareBanks();
    spread(aperture.value);
    const dest = slotFromCard(t);
    if (!dest) return;
    park(t);
    origin = { ...dest, caption };
    captionClone.querySelector('span').textContent = nameButtons.get(t).textContent;
  }
  function landed() {
    if (flight !== 'down') return;
    flight = null;
    showPrint(null);
    canvas.hidden = true;
    park(null);
    restoreGallery();
    layout = origin = livePose = pickup = releasePose = null;
    viewer.classList.remove('leaving');
    namesAxis.stop();
    edge.stop();
    pair = waiting = current = null;
    prev = 0;
    if (arrangement) arrangement.time = performance.now() - (arrangement.elapsed || 0);
    if (document.activeElement === document.body && !tools.inert)
      tools.querySelector('[data-index]').focus({ preventScroll: true });
    hold(1300);
    schedule();
  }
  function closeViewer(immediate = false) {
    if (!viewer.open) return;
    setPointed(null);
    ++imageTicket;
    swipe = null;
    endScrub({ pointerId: scrub?.id });
    controlLimit = clamp(aperture.value);
    const changingRow = !immediate && !reduced.matches && controlLimit < 0.86 && chosen !== activeCard;
    if (!changingRow) landingPose();
    if (pair) {
      waiting = null;
      if (chosen === pair.b || chosen === pair.a) edge.to(chosen === pair.b ? 1 : 0, 185);
      else transitionTo(chosen, 1);
    }
    document.dispatchEvent(new CustomEvent('folia:style', { detail: chosen.style }));
    flight = 'down';
    viewer.classList.add('leaving');
    viewer.close();
    viewer.inert = true;
    viewer.classList.remove('zoom');
    picture.setAttribute('aria-label', window.__siteI18n.translate('放大预览'));
    if (fromButton && !fromButton.hidden) fromButton.focus({ preventScroll: true });
    else if (!tools.inert) tools.querySelector('[data-index]').focus({ preventScroll: true });
    cinemaAxis.to(0, immediate ? 0 : 310);
    if (changingRow) aperture.to(1, 165);
    else aperture.to(0, immediate ? 0 : 690);
  }
  function zoom() {
    setPointed(null);
    const enlarged = viewer.classList.toggle('zoom');
    picture.setAttribute('aria-label', window.__siteI18n.translate(enlarged ? '退出大图' : '放大预览'));
    head.inert = names.inert = meta.inert = ribbon.inert = enlarged;
    exitZoom.inert = !enlarged;
    if (document.activeElement === exitZoom || head.contains(document.activeElement))
      picture.focus({ preventScroll: true });
    cinemaAxis.to(enlarged ? 1 : 0, 525);
  }
  // Moving under a stationary cursor can fire pointerover/leave many
  // frames apart. Only actual pointer movement should highlight controls.
  // Activation, swiping and keyboard navigation stay available throughout.
  let pointed = null;
  function setPointed(target) {
    if (pointed === target) return;
    pointed?.classList.remove('pointed');
    pointed = target;
    pointed?.classList.add('pointed');
  }
  viewer.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.buttons || aperture.value < 0.9) return;
    setPointed(e.target.closest('button, a'));
  });
  viewer.addEventListener('pointerout', (e) => {
    if (pointed && !pointed.contains(e.relatedTarget)) setPointed(null);
  });
  exitZoom.inert = true;
  back.addEventListener('click', () => closeViewer());
  function dismissLevel() {
    if (viewer.classList.contains('zoom')) zoom();
    else closeViewer();
  }
  viewer.addEventListener('cancel', (e) => {
    e.preventDefault();
    dismissLevel();
  });
  exitZoom.addEventListener('click', zoom);
  $('[data-experience]').addEventListener('click', () => closeViewer());
  $$('[data-step]').forEach((b) => b.addEventListener('click', () => step(Number(b.dataset.step))));
  viewer.addEventListener('keydown', (e) => {
    // Native cancel can run a frame after the input modality changes,
    // briefly outlining a pointer-focused control as the reader retreats.
    if (e.key === 'Escape' && !e.isComposing) {
      e.preventDefault();
      if (!e.repeat) dismissLevel();
      return;
    }
    if (e.key === 'Enter' && e.repeat) e.preventDefault();
    if (['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      step(e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1);
    }
  });
  let swipe = null,
    blockClick = 0,
    accumulator = 0,
    lastStep = -Infinity;
  const viewBody = $('.viewer-body');
  viewBody.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || e.target.closest('a')) return;
    blockClick = 0;
    swipe = {
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      origin: selectedIndex,
      stamp: e.timeStamp,
      active: false,
      axis: null,
      rate: 0,
      amount: 0,
      base: namesAxis.value,
    };
  });
  viewBody.addEventListener('pointermove', (e) => {
    if (!swipe || swipe.id !== e.pointerId) return;
    const dx = swipe.x - e.clientX,
      dy = swipe.y - e.clientY;
    if (!swipe.active) {
      if (Math.hypot(dx, dy) < 7) return;
      swipe.active = true;
      swipe.base = namesAxis.value;
      swipe.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      viewBody.setPointerCapture(e.pointerId);
    }
    const extent =
      swipe.axis === 'x' ? clamp(livePose.w * 0.6, 140, 460) : clamp(innerHeight * 0.18, 108, 218);
    const amount = clamp((swipe.axis === 'x' ? dx : dy) / extent, -1, 1);
    swipe.rate =
      0.48 * swipe.rate + (0.52 * (amount - swipe.amount)) / Math.max(e.timeStamp - swipe.stamp, 5);
    swipe.stamp = e.timeStamp;
    swipe.amount = amount;
    if (reduced.matches) return;
    namesAxis.set(swipe.base + amount);
    const dir = amount >= 0 ? 1 : -1,
      adjacent = at(swipe.origin + dir);
    if (!adjacent.img.naturalWidth || !current || edge.running) return;
    if (!pair || pair.b !== adjacent) startPair(adjacent, dir);
    edge.set(Math.abs(amount));
  });
  function liftGesture(e) {
    if (e.type === 'lostpointercapture' && e.target !== viewBody) return;
    if (!swipe || swipe.id !== e.pointerId) return;
    const gesture = swipe;
    swipe = null;
    if (!gesture.active) return;
    const momentum = e.timeStamp - gesture.stamp < 85 ? gesture.rate : 0;
    const predicted = gesture.amount + momentum * 70;
    const delta = e.type === 'pointercancel' || Math.abs(predicted) < 0.23 ? 0 : Math.sign(predicted);
    blockClick = performance.now() + 250;
    moveTo(at(gesture.origin + delta));
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    viewBody.addEventListener(type, liftGesture);
  viewBody.addEventListener(
    'click',
    (e) => {
      if (e.detail && performance.now() < blockClick) {
        e.preventDefault();
        e.stopPropagation();
        blockClick = 0;
      }
    },
    true
  );
  picture.addEventListener('click', zoom);
  viewer.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (e.timeStamp - lastStep < 210) return;
      if (delta * accumulator < 0) accumulator = 0;
      accumulator += delta;
      if (Math.abs(accumulator) >= 35) {
        step(Math.sign(accumulator));
        lastStep = e.timeStamp;
        accumulator = 0;
      }
    },
    { passive: false }
  );
  new ResizeObserver(() => {
    if (viewer.open) measureView();
  }).observe(slot);

  const sheet = $('.catalog-sheet');
  let sheetOrigin = null;
  const drawer = track(
    0,
    (p) => {
      const pct = (1 - clamp(p)) * 103;
      sheet.style.transform =
        innerWidth <= 700 ? 'translate3d(0,' + pct + '%,0)' : 'translate3d(' + pct + '%,0,0)';
    },
    (p) => {
      if (p === 0) {
        catalog.classList.remove('leaving');
        sheetOrigin?.removeAttribute('data-lifted');
        sheetOrigin = null;
        schedule();
      }
    }
  );
  function dismissIndex() {
    if (!catalog.open) return;
    catalog.classList.add('leaving');
    catalog.close();
    drawer.to(0, 450);
    hold(1300);
  }
  const searchItems = tiles.map((t) => {
    const row = document.createElement('button');
    row.type = 'button';
    const label = document.createElement('span'),
      tag = document.createElement('small');
    label.textContent = t.style.label;
    tag.textContent = t.style.tag;
    const thumb = t.img.cloneNode();
    row.append(thumb, label, tag);
    row.addEventListener('click', (event) => {
      const r = thumb.getBoundingClientRect();
      const source = {
        x: r.x + r.width / 2,
        y: r.y + r.height / 2,
        w: r.width,
        rx: 0,
        ry: 0,
        rz: 0,
        crop: 0,
        lens: 3000,
      };
      if (!viewer.open) {
        sheetOrigin = thumb;
        thumb.setAttribute('data-lifted', '');
      }
      dismissIndex();
      if (!viewer.open && !visible.includes(t)) selectKind('all', false);
      showStyle(t, source, event.detail === 0);
    });
    list.append(row);
    return { t, row };
  });
  function filterList() {
    const key = search.value.trim().toLowerCase();
    let matches = 0;
    for (const { t, row } of searchItems) {
      row.hidden =
        (!visible.includes(t) && !key) ||
        ![t.style.label, t.style.id, t.style.tag, row.textContent].join(' ').toLowerCase().includes(key);
      if (!row.hidden) matches++;
      row.setAttribute('aria-current', viewer.open && t === chosen);
    }
    $('[data-empty]').hidden = matches > 0;
    list.scrollTop = 0;
  }
  function openIndex() {
    if (catalog.open) return;
    speed = 0;
    aimAt(null);
    sheetOrigin?.removeAttribute('data-lifted');
    sheetOrigin = null;
    search.value = '';
    filterList();
    catalog.classList.remove('leaving');
    catalog.showModal();
    search.focus({ preventScroll: true });
    const active = list.querySelector('[aria-current=true]:not([hidden])');
    if (active) list.scrollTop = active.offsetTop - (list.clientHeight - active.offsetHeight) / 2;
    if (!drawer.running) drawer.set(0);
    drawer.to(1, 540);
  }
  for (const b of $$('[data-index]')) b.addEventListener('click', openIndex);
  search.addEventListener('input', filterList);
  catalog.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (!e.repeat) dismissIndex();
    } else if (e.key === 'Enter' && e.target === search) {
      e.preventDefault();
      if (!e.repeat) list.querySelector('button:not([hidden])')?.click();
    } else if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      const matches = [...list.querySelectorAll('button:not([hidden])')];
      if (!matches.length) return;
      const idx = matches.indexOf(document.activeElement);
      const next =
        idx === -1
          ? e.key === 'ArrowDown'
            ? 0
            : matches.length - 1
          : wrap(idx + (e.key === 'ArrowDown' ? 1 : -1), matches.length);
      matches[next].focus();
    }
  });
  $('[data-dismiss-index]').addEventListener('click', dismissIndex);
  catalog.addEventListener('cancel', (e) => {
    e.preventDefault();
    dismissIndex();
  });
  catalog.addEventListener('click', (e) => {
    if (e.target === catalog) dismissIndex();
  });
  document.addEventListener('keydown', (e) => {
    if (
      viewer.open ||
      catalog.open ||
      progress < 0.99 ||
      window.scrollY > height * 1.15 ||
      document.body.matches('.nav-open,.embed-open,.group-open,.dlm-open,.ios-warning-open')
    )
      return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      hold();
      speed = 0;
      if (reduced.matches) shift += e.key === 'ArrowLeft' ? 1 : -1;
      else speed = ((e.key === 'ArrowLeft' ? 1 : -1) * (unit + gutter)) / 230;
      schedule();
    }
  });
})();
