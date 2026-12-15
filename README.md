# 素年锦音 — 爱素同人站 · 重构版

> 基于桌面只读项目 `anon-soyo.love` 完成的全量代码重构与资源优化。原项目未做任何写入修改，所有输出与优化均位于当前目录。

## 概览

- 将原版 4,022 行的单文件页面拆分为 **1 个 HTML + 6 个 CSS + 13 个 JS 模块**，并保留原页面结构、配色、文案与交互。
- 角色简介、CP 磕点等页面可见文字已逐页与原版比对，内容一致。
- 运行时体积由 **32.78 MiB（230 个文件）降至 14.54 MiB（57 个文件），减少 55.6%**。
- 无构建步骤、无外部字体、无 CDN 依赖；第三方库与资源全部本地化。
- 原版控制台彩蛋、入口弹窗“反对会逃跑”、Live2D 互动气泡、樱花、粒子、打字机、生日倒计时、节奏游戏与跑酷等均保留。

## 快速预览

Live2D 模型通过 XHR/fetch 加载，请使用本地 HTTP 服务预览（推荐 Python 3 或任意静态服务器）：

```powershell
cd C:\Users\rana\Desktop\ansy
python -m http.server 8080 --bind 127.0.0.1
# 浏览器打开 http://127.0.0.1:8080/
```

直接双击 `index.html`（`file://`）时，浏览器的同源策略会拦截 Live2D 的模型请求，加载提示会显示“⚠️ 加载失败”；这与原版行为一致，其他页面和交互仍可正常使用。

## 目录结构

```text
ansy/
├─ index.html                     # 页面结构（约 58 KB）
├─ assets/
│  ├─ css/                        # tokens / base / layout / components / pages / effects
│  ├─ js/
│  │  ├─ core/                    # app.js（命名空间/事件总线）、router.js
│  │  ├─ features/                # 入口弹窗、音乐、打字机、生日、粒子、樱花、QQ 复制
│  │  ├─ games/                   # rhythm.js、runner.js
│  │  ├─ live2d/live2d.js         # Live2D 按需加载与角色控制器
│  │  └─ main.js                  # 启动入口
│  ├─ images/                     # 21 个优化后的图片/图标（WebP/SVG/PNG）
│  ├─ audio/music.mp3             # 128 kbps CBR，按需加载
│  └─ vendor/                     # PIXI、Cubism Core、pixi-live2d-display
├─ live2d/
│  ├─ anon/                       # model3.json、moc3、expressions、motions、textures(WebP)
│  └─ soyo/
├─ tools/optimize-assets.py       # 可重复执行的可选资源优化脚本
└─ README.md
```

## 代码重构说明

### HTML

- 移除 `index.html` 中的全部内联 CSS、内联脚本与 4 个 base64 模块图标，改为外部文件。
- 保留所有原有 `id`、关键 class、`data-page` / `data-back` 钩子；页面结构改为清晰的语义化分区。
- 补充无障碍标注：`role` / `aria-label` / `aria-live` / `aria-labelledby`、跳转到主内容链接、按钮 `type="button"`、装饰元素 `aria-hidden`。
- 入口弹窗关闭后设置 `inert` 与 `visibility: hidden`，避免隐藏控件继续占据 Tab 焦点。
- 支持 `#story`、`#cp`、`#game`、`#monopoly` 直接进入二级页面，并正确响应浏览器前进/后退。

### CSS

| 文件 | 职责 |
| --- | --- |
| `assets/css/tokens.css` | 色彩、字体、圆角、动效曲线、层级与布局令牌 |
| `assets/css/base.css` | 重置、基础排版、焦点样式、滚动条、选中文本、减少动效 |
| `assets/css/layout.css` | 应用外壳、页面切换、Hero、Live2D 容器、模块导航、页脚 |
| `assets/css/components.css` | 弹窗、音乐按钮、通用卡片、信息表、关系块、社交图标、Toast |
| `assets/css/pages.css` | CP 磕点、互动游戏、大富翁占位页 |
| `assets/css/effects.css` | 背景光斑、点击粒子、樱花画布、打字机光标动画 |

- 清理未使用的样式（如原 `.cp-grid`），修复原 `cp-chase-tag追` / `cp-chase-tag逃` 与 `.cp-chase-tag.追` 选择器不匹配的问题，让追逐标签的颜色真正生效。
- 粒子花瓣的超长内联 SVG data URI 外置为 `assets/images/petal.svg`。

### JavaScript

- 采用“经典脚本 + `defer` + 自研轻量模块注册/事件总线”方案（[core/app.js](assets/js/core/app.js)），无需打包器，也不依赖 ES Module；Live2D 库通过动态注入脚本按需加载。
- 路由集中在 [core/router.js](assets/js/core/router.js)：统一处理导航卡片、返回按钮、键盘 Enter/空格、Esc 返回以及历史记录；页面切换通过 `page:change` 事件通知各模块。
- Live2D 逻辑抽成可复用的 `Live2DCharacter` 控制器（[live2d/live2d.js](assets/js/live2d/live2d.js)），爱音与素世共用同一套加载、缩放、点击气泡、视线跟随与互望逻辑。
- 各模块职责拆分：入口弹窗、音乐、打字机、生日、粒子、樱花、QQ 复制、节奏游戏、跑酷分别位于独立文件。
- 脚本与样式均使用现代浏览器支持的语法（ES2020 级别）。

## 资源优化

### 资源迁移与处理

| 原项目 | 重构后 | 处理方式 |
| --- | --- | --- |
| `images/*.png` | `assets/images/*.webp` | 按实际显示尺寸（含 2× 余量）缩放并转 WebP；立绘因原调色板 PNG 已足够小，保留 PNG 并优化压缩；统一短横线命名 |
| 4 个 base64 模块图标 | `assets/images/module-*.webp` | 提取为独立 128px WebP 文件，从 HTML 移除 7 万余字节内联数据 |
| 粒子遮罩 data URI | `assets/images/petal.svg` | 外置为独立 SVG，由 CSS `mask-image` 引用 |
| `favicon.ico`、`favicon-256.png` | `favicon.ico`（16/32/48）、`favicon-32.png`、`apple-touch-icon.png` | 按用途裁剪尺寸，197 KB 的 ICO 降至约 7 KB |
| `audio/music.mp3`（约 250 kbps） | `assets/audio/music.mp3`（128 kbps CBR） | 由 5.93 MiB 降至 3.03 MiB；`Audio` 对象在入口确认时才创建 |
| `lib/*.js` | `assets/vendor/*.js` | 保持本地原文件；由 Live2D 模块在空闲时按 PixiJS → Cubism Core → pixi-live2d-display 顺序加载 |
| `live2d_models/*` | `live2d/*` | 纹理 PNG→WebP（质量 95，保留透明区隐藏 RGB）；JSON 去空白压缩；移除 2 份与 `model3.json` 完全相同的 `adv_live2d_*.model3.json`；只保留界面用到的动作/表情 JSON（删除其余 196 个未调用的动作表情文件，并同步裁剪 `model3.json`） |

- Live2D 只保留当前界面实际调用的动作与表情：每个角色 1 个动作 + 1 个表情（爱音 `mtn_wink01_C`、素世 `mtn_smile02_L`，表情均为 `exp_smile01`）；其余 196 个未调用的动作/表情 JSON（约 1.09 MiB）已删除，入口配置与动作索引同步更新。原项目目录中仍保留完整动作表情库。
- 保留的 6 个模型 JSON（2 个 `model3.json`、2 个动作、2 个表情）均已通过解析校验，配置引用全部存在；`model3.json` 中的纹理路径已指向 `.webp`。
- 保留两份立绘为优化后的 PNG（约 33 KB / 43 KB），因为原调色板 PNG 比 WebP 更小。

### 体积对比

| 部分 | 原项目 | 重构版 |
| --- | --- | --- |
| HTML | 0.25 MiB（261,684 B） | 0.06 MiB（57,842 B） |
| 图片 | 1.34 MiB | 0.24 MiB |
| 音频 | 5.93 MiB | 3.03 MiB |
| Live2D 模型（moc3 + 纹理 + JSON） | 24.51 MiB | 10.35 MiB |
| 第三方库 | 0.75 MiB | 0.75 MiB（按需加载） |
| CSS + JS | 内联于原 HTML | 约 0.12 MiB（6 + 13 个文件） |
| **运行时合计** | **32.78 MiB / 230 个文件** | **14.54 MiB / 57 个文件（−55.6%）** |

其中：爱音 Live2D 目录 12.46 MiB → 5.63 MiB，素世 12.05 MiB → 4.72 MiB。

### 浏览器实测

在无头 Edge（Chromium，1440×1000，禁用缓存）中对比原版与重构版（该实测在后续动作/表情裁剪之前完成；未调用的动作/表情原本也不会被请求，因此不影响下表流量数据）：

| 指标 | 原版 | 重构版 | 变化 |
| --- | --- | --- | --- |
| 首页 Resource Timing 资源传输量（脚本/样式/图片/模型等，不含背景音乐） | 19.18 MiB | 11.35 MiB | **−40.9%** |
| 同一流程累计 Network 传输量（首页 → 角色 → CP → 游戏 → 大富翁 → 移动端） | 51.95 MiB | 11.45 MiB | **−78.0%** |

全流程差距的关键原因：原版每次从二级页面返回首页都会销毁并重新下载、重建两个 Live2D 模型；重构版离开首页时只暂停渲染循环，返回时直接恢复，同时保留了模型资源。上述数值为单次测试结果，实际会随网络缓存与设备环境浮动。

## 细节美化与体验改进

### 排版与视觉

- 统一字体栈（中文回退到苹方 / 雅黑等系统字体），补充 Segoe UI、等宽字体栈；正文行高微调、标题 `text-wrap: balance`、段落 `text-wrap: pretty`，减少孤字与不均衡换行。
- 生日倒计时使用 `font-variant-numeric: tabular-nums`，数字不再随秒数跳动。
- 角色头像、卡片图标加入柔和的圆角渐变底；页面卡片悬停增加顶部渐变细线与更细腻的阴影；返回按钮、社交图标、游戏按钮增加悬停与按压反馈。
- 入口弹窗添加上缘粉黄渐变饰条、柔光阴影与弹入动画；音乐开关改为玻璃质感圆形按钮，播放时图标轻微摆动。
- Hero 角色身后增加角色色柔光（移动端限定在容器内，避免引入额外横向溢出）；背景加入极淡的角色色径向渐变。
- 新增统一的键盘焦点环、文本选区颜色、细滚动条与跳转主内容链接；标题与链接在深色/浅色背景上的可读性保持一致。
- Live2D / 游戏按钮等交互元素保留原布局与尺寸；图文混排、卡片间距、移动端断点均沿用原版。

### 交互与稳定性修复

- **Live2D**：依赖库与模型在首屏渲染完成后的浏览器空闲时间才开始加载；首页离开时暂停 ticker 并清理气泡/点击冷却，返回时不重复加载。沿用原项目跨 WebGL 上下文的 `glContextID` 重绑策略，确保两个模型同时正常渲染且不再出现 WebGL 警告。
- **路由**：支持深链、浏览器前进/后退；返回按钮、空白点击与 Esc 行为明确；键盘可操作导航卡片（Enter / 空格）。
- **音乐**：音频文件在首次点击“支持”或手动切换时才创建并请求，减少首屏流量；入口未关闭时按钮保持禁用态。
- **打字机**：重写为状态机，修复原版在“完整句子停留 2.5 秒”期间切换标签页后再回来可能卡住的问题；跟随页面切换与标签页可见性暂停/恢复。
- **生日倒计时**：使用 `Intl.DateTimeFormat` 按 `Asia/Tokyo` 计算，并正确处理“生日当天”的显示（原版在生日当天零点后可能跳回下一年倒计时）；仅在首页可见时更新。
- **节奏游戏**：A/S 键盘操作仅在游戏页生效且忽略按键重复/修饰键，避免在其他页面误触计分。
- **跑酷**：首次进入游戏页时才加载图片；改为固定 60fps 时间步进，避免 120Hz 屏幕上速度翻倍；离页或标签页隐藏时停止循环并清理定时器。
- **角色简介立绘**：窄屏下 `.char-portrait-mobile img` 显式设置 `width: auto; height: auto`，避免重构时补充的 HTML `width`/`height` 尺寸提示在移动端只约束宽度、导致图片纵向拉长。
- **樱花与粒子**：樱花花瓣改为预渲染贴图 + 约 60fps 节流，降低绘制开销；花瓣在动画结束后自动回收而不是留在 DOM 中；在系统开启“减少动效”时自动停用粒子和樱花（打字机改为静态展示首句）。
- **无障碍**：图片补充尺寸与 `decoding="async"`、装饰内容隐藏、可交互角色/卡片键盘可达、`aria-live` 状态提示、Toast 的 `role="status"`；移除禁止缩放的 viewport 限制。
- 保留原版控制台彩蛋（“这都被你发现了！”及字符画）与 Live2D SDK 启动日志过滤。

## 验收结果

重构阶段使用无头 Edge（Chromium）在桌面 1440×1000 与移动端 390×844（触屏、DPR 2）下对比原版与重构版，**59 / 59 项检查通过**，包括：

- 两个 Live2D 模型加载成功，桌面与移动端均能正常渲染；无 WebGL 警告。
- 入口弹窗关闭、“反对”按钮逃跑彩蛋、点击 QQ 图标出现复制提示、支持后音乐开始播放、点击爱音/素世出现对应气泡、点击空白出现粒子。
- 角色页、CP 页、游戏页、大富翁页进入与返回首页均正确；空白点击不会误触发页面切换。
- 节奏游戏 80ms 内先后按 A/S 可触发 Perfect 计分并可重置；跑酷画布有实际绘制内容；返回首页后 Live2D 仍可继续渲染。
- 直接访问 `#cp` 深链进入 CP 页；浏览器后退/前进正确回到对应页面。
- 无未捕获异常、无 HTTP ≥ 400、无资源加载失败；SDK 启动日志过滤生效；移动端无未捕获异常。
- 移动端 `scrollWidth` 与原版一致（402px / 390px 视口）：原版角色按设计贴边，重构版未增加横向溢出；`body` 的 `overflow-x: hidden` 使页面视觉上不出现横向滚动。

验收过程中同时生成了原版/重构版的首页、二级页面、游戏过程与移动端截图，用于人工比对；测试脚本仅用于本次验收，未留在交付目录中。

后续修复移动端角色简介立绘比例后，另在 360px / 390px / 600px / 601px / 768px / 1440px 视口下复测：宽屏 260×258.44、窄屏 150×149.09（爱音，原图宽高比 1.0061），素世立绘等比显示，与原版一致。

动作/表情裁剪后进行了 Live2D 专项复测：两个模型加载成功，点击爱音/素世均出现想法气泡；网络请求的模型 JSON 仅为保留的 4 个（2 个动作 + 2 个表情），没有 HTTP ≥ 400、资源加载失败、未捕获异常或 WebGL 警告。

## 工具：重新生成优化资源（可选）

项目已包含生成好的优化资源，日常无需运行以下脚本。若源素材更新，可重新执行：

```powershell
# 依赖：Python 3.10+、Pillow、PATH 中可用的 ffmpeg
python tools/optimize-assets.py --source "C:\Users\rana\Desktop\ydh\anon-soyo.love"
```

- 默认源目录会依次查找项目根目录上级的 `anon-soyo.love` 和 `../ydh/anon-soyo.love`（当前原项目位于后者）；也可用 `--source` 显式指定。输出目录默认为当前项目根目录（可用 `--dest` 覆盖）。
- 脚本**只读取**源项目，生成 `assets/images`、`assets/audio`、`assets/vendor` 与 `live2d`；不会生成或覆盖手写的 CSS/JS。
- 脚本只复制 `LIVE2D_UI_ASSETS` 中列出的动作/表情（当前为每个角色 1 个动作 + `exp_smile01`），并同步裁剪 `model3.json`；如果后续界面新增动作/表情，需要同时更新 `assets/js/live2d/live2d.js` 的 `tapMotionIndex` / `expressionName` 与脚本中的 `LIVE2D_UI_ASSETS`。
- 重复执行会清空并重建 `live2d/<model>` 输出目录，确保旧的未调用动作/表情不会残留；如需保留旧版本，请先提交或备份当前目录。

## 说明与约定

- **Live2D 需要 HTTP(S) 环境**：`file://` 下模型请求会失败，这是浏览器限制与原版一致的已知行为。
- 模块脚本使用经典 IIFE + `Ansy.register(name, { init })` 注册；页面切换通过 `Ansy.bus.on('page:change', handler)` 订阅。新增模块只需引入脚本并在 `index.html` 中按依赖顺序添加 `defer` 标签。
- `router.js` 有意不向 `<html>` 写 `data-page` 属性，以免被页面级的 `[data-page]` 事件委托误匹配；请不要恢复该属性。
- 页面内容、图片与 Live2D 模型素材的版权归原作者及 ©BanG Dream! Project 所有；原页脚的免责声明与联系方式已完整保留在 `index.html` 页脚中。
- 原版项目目录 `anon-soyo.love`（当前位于 `C:\Users\rana\Desktop\ydh\anon-soyo.love`）在本次重构中全程只读，未修改任何文件。
