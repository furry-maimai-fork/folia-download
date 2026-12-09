/* Download route picker, latency probes and in-browser progress. */
(() => {
  const modal = document.querySelector('[data-dlm]');
  if (!modal) return;

  const $ = (sel, root = modal) => root.querySelector(sel);
  const $$ = (sel, root = modal) => Array.from(root.querySelectorAll(sel));
  const pickView = $('[data-dlm-view="pick"]');
  const progressView = $('[data-dlm-view="progress"]');
  const linesBox = $('[data-dlm-lines]');
  const failedEl = $('[data-dlm-failed]');
  const confirmBtn = $('[data-dlm-confirm]');
  const retestBtn = $('[data-dlm-retest]');
  const directBtn = $('[data-dlm-direct]');
  const nameEl = $('[data-dlm-name]');
  const sizeEl = $('[data-dlm-size]');
  const progressName = $('[data-dlm-progress-name]');
  const progressTitle = $('[data-dlm-progress-title]');
  const pctEl = $('[data-dlm-pct]');
  const bar = $('[data-dlm-bar]');
  const barWrap = $('.dlm-bar');
  const receivedEl = $('[data-dlm-received]');
  const speedEl = $('[data-dlm-speed]');
  const etaEl = $('[data-dlm-eta]');
  const routeEl = $('[data-dlm-route]');
  const statusEl = $('[data-dlm-status]');
  const cancelBtn = $('[data-dlm-cancel]');
  const closeBtn = $('.dlm-close');

  const PROXIES = [
    { id: 'gh-proxy.org', name: 'GH Proxy', host: 'gh-proxy.org', prefix: 'https://gh-proxy.org/' },
    { id: 'gh-proxy.com', name: 'GH Proxy.com', host: 'gh-proxy.com', prefix: 'https://gh-proxy.com/' },
    { id: 'ghfast.top', name: 'GHFast', host: 'ghfast.top', prefix: 'https://ghfast.top/' },
    { id: 'ghproxy.net', name: 'GHProxy.net', host: 'ghproxy.net', prefix: 'https://ghproxy.net/' },
    { id: 'gh.llkk.cc', name: 'LLKK', host: 'gh.llkk.cc', prefix: 'https://gh.llkk.cc/' },
    { id: 'gh.ddlc.top', name: 'DDLC', host: 'gh.ddlc.top', prefix: 'https://gh.ddlc.top/' },
    { id: 'edgeone.gh-proxy.org', name: 'GH Proxy EdgeOne', host: 'edgeone.gh-proxy.org', prefix: 'https://edgeone.gh-proxy.org/' },
    { id: 'github.moeyy.xyz', name: 'Moeyy', host: 'github.moeyy.xyz', prefix: 'https://github.moeyy.xyz/' },
    { id: 'ghproxy.site', name: 'GHProxy.site', host: 'ghproxy.site', prefix: 'https://ghproxy.site/' },
    { id: 'ghproxy.cc', name: 'GHProxy.cc', host: 'ghproxy.cc', prefix: 'https://ghproxy.cc/' },
  ];

  const nativeApp = (() => {
    try { return window.FoliaDownload && typeof window.FoliaDownload.start === 'function' ? window.FoliaDownload : null; } catch { return null; }
  })();

  const state = {
    trigger: null,
    url: '',
    filename: '',
    sizeText: '',
    results: [],
    selected: null,
    active: false,
    controller: null,
    writable: null,
    objectUrl: '',
    probeToken: 0,
  };

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const formatBytes = (bytes) => {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
    if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
    if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  };
  const formatSpeed = (bytesPerSec) => (Number.isFinite(bytesPerSec) && bytesPerSec > 0 ? `${formatBytes(bytesPerSec)}/s` : '—');
  const formatEta = (seconds) => {
    if (!Number.isFinite(seconds) || seconds <= 0) return '—';
    const s = Math.ceil(seconds);
    return s >= 60 ? `${Math.floor(s / 60)}分${String(s % 60).padStart(2, '0')}秒` : `${s}秒`;
  };
  const parseSize = (text) => {
    const m = String(text || '').match(/([\d.]+)\s*(TB|GB|MB|KB|B)/i);
    if (!m) return 0;
    const n = parseFloat(m[1]);
    const unit = m[2].toUpperCase();
    return n * ({ B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 }[unit] || 1);
  };
  const filenameFromUrl = (raw) => {
    try {
      const name = decodeURIComponent(new URL(raw).pathname.split('/').pop() || '');
      return name || 'Folia-download';
    } catch {
      return 'Folia-download';
    }
  };
  const fileMeta = (anchor) => {
    const widget = anchor.closest('[data-dl-widget]');
    const nearby = [
      anchor.dataset.dlmSize,
      widget?.querySelector('[data-dl-size]')?.textContent,
      anchor.querySelector('.ar-size')?.textContent,
      anchor.querySelector('.aside-lite p, .aside-note')?.textContent,
      document.querySelector('[data-cta-note]')?.textContent,
      document.querySelector('[data-dl-size]')?.textContent,
    ].filter(Boolean).join(' ');
    const match = nearby.match(/[\d.]+\s*(?:TB|GB|MB|KB|B)/i);
    const title = widget?.querySelector('[data-dl-title]')?.textContent
      || anchor.querySelector('.ar-version')?.textContent
      || '';
    const attr = anchor.getAttribute('download');
    return {
      filename: (attr && attr.trim()) || filenameFromUrl(anchor.href),
      size: match ? match[0].replace(/\s+/g, ' ') : '',
      title: title.replace(/\s+/g, ' ').trim(),
    };
  };

  const setView = (which) => {
    pickView.hidden = which !== 'pick';
    progressView.hidden = which !== 'progress';
  };

  const setStatus = (text, kind = '') => {
    statusEl.textContent = text;
    statusEl.className = `dlm-status${kind ? ` is-${kind}` : ''}`;
  };

  const setProgress = (received, total, speed, eta, percent) => {
    const pct = percent == null ? null : Math.max(0, Math.min(100, percent));
    barWrap.classList.toggle('is-indeterminate', pct == null);
    if (pct != null) bar.style.width = `${pct.toFixed(1)}%`;
    pctEl.textContent = pct == null ? '下载中…' : `${Math.floor(pct)}%`;
    receivedEl.textContent = total ? `${formatBytes(received)} / ${formatBytes(total)}` : formatBytes(received);
    speedEl.textContent = formatSpeed(speed);
    etaEl.textContent = pct == null || pct >= 100 ? '—' : `剩余 ${formatEta(eta)}`;
  };

  const renderLines = () => {
    failedEl.hidden = true;
    failedEl.textContent = '';
    linesBox.innerHTML = PROXIES.map((p) => `
      <label class="dlm-line${state.selected === p.id ? ' is-selected' : ''}" data-route="${p.id}">
        <input type="radio" name="dlm-route" value="${p.id}" ${state.selected === p.id ? 'checked' : ''} disabled />
        <span class="dlm-line-main"><b>${esc(p.name)}</b><small>${esc(p.host)}</small></span>
        <span class="dlm-latency" data-latency>测速中…</span>
        <span class="dlm-dot"></span>
      </label>`).join('');
    $$('.dlm-line', linesBox).forEach((line) => {
      line.addEventListener('click', (event) => {
        const input = line.querySelector('input');
        if (!input || input.disabled) return;
        event.preventDefault();
        state.selected = line.dataset.route;
        $$('.dlm-line', linesBox).forEach((x) => x.classList.toggle('is-selected', x === line));
        input.checked = true;
        updateConfirm();
      });
    });
    window.applyTextFloor?.();
  };

  const updateConfirm = () => {
    const selected = state.results.find((r) => r.id === state.selected && r.ok);
    if (!selected) {
      confirmBtn.disabled = true;
      confirmBtn.textContent = state.results.length ? '没有可用线路' : '正在测速…';
      return;
    }
    confirmBtn.disabled = false;
    confirmBtn.textContent = `开始下载 · ${selected.ms} ms`;
  };

  const displayResults = () => {
    let failed = 0;
    const lines = $$('.dlm-line', linesBox);
    lines.forEach((line) => {
      const result = state.results.find((r) => r.id === line.dataset.route);
      const input = line.querySelector('input');
      const latency = line.querySelector('[data-latency]');
      const dot = line.querySelector('.dlm-dot');
      if (!result) return;
      if (!result.ok) failed += 1;
      line.hidden = !result.ok;
      line.classList.toggle('is-unavailable', !result.ok);
      line.classList.toggle('is-selected', result.id === state.selected);
      input.disabled = !result.ok;
      input.checked = result.id === state.selected;
      dot.classList.toggle('is-ok', result.ok);
      dot.classList.toggle('is-fail', !result.ok);
      latency.classList.toggle('is-best', result.ok && result.id === state.selected);
      latency.classList.toggle('is-fail', !result.ok);
      latency.textContent = result.ok ? `${result.ms} ms` : '不可用';
      if (result.ok && result.id === state.selected) latency.textContent = `${result.ms} ms · 最快`;
    });
    lines.sort((a, b) => {
      const ra = state.results.find((r) => r.id === a.dataset.route);
      const rb = state.results.find((r) => r.id === b.dataset.route);
      if (!!ra?.ok !== !!rb?.ok) return ra?.ok ? -1 : 1;
      if (ra?.ok && rb?.ok) return ra.ms - rb.ms;
      return 0;
    }).forEach((line) => linesBox.append(line));
    failedEl.hidden = failed === 0;
    failedEl.textContent = failed ? `其余 ${failed} 条公共加速线路在当前网络下连接失败，已隐藏。` : '';
    updateConfirm();
    window.applyTextFloor?.();
  };

  const probe = (proxy) => new Promise((resolve) => {
    const controller = new AbortController();
    const started = performance.now();
    let settled = false;
    const timer = setTimeout(() => controller.abort(), 4500);
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      controller.abort();
      resolve(result);
    };
    fetch(proxy.prefix + state.url, {
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
      signal: controller.signal,
    }).then(async (response) => {
      if (!(response.ok || response.status === 206)) throw new Error(`HTTP ${response.status}`);
      const type = response.headers.get('content-type') || '';
      if (!response.body || /text\/html/i.test(type)) throw new Error('Not a file response');
      const reader = response.body.getReader();
      const { value } = await reader.read();
      try { await reader.cancel(); } catch { /* already closed */ }
      if (!value || !value.byteLength) throw new Error('Empty response');
      finish({ id: proxy.id, ok: true, ms: Math.max(1, Math.round(performance.now() - started)) });
    }).catch(() => {
      finish({ id: proxy.id, ok: false, ms: 0 });
    });
  });

  const runProbes = async () => {
    const token = ++state.probeToken;
    state.selected = null;
    state.results = [];
    confirmBtn.disabled = true;
    confirmBtn.textContent = '正在测速…';
    renderLines();
    const results = await Promise.all(PROXIES.map(probe));
    if (token !== state.probeToken) return;
    state.results = results;
    const best = results.filter((r) => r.ok).sort((a, b) => a.ms - b.ms)[0];
    state.selected = best ? best.id : null;
    displayResults();
  };

  const openModal = (input) => {
    if (state.active) return;
    const fromData = input && typeof input === 'object' && input.url;
    const meta = fromData ? { filename: input.filename || filenameFromUrl(input.url), size: input.size || '' } : fileMeta(input);
    state.trigger = fromData ? null : input;
    state.url = fromData ? input.url : input.href;
    state.filename = meta.filename;
    state.sizeText = meta.size;
    state.results = [];
    state.selected = null;
    nameEl.textContent = state.filename;
    sizeEl.textContent = state.sizeText || '未知体积';
    progressName.textContent = state.filename;
    progressTitle.textContent = '正在下载';
    pctEl.textContent = '0%';
    bar.style.width = '0%';
    receivedEl.textContent = '0 MB';
    speedEl.textContent = '—';
    etaEl.textContent = '—';
    routeEl.textContent = '正在连接下载线路…';
    setStatus('');
    setView('pick');
    confirmBtn.hidden = false;
    cancelBtn.hidden = false;
    closeBtn.hidden = false;
    $('[data-dlm-view="progress"] [data-dlm-close]').hidden = true;
    modal.classList.add('is-open');
    modal.classList.remove('is-downloading');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('dlm-open');
    setTimeout(() => $('.dlm-close')?.focus(), 30);
    runProbes();
  };

  const notifyStarted = (text = '已开始下载') => {
    const el = document.createElement('div');
    el.textContent = text;
    el.setAttribute('role', 'status');
    Object.assign(el.style, {
      position: 'fixed', left: '50%', bottom: '28px', transform: 'translateX(-50%)',
      zIndex: '9999', padding: '9px 16px', borderRadius: '999px',
      background: 'rgba(24,24,22,.92)', color: '#fff', fontSize: '12px',
      boxShadow: '0 8px 28px rgba(0,0,0,.22)', pointerEvents: 'none',
    });
    document.body.appendChild(el);
    window.setTimeout(() => el.remove(), 1800);
  };

  const triggerBrowserDownload = (url, filename) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || filenameFromUrl(url);
    a.rel = 'noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const resolveDownload = async (kind) => {
    await waitForLatest();
    const D = window.FOLIA;
    if (!D) return null;
    const channel = /lite|apk|android/i.test(kind || '') ? 'lite' : 'main';
    const platform = channel === 'lite' ? 'android' : 'windows';
    const geckoBranch = channel === 'lite' && window.__FOLIA_LITE_BRANCH === 'gecko';
    const url = geckoBranch
      ? (D.assets.lite?.gecko ||
        'https://github.com/furry-maimai-fork/folia-lite/releases/download/v1.2.8/Folia-Lite-Gecko-1.2.8-arm64.apk')
      : D.fileFor(channel, platform, D.latest[channel]);
    return {
      url,
      filename: filenameFromUrl(url),
      size: geckoBranch ? '187.3 MB' : (channel === 'lite' ? D.sizes.android : D.sizes.windows),
    };
  };

  const closeModal = () => {
    if (state.active) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('dlm-open');
    state.probeToken += 1;
    if (state.trigger) state.trigger.focus?.();
    state.trigger = null;
  };

  const cancelDownload = () => {
    if (!state.active) return;
    state.controller?.abort();
    try { state.writable?.abort(); } catch { /* noop */ }
    try { nativeApp?.cancel?.(); } catch { /* noop */ }
    state.active = false;
    modal.classList.remove('is-downloading');
    cancelBtn.hidden = true;
    $('[data-dlm-view="progress"] [data-dlm-close]').hidden = false;
    setStatus('已取消下载。', 'error');
    setView('progress');
  };

  const startNative = (url, routeLabel) => {
    state.active = true;
    modal.classList.add('is-downloading');
    setView('progress');
    progressTitle.textContent = '正在下载';
    progressName.textContent = state.filename;
    routeEl.textContent = routeLabel;
    setStatus('已交给 Folia Lite 下载…');
    setProgress(0, parseSize(state.sizeText) || 0, 0, 0, 0);
    try {
      nativeApp.start(url, state.filename);
    } catch (error) {
      failDownload(`无法启动内置下载：${error?.message || '未知错误'}`);
    }
  };

  const startDirect = () => {
    if (nativeApp?.start) {
      startNative(state.url, 'GitHub 官方直连 · 由 Folia Lite 下载');
      return;
    }
    const a = document.createElement('a');
    a.href = state.url;
    a.download = state.filename;
    a.rel = 'noreferrer';
    a.dataset.dlmBypass = 'true';
    document.body.appendChild(a);
    a.click();
    a.remove();
    closeModal();
  };

  const finishDownload = async (received) => {
    state.active = false;
    modal.classList.remove('is-downloading');
    cancelBtn.hidden = true;
    $('[data-dlm-view="progress"] [data-dlm-close]').hidden = false;
    setProgress(received, received, 0, 0, 100);
    progressTitle.textContent = '下载完成';
    setStatus(`已保存：${state.filename}`, 'done');
    if (state.writable) {
      try { await state.writable.close(); } catch { /* noop */ }
    }
    state.writable = null;
  };

  const failDownload = (message) => {
    state.active = false;
    modal.classList.remove('is-downloading');
    cancelBtn.hidden = true;
    $('[data-dlm-view="progress"] [data-dlm-close]').hidden = false;
    try { state.writable?.abort(); } catch { /* noop */ }
    state.writable = null;
    setStatus(message || '下载失败，请重试或改用官方直连。', 'error');
    progressTitle.textContent = '下载失败';
    window.applyTextFloor?.();
  };

  const startDownload = async () => {
    const selected = state.results.find((r) => r.id === state.selected && r.ok);
    if (!selected || state.active) return;
    const proxy = PROXIES.find((p) => p.id === selected.id);
    if (!proxy) return;

    if (nativeApp?.start) {
      startNative(proxy.prefix + state.url, `由 Folia Lite 下载 · ${proxy.name} · ${proxy.host}`);
      return;
    }

    let handle = null;
    if ('showSaveFilePicker' in window) {
      try {
        handle = await window.showSaveFilePicker({ suggestedName: state.filename });
      } catch (error) {
        if (error?.name === 'AbortError') return;
        setStatus('浏览器不允许写入文件，已取消。', 'error');
        return;
      }
    }

    const total = parseSize(state.sizeText);
    if (!handle && total > 96 * 1024 ** 2) {
      setStatus('当前浏览器不支持分块写入大文件，已切换官方直连。', 'error');
      startDirect();
      return;
    }

    state.active = true;
    state.controller = new AbortController();
    modal.classList.add('is-downloading');
    setView('progress');
    progressTitle.textContent = '正在下载';
    progressName.textContent = state.filename;
    routeEl.textContent = `正在通过 ${proxy.name} · ${proxy.host}`;
    setStatus('连接中…');
    setProgress(0, total || 0, 0, 0, 0);
    const started = performance.now();
    let received = 0;
    let lastPaint = 0;
    let chunks = [];
    try {
      if (handle) state.writable = await handle.createWritable();
      const response = await fetch(proxy.prefix + state.url, {
        signal: state.controller.signal,
        credentials: 'omit',
        cache: 'no-store',
      });
      if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
      setStatus('正在下载…');
      const headerTotal = Number(response.headers.get('content-length')) || 0;
      const actualTotal = headerTotal || total || 0;
      const reader = response.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        received += value.byteLength;
        if (state.writable) await state.writable.write(value);
        else chunks.push(value);
        const now = performance.now();
        if (now - lastPaint > 100) {
          lastPaint = now;
          const seconds = Math.max(0.2, (now - started) / 1000);
          const speed = received / seconds;
          const percent = actualTotal ? (received / actualTotal) * 100 : null;
          setProgress(received, actualTotal, speed, actualTotal ? (actualTotal - received) / Math.max(1, speed) : 0, percent);
        }
      }
      if (!state.writable) {
        const blob = new Blob(chunks, { type: response.headers.get('content-type') || 'application/octet-stream' });
        state.objectUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = state.objectUrl;
        a.download = state.filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      chunks = [];
      await finishDownload(received);
    } catch (error) {
      if (error?.name === 'AbortError') return;
      failDownload(`下载失败：${error?.message || '网络连接中断'}。可关闭后改用官方直连。`);
    } finally {
      state.controller = null;
    }
  };

  const waitForLatest = () => Promise.race([
    window.FoliaLiveReady || Promise.resolve(),
    new Promise((resolve) => window.setTimeout(resolve, 2500)),
  ]);

  const openFor = async (kind) => {
    const info = await resolveDownload(kind);
    if (!info) return;
    if (nativeApp?.start) {
      try {
        nativeApp.start(info.url, info.filename);
        notifyStarted();
      } catch (error) {
        notifyStarted(`无法开始下载：${error?.message || '未知错误'}`);
      }
      return;
    }
    // No custom progress / save picker: hand the URL to the browser.
    triggerBrowserDownload(info.url, info.filename);
  };

  document.addEventListener('click', (event) => {
    const route = event.target.closest('[data-download-route]');
    if (route && !event.target.closest('[data-dlm]')) {
      event.preventDefault();
      void openFor(route.dataset.downloadRoute);
      return;
    }
    const anchor = event.target.closest('a[href]');
    if (!anchor || anchor.closest('[data-dlm]')) return;
    if (!/\/releases\/download\//.test(anchor.href)) return;
    if (anchor.dataset.dlmBypass === 'true') return;
    // Website visitors: let the browser own the download. No save dialog,
    // no custom progress modal. Only the in-app bridge needs interception.
    if (!nativeApp?.start) return;
    event.preventDefault();
    const meta = fileMeta(anchor);
    try {
      nativeApp.start(anchor.href, meta.filename);
      notifyStarted();
    } catch (error) {
      notifyStarted(`无法开始下载：${error?.message || '未知错误'}`);
    }
  });

  modal.querySelectorAll('[data-dlm-close]').forEach((el) => el.addEventListener('click', closeModal));
  retestBtn.addEventListener('click', runProbes);
  confirmBtn.addEventListener('click', () => { if (!confirmBtn.hidden) startDownload(); });
  directBtn.addEventListener('click', startDirect);
  cancelBtn.addEventListener('click', cancelDownload);

  window.FoliaDownloadProgress = (received, total, speed) => {
    if (!state.active) return;
    const bytes = Number(received) || 0;
    const overall = Number(total) || parseSize(state.sizeText) || 0;
    const rate = Number(speed) || 0;
    setProgress(bytes, overall, rate, overall ? (overall - bytes) / Math.max(1, rate) : 0, overall ? (bytes / overall) * 100 : null);
  };
  window.FoliaDownloadDone = () => {
    state.active = false;
    modal.classList.remove('is-downloading');
    cancelBtn.hidden = true;
    $('[data-dlm-view="progress"] [data-dlm-close]').hidden = false;
    setProgress(parseSize(state.sizeText) || 0, parseSize(state.sizeText) || 0, 0, 0, 100);
    progressTitle.textContent = '下载完成';
    setStatus('下载完成，正在打开安装程序…', 'done');
    window.applyTextFloor?.();
  };
  window.FoliaDownloadError = (message) => {
    state.active = false;
    modal.classList.remove('is-downloading');
    cancelBtn.hidden = true;
    $('[data-dlm-view="progress"] [data-dlm-close]').hidden = false;
    failDownload(String(message || '下载失败，请重试。'));
  };

  const entry = new URLSearchParams(window.location.search).get('download');
  if (entry) {
    const clean = window.location.pathname + window.location.hash;
    try { window.history.replaceState(null, '', clean); } catch { /* file:// */ }
    window.setTimeout(() => void openFor(entry), 350);
  }

  document.addEventListener('keydown', (event) => {
    if (!modal.classList.contains('is-open')) return;
    if (event.key === 'Escape') {
      if (state.active) cancelDownload();
      else closeModal();
    }
    if (event.key !== 'Tab') return;
    const focusable = $$('button:not([disabled]):not([hidden]), input:not([disabled])', modal).filter((el) => el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
})();
