# 素年锦音 · 爱音 × 素世同人站

> 「无论你真实的一面，还是虚伪的一面，我都喜欢。」

千早爱音与长崎素世的非官方同人爱好者网站，已上线：**[anon-soyo.love](https://anon-soyo.love/)**

[角色简介](https://anon-soyo.love/#story) · [CP 磕点](https://anon-soyo.love/#cp) · [互动游戏](https://anon-soyo.love/#game) · [MyGO 大富翁](https://anon-soyo.love/#monopoly)

## 项目简介

「素年锦音」是一个以《BanG Dream! It's MyGO!!!!!》中千早爱音与长崎素世为核心的非官方同人网站。站点包含角色资料、CP 关系分析、互动小游戏与多种氛围效果，全部在浏览器端运行。

## 站点功能

- **Live2D 角色互动**：首页展示爱音与素世两套 Live2D 模型。点击角色（或聚焦后按回车）会随机显示想法气泡，并播放对应动作与表情；桌面端支持鼠标视线跟随，触屏与小屏设备上两位角色会相互注视。
- **角色简介**：两位角色的立绘与资料卡、身份背景、性格分析、人物关系与成长总结。
- **CP 磕点**：从认知层次、性格互补、剧情独特性等角度展开的「爱素」关系长文。
- **合拍练习室**：键盘 A / S 或按钮操作的节奏同步小游戏，80ms 内先后按下两键可触发 Perfect 合拍。
- **爱素快跑**：Canvas 跑酷小游戏，按空格或点击跳跃，躲开灯、立希和乐奈。
- **氛围与彩蛋**：入口弹窗（点「反对」按钮会逃跑）、全局背景音乐、打字机语录、按东京时间计算的生日倒计时、樱花飘落、点击花瓣粒子、QQ 号一键复制、B 站与小红书入口。
- **响应式与无障碍**：适配桌面与手机尺寸；支持键盘操作、`prefers-reduced-motion` 减少动效、ARIA 状态提示与跳转主内容链接。

> 主页的「MyGO 大富翁」目前为筹备中的预告页；仓库内另附开发中的独立版本 [MyGO!!!!!大富翁_v3.html](MyGO!!!!!大富翁_v3.html)，可单独打开查看。

## 技术栈

| 类别 | 说明 |
| --- | --- |
| 前端 | 原生 HTML5、CSS3、JavaScript（ES2020），无框架、无构建步骤、无 npm 依赖 |
| Live2D | PixiJS 6.5.10 + Live2D Cubism 4 Core + pixi-live2d-display，第三方库全部本地托管 |
| 图形 | Canvas 2D（小游戏、樱花、点击粒子）、CSS 动画与预渲染贴图 |
| 音频 | `HTMLAudioElement`，首次交互后开始播放 |
| 外部依赖 | 无外部字体、无 CDN；页面所需资源均来自本仓库 |
| 部署 | 由 Cloudflare 从 GitHub 仓库自动部署，域名 DNS 也托管在 Cloudflare |

## 目录结构

```text
.
├─ index.html                    # 主站入口
├─ assets/
│  ├─ css/                       # 变量、基础样式、布局、组件、页面、特效
│  ├─ js/
│  │  ├─ core/                   # 命名空间与事件总线、页面路由
│  │  ├─ features/               # 弹窗、音乐、打字机、生日、粒子、樱花、QQ 复制
│  │  ├─ games/                  # 合拍练习室、爱素快跑
│  │  ├─ live2d/                 # Live2D 加载与角色控制
│  │  └─ main.js                 # 启动入口
│  ├─ images/                    # 图标、角色图片与游戏素材
│  ├─ audio/                     # 背景音乐
│  └─ vendor/                    # PIXI、Live2D 等第三方库
├─ live2d/
│  ├─ anon/                      # 爱音模型、纹理、动作与表情
│  └─ soyo/                      # 素世模型、纹理、动作与表情
├─ tools/
│  └─ optimize-assets.py         # 可选的资源维护脚本
├─ MyGO!!!!!大富翁_v3.html        # 独立的大富翁页面（开发中）
├─ 爱素角色介绍.txt               # 角色介绍文案原稿
├─ 爱素磕点.txt                   # CP 磕点文案原稿
├─ DesktopPet.exe                # 附带的 Windows 桌面宠物程序
└─ README.md
```

## 本地运行

本站为纯静态站点，不需要安装依赖或执行构建。克隆或下载本仓库后，在仓库根目录启动任意静态文件服务器即可：

```powershell
python -m http.server 8080
```

然后打开 <http://localhost:8080/>（也可使用 `npx serve .` 等工具）。

> Live2D 模型通过 `fetch` / XHR 加载，需在 `http(s)://` 环境下访问。直接双击 [index.html](index.html) 以 `file://` 打开时，Live2D 会加载失败，其余页面可正常浏览。

## 部署

本站是纯静态站点，没有服务端与数据库。目前由 **Cloudflare** 从该 GitHub 仓库自动部署：推送到 GitHub 后自动发布，线上域名为 [anon-soyo.love](https://anon-soyo.love/)，DNS 由 Cloudflare 托管。

如果要在自己的环境重新部署（以 Cloudflare Pages 为例）：

1. 在 Cloudflare Pages 中连接本 GitHub 仓库；
2. Framework preset 选择 `None`，Build command 留空，Build output directory 使用仓库根目录；
3. 绑定自定义域名，并由 Cloudflare 管理 DNS。

## 维护说明

- **新增页面**：在 [index.html](index.html) 中添加 `.page` 区块和带 `data-page` 的入口，并在 [router.js](assets/js/core/router.js) 的 `PAGE_IDS` 中登记；其它模块可通过 `Ansy.bus.on('page:change', handler)` 感知页面切换。
- **Live2D 动作与表情**：当前只保留界面实际使用的动作与表情（爱音 `mtn_wink01_C`、素世 `mtn_smile02_L`，表情均为 `exp_smile01`），在 [live2d.js](assets/js/live2d/live2d.js) 中通过 `tapMotionIndex` 和 `expressionName` 配置。若要新增，需同步更新对应 `model3.json` 与 [optimize-assets.py](tools/optimize-assets.py) 中的 `LIVE2D_UI_ASSETS`。
- **资源维护**：[optimize-assets.py](tools/optimize-assets.py) 是可选脚本，用于把原始图片、音频和 Live2D 素材压缩为站内使用的格式；它不是运行本站的必需步骤，需要 Python 3.10+、Pillow、ffmpeg 及一份原始素材目录。

## 其它仓库内容

- [MyGO!!!!!大富翁_v3.html](MyGO!!!!!大富翁_v3.html)：独立开发的 MyGO 主题大富翁页面（v3.0），目前未从主页接入，可单独打开。
- [爱素角色介绍.txt](爱素角色介绍.txt)、[爱素磕点.txt](爱素磕点.txt)：站内角色介绍与 CP 分析的文字原稿。
- [DesktopPet.exe](DesktopPet.exe)：附带的 Windows 桌面宠物程序，与网页主站互不依赖。

## 版权与免责声明

- 本站为《BanG Dream! It's MyGO!!!!!》非官方同人爱好者网站，仅供交流与展示，不以任何形式用于商业目的；与官方及权利方无关。
- 站内文本素材整理自网络公开资料，图片、Live2D 模型等素材来源于网络公开渠道及画师公开发布的作品。本站不拥有相关素材的版权，版权归原作者及 ©BanG Dream! Project 所有。
- 如认为本站内容侵犯了您的合法权益，请通过页脚联系方式与我们联系，我们将在核实后第一时间移除相关内容。
- 第三方库（PixiJS、Live2D Cubism Core、pixi-live2d-display 等）版权归各自权利人所有，遵循其原始许可协议。

## 反馈与联系

- 邮箱：2489617989@qq.com
- B 站：<https://space.bilibili.com/3493082876086571>
- 小红书：<https://www.xiaohongshu.com/user/profile/63e0b8cc0000000027037da8>
- QQ：2489617989

欢迎通过 Issue / PR 反馈问题或参与完善；如果喜欢这个项目，也欢迎点一个 Star。
