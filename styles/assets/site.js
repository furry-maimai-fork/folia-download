/* Folia download site — page chrome, mod grid, archive tabs. */
(() => {
  const D = window.FOLIA;
  if (!D) return;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const asset = (path) => `styles/${path}`;
  const esc = (s) =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );

  /* A single featured artwork plus an index of the curated featured mods.
     The columns roll in sequence. Each column draws two butt-joined source
     rectangles, so scrubbing backwards never reveals a captured blend. */
  const { track, clamp, mix, smooth, indicator, reduced, replace, fitHeight } = window.FoliaMotion;
  const grid = $('[data-mod-grid]');
  const filters = $('[data-mod-filters]');
  const count = $('[data-mod-count]');
  const setModCount = (n) => {
    count.dataset.i18nVars = JSON.stringify({ count: n });
    count.textContent = window.__siteI18n?.translate('{count} 个模组', { count: n }) ?? n + ' 个模组';
  };
  const cats = ['全部', ...new Set(D.mods.map((m) => m.category))];
  const stage = $('[data-mod-stage]');
  const display = $('[data-mod-canvas]');
  const context = display.getContext('2d', { alpha: false });
  const copy = $('[data-mod-copy]');
  const caption = copy.closest('.mod-caption');
  const exhibit = stage.closest('.mod-exhibit');
  const action = $('[data-mod-download]');
  const ribbon = $('[data-mod-credits]');
  const prev = $('[data-mod-previous]'),
    next = $('[data-mod-next]');
  const total = $('[data-mod-total]');
  const details = $('[data-mod-description]');
  const focusMod = D.mods.find((m) => m.id === 'candy-flight') || D.mods[0];
  const all = [focusMod, ...D.mods.filter((m) => m !== focusMod)];
  const modButtons = new Map(),
    images = new Map();
  let pool = all,
    selected = focusMod,
    shown = null,
    segment = null,
    pending = null,
    request = 0;
  const width = display.width,
    height = display.height;
  function drawSpan(img, x, y, w, h, dy) {
    if (h <= 0 || !img?.naturalWidth) return;
    const ratio = Math.max(width / img.naturalWidth, height / img.naturalHeight);
    const sx = (img.naturalWidth - width / ratio) / 2 + x / ratio,
      sy = (img.naturalHeight - height / ratio) / 2 + y / ratio;
    context.drawImage(img, sx, sy, w / ratio, h / ratio, x, dy, w, h);
  }
  function drawWork(p) {
    if (!segment) return;
    const { from, to, sign } = segment;
    const first = images.get(from),
      last = images.get(to);
    const slices = 20,
      slit = width / slices;
    context.fillStyle = '#111114';
    context.fillRect(0, 0, width, height);
    for (let i = 0; i < slices; i++) {
      const delay = (0.27 * (sign > 0 ? i : slices - i - 1)) / (slices - 1);
      const roll = smooth((p - delay) / 0.73);
      const d = Math.round(height * roll),
        x = i * slit;
      if (sign > 0) {
        drawSpan(first, x, d, slit, height - d, 0);
        drawSpan(last, x, 0, slit, d, height - d);
      } else {
        drawSpan(first, x, 0, slit, height - d, d);
        drawSpan(last, x, height - d, slit, d, 0);
      }
    }
  }
  const barrel = track(0, drawWork, (p) => {
    if (!segment) return;
    shown = p === 1 ? segment.to : segment.from;
    segment = null;
    const queued = pending;
    pending = null;
    if (queued) rollTo(queued.mod, queued.sign);
  });
  function rollTo(mod, sign) {
    if (reduced.matches || !shown) {
      barrel.stop();
      segment = pending = null;
      shown = mod;
      context.fillStyle = '#111114';
      context.fillRect(0, 0, width, height);
      drawSpan(images.get(mod), 0, 0, width, height, 0);
    } else if (segment) {
      pending = null;
      if (mod === segment.from || mod === segment.to) barrel.to(mod === segment.from ? 0 : 1, 475);
      else {
        pending = { mod, sign };
        barrel.to(barrel.value < 0.38 ? 0 : 1, 125);
      }
    } else if (shown !== mod) {
      segment = { from: shown, to: mod, sign };
      barrel.set(0);
      barrel.to(1, 762);
    }
  }
  function showWork(mod, sign) {
    const img = images.get(mod);
    const id = ++request;
    const displayReady = () => {
      if (id !== request) return;
      if (img.naturalWidth) {
        stage.classList.remove('missing');
        rollTo(mod, sign);
      } else {
        stage.classList.add('missing');
        barrel.stop();
        pending = segment = shown = null;
      }
    };
    if (img.complete) displayReady();
    else img.decode().then(displayReady, displayReady);
  }
  const mobile = matchMedia('(max-width:820px)');
  function pick(mod, sign = 1, animate = true) {
    const old = selected;
    selected = mod;
    const idx = pool.indexOf(mod);
    for (const [key, button] of modButtons) {
      button.setAttribute('aria-pressed', key === mod);
      button.tabIndex = key === mod ? 0 : -1;
    }
    const row = modButtons.get(mod);
    const size = pool.length;
    total.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(size).padStart(2, '0');
    prev.disabled = next.disabled = size <= 1;
    if (mobile.matches) {
      const left = row.offsetLeft - (grid.clientWidth - row.offsetWidth) / 2;
      grid.scrollTo({ left, behavior: animate && !reduced.matches ? 'smooth' : 'instant' });
    } else if (grid.scrollHeight > grid.clientHeight) {
      // Keep the selected row in the desktop list's own viewport without
      // letting the full catalogue stretch the exhibit.
      const top = row.offsetTop;
      const bottom = top + row.offsetHeight;
      if (top < grid.scrollTop || bottom > grid.scrollTop + grid.clientHeight) {
        grid.scrollTo({
          top: top - (grid.clientHeight - row.offsetHeight) / 2,
          behavior: animate && !reduced.matches ? 'smooth' : 'instant',
        });
      }
    }
    // Commit the package, file size and title at the same aperture boundary.
    const update = () => {
      const pkg = window.FoliaPackages.forFeature(mod);
      $('.mod-work-name').textContent = mod.name;
      ribbon.textContent = mod.author;
      $('[data-mod-version]').textContent = 'v' + pkg.version;
      const pending = pkg.pending === true;
      const delisted = pkg.delisted === true;
      const translate = text => window.__siteI18n?.translate(text) || text;
      details.textContent = delisted
        ? mod.desc + '\n' + translate('已下架') + (pkg.reason ? '：' + pkg.reason : '')
        : mod.desc;
      if (pending || delisted) {
        action.removeAttribute('href');
        action.setAttribute('aria-disabled', 'true');
        action.querySelector('span').textContent = translate(delisted ? '已下架' : '待审核');
      } else {
        action.href = pkg.url;
        action.removeAttribute('aria-disabled');
        action.querySelector('span').textContent = translate('下载 ZIP');
      }
      action.dataset.dlmSize = pkg.size;
      action.setAttribute(
        'aria-label',
        translate(delisted ? '已下架' : pending ? '待审核' : '下载模组') + ' ' + translate(mod.name)
      );
      $('[data-mod-size]').textContent = delisted ? translate('已下架') : pending ? translate('暂未开放') : pkg.size;
      display.setAttribute('aria-label', mod.name);
    };
    if (old !== mod && animate) replace(copy, () => fitHeight(caption, update), sign, 360);
    else if (!animate) update();
    showWork(mod, sign);
  }
  const advance = (dir) => {
    if (pool.length > 1) pick(pool[(pool.indexOf(selected) + dir + pool.length) % pool.length], dir);
  };
  all.forEach((mod, i) => {
    const row = document.createElement('button');
    row.className = 'mod-work';
    row.type = 'button';
    row.setAttribute('data-category', mod.category);
    row.innerHTML =
      '<span class="mod-mini"><img alt="" draggable="false"></span>' +
      '<span class="mod-item-name"></span><span class="mod-item-kind"></span>' +
      '<svg class="line-icon"><use href="#f-next"/></svg>';
    $('.mod-item-name', row).textContent = mod.name;
    $('.mod-item-kind', row).textContent = mod.category;
    const img = $('img', row);
    img.decoding = 'async';
    img.fetchPriority = 'low';
    img.src = asset(mod.preview);
    images.set(mod, img);
    modButtons.set(mod, row);
    row.addEventListener('click', () =>
      pick(mod, Math.sign(pool.indexOf(mod) - pool.indexOf(selected)) || 1)
    );
    grid.append(row);
  });
  const filterButtons = cats.map((c, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'filter' + (!i ? ' is-active' : '');
    button.dataset.filter = c;
    button.setAttribute('aria-pressed', !i);
    const total = all.filter((m) => !i || m.category === c).length;
    button.innerHTML = esc(c) + '<span>' + total + '</span>';
    button.addEventListener('click', () => {
      if (button.classList.contains('is-active')) return;
      filterButtons.forEach((btn) => {
        btn.classList.toggle('is-active', btn === button);
        btn.setAttribute('aria-pressed', btn === button);
      });
      const nextPool = all.filter((m) => !i || m.category === c);
      const positions = new Map();
      for (const [m, b] of modButtons)
        if (!b.hidden) {
          positions.set(m, { y: b.getBoundingClientRect().y, clip: getComputedStyle(b).clipPath });
        }
      fitHeight(
        exhibit,
        () => {
          for (const [m, b] of modButtons) {
            b.getAnimations().forEach((a) => a.cancel());
            b.hidden = !nextPool.includes(m);
          }
        },
        445
      );
      pool = nextPool;
      setModCount(pool.length);
      if (mobile.matches && filters.scrollWidth > filters.clientWidth)
        filters.scrollTo({
          left: button.offsetLeft - (filters.clientWidth - button.offsetWidth) / 2,
          behavior: reduced.matches ? 'instant' : 'smooth',
        });
      pick(pool.includes(selected) ? selected : pool[0], 1);
      if (!reduced.matches && !mobile.matches) {
        for (const m of pool) {
          const b = modButtons.get(m);
          const before = positions.get(m),
            after = b.getBoundingClientRect();
          const dy = before ? before.y - after.y : 18;
          b.animate(
            [
              {
                transform: 'translateY(' + dy + 'px)',
                clipPath: before ? (before.clip === 'none' ? 'inset(0)' : before.clip) : 'inset(0 0 100%)',
              },
              { transform: 'none', clipPath: 'inset(0)' },
            ],
            { duration: 435, easing: window.FoliaMotion.ease }
          );
        }
      }
    });
    filters.append(button);
    return button;
  });
  setModCount(pool.length);
  indicator(filters, '.is-active');
  pick(focusMod, 1, false);
  document.addEventListener('folia:packages', () => pick(selected, 1, false));
  document.addEventListener('folia:language', () => {
    const pkg = window.FoliaPackages.forFeature(selected);
    action.setAttribute(
      'aria-label',
      window.__siteI18n.translate(pkg.delisted === true ? '已下架' : pkg.pending === true ? '待审核' : '下载模组') + ' ' +
        window.__siteI18n.translate(selected.name)
    );
  });
  prev.addEventListener('click', () => advance(-1));
  next.addEventListener('click', () => advance(1));
  grid.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === 'Home') pick(pool[0], -1);
    else if (e.key === 'End') pick(pool.at(-1), 1);
    else advance(e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1);
    modButtons.get(selected).focus({ preventScroll: true });
  });
  let sweep = null;
  display.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || pool.length < 2) return;
    sweep = { id: e.pointerId, x: e.clientX, sign: 0, delta: 0, stamp: e.timeStamp };
    display.setPointerCapture(e.pointerId);
  });
  display.addEventListener('pointermove', (e) => {
    if (!sweep || sweep.id !== e.pointerId || barrel.running || !shown || reduced.matches) return;
    const dx = sweep.x - e.clientX;
    const sign = Math.sign(dx) || 1;
    const dest = pool[(pool.indexOf(selected) + sign + pool.length) % pool.length];
    if (!images.get(dest).naturalWidth) return;
    sweep.sign = sign;
    sweep.delta = clamp(Math.abs(dx) / (display.clientWidth * 0.65));
    segment = { from: shown, to: dest, sign };
    barrel.set(sweep.delta);
  });
  function release(e) {
    if (!sweep || sweep.id !== e.pointerId) return;
    const dx = sweep.x - e.clientX;
    const quick = Math.abs(dx) / Math.max(1, e.timeStamp - sweep.stamp) > 0.52;
    if (e.type === 'pointerup' && (sweep.delta > 0.5 || (Math.abs(dx) > 32 && (quick || reduced.matches))))
      advance(Math.sign(dx));
    else if (sweep.sign && segment) barrel.to(0, 345);
    sweep = null;
  }
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((event) =>
    display.addEventListener(event, release)
  );

  /* ---------- archive tabs ---------- */
  const table = $('[data-archive-table]');
  const archiveTabs = $('[data-archive-tabs]');
  const archiveLink = $('[data-archive-link]');
  const archiveHint = $('[data-archive-hint]');
  let currentArchive = 'main';

  const platformLabel = (channel) =>
    (channel === 'lite' || channel === 'kotlin')
      ? 'Android APK'
      : channel === 'winlite' ? 'Windows EXE' : 'Windows EXE';

  const renderArchive = (channel) => {
    if (!table) return;
    currentArchive = channel;
    const list =
      (channel === 'lite'
        ? D.liteVersions
        : channel === 'winlite'
          ? D.winLiteVersions
          : channel === 'kotlin'
            ? D.kotlinVersions
            : D.mainVersions).slice(0, 5);
    if (archiveLink) {
      archiveLink.href =
        channel === 'kotlin'
          ? D.kotlinRepo + '/releases'
          : channel === 'lite'
            ? D.liteRepo + '/releases'
            : channel === 'winlite'
              ? D.winLiteRepo + '/releases'
              : D.mainRepo + '/releases';
    }
    if (archiveHint) archiveHint.textContent = platformLabel(channel);
    table.innerHTML = list
      .map((ver) => {
        const url =
          channel === 'kotlin'
            ? D.fileFor('kotlin', 'android', ver.v)
            : channel === 'lite'
              ? D.fileFor('lite', 'android', ver.v)
              : channel === 'winlite'
                ? D.fileFor('winlite', 'windows', ver.v)
                : D.fileFor('main', 'windows', ver.v);
        return `<a class="archive-row${ver.latest ? ' is-latest' : ''}" href="${esc(url)}">
        <span class="ar-version">${esc(ver.v)}${ver.latest ? '<i>最新</i>' : ''}</span>
        <span class="ar-date">${esc(ver.date)}</span>
        <span class="ar-note">${esc(ver.note)}</span>
        <span class="ar-size">${esc(ver.size)}</span>
        <span class="ar-download" aria-hidden="true"><svg class="line-icon"><use href="#f-dl"/></svg></span>
      </a>`;
      })
      .join('');
    if (archiveTabs) {
      $$('[data-archive]', archiveTabs).forEach((b) => {
        const on = b.dataset.archive === channel;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
    }
    window.applyTextFloor?.();
  };
  if (table) {
    renderArchive('main');
    if (archiveTabs) {
      archiveTabs.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-archive]');
        if (!btn) return;
        if (btn.dataset.archive === currentArchive && btn.classList.contains('is-active')) return;
        const choices = $$('[data-archive]', archiveTabs);
        const sign = Math.sign(
          choices.indexOf(btn) - choices.findIndex((t) => t.classList.contains('is-active'))
        );
        choices.forEach((tab) => {
          tab.classList.toggle('is-active', tab === btn);
          tab.setAttribute('aria-selected', tab === btn);
        });
        replace(table, () => fitHeight(table, () => renderArchive(btn.dataset.archive), 510), sign, 415);
      });
    }
  }

  window.FoliaSite = {
    refreshArchive: () => renderArchive(currentArchive),
  };

  /* ---------- Lite download branch ---------- */
  const liteBranches = $$('[data-lite-branch]');
  function pickBranch(branch) {
    const next = branch === 'gecko' ? 'gecko' : 'stable';
    window.__FOLIA_LITE_BRANCH = next;
    for (const button of liteBranches) {
      const on = button.dataset.liteBranch === next;
      button.classList.toggle('is-active', on);
      button.setAttribute('aria-pressed', on);
    }
  }
  pickBranch(new URLSearchParams(location.search).get('branch'));
  for (const button of liteBranches) {
    button.addEventListener('click', () => {
      pickBranch(button.dataset.liteBranch);
      window.FoliaUI?.refresh();
      if (location.protocol === 'file:') return;
      const url = new URL(location.href);
      if (button.dataset.liteBranch === 'stable') url.searchParams.delete('branch');
      else url.searchParams.set('branch', 'gecko');
      history.replaceState(null, '', url);
    });
  }

  const year = new Date().getFullYear();
  $$('[data-year]').forEach((el) => {
    el.textContent = year;
  });
})();
