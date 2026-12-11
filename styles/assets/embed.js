/* In-page browser: online demo, mod catalog, cloud cache and QA all open
 * inside the current page. No target=_blank navigation is left for these. */
(() => {
  const ONLINE_URL = 'https://www.bilibili.com/toy/foila';
  const CLOUD_URL = 'https://api.folia-ce.cn/stage';
  const MARKET_URL = 'https://folium-compound.cielaniska.top';
  const QA_URL = 'qa.html?embed=1';

  const root = document.createElement('div');
  root.className = 'embed-browser';
  root.setAttribute('data-embed-browser', '');
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = `
    <header class="embed-head">
      <a class="embed-brand" href="index.html"><img src="styles/assets/icon.svg" alt="">Folia</a>
      <div class="embed-title"><b data-embed-title>内嵌页面</b><small data-embed-domain></small></div>
      <div class="embed-actions">
        <button class="embed-action" type="button" data-embed-reload>刷新</button>
        <a class="embed-action" data-embed-external href="#" target="_blank" rel="noreferrer">新窗口</a>
        <button class="embed-close" type="button" data-embed-close aria-label="关闭内嵌页面"><span></span><span></span></button>
      </div>
    </header>
    <div class="embed-body">
      <iframe class="embed-frame" data-embed-frame title="内嵌页面" allow="fullscreen; clipboard-read; clipboard-write" referrerpolicy="no-referrer-when-downgrade"></iframe>
      <div class="embed-mods" data-embed-mods hidden></div>
      <div class="embed-loading" data-embed-loading>正在加载页面…</div>
      <div class="embed-note">如果页面空白，点右上角「新窗口」打开</div>
    </div>`;
  document.body.appendChild(root);

  // The main header's hamburger can be pushed out of the viewport once the
  // 15px text floor widens the nav. Keep a dedicated, always-reachable control
  // on phones and delegate to the original toggle.
  const mobileToggle = document.createElement('button');
  mobileToggle.className = 'mobile-menu-fixed';
  mobileToggle.type = 'button';
  mobileToggle.setAttribute('aria-label', '打开菜单');
  mobileToggle.innerHTML = '<span></span><span></span>';
  document.body.appendChild(mobileToggle);
  mobileToggle.addEventListener('click', () => {
    document.querySelector('[data-menu-toggle]')?.click();
  });

  const frame = root.querySelector('[data-embed-frame]');
  const modsBox = root.querySelector('[data-embed-mods]');
  const loading = root.querySelector('[data-embed-loading]');
  const titleEl = root.querySelector('[data-embed-title]');
  const domainEl = root.querySelector('[data-embed-domain]');
  const external = root.querySelector('[data-embed-external]');
  const note = root.querySelector('.embed-note');
  const closeBtn = root.querySelector('[data-embed-close]');
  const reloadBtn = root.querySelector('[data-embed-reload]');
  let mode = '';
  let modsLoaded = false;
  let modsLoading = false;
  let activeSection = 'download';
  let lastFocus = null;

  root.inert = true;

  const navLinks = Array.from(document.querySelectorAll('.nav-links a, .mobile-nav a'));
  const sectionIds = ['download', 'interface', 'styles', 'features', 'mods', 'versions'];
  const hrefForMode = (value) => {
    if (value === 'online') return 'bilibili.com/toy/foila';
    if (value === 'cloud') return 'api.folia-ce.cn/stage';
    if (value === 'qa') return 'qa.html';
    if (value === 'mods') return 'folium-compound.cielaniska.top';
    if (value) return `#${value}`;
    return '';
  };
  const setNavActive = (value) => {
    const wanted = hrefForMode(value);
    navLinks.forEach((link) => {
      const href = link.getAttribute('href') || '';
      const matches = Boolean(wanted) && (href.includes(wanted)
        || (value === 'mods' && href.includes('#mods')));
      link.classList.toggle('is-active', matches);
    });
  };

  const initNav = () => {
    if (!navLinks.length) return;
    setNavActive(activeSection);
    const sections = sectionIds
      .map(id => document.getElementById(id))
      .filter(Boolean);
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        if (mode) return;
        const visible = entries
          .filter(entry => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target?.id) {
          activeSection = visible.target.id;
          setNavActive(activeSection);
        }
      }, { rootMargin: '-25% 0px -55% 0px', threshold: [0.12, 0.3, 0.6] });
      sections.forEach(section => observer.observe(section));
    }
    navLinks.forEach((link) => {
      link.addEventListener('click', () => {
        const href = link.getAttribute('href') || '';
        if (href.startsWith('#')) {
          activeSection = href.slice(1);
          if (!mode) setNavActive(activeSection);
        }
      });
    });
  };
  initNav();

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

  const setLoading = (on) => {
    loading.classList.toggle('is-hidden', !on);
  };

  const modeOfHref = (href) => {
    if (!href) return '';
    if (href.includes('bilibili.com/toy/foila')) return 'online';
    if (href.includes('folium-compound.cielaniska.top')
      && !href.includes('/downloads/')
      && !href.includes('/previews/')) return 'mods';
    if (href.includes('api.folia-ce.cn/stage')) return 'cloud';
    if (/(^|\/)qa\.html(?:[?#]|$)/.test(href)) return 'qa';
    return '';
  };

  const showFrame = (nextMode, url) => {
    mode = nextMode;
    modsBox.hidden = true;
    frame.hidden = false;
    frame.src = url;
    loading.classList.remove('is-hidden');
    note.classList.remove('is-hidden');
    titleEl.textContent = nextMode === 'online' ? '在线体验' : nextMode === 'cloud' ? '云缓存' : nextMode === 'qa' ? 'QA 问答' : '模组市场';
    domainEl.textContent = url.replace(/^https?:\/\//, '').replace(/\?.*$/, '');
    external.href = url;
    external.hidden = false;
    reloadBtn.hidden = false;
    lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    root.inert = false;
    document.body.classList.add('embed-open');
    root.classList.add('is-open');
    root.setAttribute('aria-hidden', 'false');
    setNavActive(nextMode);
  };

  const closeMobileMenu = () => {
    document.body.classList.remove('nav-open');
    document.querySelector('[data-menu-toggle]')?.setAttribute('aria-expanded', 'false');
    document.querySelector('[data-mobile-nav]')?.setAttribute('aria-hidden', 'true');
  };

  const open = (nextMode) => {
    closeMobileMenu();
    if (nextMode === 'mods') {
      mode = 'mods';
      frame.hidden = true;
      frame.src = 'about:blank';
      modsBox.hidden = false;
      titleEl.textContent = '社区模组';
      domainEl.textContent = 'FOLIUM COMPOUND';
      external.href = MARKET_URL;
      external.hidden = false;
      reloadBtn.hidden = true;
      note.classList.add('is-hidden');
      lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      root.inert = false;
      document.body.classList.add('embed-open');
      root.classList.add('is-open');
      root.setAttribute('aria-hidden', 'false');
      setNavActive('mods');
      loadMods();
      return;
    }
    const url = nextMode === 'online' ? ONLINE_URL : nextMode === 'cloud' ? CLOUD_URL : QA_URL;
    showFrame(nextMode, url);
  };

  const close = () => {
    const returnTo = lastFocus;
    root.classList.remove('is-open');
    // aria-hidden must not hide a focused descendant. Move focus back to the
    // element that opened the panel before the panel becomes hidden.
    if (returnTo && returnTo.isConnected && !root.contains(returnTo)) returnTo.focus();
    else document.querySelector('.nav-links a')?.focus();
    root.setAttribute('aria-hidden', 'true');
    root.inert = true;
    document.body.classList.remove('embed-open');
    frame.src = 'about:blank';
    mode = '';
    setNavActive(activeSection);
  };

  frame.addEventListener('load', () => {
    setLoading(false);
    note.classList.add('is-hidden');
  });
  closeBtn.addEventListener('click', close);
  external.addEventListener('click', (event) => {
    if (mode === 'mods') return;
    // Let the real link open outside; this is the explicit fallback.
    event.stopPropagation();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && root.classList.contains('is-open')) close();
  });

  root.addEventListener('click', (event) => {
    if (event.target === root) close();
  });

  /* Mod market rendered in-page: the market's CSP forbids iframe embedding. */
  const loadMods = async () => {
    if (modsLoaded || modsLoading) return;
    modsLoading = true;
    modsBox.innerHTML = '<div class="embed-mod-error">正在读取模组目录…</div>';
    try {
      const response = await fetch(`${MARKET_URL}/catalog.json`, { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const catalog = Array.isArray(data?.mods) ? data.mods : [];
      if (!catalog.length) throw new Error('empty catalog');
      modsLoaded = true;
      renderMods(catalog);
    } catch {
      modsBox.innerHTML = `<div class="embed-mod-error">模组目录暂时不可用。<a href="${MARKET_URL}" target="_blank" rel="noreferrer">在新窗口打开</a></div>`;
    } finally {
      modsLoading = false;
    }
  };

  const renderMods = (catalog) => {
    const categories = ['全部', ...Array.from(new Set(catalog.map(mod => mod.category).filter(Boolean)))];
    modsBox.innerHTML = `
      <div class="embed-mods-head">
        <div><h2>社区模组</h2><p>来自 Folium Compound 的只读目录；下载仍由浏览器接管。</p></div>
        <span class="embed-mods-count">${catalog.length} 个模组</span>
      </div>
      <div class="embed-mods-toolbar">
        <input class="embed-search" data-mod-search type="search" placeholder="搜索模组 / 作者 / 分类">
        <div data-mod-chips>${categories.map((category, index) => `<button class="embed-chip${index === 0 ? ' is-active' : ''}" type="button" data-mod-category="${esc(category)}">${esc(category)}</button>`).join('')}</div>
      </div>
      <div class="embed-mod-grid" data-mod-grid></div>`;
    const grid = modsBox.querySelector('[data-mod-grid]');
    const search = modsBox.querySelector('[data-mod-search]');
    const chips = modsBox.querySelector('[data-mod-chips]');
    let category = '全部';

    const paint = () => {
      const query = String(search.value || '').trim().toLowerCase();
      const filtered = catalog.filter(mod => {
        const name = String(mod.name || '').toLowerCase();
        const author = String(mod.owner?.login || mod.author || '').toLowerCase();
        const cat = String(mod.category || '');
        return (category === '全部' || cat === category)
          && (!query || name.includes(query) || author.includes(query) || cat.toLowerCase().includes(query));
      });
      grid.innerHTML = filtered.length ? filtered.map(modCard).join('') : '<div class="embed-mod-empty">没有匹配的模组。</div>';
    };

    chips.addEventListener('click', (event) => {
      const button = event.target.closest('[data-mod-category]');
      if (!button) return;
      category = button.dataset.modCategory;
      chips.querySelectorAll('[data-mod-category]').forEach(el => el.classList.toggle('is-active', el === button));
      paint();
    });
    search.addEventListener('input', paint);
    paint();
  };

  const modCard = (mod) => {
    const preview = mod.preview?.url ? `${MARKET_URL}${mod.preview.url}` : '';
    const download = mod.download?.url ? `${MARKET_URL}${mod.download.url}` : '';
    const owner = mod.owners?.[0]?.login || mod.owner?.login || mod.author || '社区';
    return `
      <article class="embed-mod-card">
        ${preview ? `<img class="embed-mod-image" src="${esc(preview)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<div class="embed-mod-image"></div>'}
        <div class="embed-mod-body">
          <strong class="embed-mod-name">${esc(mod.name || mod.id)}</strong>
          <span class="embed-mod-meta">${esc(owner)} · ${esc(mod.version || '')}</span>
          <span class="embed-mod-desc">${esc(mod.description || '')}</span>
          <div class="embed-mod-foot"><span class="embed-mod-meta">${esc(mod.category || '')}</span>${download ? `<a class="embed-mod-download" href="${esc(download)}" download>下载</a>` : ''}</div>
        </div>
      </article>`;
  };

  document.addEventListener('click', (event) => {
    const anchor = event.target.closest('a[href]');
    if (!anchor || anchor.closest('[data-embed-browser]')) return;
    const href = anchor.getAttribute('href') || '';
    if (mode && anchor.closest('.nav-links, .mobile-nav') && href.startsWith('#')) {
      // Section nav is the way back from an embedded view.
      close();
      return;
    }
    const nextMode = modeOfHref(anchor.href);
    if (!nextMode) return;
    // QA links are in-page switches too; direct qa.html remains available.
    event.preventDefault();
    open(nextMode);
  });

  window.FoliaEmbed = { open, close };

  // Optional deep link for testing/sharing: index.html?embed=online|cloud|mods|qa
  const initial = new URLSearchParams(location.search).get('embed');
  if (initial && ['online', 'cloud', 'mods', 'qa'].includes(initial)) {
    window.setTimeout(() => open(initial), 250);
  }
})();
