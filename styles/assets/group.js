/* QQ community group picker + clipboard.
 *
 * The static buttons in index.html are the fallback. When the OneBot-backed
 * API is reachable, the list is replaced with live counts and the first
 * non-full group (in the plugin's configured order) is selected automatically.
 * If the API fails, the hardcoded list stays untouched and no fake member
 * counts are shown.
 */
(() => {
  const modal = document.querySelector('[data-group-modal]');
  if (!modal) return;

  // Reverse proxy (https://qq.folia-ce.cn) or a direct :5141 endpoint can be
  // injected on the page; static fallback keeps the dialog usable either way.
  const GROUP_API = window.FOLIA_GROUP_API || 'https://qq.folia-ce.cn/folia/groups';
  const list = modal.querySelector('.group-list');
  const copyBtn = modal.querySelector('[data-group-copy]');
  const selectedLabel = modal.querySelector('[data-group-selected]');
  const selectedHint = modal.querySelector('[data-group-hint]');
  const toast = modal.querySelector('[data-group-toast]');
  const dialog = modal.querySelector('.group-dialog');
  const previewBtn = modal.querySelector('[data-group-preview]');
  const staticMarkup = list ? list.innerHTML : '';
  let items = Array.from(modal.querySelectorAll('.group-item'));
  let selected = items.find((item) => item.classList.contains('is-selected')) || items[0];
  let lastFocus = null;
  let toastTimer = 0;
  let loading = false;
  let previewLoading = false;

  const preview = document.createElement('div');
  preview.className = 'group-preview';
  preview.setAttribute('data-group-preview-panel', '');
  preview.setAttribute('aria-hidden', 'true');
  preview.innerHTML = `
    <div class="group-preview-backdrop" data-group-preview-close></div>
    <div class="group-preview-dialog" role="dialog" aria-modal="true" aria-labelledby="groupPreviewTitle">
      <div class="group-preview-head">
        <button class="group-preview-copy" type="button" data-group-preview-copy>复制群号</button>
        <div class="group-preview-title">
          <span class="group-kicker">GROUP PREVIEW / READ ONLY</span>
          <h2 id="groupPreviewTitle">群聊预览 <small>最近 20 条</small></h2>
        </div>
        <div class="group-preview-actions">
          <button class="group-preview-switch" type="button" data-group-preview-switch>切换群聊</button>
          <button class="group-close" type="button" data-group-preview-close aria-label="关闭群聊预览">
            <span></span><span></span>
          </button>
        </div>
      </div>
      <p class="group-preview-note">只读预览，不能发言。像 QQ 群聊一样显示最近 20 条文字、图片、视频和应用分享。</p>
      <div class="group-preview-body" data-group-preview-body></div>
    </div>`;
  modal.appendChild(preview);
  const previewBody = preview.querySelector('[data-group-preview-body]');
  const previewCopy = preview.querySelector('[data-group-preview-copy]');
  const previewSwitch = preview.querySelector('[data-group-preview-switch]');

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

  const select = (item) => {
    if (!item) return;
    selected = item;
    items.forEach((el) => {
      const on = el === item;
      el.classList.toggle('is-selected', on);
      el.setAttribute('aria-selected', String(on));
    });
    if (selectedLabel) selectedLabel.textContent = item.dataset.groupLabel;
    if (selectedHint) {
      selectedHint.textContent = item.classList.contains('is-full')
        ? `群号 ${item.dataset.group} · 群已满，可预览或复制群号`
        : `群号 ${item.dataset.group} · 在 QQ 中搜索添加`;
    }
  };

  const replaceItems = (next) => {
    items = next;
    items.forEach((item) => item.addEventListener('click', () => {
      if (item.disabled) return;
      select(item);
    }));
  };

  const showGroupLoading = () => {
    if (!list) return;
    list.innerHTML = '<div class="gp-group-loading">正在读取群列表…</div>';
  };

  const restoreStatic = () => {
    if (!list) return;
    list.innerHTML = staticMarkup;
    replaceItems(Array.from(list.querySelectorAll('.group-item')));
    const previousId = selected?.dataset.group;
    select(items.find(item => item.dataset.group === previousId) || items[0]);
  };

  const renderGroups = (groups, recommendedId) => {
    if (!list || !Array.isArray(groups) || groups.length === 0) return false;
    list.innerHTML = groups.map((group, index) => {
      const count = group.ok ? `${group.count}/${group.capacity}` : '';
      const meta = count ? ` · ${count}` : '';
      const label = `${index + 1} 群`;
      const full = Boolean(group.full);
      return `
        <button type="button" class="group-item${full ? ' is-full' : ''}" data-group="${esc(group.id)}" data-group-label="${esc(label)}" aria-selected="false">
          <span class="g-id">${String(index + 1).padStart(2, '0')}</span>
          <span class="g-name">${esc(group.name || label)}${full ? '<em class="g-full">已满</em>' : ''}</span>
          <span class="g-number">${esc(group.id)}${esc(meta)}</span>
          <span class="g-check">✓</span>
        </button>`;
    }).join('');
    replaceItems(Array.from(list.querySelectorAll('.group-item')));
    const recommended = items.find((item) => item.dataset.group === String(recommendedId))
      || items.find((item) => !item.disabled)
      || items[0];
    select(recommended);
    return true;
  };

  const loadGroups = async () => {
    if (loading) return false;
    loading = true;
    showGroupLoading();
    let loaded = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4500);
    try {
      const cacheBust = `${GROUP_API}${GROUP_API.includes('?') ? '&' : '?'}_=${Date.now()}`;
      const response = await fetch(cacheBust, {
        signal: controller.signal,
        headers: { accept: 'application/json' },
        cache: 'no-store',
      });
      if (response.ok) {
        const data = await response.json();
        // 任何一条都查不到时，保留硬编码列表，绝不显示假人数。
        if (data?.ok && Array.isArray(data.groups) && data.groups.length > 0 && data.groups.some((group) => group.ok)) {
          loaded = renderGroups(data.groups, data.recommended?.id);
        }
      }
    } catch {
      // 网络失败/超时：恢复硬编码列表，不显示人数。
    } finally {
      window.clearTimeout(timer);
      loading = false;
      if (!loaded) restoreStatic();
    }
    return loaded;
  };

  const roleLabel = (role) => role === 'owner' ? '群主' : role === 'admin' ? '管理员' : '';

  const formatTime = (time) => {
    if (!time) return '';
    const date = new Date(Number(time) * 1000);
    if (Number.isNaN(date.getTime())) return '';
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  };

  const renderSegment = (segment) => {
    if (segment.type === 'text') {
      return `<p class="gp-text">${esc(segment.text || '').replace(/\n/g, '<br>')}</p>`;
    }
    if (segment.type === 'image' && segment.url) {
      return `<img class="gp-image" src="${esc(segment.url)}" alt="群聊图片" loading="lazy" referrerpolicy="no-referrer">`;
    }
    if (segment.type === 'video') {
      if (segment.url) {
        return `<video class="gp-video-player" controls preload="metadata" playsinline${segment.thumb ? ` poster="${esc(segment.thumb)}"` : ''} src="${esc(segment.url)}"></video>`;
      }
      return `<div class="gp-video">${segment.thumb ? `<img src="${esc(segment.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}<span>▶</span><b>视频</b></div>`;
    }
    return `<div class="gp-app"><span>APP</span><b>${esc(segment.title || '应用分享')}</b></div>`;
  };

  const previewMessage = (message) => {
    const role = roleLabel(message.role);
    const name = message.sender || '群友';
    const initial = name.slice(0, 1) || '群';
    const avatar = message.avatar
      ? `<img class="gp-avatar" src="${esc(message.avatar)}" alt="" loading="lazy" referrerpolicy="no-referrer">`
      : `<span class="gp-avatar gp-avatar-fallback">${esc(initial)}</span>`;
    return `
      <div class="gp-chat-row">
        ${avatar}
        <div class="gp-chat-main">
          <div class="gp-chat-meta">
            <b>${esc(name)}</b>
            ${role ? `<em class="gp-role is-${esc(message.role)}">${role}</em>` : ''}
            <time>${formatTime(message.time)}</time>
          </div>
          <div class="gp-bubble">${(message.segments || []).map(renderSegment).join('')}</div>
        </div>
      </div>`;
  };

  const renderPreview = (messages) => {
    if (!previewBody) return;
    if (!messages || messages.length === 0) {
      previewBody.innerHTML = '<div class="gp-empty">最近 20 条里没有可预览的消息。</div>';
      return;
    }
    previewBody.innerHTML = `
      <div class="gp-chat">${messages.map(previewMessage).join('')}</div>
      <div class="gp-chat-lock"><span>输入框已锁定</span>只读预览，不能发言</div>`;
  };

  const closePreview = () => {
    preview.classList.remove('is-open');
    preview.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('group-preview-open');
    previewBtn?.focus();
  };

  const openPreview = async () => {
    if (!selected || !previewBody || previewLoading) return;
    const groupId = selected.dataset.group;
    preview.classList.add('is-open');
    preview.setAttribute('aria-hidden', 'false');
    preview.dataset.group = groupId;
    if (previewCopy) previewCopy.textContent = '复制群号';
    document.body.classList.add('group-preview-open');
    previewBody.innerHTML = `<div class="gp-loading">正在读取「${esc(selected.dataset.groupLabel || '群')}」的最近消息…</div>`;
    previewLoading = true;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    try {
      const base = GROUP_API.replace(/\/$/, '');
      const response = await fetch(`${base}/messages?id=${encodeURIComponent(groupId)}&limit=20`, {
        signal: controller.signal,
        headers: { accept: 'application/json' },
        cache: 'no-store',
      });
      const data = await response.json();
      if (!response.ok || !data?.ok) throw new Error(data?.error || 'preview-failed');
      renderPreview(data.messages);
    } catch {
      previewBody.innerHTML = '<div class="gp-empty">暂时无法读取群聊预览，可以复制群号后到 QQ 里查看。</div>';
    } finally {
      window.clearTimeout(timer);
      previewLoading = false;
    }
  };

  const open = () => {
    lastFocus = document.activeElement;
    select(selected);
    document.body.classList.add('group-open');
    modal.setAttribute('aria-hidden', 'false');
    // 每次打开都问一次 API；插件端会在这次请求里重新检测群人数。
    void (async () => {
      const loaded = await loadGroups();
      if (loaded && document.body.classList.contains('group-open')) {
        // 默认直接展示推荐群的最近聊天记录。
        await openPreview();
      }
    })();
  };

  const close = () => {
    document.body.classList.remove('group-open');
    modal.setAttribute('aria-hidden', 'true');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  };

  const showToast = (text) => {
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('is-on');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-on'), 2600);
  };

  const copyText = async (text) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      // Fall through to the selection-based fallback.
    }
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    area.style.top = '0';
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
    area.remove();
    return ok;
  };

  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-group-open]')) {
      event.preventDefault();
      open();
      return;
    }
    if (event.target.closest('[data-group-preview-close]')) {
      event.preventDefault();
      closePreview();
      return;
    }
    if (event.target.closest('[data-group-close]')) {
      event.preventDefault();
      if (preview.classList.contains('is-open')) closePreview();
      else close();
    }
  });

  items.forEach((item) => {
    item.addEventListener('click', () => {
      if (item.disabled) return;
      select(item);
    });
  });

  previewBtn?.addEventListener('click', () => {
    void openPreview();
  });

  previewCopy?.addEventListener('click', async () => {
    const number = preview.dataset.group || selected?.dataset.group;
    if (!number) return;
    const ok = await copyText(number);
    if (ok) {
      previewCopy.textContent = '已复制';
      window.setTimeout(() => { previewCopy.textContent = '复制群号'; }, 1600);
    } else {
      previewCopy.textContent = '复制失败';
    }
  });

  previewSwitch?.addEventListener('click', () => {
    closePreview();
  });

  copyBtn?.addEventListener('click', async () => {
    if (!selected) return;
    const number = selected.dataset.group;
    const full = selected.classList.contains('is-full');
    const ok = await copyText(number);
    if (!ok) {
      showToast(`复制失败，请手动选择 ${number}`);
      return;
    }
    showToast(full
      ? `该群已满，已复制 ${number}；可以先预览群聊或选择其他群`
      : `已复制 ${number}，打开 QQ 粘贴添加`);
  });

  document.addEventListener('keydown', (event) => {
    if (!document.body.classList.contains('group-open')) return;
    if (event.key === 'Escape') {
      if (preview.classList.contains('is-open')) closePreview();
      else close();
      return;
    }
    if (event.key !== 'Tab' || !dialog) return;
    const focusable = Array.from(dialog.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])')).filter((el) => !el.disabled);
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
