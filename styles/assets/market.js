/* Folium Compound, rendered in-page. Use the bundled catalog immediately,
   including for file://, and keep a reader's place across a live refresh. */
(() => {
  const { clamp, mix, smooth, track, indicator, reduced } = window.FoliaMotion;
  const host = window.FOLIA.market;
  const snapshot = window.FOLIA_CATALOG;
  // Delistings are explicit catalog v3 records. A mod merely missing from
  // `mods`, or an older catalog without this field, is never assumed delisted.
  function listDelisted(data) {
    const list = new Map();
    for (const raw of Array.isArray(data?.delisted) ? data.delisted : []) {
      if (!raw || typeof raw.id !== 'string' || !raw.id || list.has(raw.id)) continue;
      list.set(raw.id, { id: raw.id, reason: typeof raw.reason === 'string' ? raw.reason : '' });
    }
    return list;
  }
  const bundled = new Map(snapshot.mods.map(item => [item.id, item]));
  const cells = new Map(snapshot.mods.map((item, i) => [item.id, i]));
  const sheetRows = Math.ceil(cells.size / snapshot.columns);
  const wrap = (n, total) => ((n % total) + total) % total;
  const tr = text => window.__siteI18n.translate(text);
  const count = n => String(n).padStart(2, '0');
  const fileSize = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' :
    n > 0 ? Math.max(1, Math.round(n / 1024)) + ' KB' : '';
  const asset = (path, prefix) => {
    if (typeof path !== 'string' || !path.startsWith(prefix)) return '';
    const url = new URL(path, host);
    return url.origin === host && url.pathname.startsWith(prefix) ? url.href : '';
  };
  // Unreviewed submissions are catalogue placeholders only. They have no
  // package URL and are never hosted by this site; approved entries resolve
  // exclusively to the upstream Folium Compound download origin.
  const downloadUrl = item => item?.pending === true ? '' : asset(item?.download?.url, '/downloads/');
  // The same published packages back the small selection on the main page
  // and the community styles. Resolve IDs, not translated display names.
  const linked = new Map();
  for (const s of window.FOLIA_STYLES) {
    if (s.kind !== 'mod') continue;
    const match = snapshot.mods.filter(m => s.id === m.id || s.id.startsWith(m.id + '-'))
      .sort((a,b) => b.id.length - a.id.length)[0];
    if (match) linked.set(s.id,match.id);
  }
  let packages = bundled;
  let delisted = listDelisted(snapshot);
  const featured = new Map();
  for (const item of window.FOLIA.mods) {
    const match = snapshot.mods.find(m => m.id === item.id)
      || snapshot.mods.find(m => item.url === host + '/downloads/' + m.id + '-' + item.version + '.zip');
    if (match) featured.set(item.id,match.id);
  }
  window.FoliaPackages = {
    forStyle(style) {
      const item = packages.get(linked.get(style.id));
      return downloadUrl(item);
    },
    forFeature(mod) {
      const retired = delisted.get(mod.id);
      if (retired) return {...mod, url:'', size:'', delisted:true, reason:retired.reason};
      const item = packages.get(featured.get(mod.id));
      if (item?.pending === true) return {...mod, version:item.version, url:'', size:'', pending:true};
      const url = downloadUrl(item);
      return url ? {...mod, version:item.version, url, size:fileSize(item.download.size)} : mod;
    },
  };

  // The recommended order only affects this view.
  const first = ['lizi-558-tape-memory', 'room', 'lizi-621-overpass', 'go-code-lyrics',
    'lizi-631-startrack', 'letterpress', 'particles3d'];
  const last = ['lizi-628-paperflash', 'sonic-bg', 'lizi-561-popart', 'lizi-563-arcade', 'lizi-559-highway'];
  const rank = id => first.includes(id) ? first.indexOf(id) - first.length :
    last.includes(id) ? last.indexOf(id) + 1 : 0;

  function readCatalog(data) {
    const categories = new Map([['all', '全部']]);
    for (const c of data.categories) categories.set(c.id, c.label?.['zh-CN'] || c.label?.en || c.id);
    const retired = listDelisted(data);
    const mods = [];
    const used = new Set();
    for (const raw of data.mods) {
      // An explicit delisting wins even if a stale catalog still lists the mod.
      if (retired.has(raw.id)) continue;
      const pending = raw.pending === true;
      const url = pending ? '' : asset(raw.download?.url, '/downloads/');
      if ((!url && !pending) || typeof raw.id !== 'string' || used.has(raw.id)) continue;
      used.add(raw.id);
      const { id, category, version, author } = raw;
      const sample = bundled.get(id);
      const local = sample ? 'styles/assets/market/' + id + '.webp' : '';
      const remote = asset(raw.preview?.url, '/previews/');
      const owners = raw.owners?.map(o => o.login).filter(Boolean) || [];
      if (!categories.has(category)) categories.set(category, category);
      mods.push({
        id, category, name:String(raw.name || id), author:owners.join(', ') || author || 'Folia',
        version:String(version || ''), description:String(raw.description || ''), date:raw.updatedAt || '',
        url, pending, size:raw.download ? fileSize(raw.download.size) : '', local,
        preview:sample && sample.version === version ? local : remote || local,
        keys:[id, raw.name, author, ...owners, category, categories.get(category)].join(' ').toLowerCase(),
      });
    }
    if (!mods.length) throw new Error('Empty market');
    return {mods:mods.sort((a,b) => rank(a.id) - rank(b.id)), categories, delisted:retired,
      packages:new Map(data.mods.filter(item => !retired.has(item.id)).map(item => [item.id,item]))};
  }

  window.createFoliaMarket = (mount, close) => {
    mount.append(document.getElementById('market-template').content.cloneNode(true));
    const root = mount.firstElementChild;
    const $ = sel => root.querySelector(sel);
    const $$ = sel => [...root.querySelectorAll(sel)];
    const stage = $('[data-stage]');
    const show = $('.market-show');
    const summary = $('.market-summary');
    const controls = $('.market-controls');
    const detail = $('.market-detail');
    const detailPanel = $('.market-detail-panel');
    const textPanel = $('.market-detail-text');
    const backButton = $('[data-detail-back]');
    const detailButton = $('[data-detail-open]');
    const words = detailButton.firstElementChild;
    const lines = [words, words.cloneNode(true)];
    detailButton.append(lines[1]);
    const board = $('.market-list');
    const rows = board.firstElementChild;
    const search = $('[data-mod-search]');
    const categories = $('[data-mod-chips]');
    const sort = $('.market-sort select');
    const view = $('[data-market-view]');
    const prevCat = $('[data-cat-scroll="-1"]'), nextCat = $('[data-cat-scroll="1"]');
    const seek = $('.market-ruler input');
    const ruler = $('.market-ruler canvas');
    const ink = ruler.getContext('2d');
    const currentNumber = $('.market-number');
    const total = $('.market-total');
    const status = $('[data-result]');
    const empty = $('.market-nothing');
    const emptyTitle = $('.market-nothing h3');
    const emptyReason = $('.market-nothing .market-retired-reason');
    const headings = [...detail.querySelectorAll('[data-field]')];
    const downloads = $$('[data-get]');
    const label = (el, text) => {
      el.setAttribute('aria-label', text);
      el.title = text;
    };
    const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
    const focus = el => el.focus({preventScroll:true});
    const clip = p => 'inset(' + (p * 50) + '% 0%)';
    const covers = new Map();
    let catalog = readCatalog(snapshot);
    let pool = [], category = 'all', chosen = null, target = 0;
    let shown = false, initialized = false, listing = false, expanded = false;
    let pending = null, drag = null, activeRow = null, rowsDirty = true;
    let notice = null;
    let layout = null, fetching = false, refreshed = false;
    const categoryLabel = id => tr(catalog.categories.get(id) || id);
    const circular = () => pool.length > 6;
    const index = pos => circular() ? wrap(Math.round(pos), pool.length) :
      clamp(Math.round(pos), 0, pool.length - 1);

    // Previews are publisher data. A failed or superseded remote image must
    // never replace a good local frame with an empty rectangle.
    function preview(parent, mod, lazy) {
      const cell = cells.get(mod.id);
      if (cell !== undefined) {
        const cols = snapshot.columns;
        const x = 100 * (cell % cols) / (cols - 1);
        const y = 100 * Math.floor(cell / cols) / Math.max(1,sheetRows - 1);
        parent.style.backgroundImage = 'url("styles/assets/market-sheet.webp")';
        parent.style.backgroundSize = cols * 100 + '% ' + sheetRows * 100 + '%';
        parent.style.backgroundPosition = x + '% ' + y + '%';
        if (lazy) return;
      }
      const img = new Image();
      img.alt = '';
      img.draggable = false;
      img.decoding = 'async';
      img.loading = lazy ? 'lazy' : 'eager';
      img.referrerPolicy = 'no-referrer';
      const fallback = () => {
        if (mod.local && img.getAttribute('src') !== mod.local) {
          img.src = mod.local;
          return;
        }
        if (cell !== undefined) { img.remove(); return; }
        const name = document.createElement(lazy ? 'b' : 'span');
        name.textContent = mod.name;
        img.replaceWith(name);
      };
      img.onerror = fallback;
      parent.append(img);
      if (mod.preview) img.src = mod.preview;
      else fallback();
    }
    function cover(mod) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'market-cover';
      el.tabIndex = -1;
      el.dataset.modId = mod.id;
      el.setAttribute('aria-label', mod.name);
      preview(el, mod, false);
      el.insertAdjacentHTML('beforeend', '<svg class="line-icon" aria-hidden="true"><use href="#f-expand"/></svg>');
      stage.append(el);
      covers.set(mod, el);
      return el;
    }

    function fillFields(els, mod) {
      for (const el of els) {
        const field = el.dataset.field;
        const text = field === 'category' ? categoryLabel(mod.category) :
          field === 'version' && mod.version ? 'v' + mod.version : mod[field];
        put(el, text || '');
        el.hidden = !text;
      }
    }
    // Two lines roll through one fixed window. They travel with the covers
    // in both directions and never leave a blank frame at the midpoint.
    function rollCaption(pos) {
      const index0 = Math.floor(pos);
      for (let slot = index0; slot <= index0 + 1; slot++) {
        const line = lines[wrap(slot, 2)];
        const mod = pool[index(slot)];
        if (line.item !== mod) {
          fillFields(line.querySelectorAll('[data-field]'),mod);
          line.item = mod;
        }
        const offset = slot - pos;
        line.style.transform = 'translateY(' + offset*100 + '%)';
        line.setAttribute('aria-hidden', slot !== Math.round(pos));
      }
    }
    function updateInfo(mod) {
      if (!mod) return;
      fillFields(headings,mod);
      label(detailButton, mod.name);
      for (const a of downloads) {
        const pending = mod.pending === true;
        if (pending) {
          a.removeAttribute('href');
          a.removeAttribute('download');
          a.setAttribute('aria-disabled', 'true');
        } else {
          a.href = mod.url;
          a.setAttribute('download', '');
          a.removeAttribute('aria-disabled');
        }
        put(a.querySelector('span'), tr(pending ? '待审核' : '下载 ZIP'));
        const size = a.querySelector('small');
        put(size, pending ? tr('暂未开放') : mod.size);
        size.hidden = !pending && !mod.size;
        a.setAttribute('aria-label', tr(pending ? '待审核' : '下载模组') + ' ' + tr(mod.name));
      }
      textPanel.scrollTop = 0;
      put(status, mod.name);
      seek.setAttribute('aria-valuetext', mod.name);
    }
    function updateIndex(i) {
      const mod = pool[i];
      if (chosen === mod) return;
      chosen = mod;
      updateInfo(mod);
      seek.value = i;
      put(currentNumber, count(i + 1));
      activeRow?.removeAttribute('data-current');
      activeRow = rows.children[i];
      activeRow?.setAttribute('data-current', '');
    }

    // A tactile scale follows the *presented* position. All ticks are drawn
    // in one pass, so no text or controls get recreated on animation frames.
    function drawScale(pos) {
      const { rw, rh, ratio, color, minor } = layout;
      const n = pool.length;
      const rel = n < 2 ? 0.5 : wrap(pos,n) / (n - 1);
      const max = Math.max(2, Math.floor(rw / 6));
      const steps = Math.min(n, max);
      ink.setTransform(ratio,0,0,ratio,0,0);
      ink.clearRect(0,0,rw,rh);
      const centre = 2 + Math.min(rel,1) * (rw - 4);
      for (let i = 0; i < steps; i++) {
        const x = steps === 1 ? rw * .5 : 2 + (i / (steps - 1)) * (rw - 4);
        const h = (i % 5 === 0 ? 14 : 8) + 10 * Math.exp(-((x-centre) ** 2) / 280);
        ink.fillStyle = minor;
        ink.fillRect(Math.round(x), Math.round((rh-h)/2), 1.4, Math.round(h));
      }
      ink.fillStyle = color;
      const crossing = clamp((rel-1)*(n-1));
      ink.fillRect(Math.round(centre)-1, (rh-28*(1-crossing))/2, 3, 28*(1-crossing));
      if (crossing) ink.fillRect(1,(rh-28*crossing)/2,3,28*crossing);
    }

    // One axis moves the covers, caption mask and ruler together. The centre
    // and its neighbours are real persistent buttons. Only the outside edge
    // of the stack is recycled, beyond the visible part of the spread.
    function draw() {
      if (!layout || !pool.length) return;
      const {face, dx, dy, zoom, phone} = layout;
      const pos = axis.value, cut = fold.value, z = detailAxis.value;
      const i = index(pos);
      const centre = Math.round(pos);
      const used = new Set();
      const span = Math.min(5, Math.floor((pool.length - 1) / 2));
      const start = circular() ? centre - span : 0;
      const end = circular() ? centre + span : pool.length - 1;
      for (let slot = start; slot <= end; slot++) {
        const m = pool[index(slot)];
        const d = slot - pos, side = Math.sign(d), a = Math.abs(d);
        const near = Math.min(a, 1), far = Math.max(a - 1, 0);
        const active = index(slot) === i;
        const fan = smooth(near);
        const tilt = side * (fan * (phone ? 48 : 60) + 12 * (1 - Math.exp(-far)));
        const size = 1 - .19 * fan - .225 * (1 - Math.exp(-.76 * far));
        const apart = near * (phone ? .777 : .729) + .039*Math.sin(near*Math.PI) +
          .163 * (1 - Math.exp(-far)) + far * .074;
        const x = side * face * (apart * (1 - cut * .76) + (active ? 0 : z * 1.6));
        const y = Math.min(a * a, 4) * face * .015 + face * cut * .07;
        const scale = size * (1 - cut * .12) * (active ? mix(1, zoom, z) : 1);
        const angle = side * (fan * 3 + Math.min(far, 3) * 2.2);
        const card = covers.get(m) || cover(m);
        used.add(m);
        card.toggleAttribute('data-current', active);
        card.inert = expanded && !active;
        card.style.zIndex = String(100 - Math.round(a * 12));
        card.style.transform =
          'translate3d(calc(-50% + ' + (x + dx*z) + 'px),calc(-50% + ' + (y + dy*z) + 'px),0) ' +
          'perspective(' + Math.max(680,face * 2.35) + 'px) rotateZ(' + angle + 'deg) rotateY(' +
          -tilt + 'deg) scale(' + scale + ')';
        const crop = Math.max(smooth((cut - .3) / .7), active ? 0 : smooth(z * 1.55),
          circular() ? smooth(a - span + 1) : 0);
        card.style.clipPath = crop > 0 ? clip(crop) : '';
      }
      for (const [m, el] of covers) {
        if (!used.has(m)) { el.remove(); covers.delete(m); }
      }
      rollCaption(pos);
      const hidden = Math.max(smooth(cut * 1.7), smooth(z * 2.6));
      summary.style.clipPath = hidden ? clip(hidden) : '';
      summary.style.transform = hidden ? 'translateY(' + cut*11 + 'px)' : '';
      controls.style.transform = 'translateY(' + smooth(z*2.5)*190 + '%)';
      detailPanel.style.clipPath = 'inset(' + (1-smooth((z-.15)/.85))*100 + '% -6px -6px)';
      detailPanel.style.transform = 'translateY(' + (1-z)*32 + 'px)';
      updateIndex(i);
      drawScale(pos);
    }

    const axis = track(0, draw, () => {
      // Bound the phase without changing the physical pose of a looping row.
      if (!pool.length || !circular()) return;
      const normalized = index(target);
      if (normalized !== target) {
        target = normalized;
        axis.set(target);
      }
    });
    const detailAxis = track(0, draw);
    const fold = track(1, t => {
      rows.style.clipPath = t ? 'inset(0 ' + 100*t + '% 0 0)' : '';
      draw();
    }, t => {
      if (t === 1 && pending) installPending();
    });
    function measure() {
      if (!shown) return;
      const stageRect = stage.getBoundingClientRect();
      const slot = $('.market-target').getBoundingClientRect();
      if (!stageRect.width || !stageRect.height) return;
      const phone = stageRect.width <= 760 || matchMedia('(max-aspect-ratio:4/5)').matches;
      const face = Math.min(stageRect.width * (phone ? .748 : .421), 980,
        Math.max(124,stageRect.height - (phone ? 42 : 66)) * 16/9);
      const ratio = Math.min(devicePixelRatio, 2);
      const rw = ruler.clientWidth, rh = ruler.clientHeight;
      const style = getComputedStyle(root);
      layout = {face, phone, ratio, rw, rh, color:style.color, minor:style.getPropertyValue('--muted'),
        dx:slot.x + slot.width/2 - stageRect.x - stageRect.width/2,
        dy:slot.y + slot.height/2 - stageRect.y - stageRect.height/2,
        zoom:Math.min(slot.width, (slot.height - (phone ? 28 : 48))*16/9) / face};
      stage.style.setProperty('--face', face + 'px');
      ruler.width = Math.round(rw * ratio);
      ruler.height = Math.round(rh * ratio);
      draw();
      categoryArrows();
    }

    // Delisted records are matched by id or their plain-text reason. They are
    // deliberately absent from the browsing pool, search results and packages;
    // this notice only explains why a particular lookup has nothing to show.
    function retiredMatch(query) {
      const words = String(query || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
      if (!words.length || !catalog.delisted.size) return null;
      for (const entry of catalog.delisted.values()) {
        const haystack = (entry.id + ' ' + entry.reason).toLowerCase();
        if (words.every(word => haystack.includes(word))) return entry;
      }
      return null;
    }
    function renderEmpty() {
      put(emptyTitle, tr(notice ? '该模组已从模组市场下架' : '没有匹配的模组'));
      put(emptyReason, notice ? notice.reason : '');
      emptyReason.hidden = !notice || !notice.reason;
      empty.toggleAttribute('data-retired', !!notice);
      put(status, notice ? tr('该模组已从模组市场下架') + ' ' + notice.id : tr('没有匹配的模组'));
    }

    // Long jumps and filter changes share a single reversible fold. Only the
    // most recent request gets installed at its closed position.
    function installPending() {
      const next = pending;
      pending = null;
      pool = next.items;
      target = next.index;
      chosen = null;
      rowsDirty ||= next.rebuild;
      show.hidden = !pool.length;
      empty.hidden = !!pool.length;
      seek.max = Math.max(0, pool.length - 1);
      seek.disabled = pool.length < 2;
      for (const button of $$('[data-step-mod]')) button.disabled = pool.length < 2;
      put(total, count(pool.length));
      axis.set(target);
      if (!pool.length) {
        notice = retiredMatch(search.value);
        renderEmpty();
        for (const el of covers.values()) el.remove();
        covers.clear();
      } else {
        notice = null;
        put(emptyTitle, tr('没有匹配的模组'));
        put(emptyReason, '');
        emptyReason.hidden = true;
        empty.removeAttribute('data-retired');
        measure();
      }
      if (listing && rowsDirty) buildList();
      if (listing && next.rebuild) board.scrollTop = 0;
      board.hidden = !pool.length;
      fold.to(0, listing ? 335 : 525);
    }
    function switchTo(items, at, rebuild) {
      drag = null;
      stage.classList.remove('dragging');
      setDetail(false);
      axis.stop();
      pending = {items, index:at, rebuild};
      if (!pool.length || fold.value === 1 || !shown || reduced.matches) {
        fold.set(1);
        installPending();
      } else {
        fold.to(1, listing ? 119 : 170);
      }
    }

    function select(to, direct = false) {
      if (expanded) return;
      if (pending) {
        if (pending.items.length) pending.index = wrap(Math.round(to),pending.items.length);
        return;
      }
      if (pool.length < 2) return;
      const n = pool.length;
      const dest = wrap(Math.round(to), n);
      const current = axis.value;
      const delta = circular() ? wrap(dest - current + n/2, n) - n/2 : dest - current;
      if (!direct && !listing && Math.abs(delta) > 3.2) {
        switchTo(pool,dest,false);
        return;
      }
      target = Math.round(current + delta);
      if (direct || listing) axis.set(target);
      else axis.to(target, 575);
    }
    const advance = by => select((pending?.index ?? target) + by);
    function setDetail(open) {
      if (open === expanded || (open && (!pool.length || pending))) return;
      expanded = open;
      if (open) {
        target = Math.round(axis.value);
        axis.to(target, 295);
        textPanel.scrollTop = 0;
      }
      const returnFocus = detail.contains(document.activeElement);
      root.toggleAttribute('data-detail', open);
      if (!open && returnFocus) focus(stage);
      detail.inert = !open;
      summary.inert = controls.inert = open;
      detail.setAttribute('aria-hidden', !open);
      if (open) focus(backButton);
      detailAxis.to(open ? 1 : 0, open ? 710 : 575);
    }

    // The row list is mounted lazily. Selection, filters, order and package
    // links use the same record objects as the cover view.
    function buildList() {
      const batch = document.createDocumentFragment();
      pool.forEach((mod, i) => {
        const row = document.createElement('div');
        row.className = 'market-row';
        row.setAttribute('role','listitem');
        row.dataset.row = i;
        row.innerHTML = '<button type="button"><span></span><span class="market-thumb"></span>' +
          '<b></b><small></small><span></span><span></span></button>' +
          '<a class="f-icon" target="_blank" rel="noopener noreferrer" download>' +
          '<svg><use href="#f-dl"/></svg></a>';
        const [number, thumb, name, owner, type, size] = row.firstChild.children;
        number.textContent = count(i + 1);
        preview(thumb,mod,true);
        name.textContent = mod.name;
        owner.textContent = mod.author;
        type.textContent = categoryLabel(mod.category);
        const get = row.lastChild;
        if (mod.pending === true) {
          get.removeAttribute('href');
          get.removeAttribute('download');
          get.setAttribute('aria-disabled', 'true');
          size.textContent = tr('待审核');
          label(get, tr('待审核') + ' ' + tr(mod.name));
        } else {
          get.href = mod.url;
          get.setAttribute('download', '');
          size.textContent = mod.size || mod.version;
          label(get, tr('下载模组') + ' ' + tr(mod.name));
        }
        batch.append(row);
      });
      rows.replaceChildren(batch);
      activeRow = rows.children[index(axis.value)];
      activeRow?.setAttribute('data-current','');
      rowsDirty = false;
    }
    function viewHint() {
      label(view, tr(listing ? '封面浏览' : '列表浏览'));
      view.setAttribute('aria-pressed', listing);
    }
    const listAxis = track(0, p => {
      board.style.clipPath = 'inset(0 0 ' + (100-p*100) + '%)';
      board.style.transform = 'translateY(' + (p-1)*28 + 'px)';
    });
    function setList(on) {
      if (on === listing) return;
      listing = on;
      if (on) {
        setDetail(false);
        if (pending) { fold.set(1); installPending(); }
        if (pool.length && axis.running) axis.set(target);
        if (rowsDirty) buildList();
        if (activeRow) board.scrollTop = activeRow.offsetTop + rows.offsetTop - (board.clientHeight-activeRow.offsetHeight)/2;
      }
      viewHint();
      if (on && show.contains(document.activeElement)) focus(view);
      if (!on && board.contains(document.activeElement)) focus(stage);
      board.inert = !on;
      board.setAttribute('aria-hidden', !on);
      show.inert = on;
      listAxis.to(on ? 1 : 0, 540);
    }
    board.addEventListener('click', e => {
      const row = e.target.closest('button')?.closest('[data-row]');
      if (!row || pending) return;
      select(Number(row.dataset.row), true);
      setList(false);
      focus(stage);
    });

    function categoryArrows() {
      const max = categories.scrollWidth - categories.clientWidth;
      prevCat.disabled = categories.scrollLeft < 1;
      nextCat.disabled = categories.scrollLeft >= max - 1;
    }
    function buildTabs() {
      const buttons = new Map([...categories.querySelectorAll('button')].map(b => [b.dataset.modCategory, b]));
      for (const [id] of catalog.categories) {
        const n = id === 'all' ? catalog.mods.length : catalog.mods.filter(m => m.category === id).length;
        if (!n) continue;
        let b = buttons.get(id);
        if (!b) {
          b = document.createElement('button');
          b.type = 'button';
          b.dataset.modCategory = id;
          b.innerHTML = '<span></span><small></small>';
          categories.append(b);
        }
        buttons.delete(id);
        put(b.firstChild, categoryLabel(id));
        put(b.lastChild, String(n));
        b.setAttribute('aria-pressed', category === id);
      }
      for (const b of buttons.values()) b.remove();
      if (!categories.classList.contains('tracked')) indicator(categories, '[aria-pressed=true]');
      categoryArrows();
    }
    function applyFilters(preserve = true) {
      const words = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      const items = catalog.mods.filter(mod => {
        if (category !== 'all' && mod.category !== category) return false;
        if (!words.length) return true;
        const haystack = mod.keys + ' ' + categoryLabel(mod.category).toLowerCase();
        return words.every(word => haystack.includes(word));
      });
      if (sort.value === 'updated') items.sort((a,b) => b.date.localeCompare(a.date));
      if (sort.value === 'name') {
        const collator = new Intl.Collator(document.documentElement.lang || 'zh-CN', {numeric:true});
        items.sort((a,b) => collator.compare(a.name,b.name));
      }
      const next = preserve ? Math.max(0,items.findIndex(m => m.id === chosen?.id)) : 0;
      // With an empty pool the notice still depends on the query, so only an
      // unchanged non-empty result can skip the update.
      if (!pending && items.length && items.length === pool.length && items.every((m,i) => pool[i] === m)) return;
      switchTo(items, next, true);
    }
    function setCategory(id) {
      category = id;
      const behavior = reduced.matches ? 'instant' : 'smooth';
      for (const button of categories.querySelectorAll('button')) {
        const active = button.dataset.modCategory === category;
        button.setAttribute('aria-pressed', active);
        if (active) categories.scrollTo({left:button.offsetLeft - (categories.clientWidth - button.offsetWidth)/2, behavior});
      }
      applyFilters();
    }
    categories.addEventListener('scroll', categoryArrows, {passive:true});
    categories.addEventListener('click', e => {
      const button = e.target.closest('[data-mod-category]');
      if (button && button.dataset.modCategory !== category) setCategory(button.dataset.modCategory);
    });
    for (const arrow of [nextCat, prevCat]) arrow.addEventListener('click', () => {
      categories.scrollBy({left:Number(arrow.dataset.catScroll)*categories.clientWidth*.75,
        behavior: reduced.matches ? 'instant' : 'smooth'});
    });
    sort.addEventListener('change', () => {
      put($('.market-sort span'), sort.selectedOptions[0].textContent);
      applyFilters(false);
    });
    search.addEventListener('input', e => { if (!e.isComposing) applyFilters(); });
    search.addEventListener('compositionend', () => applyFilters());
    $('[data-reset]').addEventListener('click', () => {
      search.value = '';
      setCategory('all');
      focus(search);
    });
    $('[data-market-close]').addEventListener('click', close);
    view.addEventListener('click', () => setList(!listing));
    detailButton.addEventListener('click', () => setDetail(true));
    backButton.addEventListener('click', () => setDetail(false));
    for (const btn of $$('[data-step-mod]')) btn.addEventListener('click', () => advance(Number(btn.dataset.stepMod)));
    seek.addEventListener('input', () => select(seek.valueAsNumber, true));

    // Direct manipulation borrows the same clock as keyboard navigation.
    // Releasing a drag projects a short distance from its measured velocity.
    let suppress = 0;
    stage.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button || expanded || pending || pool.length < 2) return;
      drag = {id:e.pointerId, x:e.clientX, y:e.clientY, start:axis.value,
        prev:e.clientX, stamp:e.timeStamp, speed:0, moved:false};
    });
    stage.addEventListener('pointermove', e => {
      if (!drag || drag.id !== e.pointerId || !layout) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
        drag.moved = true;
        drag.start = axis.value;
        stage.setPointerCapture(e.pointerId);
        stage.classList.add('dragging');
      }
      const step = layout.face * .77;
      const next = drag.start - dx / step;
      drag.speed = .38*drag.speed + .62*(drag.prev - e.clientX) / (Math.max(6,e.timeStamp-drag.stamp)*step);
      drag.stamp = e.timeStamp;
      drag.prev = e.clientX;
      axis.set(circular() ? next : clamp(next,0,pool.length-1));
    });
    function release(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (e.type === 'lostpointercapture' && e.target !== stage) return;
      if (drag.moved) {
        suppress = performance.now() + 120;
        const coast = e.type === 'pointerup' && e.timeStamp-drag.stamp < 85 ? clamp(drag.speed*128,-1.6,1.6) : 0;
        const end = Math.round(axis.value + coast);
        target = circular() ? end : clamp(end,0,pool.length-1);
        axis.to(target, 565, coast/128);
      }
      drag = null;
      stage.classList.remove('dragging');
    }
    for (const name of ['pointerup','pointercancel','lostpointercapture'])
      stage.addEventListener(name, release);
    stage.addEventListener('click', e => {
      const el = e.target.closest('[data-mod-id]');
      if (!el || pending || (e.detail && performance.now() < suppress)) return;
      const at = pool.findIndex(m => m.id === el.dataset.modId);
      if (chosen === pool[at]) setDetail(!expanded);
      else select(at);
    });
    let wheel = 0, wheelTime = 0;
    stage.addEventListener('wheel', e => {
      if (e.ctrlKey || expanded || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (e.timeStamp - wheelTime > 160 || wheel * e.deltaX < 0) wheel = 0;
      wheelTime = e.timeStamp;
      wheel += e.deltaX;
      if (Math.abs(wheel) > 95) {
        advance(Math.sign(wheel));
        wheel = 0;
      }
    }, {passive:false});
    root.addEventListener('keydown', e => {
      if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.target === sort) return;
      if (e.target === search) {
        if (e.key === 'Enter') {
          e.preventDefault();
          search.blur();
          if (pending) { fold.set(1); installPending(); }
          if (listing) setList(false);
          focus(pool.length ? stage : $('[data-reset]'));
        }
        return;
      }
      if (e.key === '/') { e.preventDefault(); focus(search); return; }
      if (listing || expanded || e.target === seek || !pool.length) return;
      if (['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) {
        e.preventDefault();
        if (e.key === 'Home' || e.key === 'End') select(e.key === 'Home' ? 0 : pool.length - 1);
        else advance(e.key === 'ArrowLeft' ? -1 : 1);
      }
      if (e.key === 'Enter' && (e.target === stage || e.target === root)) setDetail(true);
    });

    function localize() {
      for (const el of $$('[data-label]')) put(el,tr(el.dataset.label));
      for (const el of $$('[data-hint]')) label(el,tr(el.dataset.hint));
      search.placeholder = tr('按名称或作者搜索');
      search.setAttribute('aria-label', search.placeholder);
      put($('.market-sort span'), sort.selectedOptions[0].textContent);
      viewHint();
      buildTabs();
      for (const line of lines) line.item = null;
      if (chosen) updateInfo(chosen);
      if (!pool.length) renderEmpty();
      rowsDirty = true;
      if (listing) buildList();
    }
    // A failed refresh leaves the whole local market usable. Never rebuild
    // an open list or reset a drag in response to a network callback.
    let deferredCatalog;
    function useCatalog(next) {
      catalog = next;
      if (!catalog.categories.has(category)) category = 'all';
      buildTabs();
      applyFilters();
    }
    async function refresh() {
      if (refreshed || fetching || location.protocol === 'file:' || new URLSearchParams(location.search).has('preview')) return;
      fetching = true;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      try {
        const res = await fetch(host + '/catalog.json', {cache:'no-cache',signal:controller.signal});
        if (!res.ok) return;
        const live = await res.json();
        const retiredIds = new Set((Array.isArray(live.delisted) ? live.delisted : [])
          .map(m => m?.id).filter(Boolean));
        // Keep bundled awaiting-review packages visible after the upstream
        // refresh. A pending entry replaces the same id from upstream until
        // its reviewed version is hosted there; an explicit delisting removes it.
        const pending = snapshot.mods.filter(m => m.pending === true && !retiredIds.has(m.id));
        const pendingIds = new Set(pending.map(m => m.id));
        const next = readCatalog({...live, mods:[...live.mods.filter(m => !pendingIds.has(m.id)), ...pending]});
        refreshed = true;
        const sameDelisted = next.delisted.size === catalog.delisted.size &&
          [...next.delisted].every(([id, entry]) => catalog.delisted.get(id)?.reason === entry.reason);
        if (sameDelisted && next.mods.length === catalog.mods.length && next.mods.every((m,i) =>
          m.id === catalog.mods[i].id && m.url === catalog.mods[i].url && m.date === catalog.mods[i].date)) return;
        packages = next.packages;
        delisted = next.delisted;
        document.dispatchEvent(new CustomEvent('folia:packages'));
        if (!shown || drag || listing || expanded || pending || axis.running) deferredCatalog = next;
        else useCatalog(next);
      } catch { /* Snapshot is already visible. Retry on the next visit. */ }
      finally { clearTimeout(timeout); fetching = false; }
    }

    const observer = new ResizeObserver(measure);
    for (const el of [stage, ruler, $('.market-target'), categories]) observer.observe(el);
    new MutationObserver(measure).observe(document.documentElement, {attributes:true,attributeFilter:['data-theme']});
    document.addEventListener('folia:language', () => {
      localize();
      if (sort.value === 'name' || search.value) applyFilters();
      measure();
    });
    return {
      open() {
        shown = true;
        if (!initialized) {
          initialized = true;
          localize();
          switchTo(catalog.mods, 0, true);
          // Catalog v3 keeps old #mod-<id> links meaningful for delisted mods:
          // route the id through the normal search so the notice explains why
          // there is no download. Live ids get selected the same way.
          const linked = /^#mod-(.+)$/.exec(location.hash || '');
          if (linked) {
            let id = linked[1];
            try { id = decodeURIComponent(id); } catch (_) {}
            if (catalog.delisted.has(id) || catalog.mods.some(m => m.id === id)) {
              search.value = id;
              applyFilters(false);
            }
          }
        } else if (deferredCatalog) {
          useCatalog(deferredCatalog);
          deferredCatalog = null;
        }
        measure();
        focus(expanded ? backButton : root);
        refresh();
      },
      suspend() {
        shown = false;
        if (drag) {
          drag = null;
          stage.classList.remove('dragging');
          target = Math.round(axis.value);
          axis.to(target, 360);
        }
      },
      back() {
        if (expanded) setDetail(false);
        else if (search.value) { search.value = ''; applyFilters(); }
        else if (listing) setList(false);
        else return false;
        return true;
      },
    };
  };
})();
