import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const ROOT = process.cwd();
const OUT = join(ROOT, 'data', 'releases.json');
const TOKEN = process.env.GITHUB_TOKEN || '';
const HEADERS = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'folia-download-release-sync',
  ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
};

const formatSize = (bytes) => {
  if (!bytes) return null;
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
};

const summaryFromBody = (body) => {
  const lines = String(body || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`>|]/g, '')
    .split(/\r?\n/)
    .map((part) => part.trim().replace(/^[-•]\s*/, ''))
    .filter((part) => part && !part.startsWith('#') && !part.startsWith('---') && !part.startsWith('```') && !part.startsWith('http'));

  const bullets = lines.filter((line) => /^(已?修复|新增|优化|支持|调整|改进|变更)/.test(line));
  const candidate = bullets[0] || lines.find((line) => line.length >= 12 && !/^(下载|安装|Windows|macOS|Linux|Debian|Fedora|其他|如果|解决方法)/.test(line));
  return (candidate || 'GitHub 最新发行版。').slice(0, 110);
};

const asset = (assets, predicate) => assets.find((item) => predicate(item.name)) || null;

const latestRelease = async (repo) => {
  const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, { headers: HEADERS });
  if (!res.ok) throw new Error(`${repo}: GitHub API ${res.status} ${await res.text()}`);
  return res.json();
};

const allReleases = async (repo) => {
  const res = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100`, { headers: HEADERS });
  if (!res.ok) throw new Error(`${repo}: GitHub API ${res.status} ${await res.text()}`);
  return res.json();
};

const mainRelease = (release) => {
  const tag = String(release.tag_name || '').replace(/^v/, '');
  const assets = release.assets || [];
  const windows = asset(assets, (name) => name.endsWith('.exe'));
  const macos = asset(assets, (name) => /-arm64\.dmg$/i.test(name));
  const macosIntel = asset(assets, (name) => /-x64\.dmg$/i.test(name));
  const linux = asset(assets, (name) => /-linux-amd64\.deb$/i.test(name));
  const linuxRpm = asset(assets, (name) => /-linux-x86_64\.rpm$/i.test(name));
  const linuxTar = asset(assets, (name) => /-linux-x64\.tar\.gz$/i.test(name));
  return {
    tag,
    date: String(release.published_at || '').slice(0, 10).replaceAll('-', '.'),
    publishedAt: release.published_at,
    url: release.html_url,
    note: summaryFromBody(release.body),
    assets: {
      windows: windows?.browser_download_url || null,
      macos: macos?.browser_download_url || null,
      macosIntel: macosIntel?.browser_download_url || null,
      linux: linux?.browser_download_url || null,
      linuxRpm: linuxRpm?.browser_download_url || null,
      linuxTar: linuxTar?.browser_download_url || null,
    },
    sizes: {
      windows: formatSize(windows?.size),
      macos: formatSize(macos?.size),
      linux: formatSize(linux?.size),
    },
    downloads: {
      windows: Number(windows?.download_count || 0),
    },
  };
};

const liteRelease = (release) => {
  const tag = String(release.tag_name || '').replace(/^v/, '');
  const assets = release.assets || [];
  const stable = asset(assets, (name) => name.endsWith('.apk') && !/gecko/i.test(name));
  const gecko = asset(assets, (name) => name.endsWith('.apk') && /gecko/i.test(name));
  return {
    tag,
    date: String(release.published_at || '').slice(0, 10).replaceAll('-', '.'),
    publishedAt: release.published_at,
    url: release.html_url,
    note: summaryFromBody(release.body),
    assets: {
      android: stable?.browser_download_url || null,
      gecko: gecko?.browser_download_url || null,
    },
    sizes: {
      android: formatSize(stable?.size),
      gecko: formatSize(gecko?.size),
    },
    downloads: {
      android: Number(stable?.download_count || 0),
      gecko: Number(gecko?.download_count || 0),
    },
  };
};

const winLiteRelease = (release) => {
  const tag = String(release.tag_name || '').replace(/^v/, '');
  const assets = release.assets || [];
  const windows = asset(assets, (name) => name.endsWith('.exe') && /setup/i.test(name));
  return {
    tag,
    date: String(release.published_at || '').slice(0, 10).replaceAll('-', '.'),
    publishedAt: release.published_at,
    url: release.html_url,
    note: summaryFromBody(release.body),
    assets: { windows: windows?.browser_download_url || null },
    sizes: { windows: formatSize(windows?.size) },
    downloads: { windows: Number(windows?.download_count || 0) },
  };
};

const kotlinRelease = (release) => {
  const tag = String(release.tag_name || '').replace(/^v/, '');
  const assets = release.assets || [];
  const android = asset(assets, (name) => name.endsWith('.apk'));
  return {
    tag,
    date: String(release.published_at || '').slice(0, 10).replaceAll('-', '.'),
    publishedAt: release.published_at,
    url: release.html_url,
    note: summaryFromBody(release.body),
    assets: { android: android?.browser_download_url || null },
    sizes: { android: formatSize(android?.size) },
    downloads: { android: Number(android?.download_count || 0) },
  };
};

/** 每个版本自己的下载次数：版本选择器切到旧版本时，计数要跟着换。 */
const collectDownloads = (releases, pick) => {
  const out = {};
  for (const release of releases) {
    const tag = String(release.tag_name || '').replace(/^v/, '');
    const assets = release.assets || [];
    const picked = pick(assets);
    if (!picked) continue;
    out[tag] = picked;
  }
  return out;
};

const main = await latestRelease('chthollyphile/folia-major');
const lite = await latestRelease('furry-maimai-fork/folia-lite');
const winlite = await latestRelease('furry-maimai-fork/folia-lite-win');
const kotlin = await latestRelease('yue784/Folia-kotlin-android');
const payload = {
  generatedAt: new Date().toISOString(),
  source: 'GitHub Releases API',
  main: mainRelease(main),
  lite: liteRelease(lite),
  winlite: winLiteRelease(winlite),
  kotlin: kotlinRelease(kotlin),
  // 版本选择器用：{ lite: { '2.1.2': { android, gecko } }, main: { '0.8.3': { windows } } }
  downloadsByVersion: {
    main: collectDownloads(await allReleases('chthollyphile/folia-major'), (assets) => {
      const windows = assets.find((item) => String(item.name).endsWith('.exe'));
      return windows ? { windows: Number(windows.download_count || 0) } : null;
    }),
    lite: collectDownloads(await allReleases('furry-maimai-fork/folia-lite'), (assets) => {
      const stable = assets.find((item) => String(item.name).endsWith('.apk') && !/gecko/i.test(item.name));
      const gecko = assets.find((item) => String(item.name).endsWith('.apk') && /gecko/i.test(item.name));
      if (!stable && !gecko) return null;
      return {
        android: Number(stable?.download_count || 0),
        gecko: Number(gecko?.download_count || 0),
      };
    }),
    winlite: collectDownloads(await allReleases('furry-maimai-fork/folia-lite-win'), (assets) => {
      const inst = assets.find((item) => String(item.name).endsWith('.exe') && /setup/i.test(item.name));
      return inst ? { windows: Number(inst.download_count || 0) } : null;
    }),
    kotlin: collectDownloads(await allReleases('yue784/Folia-kotlin-android'), (assets) => {
      const apk = assets.find((item) => String(item.name).endsWith('.apk'));
      return apk ? { android: Number(apk.download_count || 0) } : null;
    }),
  },
};

await mkdir(dirname(OUT), { recursive: true });

// Keep the timestamp stable when nothing else changed, otherwise every scheduled
// run would create an empty daily commit.
try {
  const previous = JSON.parse(await readFile(OUT, 'utf8'));
  const fingerprint = (value) => JSON.stringify({ source: value.source, main: value.main, lite: value.lite, winlite: value.winlite, kotlin: value.kotlin, downloadsByVersion: value.downloadsByVersion });
  if (fingerprint(previous) === fingerprint(payload)) {
    payload.generatedAt = previous.generatedAt;
  }
} catch (error) {
  // No readable previous snapshot; write a fresh one.
}

await writeFile(OUT, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
console.log(`[sync] ${payload.main.tag} / ${payload.lite.tag} -> ${OUT}`);
console.log(`[sync] winlite ${payload.winlite.tag} / kotlin ${payload.kotlin.tag} -> ${OUT}`);
