# Folia · 下载中心

以 Folia 官方首页的排版气质为参考，用「白瓷极简」方向做的一个下载站：巨大字标、浅淡的幽灵文字、克制的黑绿配色，以及一块真正可用的下载控制台。

**在线地址：<https://dl.folia-ce.cn/>**  
备用地址：<https://furry-maimai-fork.github.io/folia-download/>

![Folia 下载中心](previews/final-hero.png)

## 它能做什么

- **53 种真实样式渲染**：新增横向自动滚动的样式画廊，17 种内置歌词动画 + 36 个社区模组，全部使用真实渲染帧，悬停暂停，移动端同样滚动。
- **最新发行版检测**：页面启动后直接请求 GitHub Releases API（主仓库、Android Lite 与 Windows Lite 仓库各一次），实时更新 tag、安装包地址、体积与更新说明；内置快照和每小时同步的 `data/releases.json` 作为 API 被限流或网络失败时的回退。
- **在线体验**：首屏导航、Hero 文字链、独立黑金横条与页脚都提供 Bilibili Toy 在线版入口，免安装即可打开。
- **自动识别系统**：Windows / macOS / Linux / Android，首屏按钮直接指向对应最新安装包；iOS 会指向 Folia 0.8.4 未签名实验 IPA，HarmonyOS 仍显示「暂无发行版」并引导到在线体验。
- **桌面版、电脑版精简版与安卓精简版**：三档一键切换，体积、文件类型、仓库与更新日志同步变化。Windows 自动识别仍默认选中**桌面完整版**；**电脑版精简版**（Folia Lite Windows）是单独的 channel，需要时手动切换。
- **指定历史版本**：桌面 0.8.2 / 0.8.1 / 0.8.0 / 0.7.29，安卓精简版 1.2.2 / 1.2.1 / 1.2.0 / 1.1.5，电脑版精简版 0.0.8 / 0.0.7 / 0.0.6 / 0.0.5 / 0.0.4 / 0.0.3 / 0.0.2 / 0.0.1。
- **多平台安装包**：Windows `.exe`、macOS arm64 `.dmg`、Linux `.deb`，另有 Intel Mac `.dmg` / RPM / tar.gz 入口。
- **iOS 实验包**：选中 iOS 时先弹出实验性警告（未签名、需自行签名、仅前台能力、7 天签名有效期等），确认后和桌面端 / Android 一样进入镜像延迟检测与下载线路选择，下载 Folia 仓库的未签名 IPA；取消则保持原平台。自动识别为 iPhone/iPad 后首次点击下载也会先弹出同一警告。
- **HarmonyOS 可选**：选中后明确显示「暂无发行版」，下载按钮变为不可用，并引导到 Bilibili Toy 在线体验。
- **模组下载**：8 个精选社区模组，支持按「歌词动画 / 背景 / 系统集成」筛选，直接下载官方目录 zip。
- **版本档案**：桌面版 / 精简版切换，当前版本高亮，历史备注与体积一目了然。
- **完整展示**：全屏歌词截图、能力卡片、Lite 手机预览、版本记录与页脚资源入口。
- **滚动动效**：区块、卡片与下载面板进入视口时以位移 + 模糊 + 缩放飞入，标题、能力卡和 CTA 分层错开；背景幽灵字与几何图形持续漂浮，滚动时产生视差，顶部有阅读进度线。
- **QQ 交流群**：首屏「交流群」和页脚入口打开 1–7 群选择弹窗，选中群后一键复制群号，并提示到 QQ 中搜索添加。
- **响应式**：桌面、平板、手机三档布局，移动端有独立菜单与堆叠式下载面板。

## 设计说明

- 参考官方首页的「字标 + 幽灵文字 + 少量黑色胶囊按钮」结构，但没有复制其内容。
- 色板：暖白纸面 `#f4f4f1`、墨色 `#171717`、松绿 `#14532d`，用极少量暖色组件点缀。
- 中文字体：Noto Sans SC / Noto Serif SC，已按页面用字子集化为 WOFF2（约 190 KB + 235 KB）。
- 首屏有轻微的鼠标视差、几何图形漂浮、滚动提示；尊重 `prefers-reduced-motion`。

## 目录

```
index.html                  页面
styles/assets/site.css      视觉样式
styles/assets/site.js       页面交互 / 模组与版本渲染
styles/assets/ui.js         下载控件（系统识别、版本、平台）
styles/assets/data.js       版本与模组数据
styles/assets/fonts/        子集化字体
styles/assets/shots/        应用截图
styles/assets/mods/         模组预览
styles/assets/styles/       53 张真实样式渲染帧
styles/assets/style-manifest.js  内置 / 社区样式清单
data/releases.json          最新 Release 快照（自动生成）
scripts/sync-releases.mjs   从 GitHub API 生成快照
.github/workflows/          每小时快照 + Pages
```

## 最新版本同步

页面启动时先用内置快照立即渲染，再直接请求 GitHub Releases API 获取两个仓库的 latest；同时读取同源 `data/releases.json` 作为快速兜底。这个快照由 `.github/workflows/sync-releases.yml` 每小时重新生成，即使 API 被限流或临时不可用，版本也最多落后一小时。`file://` 本地打开时跳过直连，使用内置快照。

手动触发同步：

```bash
GITHUB_TOKEN=$(gh auth token) node scripts/sync-releases.mjs
```

## 数据来源

- 桌面版：<https://github.com/chthollyphile/folia-major/releases>
- 安卓精简版：<https://github.com/furry-maimai-fork/folia-lite/releases>
- 电脑版精简版：<https://github.com/furry-maimai-fork/folia-lite-win/releases>
- 模组目录：<https://folium-compound.cielaniska.top/catalog.json>
- 使用指南：<https://folia-site.cielaniska.top/guide/>

当前页面内置的快照由 `scripts/sync-releases.mjs` 生成，安装包全部直链 GitHub Releases，本站不托管文件。

## 本地预览

直接打开 `index.html` 即可；字体、截图与模组预览都在本地。若浏览器限制 `file://` 字体加载，可起一个静态服务器：

```bash
npx serve .
```

## 自定义域名

推荐使用 **`dl.folia-ce.cn`**：短、语义明确，和主站 `folia-ce.cn` 同域。

DNS（Cloudflare）：

```text
类型   名称   内容                          代理
CNAME  dl     furry-maimai-fork.github.io   DNS only
```

仓库根目录的 `CNAME` 已指向 `dl.folia-ce.cn`，GitHub Pages 的 Custom domain 也已设置为该域名并开启 Enforce HTTPS。

## 许可

站点代码以 AGPL-3.0 发布。Folia 本身、应用截图与模组预览的版权归各自作者所有。
