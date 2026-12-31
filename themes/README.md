# Folia 主题 · 内置演示

这是下载站内的静态主题画廊，入口为 `index.html`。它只展示清洗后存档中 `hits` 最高的 24 条 `stage` 主题，全部内容直接写在 HTML / JS 中：

- **没有搜索**，没有输入框、搜索请求或搜索接口。
- **不加载数据库**：本目录没有 SQLite、sql.js、WASM 或 Worker，也不请求下载仓库里的 `data/folia-sync.db`。
- 首屏、预览、详情、配色、快捷键和排序均离线可用，`file://` 直接打开同样有效。

## 来源与改动

界面、样式与客户端来自 [`furry-maimai-fork/folia-sync-server`](https://github.com/furry-maimai-fork/folia-sync-server) 的公开主题画廊，对应提交 `b23fdc2cdb780b0be61df2c1bc83bebf915af881`；许可证见 `assets/FOLIA-PUBLIC-LICENSE.txt`。字体为自托管的 `@fontsource-variable/inter` 5.2.8（SIL OFL 1.1）。

为了做下载站的内置演示，只保留了 24 个主题的静态渲染结果并移除了上游的搜索表单与搜索代码：

- 标题/页面标题由“云缓存”改为“主题”；默认列表为“热门主题 · 24”，排序默认“命中次数”。
- 可切换“最新优先”“命中次数”“按歌名”；`new` 排序显式比较条目的 `datetime`，来回切换仍正确。
- 详情页由上游 `renderDetailPage` 预渲染并内嵌在 `assets/js/gallery-builtins.js`，上游阅读器仍负责预览、配色切换、复制色值与返回动画；`assets/js/gallery-local.js` 只把它的详情 `fetch()` 指向这些内嵌数据。
- `assets/js/folia-public-gallery-client.js` 已删除搜索输入处理、搜索请求和快捷键；不存在加载数据库的路径。

下载站首页里的“主题”链接会在站内嵌入本页，`embed=cloud` 同样可用；“新窗口”会打开本目录的静态页。
