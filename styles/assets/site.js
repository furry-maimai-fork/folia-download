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

  /* ---------- mod grid ---------- */
  const grid = $('[data-mod-grid]');
  const filters = $('[data-mod-filters]');
  const count = $('[data-mod-count]');
  const cats = ['全部', ...Array.from(new Set(D.mods.map((m) => m.category)))];

  if (grid) {
    grid.innerHTML = D.mods.map((m) => `
      <a class="mod-card" href="${esc(m.url)}" target="_blank" rel="noreferrer" data-category="${esc(m.category)}">
        <span class="mod-media">
          <img src="${asset(m.preview)}" alt="${esc(m.name)}模组预览" />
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

  const platformLabel = (channel) => (channel === 'lite' ? 'Android · APK' : 'Windows · EXE');

  const renderArchive = (channel) => {
    if (!table) return;
    const list = channel === 'lite' ? D.liteVersions : D.mainVersions;
    if (archiveLink) {
      archiveLink.href = channel === 'lite' ? D.liteRepo + '/releases' : D.mainRepo + '/releases';
    }
    if (archiveHint) archiveHint.textContent = platformLabel(channel);
    table.innerHTML = list.map((ver) => {
      const url = channel === 'lite'
        ? D.fileFor('lite', 'android', ver.v)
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

  const year = new Date().getFullYear();
  $$('[data-year]').forEach((el) => { el.textContent = year; });
})();
