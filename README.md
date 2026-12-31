# dsh-highlight-translate

DeepSeek Harness 的划词翻译插件：选中文字，点“译”，弹窗给出译文；英文单词和短语会结合所在段落给出语境释义。

- 模型翻：默认跟随当前会话模型，也可在设置里自选 DSH 模型目录中的其他模型。短词带上下文，其余只翻选区。
- 机翻：Bing 优先，失败时回退 Google，不消耗模型 token。
- 设置：可切换翻译方式、选择目标语言和释义模型，也可开启“划词后自动翻译”。

## 安装

### 从 npm 安装（推荐）

插件发布到 npm 后，在 DSH 的 **Plugins → Add plugin** 输入：

```text
dsh-highlight-translate
```

或使用命令行（把 `desktop` 换成实际 profile 名）：

```sh
dsh plugin --profile desktop add dsh-highlight-translate
```

安装对话框的 **安装源 / Source** 选择 npm 官方源（`https://registry.npmjs.org/`）；无法直接访问 npm 时可选择中国大陆镜像源（`https://registry.npmmirror.com/`）。安装完成后点击“立即启用”。从 npm 安装的插件以后可在插件详情页检查更新。

### 从 GitHub 安装

在 **Plugins → Add plugin** 中直接填 GitHub 地址：

```text
https://github.com/XH-10/dsh-highlight-translate
```

或使用命令行：

```sh
dsh plugin --profile desktop add github:XH-10/dsh-highlight-translate
```

开发时也可以在 **Add plugin** 中填写本地目录的绝对路径，或 `npm pack` 生成的 `.tgz` 路径。安装后若插件尚未启用，在 **Plugins** 中打开开关；未自动生效时刷新页面。

## 使用

1. 在对话中选中文字，点击 DSH 选区浮条里的“翻译”。
2. 在其他可读文本（侧栏、设置页等）中选中文字，点击选区旁的“译”按钮。
3. 点击弹窗外、按 `Esc` 或滚动页面可关闭。
4. 在 **设置 → 划词翻译** 中切换翻译方式、选择目标语言和释义模型，或开启自动翻译；悬停“翻译方式”和“释义模型”旁的信息图标可查看说明。

## 设置

| 选项 | 默认 | 说明 |
| --- | --- | --- |
| 翻译方式 | 语境释义 | 语境释义调用模型；仅译文使用 Bing/Google 机器翻译 |
| 目标语言 | 自动（中英互译） | 可选简体中文、English、日本語、한국어、Français、Deutsch、Español、Italiano、Português、Русский、العربية；模型和机翻都按所选语言输出 |
| 释义模型 | 当前会话模型 | 仅对“语境释义”生效；默认跟随当前会话，也可自选 DSH 模型目录中的其他模型；“仅译文”不调用模型 |
| 划词后自动翻译 | 关 | 关闭时先显示“译”按钮；开启后选中即请求 |

默认的“自动（中英互译）”会判断选区：以中文为主的选区译成英文，其余译成简体中文。选定具体目标语言后，两种翻译方式都输出该语言。“仅译文”走 Bing/Google 机器翻译，不经过模型；需要结合语境时用“语境释义”。默认的“当前会话模型”只跟随会话的模型，推理强度仍取该模型支持的最低档。设置保存在浏览器 `localStorage`，不同设备不共享。

## 上下文与 token

- 模型翻在“语境释义”模式下，只有英译中的单词或不超过 4 个词的短语会带上下文并生成一句语境释义。上下文取自选区所在段落（不足时向上取一层），围绕选区截取，最多 600 字符。
- 整句、段落和中文选区只发送选区本身，不要求额外释义。
- 每次只发一次独立模型请求：不带会话历史、系统提示、工具定义或附件；推理强度取模型支持的最低档。
- 相同选区、上下文、方式和目标语言、模型在 10 分钟内命中内存缓存，不重复请求。
- 机翻模式只把选区发送到 Bing，失败时再试 Google。
- 选中文本最多 2000 字符。

## 隐私

- 不读取会话日志，不保存选中的文本或译文；唯一的持久数据是浏览器 `localStorage` 中的设置（翻译方式、目标语言、模型、自动翻译开关）。
- 模型请求发往你在 DSH 中配置的模型提供方；机翻请求发往 Bing/Google 的公开翻译端点。
- 历史、追问、引用、截图、语音、朗读、附件、悬浮胶囊均未包含。

## 范围与限制

- 只处理浏览器能选中的文本。输入框、可编辑区域、对话框、PDF/Office 画布预览以及跨域 iframe 内的网页不支持。
- 默认自动判向：以中文为主的选区译成英文，其余译成简体中文；也可在设置中固定目标语言。
- 目标版本为 DSH Desktop `0.4.0-rc.2`（Windows）；`engines.dsh` 限制为 `^0.4.0-rc.2`，其他版本未测试。
- 匿名机器翻译端点可能限流或变更。

## 开发

无需构建，修改源码后刷新页面即可。

```sh
npm test
npm run check
```

## 发布

维护者发布新版本：

```sh
npm run release -- patch
git push origin main
```

推送 `main` 后，GitHub Actions 会运行测试；如果 `package.json` 的版本尚未发布到 npm，则自动发布并生成 provenance。流程使用 npm Trusted Publishing（OIDC），不需要保存 npm token。

| 路径 | 作用 |
| --- | --- |
| `index.js` | Host 入口与本地路由 |
| `lib/` | 提示词、Bing/Google 机翻、路由与缓存 |
| `client.js` | 选区监听、弹窗、设置页 |
| `locale/` | Plugins 页面标题与说明 |
| `icon.svg` | 插件图标 |

## English

Highlight Translate adds select-to-translate to DeepSeek Harness. Select text and click Translate in DSH's selection pill (or the small floating button outside the conversation); English words and short phrases get a context-aware explanation from your current session model (or another model picked in Settings), while everything else is translated. Switch to machine translation (Bing, then Google) in **Settings → Translate**. The target language defaults to automatic Chinese ↔ English, with Simplified Chinese, English, Japanese, Korean, French, German, Spanish, Italian, Portuguese, Russian and Arabic available explicitly. The plugin sends only the selection, plus up to 600 characters of nearby text for short English selections; it never reads the session log or stores translations. Install via **Plugins → Add plugin** or `dsh plugin --profile web add github:XH-10/dsh-highlight-translate`. Targets DSH 0.4.0-rc.2 Desktop.

## License

MIT
