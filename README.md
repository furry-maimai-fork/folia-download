# Folia 下载站

这是基于 [folia-download](https://github.com/furry-maimai-fork/folia-download) 的静态站点副本。网站设计由 [Huber_HaYu](https://space.bilibili.com/194639276?spm_id_from=333.1007.0.0) 完成，视觉参考 [SalamPlayer](https://player.huberhayu.com/)。

[打开首页](index.html)　[安卓Lite版](index.html#lite)　[实机演示](qa.html)　[模组市场](index.html?embed=mods)　[手机首页截图](previews/final-mobile-hero.png)

![Folia 首页](previews/final-hero.png)

## 本地查看

解压后保持目录结构，直接在浏览器里打开 `index.html`。字体、样式图、应用截图和演示视频都随仓库提供。也可以在仓库根目录运行以下命令，在浏览器里访问 [本地首页](http://127.0.0.1:8000/)。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

通过本地文件或 `?preview` 打开时，下载区使用内置快照。下载发行包、在线体验、主题和访问外部资源需要联网。

## 浏览与操作

- 点击首页的画面可从原位展开预览。滑动、拖动缩略图带或使用方向键切换样式，点击画面放大，按 Esc 逐层返回。
- 首页两侧和样式墙默认展示 20 种内置样式。选择「社区」「全部」或输入关键词可以查看 97 种已收录社区样式和 1 个待审占位（映彩 ChromaCut），共 118 个样式条目。返回首页时切回内置样式。
- Folia 字标和下载封面默认使用内置的「花火」。预览内置样式后，这些位置会沿用最近选中的内置图片。浏览社区样式、打开模组市场不会更改它们。
- 在「界面」里选择「安卓Lite版」或横向滑动切换版本。演示在左侧手机画面内播放，点画面从当前进度放大，点「实机演示」从头观看。可用 `index.html?embed=demo#lite` 直接打开演示。
- 放大后可暂停、回放、拖动时间轴或直接点四个步骤。进度条获得焦点时，左右键可前后跳一秒。下方收录首次使用步骤与歌词无法显示时的排查方法。
- 菜单可切换语言和明暗主题。系统启用「减少动态效果」时，视频由用户手动播放。
- 下载区提供桌面版、Win Lite版、安卓Lite版、安卓KT版和历史发行包入口，保留系统识别、镜像选择、iOS 实验包提示、模组筛选和交流群入口。

### 国际化占位符

- 动态文案在 HTML 中用 `data-i18n="模板键"` 声明，值通过 `data-i18n-vars='{"count":23}'` 传入；例如模组计数使用 `data-i18n="{count} 个模组"`，不在代码或词典中写死数量。脚本调用 `window.__siteI18n.translate(key, vars)` 复用同一套模板。
- 占位符写作 `{name}`。新增或修改文案时须同步 `site-i18n.js` 的 `DICT` 中 `zh-CN`、`zh-TW`、`en`、`in`、`vi` 五种语言，不在固定翻译键中嵌入会变化的数字。带图标或计数角标的按钮只本地化其前导文本节点，子节点保持不变。

## 模组市场

从「模组」区、菜单或页脚打开「模组市场」，也可以直接访问 `index.html?embed=mods`。

- 拖动封面、点击两侧作品、拖动底部刻度或使用左右方向键浏览。点击当前封面或标题可展开完整说明，按 Esc 返回。
- 可按名称、作者、类别和模组 ID 查找，按推荐顺序、更新时间或名称排列。在封面和列表间切换时保留当前作品与筛选条件。已上架模组的下载按钮指向上游 Folium Compound 托管的对应 ZIP；待审占位不提供下载。上游明确下架的模组不会出现在封面、列表、搜索、首页精选或下载入口中；搜索没有上架结果时，按 ID 或下架原因可看到说明，旧链接 `index.html#mod-<id>` 也会打开对应条目（下架模组显示原因，上架模组直接定位）。
- 随包目录包含 [Folium Compound](https://folium-compound.cielaniska.top/) 当前 188 个已上架模组、12 个分类和相应预览图；另有 1 条明确的已下架记录「主题供应商」（`cloud-cache`）。`delisted` 只保留 `id` 与上游的纯文本原因 `reason`；旧目录缺少该字段或 `mods` 缺少某项时，不据此推断下架。`pending` 占位仍会保留但不写入下载地址，站点不托管任何模组 ZIP。浏览本地目录无需联网，已上架模组下载需联网。普通 HTTP 访问打开市场时还会请求[上游目录](https://folium-compound.cielaniska.top/catalog.json)，网络不可用时仍可查看随包内容。名称、说明与预览图沿用各模组发布者提供的内容。

## 演示与样式素材

### 模组预览 API

首页样式背景的截图信息以静态 JSON 提供，按模组 ID 查询：

```text
GET https://dl.folia-ce.cn/api/previews/{modId}.json
```

返回 `id`、`styleId`、`name`、`version`（截图生成版本）、`modVersion`（模组版本，内置样式为 `null`）、`width`、`height` 与 `image`（官网实际使用的截图链接）。索引文件为 `/api/previews.json`，其中 `items` 以模组 ID 为键。当前公开 API 只列出已确认有文字的 115 张截图；截图来自《神文之诗》真实渲染，生成版本为 `2026-12-30.1`。

原项目在常见问题页使用了一段约 16 秒的无声动态 WebP。仓库保留了 [原始动图](styles/assets/qa-guide.webp)，并随附按原始帧时长生成的 [H.264 视频](styles/assets/qa-guide.mp4) 和首帧封面。浏览器无法播放视频时，演示页改用原始动图。

网站运行不需要构建。只有替换素材时才需要 Node.js 和 `sharp`。生成视频还需要支持 `libx264` 的 FFmpeg。

```sh
# 更换 qa-guide.webp 后重新生成视频与封面
node scripts/build-guide.cjs

# 更换样式图片或调整 style-manifest.js 排序后重新生成缩略图带
node scripts/build-ribbon.cjs

# 从市场更新目录、作品预览及列表缩略图，需要 Node.js 22 或以上
node scripts/sync-market.cjs
```

如果新演示的内容或时长有变化，请同步更新 `qa.html` 中各步骤的 `data-start` 和显示时间。

## 目录

| 文件 | 用途 |
| --- | --- |
| `index.html`、`qa.html` | 主站、常见问题和实机演示 |
| `styles/assets/folio.css`、`folio.js` | 导航、主题、产品展示、内嵌视频和页脚 |
| `styles/assets/motion.js`、`gallery.js`、`gallery.css` | 动效、样式墙、搜索、手势和放大预览 |
| `styles/assets/market.js`、`market.css` | 模组市场，封面浏览、列表和作品详情 |
| `styles/assets/market-data.js`、`market-sheet.webp`、`market/` | 随包目录、缩略图带与独立预览图 |
| `styles/assets/qa.css`、`guide.js`、`embed.js` | 演示播放器、分段定位和内嵌页面 |
| `styles/assets/site-i18n.js`、`folio-locales.js` | 语言识别和翻译 |
| `styles/assets/style-manifest.js`、`styles/assets/styles/` | 样式清单与原始渲染图 |
| `styles/assets/site.js`、`ui.js`、`live.js` | 模组浏览、版本选择与发行信息 |
| `data/releases.json`、`scripts/sync-releases.mjs` | 发行版快照及更新脚本 |

## 版本同步与发布

普通 HTTP 访问会使用项目快照并查询 GitHub Releases。发行信息来自 [Folia 桌面版](https://github.com/chthollyphile/folia-major/releases)、[安卓Lite版](https://github.com/furry-maimai-fork/folia-lite/releases)、[Win Lite版](https://github.com/furry-maimai-fork/folia-lite-win/releases) 和 [安卓KT版](https://github.com/yue784/Folia-kotlin-android/releases)。安装包由上游发行页提供。另见 [模组目录](https://folium-compound.cielaniska.top/catalog.json) 和 [使用指南](https://folia-site.cielaniska.top/guide/)。

原项目的 `.github/workflows/sync-releases.yml` 设定在每小时第 17 分钟同步，支持手动触发。工作流在快照有变化时提交 `data/releases.json`。在本地已登录 GitHub CLI 的环境中，可运行以下命令更新快照。

```sh
GITHUB_TOKEN="$(gh auth token)" node scripts/sync-releases.mjs
```

保留了原站的 `.nojekyll` 和指向 `dl.folia-ce.cn` 的 `CNAME`。如部署到其他域名，请根据目标站点调整 `CNAME`。

## 许可

站点代码沿用 [AGPL-3.0](LICENSE)。Folia 应用、截图、录屏与模组预览的版权归各自作者所有。
