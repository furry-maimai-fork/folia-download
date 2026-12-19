/* Folia download site — page chrome, mod grid, archive tabs. */
(() => {
  const D = window.FOLIA;
  if (!D) return;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const asset = (path) => `styles/${path}`;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- mobile nav ---------- */
  const header = $('[data-header]');
  const menuBtn = $('[data-menu-toggle]');
  const mobileNav = $('[data-mobile-nav]');
  const closeNav = () => {
    document.body.classList.remove('nav-open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    if (mobileNav) mobileNav.setAttribute('aria-hidden', 'true');
  };
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', () => {
      const open = !document.body.classList.contains('nav-open');
      document.body.classList.toggle('nav-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      mobileNav.setAttribute('aria-hidden', String(!open));
    });
    $$('a', mobileNav).forEach((a) => a.addEventListener('click', closeNav));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeNav(); });
  }

  const onScroll = () => {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- rendered style marquees ---------- */
  const styleData = window.FOLIA_STYLES || [];
  const styleCard = (item, i) => `
    <figure class="style-card">
      <span class="style-img"><img src="${esc(item.image)}" alt="${esc(item.label)} 样式真实渲染" loading="lazy" decoding="async" width="600" height="338" /></span>
      <figcaption><b>${esc(item.label)}</b><small>${esc(item.tag)} ${String(i + 1).padStart(2, '0')}</small><span>${esc(item.id)}</span></figcaption>
    </figure>`;

  $$('[data-style-track]').forEach((track) => {
    const kind = track.dataset.styleTrack;
    const list = styleData.filter((item) => item.kind === kind);
    if (!list.length) return;
    const cards = list.map(styleCard).join('');
    track.innerHTML = `<div class="style-set">${cards}</div><div class="style-set" aria-hidden="true">${cards}</div>`;
    track.style.setProperty('--style-duration', `${kind === 'builtin' ? 58 : 115}s`);
  });

  const warmAllStyles = () => {
    $$('.style-card img').forEach((img) => { img.loading = 'eager'; });
  };
  window.addEventListener('load', () => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(warmAllStyles, { timeout: 2500 });
    else window.setTimeout(warmAllStyles, 1400);
  }, { once: true });

  const styleSection = $('#styles');
  if (styleSection && 'IntersectionObserver' in window) {
    const warmStyles = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      $$('.style-card img').forEach((img) => { img.loading = 'eager'; });
      warmStyles.disconnect();
    }, { rootMargin: '1600px 0px' });
    warmStyles.observe(styleSection);
  }

  /* ---------- mod grid ---------- */
  const grid = $('[data-mod-grid]');
  const filters = $('[data-mod-filters]');
  const count = $('[data-mod-count]');
  const cats = ['全部', ...Array.from(new Set(D.mods.map((m) => m.category)))];

  if (grid) {
    grid.innerHTML = D.mods.map((m) => `
      <a class="mod-card" href="${esc(m.url)}" target="_blank" rel="noreferrer" data-category="${esc(m.category)}">
        <span class="mod-media">
          <img src="${asset(m.preview)}" alt="${esc(m.name)}模组预览" loading="lazy" decoding="async" />
          <span class="mod-version">v${esc(m.version)}</span>
        </span>
        <span class="mod-body">
          <span class="mod-kicker"><i style="background:${esc(m.accent)}"></i>${esc(m.category)}<em>${esc(m.author)}</em></span>
          <span class="mod-title">${esc(m.name)}<small>${esc(m.en)}</small></span>
          <span class="mod-desc">${esc(m.desc)}</span>
          <span class="mod-foot"><span>${esc(m.size)}</span><b>下载 ZIP <i>↓</i></b></span>
        </span>
      </a>`).join('');

    if (filters) {
      filters.innerHTML = cats.map((c, i) => {
        const n = c === '全部' ? D.mods.length : D.mods.filter((m) => m.category === c).length;
        return `<button type="button" class="filter${i === 0 ? ' is-active' : ''}" data-filter="${esc(c)}">${esc(c)}<span>${n}</span></button>`;
      }).join('');

      filters.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-filter]');
        if (!btn) return;
        const filter = btn.dataset.filter;
        $$('.filter', filters).forEach((b) => b.classList.toggle('is-active', b === btn));
        $$('.mod-card', grid).forEach((card) => {
          card.hidden = filter !== '全部' && card.dataset.category !== filter;
        });
        if (count) {
          const n = filter === '全部' ? D.mods.length : D.mods.filter((m) => m.category === filter).length;
          count.textContent = `${n} 个模组`;
        }
      });
    }
    if (count) count.textContent = `${D.mods.length} 个模组`;
  }

  /* ---------- archive tabs ---------- */
  const table = $('[data-archive-table]');
  const archiveTabs = $('[data-archive-tabs]');
  const archiveLink = $('[data-archive-link]');
  const archiveHint = $('[data-archive-hint]');
  let currentArchive = 'main';

  const platformLabel = (channel) => (channel === 'lite' ? 'Android · APK' : channel === 'winlite' ? 'Windows · EXE' : 'Windows · EXE');

  const renderArchive = (channel) => {
    if (!table) return;
    currentArchive = channel;
    const list = channel === 'lite' ? D.liteVersions : channel === 'winlite' ? D.winLiteVersions : D.mainVersions;
    if (archiveLink) {
      archiveLink.href = channel === 'lite' ? D.liteRepo + '/releases' : channel === 'winlite' ? D.winLiteRepo + '/releases' : D.mainRepo + '/releases';
    }
    if (archiveHint) archiveHint.textContent = platformLabel(channel);
    table.innerHTML = list.map((ver) => {
      const url = channel === 'lite'
        ? D.fileFor('lite', 'android', ver.v)
        : channel === 'winlite'
          ? D.fileFor('winlite', 'windows', ver.v)
          : D.fileFor('main', 'windows', ver.v);
      return `<a class="archive-row${ver.latest ? ' is-latest' : ''}" href="${esc(url)}">
        <span class="ar-version">${esc(ver.v)}${ver.latest ? '<i>最新</i>' : ''}</span>
        <span class="ar-date">${esc(ver.date)}</span>
        <span class="ar-note">${esc(ver.note)}</span>
        <span class="ar-size">${esc(ver.size)}</span>
        <span class="ar-download" aria-hidden="true">↓</span>
      </a>`;
    }).join('');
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
        renderArchive(btn.dataset.archive);
      });
    }
  }

  window.FoliaSite = {
    refreshArchive: () => renderArchive(currentArchive),
  };

  /* ---------- scroll motion ---------- */
  const motionReady = document.documentElement.classList.contains('motion-ready');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (motionReady && !reduceMotion) {
    document.documentElement.setAttribute('data-motion-init', 'true');

    // Cards rendered after parse get the same fly-in treatment.
    $$('.mod-card', grid || document).forEach((card, i) => {
      if (!card.hasAttribute('data-fly')) {
        card.setAttribute('data-fly', i % 2 === 0 ? 'left' : 'right');
        card.style.setProperty('--fly-delay', `${Math.min(i * 45, 225)}ms`);
      }
    });

    const flyEls = $$('[data-fly]');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.08 });

    flyEls.forEach((el) => {
      // Do not hide something already above the fold.
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.92 && r.bottom > 0) {
        el.classList.add('is-in');
      } else {
        io.observe(el);
      }
    });

    // Mod filtering should reveal cards immediately instead of waiting for an observer pass.
    if (filters && grid) {
      filters.addEventListener('click', () => {
        requestAnimationFrame(() => {
          $$('.mod-card:not([hidden])', grid).forEach((card, i) => {
            card.style.setProperty('--fly-delay', `${Math.min(i * 40, 200)}ms`);
            card.classList.add('is-in');
          });
        });
      });
    }

    // Archive re-renders after tab switches.
    const archiveTabsEl = $('[data-archive-tabs]');
    if (archiveTabsEl) {
      archiveTabsEl.addEventListener('click', () => {
        requestAnimationFrame(() => {
          $$('[data-archive-table] .archive-row').forEach((row, i) => {
            row.style.setProperty('--fly-delay', `${Math.min(i * 35, 140)}ms`);
            row.classList.add('is-in');
          });
        });
      });
    }
  }

  /* ---------- scroll progress + ghost parallax ---------- */
  const progress = $('[data-progress]');
  const parallaxEls = $$('[data-parallax]');
  let ticking = false;

  const updateScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    if (progress) {
      progress.style.transform = `scaleX(${p})`;
      progress.classList.toggle('is-on', window.scrollY > 24);
    }
    if (motionReady && !reduceMotion) {
      $$('[data-fly]:not(.is-in)').forEach((el) => {
        // Also reveal anything already scrolled past, so a fast jump never
        // leaves a blank section behind the viewport.
        if (el.getBoundingClientRect().top < window.innerHeight * 1.02) {
          el.classList.add('is-in');
        }
      });
    }
    if (!reduceMotion) {
      const vh = window.innerHeight;
      parallaxEls.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) return;
        const center = r.top + r.height / 2;
        const speed = parseFloat(el.dataset.parallax || '0');
        const drift = Math.max(-70, Math.min(70, (center - vh / 2) * speed * 0.08));
        el.style.setProperty('--drift', `${drift.toFixed(1)}px`);
      });
    }
    ticking = false;
  };

  const onScrollMotion = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateScroll);
    }
  };

  updateScroll();
  window.addEventListener('scroll', onScrollMotion, { passive: true });
  window.addEventListener('resize', onScrollMotion);

  /* ---------- hero pointer parallax ---------- */
  const hero = $('[data-hero]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (hero && !reduce && window.matchMedia('(pointer: fine)').matches) {
    let raf = 0;
    hero.addEventListener('pointermove', (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        const r = hero.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        hero.style.setProperty('--px', x.toFixed(3));
        hero.style.setProperty('--py', y.toFixed(3));
        raf = 0;
      });
    });
    hero.addEventListener('pointerleave', () => {
      hero.style.setProperty('--px', '0');
      hero.style.setProperty('--py', '0');
    });
  }

  /* ---------- Lite download branch ---------- */
  const liteDownload = $('[data-download]');
  const liteBranchRow = $('[data-lite-branch-row]');
  const liteBranchButtons = $$('[data-lite-branch]');
  const liteBranch = (branch) => {
    const latest = D.latest.lite;
    if (branch === 'gecko') {
      return {
        url: D.assets?.lite?.gecko
          || `https://github.com/furry-maimai-fork/folia-lite/releases/download/v${latest}/Folia-Lite-Gecko-${latest}-arm64.apk`,
        size: D.sizes?.gecko || '—',
      };
    }
    return {
      url: D.assets?.lite?.android || D.fileFor('lite', 'android', latest),
      size: D.sizes?.android || D.limits?.lite || '—',
    };
  };

  const setLiteBranch = (branch) => {
    const next = branch === 'gecko' ? 'gecko' : 'stable';
    window.__FOLIA_LITE_BRANCH = next;
    liteBranchButtons.forEach((button) => {
      const active = button.dataset.liteBranch === next;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (liteDownload) {
      const picked = liteBranch(next);
      liteDownload.href = picked.url;
      const size = document.querySelector('[data-dl-size]');
      if (size) size.textContent = picked.size;
    }
    return next;
  };

  const syncLiteBranch = () => {
    const lite = document.querySelector('[data-channel-btn].is-active')?.dataset.channel === 'lite';
    if (liteBranchRow) liteBranchRow.hidden = !lite;
    if (lite) setLiteBranch(window.__FOLIA_LITE_BRANCH || 'stable');
    window.FoliaUI?.refresh();
  };

  liteBranchButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const branch = setLiteBranch(button.dataset.liteBranch || 'stable');
      window.FoliaUI?.refresh();
      const url = new URL(window.location.href);
      if (branch === 'stable') url.searchParams.delete('branch');
      else url.searchParams.set('branch', branch);
      window.history.replaceState(null, '', url);
    });
  });

  if (liteBranchButtons.length) {
    const requested = new URLSearchParams(window.location.search).get('branch');
    window.__FOLIA_LITE_BRANCH = requested === 'gecko' ? 'gecko' : 'stable';
    document.addEventListener('click', (event) => {
      if (event.target.closest('[data-channel-btn], [data-platform-btn]')) {
        window.setTimeout(syncLiteBranch, 0);
      }
    });
    window.setTimeout(syncLiteBranch, 0);
  }

  const year = new Date().getFullYear();
  $$('[data-year]').forEach((el) => { el.textContent = year; });
})();
