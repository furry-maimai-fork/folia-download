/* Load the release snapshot maintained by the scheduled GitHub Action. */
(() => {
  const D = window.FOLIA;
  if (!D) return;

  const statusEls = Array.from(document.querySelectorAll('[data-release-status]'));
  const syncDateEls = Array.from(document.querySelectorAll('[data-sync-date]'));

  const setStatus = (text, state) => {
    statusEls.forEach((el) => {
      el.textContent = text;
      el.classList.remove('is-loading', 'is-live', 'is-fallback');
      if (state) el.classList.add(state);
    });
  };

  const applyRelease = (channel, rel) => {
    if (!rel || !rel.tag) return false;
    const version = String(rel.tag).replace(/^v/, '');
    const isLite = channel === 'lite';
    const list = isLite ? D.liteVersions : D.mainVersions;
    const size = isLite
      ? (rel.sizes && rel.sizes.android) || D.limits.lite
      : (rel.sizes && rel.sizes.windows) || D.limits.main;

    D.latest[channel] = version;
    D.assets[channel] = rel.assets || {};

    list.forEach((item) => { item.latest = item.v === version; });
    const existing = list.find((item) => item.v === version);
    if (existing) {
      existing.date = rel.date || existing.date;
      existing.note = rel.note || existing.note;
      existing.size = size;
    } else {
      list.unshift({
        v: version,
        date: rel.date || '—',
        latest: true,
        size,
        note: rel.note || 'GitHub 最新发行版。',
      });
    }

    if (rel.sizes) {
      Object.entries(rel.sizes).forEach(([key, value]) => {
        if (value) D.sizes[key] = value;
      });
      if (!isLite && rel.sizes.windows) D.limits.main = rel.sizes.windows;
      if (isLite && rel.sizes.android) D.limits.lite = rel.sizes.android;
    }
    return true;
  };

  const updatePageMeta = (data) => {
    const main = data.main || {};
    const date = main.date || D.mainVersions[0].date;
    document.querySelectorAll('[data-live-version]').forEach((el) => { el.textContent = `v${D.latest.main}`; });
    document.querySelectorAll('[data-hero-version]').forEach((el) => { el.textContent = D.latest.main; });
    document.querySelectorAll('[data-hero-date]').forEach((el) => { el.textContent = date; });
    document.querySelectorAll('[data-cta-version]').forEach((el) => { el.textContent = D.latest.main; });
    document.querySelectorAll('[data-cta-size]').forEach((el) => { el.textContent = D.sizes.windows || D.limits.main; });
    document.querySelectorAll('[data-latest-link]').forEach((a) => {
      a.href = D.fileFor('main', 'windows', D.latest.main);
    });
    document.querySelectorAll('[data-alt-link]').forEach((a) => {
      const key = a.dataset.altLink;
      const href = (D.assets.main && D.assets.main[key]) || D.fileFor('main', key, D.latest.main);
      if (href) a.href = href;
    });
    syncDateEls.forEach((el) => {
      const stamp = data.generatedAt ? new Date(data.generatedAt) : new Date();
      const y = stamp.getFullYear();
      const m = String(stamp.getMonth() + 1).padStart(2, '0');
      const d = String(stamp.getDate()).padStart(2, '0');
      el.textContent = `版本数据同步于 ${y}.${m}.${d}`;
    });
  };

  const load = async () => {
    if (window.location.protocol === 'file:' && !window.__FOLIA_FORCE_LIVE__) {
      setStatus('使用内置版本快照', 'is-fallback');
      return;
    }
    try {
      const url = `data/releases.json?ts=${Date.now()}`;
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data || !data.main || !data.main.tag) throw new Error('Invalid release snapshot');
      applyRelease('main', data.main);
      if (data.lite && data.lite.tag) applyRelease('lite', data.lite);
      window.FoliaUI?.refresh();
      window.FoliaSite?.refreshArchive?.();
      updatePageMeta(data);
      setStatus(`已同步 GitHub 最新发行版 · v${D.latest.main}`, 'is-live');
    } catch (error) {
      setStatus('使用内置版本快照', 'is-fallback');
    }
  };

  load();
})();
