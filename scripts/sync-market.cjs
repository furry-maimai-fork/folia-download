// Run with Node 22+ and sharp to refresh the bundled, file://-friendly market.
// Only catalog metadata and publisher-provided still previews are mirrored.
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const { existsSync } = require('node:fs');
const origin = 'https://folium-compound.cielaniska.top';
const assets = path.resolve(__dirname, '../styles/assets');
const folder = path.join(assets, 'market');

async function get(url) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(origin + url, {signal: AbortSignal.timeout(18000)});
      if (!response.ok) throw new Error(url + ' HTTP ' + response.status);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      if (attempt === 2) throw error;
      await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
    }
  }
}

// A single low-resolution sheet covers the gap before the full images
// decode. The same cells are used as list thumbnails, even while offline.
async function makeSheet(entries) {
  const columns = 12, w = 192, h = 108;
  const tiles = [];
  for (let start = 0; start < entries.length; start += columns) {
    const row = await Promise.all(entries.slice(start, start + columns).map(async (m, i) => ({
      input: await sharp(path.join(folder, m.id + '.webp')).resize(w,h).png().toBuffer(),
      left: i * w, top: Math.floor(start/columns) * h,
    })));
    tiles.push(...row);
  }
  const create = {width:columns*w,height:Math.ceil(entries.length/columns)*h,channels:3,background:'#17171a'};
  await sharp({create}).composite(tiles).webp({ quality:80 }).toFile(path.join(assets,'market-sheet.webp'));
  return columns;
}

async function sync() {
  const input = process.argv.slice(2).find(arg => !arg.startsWith('--'));
  const source = input ? await fs.readFile(input) : await get('/catalog.json');
  const catalog = JSON.parse(source);
  const {categories, mods} = catalog;
  if (!categories?.length || !mods?.length) throw new Error('Empty market catalog');
  // Explicit delistings from catalog v3. Legacy catalogs may omit the field;
  // an absent mod or a missing field is never treated as proof of delisting.
  if (catalog.delisted != null && !Array.isArray(catalog.delisted)) throw new Error('Unexpected delisted list');
  const delisted = (catalog.delisted ?? []).map(entry => {
    if (typeof entry?.id !== 'string' || !/^[\w.-]+$/.test(entry.id) ||
        typeof entry?.reason !== 'string' || !entry.reason.trim())
      throw new Error('Unexpected delisted entry: ' + JSON.stringify(entry));
    return {id: entry.id, reason: entry.reason};
  });
  const delistedIds = new Set(delisted.map(entry => entry.id));
  if (delistedIds.size !== delisted.length) throw new Error('Duplicate delisted entry');
  // Site copywriting alias, reapplied after every upstream refresh.
  const categoryAliases = {sample: {'zh-CN': '开发者示例'}};
  for (const category of categories) {
    if (categoryAliases[category.id]) category.label = {...category.label, ...categoryAliases[category.id]};
  }
  await fs.mkdir(folder, {recursive:true});
  // An explicit delisting supersedes a stale or placeholder entry with the
  // same id, so delisted modules never keep a download or preview slot.
  const entries = mods.filter(mod => !delistedIds.has(mod.id)).map(mod => {
    const pending = mod.pending === true;
    if (!/^[\w.-]+$/.test(mod.id) || !/^\/previews\/[\w.-]+\.(png|jpe?g|webp)$/i.test(mod.preview?.url) ||
        (!pending && !/^\/downloads\/[\w.-]+\.zip$/i.test(mod.download?.url)))
      throw new Error('Unexpected market entry: ' + mod.id);
    const {id, name, author, description, version, category, updatedAt} = mod;
    const owners = mod.owners?.map(owner => ({login: owner.login})) || [];
    return {id, name, author, owners, description, version, category, updatedAt,
      download:pending ? null : {url:mod.download.url, size:mod.download.size}, preview:{url:mod.preview.url},
      ...(pending ? {pending: true} : {})};
  });
  let next = 0;
  async function worker() {
    while (next < entries.length) {
      const entry = entries[next++];
      const filename = path.join(folder, entry.id + '.webp');
      if (entry.pending && existsSync(filename)) continue;
      const image = await sharp(await get(entry.preview.url)).rotate()
        .resize({width:960, withoutEnlargement:true}).webp({quality:80}).toBuffer();
      await fs.writeFile(filename, image);
    }
  }
  if (!(input && process.argv.includes('--reuse-previews'))) await Promise.all(Array.from({length:6}, worker));
  // The preview folder mirrors the active catalog. Remove frames that only
  // belonged to a delisted module instead of leaving stale artwork behind.
  const keptPreviews = new Set(entries.map(entry => entry.id + '.webp'));
  for (const name of await fs.readdir(folder)) {
    if (/\.webp$/i.test(name) && !keptPreviews.has(name)) await fs.rm(path.join(folder, name));
  }
  const columns = await makeSheet(entries);
  const script = '// Generated by scripts/sync-market.cjs.\nwindow.FOLIA_CATALOG = {\n  columns: ' + columns + ',\n  categories: ' +
    JSON.stringify(categories) + ',\n  mods: [\n    ' +
    entries.map(m => JSON.stringify(m)).join(',\n    ') + '\n  ],\n  delisted: ' +
    JSON.stringify(delisted) + '\n};\n';
  await fs.writeFile(path.join(assets, 'market-data.js'), script);
  console.log('Bundled ' + entries.length + ' mods in ' + categories.length + ' categories, ' + delisted.length + ' delisted');
}
sync().catch(error => { console.error(error); process.exitCode = 1; });
