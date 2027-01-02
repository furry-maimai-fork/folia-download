// CI entry point: refresh approved entries from Folium Compound, retaining local pending placeholders.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const vm = require('node:vm');
const origin = 'https://folium-compound.cielaniska.top';
(async () => {
  const response = await fetch(origin + '/catalog.json?ci=' + Date.now(), {signal: AbortSignal.timeout(30000)});
  if (!response.ok) throw new Error('catalog HTTP ' + response.status);
  const live = await response.json();
  if (!live.categories?.length || !live.mods?.length) throw new Error('Empty market catalog');
  const marketFile = path.resolve(__dirname, '../styles/assets/market-data.js');
  const text = fs.readFileSync(marketFile, 'utf8');
  const sandbox = {window:{}};
  vm.runInNewContext(text, sandbox);
  const current = sandbox.window.FOLIA_CATALOG;
  const approvedIds = new Set(live.mods.map(m => m.id));
  const delisted = live.delisted ?? [];
  const delistedIds = new Set(delisted.map(m => m.id));
  // A signed release with the same id supersedes its placeholder automatically,
  // and an explicit delisting removes an unreviewed placeholder for that id too.
  const pending = current.mods.filter(m => m.pending === true && !approvedIds.has(m.id) && !delistedIds.has(m.id));
  const merged = {...live, mods: [...live.mods, ...pending], delisted};
  const temp = path.join(os.tmpdir(), 'folia-market-ci-' + process.pid + '.json');
  fs.writeFileSync(temp, JSON.stringify(merged));
  try {
    execFileSync(process.execPath, [path.join(__dirname, 'sync-market.cjs'), temp], {stdio: 'inherit', cwd: path.resolve(__dirname, '..')});
  } finally { fs.rmSync(temp, {force: true}); }
  console.log('CI market sync: ' + live.mods.length + ' approved + ' + pending.length + ' pending placeholders = ' +
    merged.mods.length + ' bundled, ' + delisted.length + ' delisted');
})().catch(error => { console.error(error); process.exit(1); });
