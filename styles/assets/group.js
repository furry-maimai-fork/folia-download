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
  let items = Array.from(modal.querySelectorAll('.group-item'));
  let selected = items.find((item) => item.classList.contains('is-selected')) || items[0];
  let lastFocus = null;
  let toastTimer = 0;
  let loading = false;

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
    if (selectedHint) selectedHint.textContent = `群号 ${item.dataset.group} · 在 QQ 中搜索添加`;
  };

  const replaceItems = (next) => {
    items = next;
    items.forEach((item) => item.addEventListener('click', () => {
      if (item.disabled) return;
      select(item);
    }));
  };

  const renderGroups = (groups, recommendedId) => {
    if (!list || !Array.isArray(groups) || groups.length === 0) return false;
    list.innerHTML = groups.map((group, index) => {
      const count = group.ok ? `${group.count}/${group.capacity}` : '';
      const meta = count ? ` · ${count}` : '';
      const label = `${index + 1} 群`;
      const full = Boolean(group.full);
      return `
        <button type="button" class="group-item${full ? ' is-full' : ''}" data-group="${esc(group.id)}" data-group-label="${esc(label)}" aria-selected="false"${full ? ' disabled' : ''}>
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
    if (loading) return;
    loading = true;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4500);
    try {
      const response = await fetch(GROUP_API, {
        signal: controller.signal,
        headers: { accept: 'application/json' },
        cache: 'no-store',
      });
      if (!response.ok) return;
      const data = await response.json();
      if (!data?.ok || !Array.isArray(data.groups) || data.groups.length === 0) return;
      // 任何一条都查不到时，保留硬编码列表，绝不显示假人数。
      if (!data.groups.some((group) => group.ok)) return;
      renderGroups(data.groups, data.recommended?.id);
    } catch {
      // 网络失败：继续使用 index.html 里的硬编码群列表。
    } finally {
      window.clearTimeout(timer);
      loading = false;
    }
  };

  const open = () => {
    lastFocus = document.activeElement;
    select(selected);
    document.body.classList.add('group-open');
    modal.setAttribute('aria-hidden', 'false');
    window.setTimeout(() => selected?.focus(), 40);
    // 每次打开都问一次 API；插件端会在这次请求里重新检测群人数。
    void loadGroups();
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
    const ok = await copyText(number);
    showToast(ok ? `已复制 ${number}，打开 QQ 粘贴添加` : `复制失败，请手动选择 ${number}`);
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
