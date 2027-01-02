/* Shared download data for the Folia download concept pages. */
window.FOLIA = (() => {
  const MAIN_BASE = 'https://github.com/chthollyphile/folia-major/releases/download';
  const LITE_BASE = 'https://github.com/furry-maimai-fork/folia-lite/releases/download';
  const WINLITE_BASE = 'https://github.com/furry-maimai-fork/folia-lite-win/releases/download';
  const KOTLIN_BASE = 'https://github.com/yue784/Folia-kotlin-android/releases/download';
  const MAIN_REPO = 'https://github.com/chthollyphile/folia-major';
  const LITE_REPO = 'https://github.com/furry-maimai-fork/folia-lite';
  const WINLITE_REPO = 'https://github.com/furry-maimai-fork/folia-lite-win';
  const KOTLIN_REPO = 'https://github.com/yue784/Folia-kotlin-android';
  const IOS_REPO = 'https://github.com/furry-maimai-fork/folia-sonnet';
  const IOS_VERSION = '0.8.4.8';
  const IOS_DOWNLOAD_BASE = `${IOS_REPO}/releases/download/${IOS_VERSION}`;
  const MARKET = 'https://folium-compound.cielaniska.top';

  const mainVersions = [
    {
      v: '0.8.6', date: '2026.12.26', latest: true, size: '258.2 MB',
      note: '修好了莫奈连续切歌时封面停滞或空白的问题；还修复了 QQ 音乐歌单简介换行、生僻字或 Emoji 歌单名可能导致 Navi 黑屏的问题。',
    },
    {
      v: '0.8.5', date: '2026.12.26', latest: false, size: '258.2 MB',
      note: '新增独立歌词样式「米偌」（Miro），跟着歌声一笔一画写出，支持译文和罗马音；修好了 Spotify Soloist 临结束时意外暂停及旧缓存导致差分更新失败的问题。',
    },
    {
      v: '0.8.4', date: '2026.12.14', latest: false, size: '237.7 MB',
      note: '修复 0.8.3 镜像地址返回错误导致应用崩溃的问题。',
    },
    {
      v: '0.8.3', date: '2026.12.14', latest: false, size: '237.7 MB',
      note: '从这一版起不再内置网易云和汽水音源；修复 Windows 高采样率音源导出视频失败的问题。',
    },
    {
      v: '0.8.2', date: '2026.11.25', latest: false, size: '255.4 MB',
      note: '新增星云背景效果，播放页全新改版，AI 配色更快了。',
    },
    { v: '0.8.1', date: '2026.11.15', size: '254.8 MB', note: '修好了 Mac 版自动更新的问题，逐字歌词对得更准了。' },
    { v: '0.8.0', date: '2026.11.02', size: '252.1 MB', note: '升级到 Folium 1.3 模组系统，支持读取系统播放状态和外部音源。' },
    { v: '0.7.29', date: '2026.10.21', size: '248.6 MB', note: 'Navidrome 同步、新增 12 套歌词动画。' },
  ];
  const liteVersions = [
    {
      v: '3.0.0', date: '2026.12.27', latest: true, size: '15.2 MB',
      note: '整体性能与稳定性提升：歌词匹配后继续跨源补全逐字、翻译和罗马音，支持外部歌词 API 逐字补全；优化后台资源占用、歌词缓存与 FIA 编辑器，修复设置导入与 GeckoView 兼容问题。',
    },
    {
      v: '2.7.0', date: '2026.12.26', latest: false, size: '15.2 MB',
      note: '歌词匹配更快更准；新增 FIA 歌词编辑器、米偌（Miro）歌词样式与贡献者头像墙；优化壁纸和小部件的后台资源占用。',
    },
    {
      v: '2.6.0', date: '2026.12.26', latest: false, size: '14.8 MB',
      note: '新增桌面歌词小部件（跟随全局样式 + 1 / 2 / 3 号固定样式，最高 30 FPS）；限帧最低档位从 10 FPS 改为 30 FPS；修复群唱显示问题；支持独立照片 / 视频背景与隐藏字幕层。',
    },
    {
      v: '2.5.0', date: '2026.12.26', latest: false, size: '14.9 MB',
      note: '优化设置界面的 UI；修复加载 AI 主题后主界面之外的所有界面被卸载重载的问题；新增壁纸显示功能（含壁纸触摸、独立壁纸背景）。',
    },
    {
      v: '2.4.1', date: '2026.12.23', latest: false, size: '14.9 MB',
      note: '模组市场新增多源镜像检测：官方直连与多个备用源同时探测，先返回可用的目录直接使用；自动发现 mirrors 镜像，预览图、README 和下载跟随选中的源。',
    },
    {
      v: '2.4.0', date: '2026.12.22', latest: false, size: '14.9 MB',
      note: '修复 HUD 状态下屏幕横屏时方向错误的 Bug；修复部分地方没有翻译的问题；增加 Live Update 通知，实测部分机型会自动上岛。',
    },
    {
      v: '2.3.7', date: '2026.12.20', latest: false, size: '14.9 MB',
      note: '控制端禁用随机并修复一直随机；新增自定义桌面图标：支持预设图标、上传图片和当前歌曲封面跟随换歌自动更新，快捷方式也会同步当前选择。',
    },
    {
      v: '2.3.6', date: '2026.12.20', latest: false, size: '14.2 MB',
      note: '修复模组页打开偶尔卡顿（目录改后台异步加载）；调整无歌提示层级，不再挡住设置界面；修复 FPS 限制开关重置回 60 帧的问题。',
    },
    {
      v: '2.3.5', date: '2026.12.19', latest: false, size: '14.2 MB',
      note: '悬浮窗莫奈恢复扫光并隐藏封面；修复隐藏界面后盲点仍能点到看不见的控件；修复纯音乐歌词导致打开软件崩溃。',
    },
    {
      v: '2.3.4', date: '2026.12.19', latest: false, size: '14.2 MB',
      note: '封面兜底搜索改用初叶 Meting API，找封面更快；手动搜歌词自动补齐真实封面；更新弹窗显示 Release 更新日志。',
    },
    {
      v: '2.3.3', date: '2026.12.18', latest: false, size: '14.2 MB',
      note: '修复了群唱模式下悬浮窗状态没有自定义表情的问题',
    },
    {
      v: '2.3.2', date: '2026.12.18', latest: false, size: '14.2 MB',
      note: '修复了町景左右滑动视角时切歌的问题',
    },
    {
      v: '2.3.1', date: '2026.12.17', latest: false, size: '14.2 MB',
      note: '已修复已知问题',
    },
    {
      v: '2.2.0', date: '2026.12.16', latest: false, size: '13.9 MB',
      note: '新增免 Root 状态栏歌词；打通 Root 歌词生态（状态栏 / 灵动岛 / 息屏）；强制横屏支持妙控窗；花火悬浮窗透明；修复歌词与随机动画池问题。',
    },
    {
      v: '2.1.6', date: '2026.12.14', latest: false, size: '13.2 MB',
      note: '横屏设置与面板改成整高两列布局；通知授权前不再显示或触发唤起；自动拉起时等真的开始播放才回前台；新增歌词过滤窗口。',
    },
    {
      v: '2.1.5', date: '2026.12.14', latest: false, size: '13.2 MB',
      note: '没有音乐在播时的提示改成原版浮层卡，10 秒后自动唤起播放；模组设置跟随界面语言，颜色项旁新增调色盘。',
    },
    {
      v: '2.1.4', date: '2026.12.14', latest: false, size: '13.2 MB',
      note: '模组设置与样式名跟着界面语言变；模组设置里的颜色项旁边多了调色盘，点开直接取色。',
    },
    {
      v: '2.1.3', date: '2026.12.14', latest: false, size: '13.2 MB',
      note: '删掉电台墙，打开直接进播放页；没有音乐在播时顶部常驻提示；去掉墙上点了没反应的「定位正在播放」；删掉「启动直接进入歌词动画」设置；文件管理上一级不再卡死。',
    },
    {
      v: '2.1.2', date: '2026.12.14', latest: false, size: '13.3 MB',
      note: '没有音频时也能打开设置；修妙控窗锁定不穿透、不记位置；设置页支持搜索；新增调谐；文件管理补 i18n 与安全区。',
    },
    {
      v: '2.1.1', date: '2026.12.13', latest: false, size: '13.1 MB',
      note: '联动电脑时只同步歌词，颜色还是按本机设置来；悬浮窗现在不会被场景设置隐藏了；修好了手动搜歌词会黑屏的问题；给设置页和弹窗加上了开关动画，滑杆也更不容易误触。',
    },
    {
      v: '2.1.0', date: '2026.12.13', latest: false, size: '13.0 MB',
      note: '新增 5 种语言界面（可跟随系统或手动切换）；现在可以直接在手机设置里调电脑上的歌词样式、背景、动画和音量；新增配对窗口；优化了界面图标和全量翻译。',
    },
    {
      v: '1.3.3', date: '2026.12.11', latest: false, size: '12.5 MB',
      note: '“关于”页面加上了加群入口：会自动查哪个群没满，直接推荐给你并支持复制群号，人数也是实时刷新的。',
    },
    {
      v: '1.3.2', date: '2026.12.11', latest: false, size: '12.5 MB',
      note: '隐藏界面加了淡出动画；修好了莫奈/镜台样式的点击、滑动切歌、双击暂停问题；悬浮窗现在会跟着场景设置自动隐藏；修好了锁屏亮屏和拖动时的误退出；应用内下载恢复了测速和进度条。',
    },
    {
      v: '1.3.1', date: '2026.12.10', latest: false, size: '12.5 MB',
      note: 'AI 配色改成在后台提前加载，悬浮窗也能同步用上；修好了切到后台没高亮色、切换主题闪烁的问题。',
    },
    {
      v: '1.3.0', date: '2026.12.10', latest: false, size: '12.5 MB',
      note: 'AI 配色支持云端缓存；新增播放手势、应用黑白名单；优化了汽水歌词匹配和歌词滚动稳定性。',
    },
    {
      v: '1.2.10', date: '2026.12.09', latest: false, size: '12.5 MB',
      note: '新增播放手势、指定应用过滤（黑白名单）；优化了汽水歌词的匹配准确度和歌词滚动稳定性；参数支持恢复默认。',
    },
    {
      v: '1.2.9', date: '2026.12.09', latest: false, size: '12.5 MB',
      note: '播放页现在支持双击暂停、滑动切歌（可以在设置里关掉）；装饰性模组不会再挡住点击了；动画参数也能一键恢复默认。',
    },
    {
      v: '1.2.8', date: '2026.12.08', latest: false, size: '12.5 MB',
      note: '优化了普通版装模组的流畅度（不再卡顿）；统一了设置存储方式，旧版设置会自动保留。',
    },
    {
      v: '1.2.7', date: '2026.12.08', latest: false, size: '12.5 MB',
      note: '更新了稳定版和 Gecko 版；统一了设置存储方式，旧版设置会自动保留。',
    },
    {
      v: '1.2.6', date: '2026.12.08', latest: false, size: '12.5 MB',
      note: '优化了设置的保存方式，升级不丢数据；稳定版和 Gecko 版现在共用同一套设置。',
    },
    {
      v: '1.2.5', date: '2026.12.08', latest: false, size: '12.5 MB',
      note: '稳定版和 Gecko 版现在可以直接覆盖安装；修好了主题保存、分支下载、横屏设置和下拉框的问题。',
    },
    {
      v: '1.2.4', date: '2026.12.08', latest: false, size: '12.5 MB',
      note: 'Gecko 版和稳定版现在可以互相覆盖安装；修好了设置同步、音频频谱和悬浮层的问题。',
    },
    {
      v: '1.2.3', date: '2026.12.07', latest: false, size: '12.5 MB',
      note: '软件里自带下载页面：可以直接选加速线路、下完自动弹出安装。',
    },
    { v: '1.2.2', date: '2026.12.06', size: '12.5 MB', note: '新增全量模式；修好了安卓 10 的黑条显示问题；合并了网友的改进。' },
    { v: '1.2.1', date: '2026.12.03', size: '12.5 MB', note: '优化了歌词匹配的优先级，修好了一些播放小问题。' },
    { v: '1.2.0', date: '2026.12.03', size: '12.5 MB', note: '新增悬浮窗、妙控窗和系统音频频谱效果。' },
    { v: '1.1.5', date: '2026.12.02', size: '12.4 MB', note: '更新了模组市场，新增全局帧率限制（更省电）。' },
  ];

  const winLiteVersions = [
    {
      v: '0.0.8', date: '2026.12.20', latest: true, size: '20.7 MB',
      note: '修复 AI 主题云缓存 / 测延迟被系统代理卡超时（改直连）；含 0.0.7 的 PlayerCap 歌词恢复、模组下载、设置页点空白、封面同步与安卓 2.3.7 随机样式同步。',
    },
    {
      v: '0.0.7', date: '2026.12.20', latest: false, size: '20.7 MB',
      note: '修复 PlayerCap 空闲卡死导致读不到歌词（自动重启 player_running=[]）；模组下载绕过卡顿系统代理；设置页点空白不再关闭；被控端状态带封面；随机样式由安卓 2.3.7 控制端驱动同步。含 0.0.6 前端同步与 0.0.5 安装/卸载安全限制。',
    },
    {
      v: '0.0.6', date: '2026.12.20', latest: false, size: '20.7 MB',
      note: '同步安卓 ae026f6 / Folia-Lite 2.3.6：模组目录后台异步加载（modMarketCatalogAsync 桥）、无歌提示层级修复、限帧记住上次档位。保留 0.0.5 安装/卸载安全限制与全部 hook 功能。',
    },
    {
      v: '0.0.5', date: '2026.12.20', latest: false, size: '20.7 MB',
      note: '安装/卸载安全修复：安装必须先选上级目录并由安装器创建 Folia-Lite 子文件夹；卸载只删除 install-manifest.txt 登记的文件，绝不递归删目录或用户额外文件，拒绝磁盘根目录。含 0.0.4 全部功能。',
    },
    {
      v: '0.0.4', date: '2026.12.20', latest: false, size: '20.7 MB',
      note: '继续接入 hook 控制：Spotify（9223）、酷狗（12233）、酷我（9224）、COOL Radio（9225）为实验性 CDP 控制；汽水（inspector）、网易云（CDP）控制已实测。QQ/Apple/全民K歌仍只读。hook-only，无 SMTC/歌词 API。',
    },
    {
      v: '0.0.3', date: '2026.12.20', latest: false, size: '20.7 MB',
      note: '新增网易云音乐 hook 控制：暂停/恢复、上一首/下一首、拖动进度走 PlayerCap 的 CDP 9222；汽水音乐走 inspector 9229。hook-only、无 SMTC/歌词 API；妙控窗透明度/拖动、歌词来源 hook、点击画面不隐藏鼠标。',
    },
    {
      v: '0.0.2', date: '2026.12.20', latest: false, size: '20.7 MB',
      note: 'hook-only 修复版：只使用内置 PlayerCap，删除系统媒体 SMTC、歌词 API 与在线歌词兜底；上一首/下一首/暂停/拖动走 hook（汽水 inspector）。修复妙控窗透明度/拖动，歌词来源显示 hook，点击画面不隐藏鼠标。单文件 exe。',
    },
    {
      v: '0.0.1', date: '2026.12.19', latest: false, size: '20.7 MB',
      note: '首个 Windows 版：上游 WindowControls 标题栏、播放页透明背景、妙控窗、壁纸模式、托盘、内置 PlayerCap、汽水音乐控制、安卓版图标。',
    },
  ];

  const kotlinVersions = [
    {
      v: '0.2.2', date: '2027.01.01', latest: true, size: '19.5 MB',
      note: '对齐 folia-major 0.8.6 的全局动效、控制栏与歌词样式（米偌、网格、墙面），修复浮名歌词 KRC 词区间为空时闪退。',
    },
    {
      v: '0.2.1', date: '2026.12.25', latest: false, size: '57.4 MB',
      note: '对齐 major 歌词生态并复刻主题乐园与封面取色主题；播放页、网格与墙面布局同步上游，修复播放/暂停延迟与歌词慢一拍。',
    },
    {
      v: '0.2.0', date: '2026.12.16', latest: false, size: '51.1 MB',
      note: '补齐本地歌词识别与歌词设置；纯 Kotlin 移植花火、莫奈、镜台、调谐、凝彩等逐字歌词样式并完成横竖屏适配。',
    },
    {
      v: '0.1.1', date: '2026.12.12', latest: false, size: '41.1 MB',
      note: '新增智能混音、双实例交叉淡化、统一音频时钟与探索页/私有歌单；修复登录/搜索布局和前台服务崩溃。',
    },
    {
      v: '0.1.0', date: '2026.12.11', latest: false, size: '41.0 MB',
      note: '测试版：支持 Folia ↔ Lite 联动与实时频谱旁路，降低轮询与缓存功耗，需与 Lite 1.2.3 配套使用。',
    },
    {
      v: '0.0.1', date: '2026.12.10', latest: false, size: '2.7 MB',
      note: '首个原生版：网格与 Bravais 主题、Media3 ExoPlayer 播放引擎、三平台登录与在线歌单、十段均衡器。',
    },
  ];

  const fileFor = (channel, platform, v) => {
    const live = window.FOLIA && window.FOLIA.assets && window.FOLIA.assets[channel];
    if (live && v === window.FOLIA.latest[channel] && live[platform]) return live[platform];
    if (channel === 'lite') {
      return `${LITE_BASE}/v${v}/Folia-Lite-${v}.apk`;
    }
    if (channel === 'winlite') {
      return `${WINLITE_BASE}/v${v}/Folia-Lite-Win-Setup-v${v}.exe`;
    }
    if (channel === 'kotlin') {
      return `${KOTLIN_BASE}/v${v}/folia-v${v}.apk`;
    }
    const map = {
      windows: `${MAIN_BASE}/v${v}/Folia-Setup-${v}.exe`,
      macos: `${MAIN_BASE}/v${v}/Folia-${v}-arm64.dmg`,
      macosIntel: `${MAIN_BASE}/v${v}/Folia-${v}-x64.dmg`,
      linux: `${MAIN_BASE}/v${v}/folia-major-${v}-linux-amd64.deb`,
      linuxRpm: `${MAIN_BASE}/v${v}/folia-major-${v}-linux-x86_64.rpm`,
      linuxTar: `${MAIN_BASE}/v${v}/folia-major-${v}-linux-x64.tar.gz`,
      ios: `${IOS_DOWNLOAD_BASE}/Folia-${IOS_VERSION}-ios-unsigned.ipa`,
      harmony: '#download',
    };
    return map[platform] || map.windows;
  };

  const platformMeta = {
    windows: { label: 'Windows', detail: 'Windows 10 / 11 x64', file: '安装包 .exe', icon: 'windows' },
    macos: { label: 'macOS', detail: 'Apple Silicon arm64', file: '磁盘映像 .dmg', icon: 'apple' },
    linux: { label: 'Linux', detail: 'Debian / Ubuntu amd64', file: '软件包 .deb', icon: 'linux' },
    android: { label: 'Android', detail: 'Android 9 及以上', file: '安装包 .apk', icon: 'android' },
    ios: {
      label: 'iOS', detail: 'iOS 15+ arm64 未签名实验包', file: '未签名安装包 .ipa',
      icon: 'apple', available: true, experimental: true,
    },
    harmony: { label: 'HarmonyOS', detail: '暂无发行版', file: '暂无安装包', icon: 'harmony', available: false },
  };

  const mods = [
    {
      id: 'go-code-lyrics', name: 'Go Code', en: 'GO CODE', version: '1.2.4', author: 'Sayge1',
      category: '歌词动画', size: '236 KB', accent: '#f0c674', preview: 'assets/mods/go-code.png',
      desc: '把歌词排成一段会自己敲出来的 Go 代码，光标跟着节拍走。',
      url: `${MARKET}/downloads/go-code-lyrics-1.2.4.zip`,
    },
    {
      id: 'room', name: '房间', en: 'ROOM', version: '1.0.1', author: 'furry-maimai-fork',
      category: '歌词动画', size: '114 KB', accent: '#7fe3c4', preview: 'assets/mods/room.jpg',
      desc: '薄荷色的无尽房间，镜头跟着歌词向深处走。',
      url: `${MARKET}/downloads/room-1.0.1.zip`,
    },
    {
      id: 'wenflash', name: '文闪', en: 'WENFLASH', version: '2.0.3', author: 'furry-maimai-fork',
      category: '歌词动画', size: '730 KB', accent: '#ffb26b', preview: 'assets/mods/wenflash.jpg',
      desc: '类似 Zilux2 的歌词动画：整句连贯排版、镜头跟着唱、自带入场闪烁和水墨晕染效果。',
      url: `${MARKET}/downloads/wenflash-2.0.3.zip`,
    },
    {
      id: 'particles3d', name: '粒子', en: 'PARTICLES', version: '2.1.1', author: 'furry-maimai-fork',
      category: '背景', size: '843 KB', accent: '#8bb8ff', preview: 'assets/mods/particles3d.png',
      desc: '随低频浮动的三维粒子场，可以单独当壁纸。',
      url: `${MARKET}/downloads/particles3d-2.1.1.zip`,
    },
    {
      id: 'smtc-bridge', name: 'PlayerCap 歌词桥', en: 'PLAYERCAP BRIDGE', version: '0.7.8', author: 'furry-maimai-fork',
      category: '系统集成', size: '10.8 MB', accent: '#7dd3fc', preview: 'assets/mods/smtc-bridge.png',
      desc: '用 Folia 控制音乐客户端：自动改宿主设置并开启舞台；切歌快速获取新歌词、末尾预轮询；随包直接内置官方 PlayerCap 普通 exe（不再压缩），解包约 19.25 MiB；网易云 / 汽水 / 酷狗 / Spotify hook 直连。',
      url: 'https://github.com/furry-maimai-fork/smtc-bridge/releases/download/v0.7.8/smtc-bridge-0.7.8.zip',
    },
    {
      id: 'letterpress', name: '活字印刷', en: 'LETTERPRESS', version: '1.1.9', author: 'Aria',
      category: '歌词动画', size: '120 KB', accent: '#d8c8ff', preview: 'assets/mods/letterpress.jpg',
      desc: '铅字排版般的逐字落下，纸面会记住每一句。',
      url: `${MARKET}/downloads/letterpress-1.1.9.zip`,
    },
    {
      id: 'sonic-bg', name: '音域回响', en: 'SONIC RESONANCE', version: '2.3.0', author: 'furry-maimai-fork',
      category: '背景', size: '346 KB', accent: '#9fc4d8', preview: 'assets/mods/sonic-bg.jpg',
      desc: '将声音的波形铺成一片缓慢起伏的背景。',
      url: `${MARKET}/downloads/sonic-bg-2.3.0.zip`,
    },
    {
      id: 'stardrift', name: '星潮·银河', en: 'STARDRIFT', version: '1.39.0', author: 'w0w1w2',
      category: '歌词动画', size: '93 KB', accent: '#c7b9e8', preview: 'assets/mods/stardrift.jpg',
      desc: '歌词沿银河漂流，每个字都带着一点星尘。',
      url: `${MARKET}/downloads/stardrift-1.39.0.zip`,
    },
    {
      id: 'lizi-510-blockwall', name: '积木字墙', en: 'BLOCKWALL', version: '1.0.2', author: 'furry-maimai-fork',
      category: '歌词动画', size: '160 KB', accent: '#aab8ff', preview: 'assets/mods/lizi-510-blockwall.jpg',
      desc: 'LIZI 形态「积木字墙」的 Folium 搬运版，去掉黑底叠在宿主背景上，让歌词一块块垒在画面上。',
      url: `${MARKET}/downloads/lizi-510-blockwall-1.0.2.zip`,
    },
    {
      id: 'lizi-660-mirror-tide', name: '镜潮', en: 'MIRROR TIDE', version: '1.0.0', author: 'furry-maimai-fork',
      category: '歌词动画', size: '277 KB', accent: '#e6a8d8', preview: 'assets/mods/lizi-660-mirror-tide.jpg',
      desc: 'LIZI 660「镜潮」的完整 Folium 搬运版：2 项舞台参数，透明背景，跟随 Folia 字体与主题和 wordColors 关键词着色。',
      url: `${MARKET}/downloads/lizi-660-mirror-tide-1.0.0.zip`,
    },
    {
      id: 'lizi-701-daw-lens', name: '声轨锁镜', en: 'DAW LENS', version: '1.0.0', author: 'furry-maimai-fork',
      category: '歌词动画', size: '388 KB', accent: '#ffb86b', preview: 'assets/mods/lizi-701-daw-lens.jpg',
      desc: 'LIZI 701「声轨锁镜」的完整 Folium 搬运版：15 项舞台参数，透明背景，跟随 Folia 字体与主题和 wordColors 关键词着色。',
      url: `${MARKET}/downloads/lizi-701-daw-lens-1.0.0.zip`,
    },
    {
      id: 'lizi-716-walking-line', name: '空间游走之线', en: 'WALKING LINE', version: '1.0.0', author: 'furry-maimai-fork',
      category: '歌词动画', size: '116 KB', accent: '#8fd7ff', preview: 'assets/mods/lizi-716-walking-line.jpg',
      desc: 'LIZI 716「空间游走之线」的完整 Folium 搬运版：13 项舞台参数，透明背景，跟随 Folia 字体与主题和 wordColors 关键词着色。',
      url: `${MARKET}/downloads/lizi-716-walking-line-1.0.0.zip`,
    },
    {
      id: 'cloud-cache', name: '云缓存供应商', en: 'CLOUD CACHE', version: '0.1.2', author: 'furry-maimai-fork',
      category: 'AI', size: '395 KB', accent: '#8ec5ff', preview: 'assets/mods/cloud-cache.webp',
      desc: '把 Folia 的 AI 主题请求接到本地：先查共享云缓存，命中直接返回；未命中再转发到你自己的 OpenAI 兼容上游，并可按需把生成结果回传云端。',
      url: `${MARKET}/downloads/cloud-cache-0.1.2.zip`,
    },
    {
      id: 'listening-archive', name: '听歌档案', en: 'LISTENING ARCHIVE', version: '1.4.0', author: 'imicola',
      category: '数据与统计', size: '320 KB', accent: '#f6c76b', preview: 'assets/mods/listening-archive.webp',
      desc: 'Folia 本机听歌统计与网易云榜单、时长报告；倾斜密铺封面墙与热力图主视角，支持 Folium 2。',
      url: `${MARKET}/downloads/listening-archive-1.4.0.zip`,
    },
    {
      id: 'visualizer-prompt', name: '提示词', en: 'PROMPT', version: '1.0.12', author: 'baixiao',
      category: '歌词动画', size: '329 KB', accent: '#ffd6e7', preview: 'assets/mods/visualizer-prompt.webp',
      desc: '一句一个小窗，逐词打字并划下划线，唱到的词带残影飞出，镜头跟着推近、横移。',
      url: `${MARKET}/downloads/visualizer-prompt-1.0.12.zip`,
    },
    {
      id: 'visualizer-kinetic', name: '文字PV', en: 'KINETIC TYPE', version: '1.1.12', author: 'baixiao',
      category: '歌词动画', size: '2.2 MB', accent: '#6fe3d2', preview: 'assets/mods/visualizer-kinetic.webp',
      desc: 'JIZURA 原版文字 PV 引擎：逐字排版，十二套风格（noir / crimson / hud / mint / transit / blueprint 等）。',
      url: `${MARKET}/downloads/visualizer-kinetic-1.1.12.zip`,
    },
    {
      id: 'candy-flight', name: '糖果飞行', en: 'CANDY FLIGHT', version: '1.3.1', author: 'furry-maimai-fork',
      category: '歌词动画', size: '524 KB', accent: '#ffb1cf', preview: 'assets/mods/candy-flight.jpg',
      desc: 'Zilux2 的「糖果飞行」3D 歌词效果：糖衣立体字、分层糖果画面、失重漫游、糖果剧场、梦幻立体、纵深穿越与高空下坠。',
      url: `${MARKET}/downloads/candy-flight-1.3.1.zip`,
    },
    {
      id: 'visualizer-jump', name: '跳一跳', en: 'JUMP', version: '1.3.0', author: 'tumuyan',
      category: '歌词动画', size: '610 KB', accent: '#ffe18a', preview: 'assets/mods/visualizer-jump.webp',
      desc: '一个仿跳一跳小游戏的歌词特效。',
      url: `${MARKET}/downloads/visualizer-jump-1.3.0.zip`,
    },
    {
      id: 'folia-link', name: '多端同步', en: 'FOLIA LINK', version: '0.3.0', author: 'furry-maimai-fork',
      category: '系统集成', size: '1.8 MB', accent: '#77e0c2', preview: 'assets/mods/folia-link.jpg',
      desc: '局域网内电脑和手机互控：电脑和手机都能当被控端或控制端，1 个被控端可同时连接多个控制端。控制端配对后按权限控制播放，接收或回写歌词、主题与样式。',
      url: `${MARKET}/downloads/folia-link-0.3.0.zip`,
    },
    {
      id: 'lizi-563-arcade', name: '体素街机', en: 'ARCADE', version: '1.0.2', author: 'furry-maimai-fork',
      category: '歌词动画', size: '402 KB', accent: '#c49bff', preview: 'assets/mods/lizi-563-arcade.jpg',
      desc: 'LIZI 形态「体素街机」的 Folium 搬运版，保留形态自己的场景背景，把歌词放进一台复古街机。',
      url: `${MARKET}/downloads/lizi-563-arcade-1.0.2.zip`,
    },
    {
      id: 'aftertide', name: '潮落 · 多米诺', en: 'AFTERTIDE', version: '1.0.0', author: 'Aftertide',
      category: '歌词动画', size: '181 KB', accent: '#ffd07a', preview: 'assets/mods/aftertide.jpg',
      desc: '逐字跟拍海蓝色舞台上的多米诺骨牌。尾奏时镜头升至正上方，连锁倒下的牌面拼出正在播放的歌曲封面。支持主题与自定义关键词配色。',
      url: `${MARKET}/downloads/aftertide-1.0.0.zip`,
    },
    {
      id: 'salamander-superdeep', name: 'Salamander SuperDeep', en: 'SUPERDEEP', version: '1.3.0', author: 'SuperDeep Tribute',
      category: '歌词动画', size: '1.6 MB', accent: '#d7d9ff', preview: 'assets/mods/salamander-superdeep.jpg',
      desc: '来自 SalamPlayer 的 SuperDeep 沉浸歌词引擎：场景、投影和字形由 Rust/WASM 驱动；在一个模组里切换智能转场、城区、平面与空间幕布。',
      url: `${MARKET}/downloads/salamander-superdeep-1.3.0.zip`,
    },
    {
      id: 'chroma-cut', name: '映彩 ChromaCut', en: 'CHROMACUT', version: '0.8.0', author: 'Haoyumo-123',
      category: '歌词动画', size: '193 KB', accent: '#e5a6a0', preview: 'assets/mods/chroma-cut.jpg',
      desc: '纸页浮游：八方整框入场、微风卷页、慢歌吹散退场、稳定逐字排版与字影，15 种分镜 60 种构图。',
      url: `${MARKET}/downloads/chroma-cut-0.8.0.zip`,
    },
    {
      id: 'visualizer-lanterne', name: '祈灯歌词特效', en: 'LANTERNE', version: '1.0.0', author: 'tumuyan',
      category: '歌词动画', size: '166 KB', accent: '#ffb45e', preview: 'assets/mods/visualizer-lanterne.jpg',
      desc: '从屏幕底部的河面放河灯，逐字点亮，顺水漂远。',
      url: `${MARKET}/downloads/visualizer-lanterne-1.0.0.zip`,
    },
    {
      id: 'folium-rhyme-rap', name: '韵脚说唱 Rhyme Rap', en: 'RHYME RAP', version: '2.1.3', author: 'Folia Community',
      category: '歌词动画', size: '258 KB', accent: '#c4a1ff', preview: 'assets/mods/folium-rhyme-rap.jpg',
      desc: '莫奈式多行歌词墙的 Rap 风格动画：识别行尾单押、双押、三押，韵脚字按押韵组霓虹着色，唱到时按深度弹跳；Flow 侧栏实时显示押韵率、节奏密度、押韵结构与 BPM。',
      url: `${MARKET}/downloads/folium-rhyme-rap-2.1.3.zip`,
    },
  ];

  return {
    mainVersions, liteVersions, winLiteVersions, kotlinVersions, mods, platformMeta, fileFor,
    mainRepo: MAIN_REPO, liteRepo: LITE_REPO, winLiteRepo: WINLITE_REPO, kotlinRepo: KOTLIN_REPO, iosRepo: IOS_REPO, market: MARKET,
    latest: { main: '0.8.6', lite: '3.0.0', winlite: '0.0.8', kotlin: '0.2.2', ios: IOS_VERSION },
    assets: {},
    downloads: {},
    limits: { main: '258.2 MB', lite: '15.2 MB', winlite: '20.7 MB', kotlin: '19.5 MB' },
    sizes: {
      windows: '258.2 MB', macos: '287.2 MB', linux: '258.6 MB', android: '15.2 MB', gecko: '189.8 MB',
      winlite: '20.7 MB', kotlin: '19.5 MB', ios: '110.2 MB', harmony: '—',
    },
  };
})();
