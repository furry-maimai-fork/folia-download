/* QQ community group picker + clipboard.
 *
 * The static buttons in index.html are the fallback. When the group-count API
 * is reachable, the list is replaced with live counts and the first non-full
 * group (in the plugin's configured order) is selected automatically.
 * If the API fails, the hardcoded list stays untouched and no fake member
 * counts are shown.
 */
(() => {
  const modal = document.querySelector('[data-group-modal]');
  if (!modal) return;

  // Reverse proxy (https://qq.folia-ce.cn) or a direct endpoint can be injected
  // on the page; the static fallback keeps the dialog usable either way.
  const GROUP_API = window.FOLIA_GROUP_API || 'https://qq.folia-ce.cn/folia/groups';
  const list = modal.querySelector('.group-list');
  const copyBtn = modal.querySelector('[data-group-copy]');
  const selectedLabel = modal.querySelector('[data-group-selected]');
  const selectedHint = modal.querySelector('[data-group-hint]');
  const toast = modal.querySelector('[data-group-toast]');
  const dialog = modal.querySelector('.group-dialog');
  const staticMarkup = list ? list.innerHTML : '';
  let items = Array.from(modal.querySelectorAll('.group-item'));
  let selected = items.find((item) => item.classList.contains('is-selected')) || items[0];
  let lastFocus = null;
  let toastTimer = 0;
  let loading = false;
  let showingCounts = false;

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

  const select = (item) => {
    if (!item || item.disabled) return;
    selected = item;
    items.forEach((el) => {
      const on = el === item;
      el.classList.toggle('is-selected', on);
      el.setAttribute('aria-selected', String(on));
    });
    if (selectedLabel) selectedLabel.textContent = item.dataset.groupLabel;
    if (selectedHint) {
      selectedHint.textContent = item.classList.contains('is-full')
        ? `群号 ${item.dataset.group}，群已满，可复制群号`
        : `群号 ${item.dataset.group}，在 QQ 中搜索添加`;
    }
  };

  const replaceItems = (next) => {
    items = next;
    items.forEach((item) => item.addEventListener('click', () => {
      if (item.disabled) return;
      select(item);
    }));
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
      const meta = count ? ` ${count}` : '';
      const label = `${index + 1} 群`;
      const full = Boolean(group.full);
      return `
        <button type="button" class="group-item${full ? ' is-full' : ''}" data-group="${esc(group.id)}" data-group-label="${esc(label)}" aria-selected="false"${full ? ' disabled aria-disabled="true"' : ''}>
          <span class="g-id">${String(index + 1).padStart(2, '0')}</span>
          <span class="g-name">${esc(group.name || label)}${full ? '<em class="g-full">已满</em>' : ''}</span>
          <span class="g-number">${esc(group.id)}${esc(meta)}</span>
          <span class="g-check">✓</span>
        </button>`;
    }).join('');
    replaceItems(Array.from(list.querySelectorAll('.group-item')));
    const suggested = items.find((item) => item.dataset.group === String(recommendedId))
    const recommended = (suggested && !suggested.disabled ? suggested : null)
      || items.find((item) => !item.disabled)
      || items[0];
    select(recommended);
    return true;
  };

  const loadGroups = async () => {
    if (loading) return false;
    loading = true;
    // Keep the bundled list in place while the live member counts arrive.
    const previous = selected;
    list.setAttribute('aria-busy', 'true');
    let loaded = false;
    const controller = new AbortController();
    // 官方 QQ API 经公网/Cloudflare 往返可能超过 4.5 秒；给足时间，失败时仍恢复静态兜底。
    const timer = window.setTimeout(() => controller.abort(), 12000);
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
          const keep = previous !== selected ? selected?.dataset.group : data.recommended?.id;
          window.FoliaMotion.fitHeight(dialog, () => {
            loaded = renderGroups(data.groups, keep);
          });
        }
      }
    } catch {
      // 网络失败/超时：恢复硬编码列表，不显示人数。
    } finally {
      window.clearTimeout(timer);
      loading = false;
      list.removeAttribute('aria-busy');
      if (!loaded && showingCounts) window.FoliaMotion.fitHeight(dialog, restoreStatic);
      showingCounts = loaded;
    }
    return loaded;
  };

  const open = () => {
    lastFocus = document.activeElement;
    select(selected);
    document.body.classList.add('group-open');
    modal.inert=false;
    modal.setAttribute('aria-hidden', 'false');
    modal.querySelector('.group-close').focus({preventScroll:true});
    // 每次打开都问一次 API；不缓存人数。
    void loadGroups();
  };

  const close = () => {
    document.body.classList.remove('group-open');
    modal.inert=true;
    modal.setAttribute('aria-hidden', 'true');
    if (lastFocus?.isConnected && !lastFocus.closest('[inert]')) lastFocus.focus({ preventScroll:true });
    else document.querySelector('[data-menu-toggle]').focus({ preventScroll:true });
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
    if (event.target.closest('[data-group-close]')) {
      event.preventDefault();
      close();
    }
  });

  items.forEach((item) => {
    item.addEventListener('click', () => {
      if (item.disabled) return;
      select(item);
    });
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
      ? `该群已满，已复制 ${number}；可以选择其他群`
      : `已复制 ${number}，打开 QQ 粘贴添加`);
  });

  document.addEventListener('keydown', (event) => {
    if (!document.body.classList.contains('group-open')) return;
    if (event.key === 'Escape') {
      close();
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
