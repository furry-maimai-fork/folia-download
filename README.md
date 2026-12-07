# Folia · 下载中心

以 Folia 官方首页的排版气质为参考，用「白瓷极简」方向做的一个下载站：巨大字标、浅淡的幽灵文字、克制的黑绿配色，以及一块真正可用的下载控制台。

**在线地址：<https://furry-maimai-fork.github.io/folia-download/>**

![Folia 下载中心](previews/final-hero.png)

## 它能做什么

- **在线体验**：首屏导航、Hero 文字链、独立黑金横条与页脚都提供 Bilibili Toy 在线版入口，免安装即可打开。
- **自动识别系统**：Windows / macOS / Linux / Android，首屏按钮直接指向对应最新安装包。
- **桌面版与精简版**：桌面完整版与 Android 版（Folia Lite）一键切换，体积、文件类型、系统要求同步变化。
- **指定历史版本**：桌面 0.8.2 / 0.8.1 / 0.8.0 / 0.7.29，精简版 1.2.2 / 1.2.1 / 1.2.0 / 1.1.5。
- **多平台安装包**：Windows `.exe`、macOS arm64 `.dmg`、Linux `.deb`，另有 Intel Mac `.dmg` / RPM / tar.gz 入口。
- **模组下载**：8 个精选社区模组，支持按「歌词动画 / 背景 / 系统集成」筛选，直接下载官方目录 zip。
- **版本档案**：桌面版 / 精简版切换，当前版本高亮，历史备注与体积一目了然。
- **完整展示**：全屏歌词截图、能力卡片、Lite 手机预览、版本记录与页脚资源入口。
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
```

## 数据来源

- 桌面版：<https://github.com/chthollyphile/folia-major/releases>
- 精简版：<https://github.com/furry-maimai-fork/folia-lite/releases>
- 模组目录：<https://folium-compound.cielaniska.top/catalog.json>
- 使用指南：<https://folia-site.cielaniska.top/guide/>

当前页面内置的是 2026-12-07 的版本快照，安装包全部直链 GitHub Releases，本站不托管文件。

## 本地预览

直接打开 `index.html` 即可；字体、截图与模组预览都在本地。若浏览器限制 `file://` 字体加载，可起一个静态服务器：

```bash
npx serve .
```

## 许可

站点代码以 AGPL-3.0 发布。Folia 本身、应用截图与模组预览的版权归各自作者所有。
