# 纸片场

一个本地优先、低占用的轻量纸片动画编辑器。核心操作保持为：**选对象 → 选动作 → 调时间**。

前端仍是零框架 HTML/CSS/JavaScript；Vite 只负责开发热更新和静态构建，Tauri 2 提供 Windows/macOS 原生桌面窗口。

## 已完成

- SVG 纸片画布、图层选择、拖动、显隐、锁定和拖拽排序
- 滑入、弹出、漂浮、抖动、强调、淡出、飞走动作
- 轨迹画笔：在画布画路线，纸片沿路径运动
- 动作块时间轴、开始时间和时长调整
- 播放、定位、撤销、重做和本地自动保存
- iOS/macOS 原生创作工具风格界面
- Tauri 2 跨平台独立桌面壳

## Windows 开发

前置环境：

- Node.js 20 或更新版本
- Rust stable-msvc
- Visual Studio 2022 Build Tools：勾选“使用 C++ 的桌面开发”和 Windows SDK
- Microsoft Edge WebView2 Runtime

安装并启动：

```powershell
npm install
npm run tauri:dev
```

Tauri 会自动启动 Vite。修改 `index.html`、`styles.css` 或 `app.js` 后，桌面窗口会自动刷新，适合边看边开发。

只运行浏览器开发服务器：

```powershell
npm run dev
```

构建前端：

```powershell
npm run build
```

打包 Windows 安装包：

```powershell
npm run tauri:build
```

产物位于 `src-tauri/target/release/bundle/`。

## macOS 打包

macOS 应用必须在 Mac 或 macOS CI Runner 上构建，Windows 不能正式交叉生成 `.app` / `.dmg`。

```bash
xcode-select --install
rustup target add aarch64-apple-darwin x86_64-apple-darwin
npm ci
npm run tauri -- build --target universal-apple-darwin
```

通用包产物位于：

```text
src-tauri/target/universal-apple-darwin/release/bundle/
```

当前最低系统版本配置为 macOS 12.3。公开分发需要 Apple Developer ID，并完成代码签名与 notarization；本地测试不要求签名，但 Gatekeeper 可能提示风险。

## 应用配置

- 应用名：纸片场
- Identifier：`com.zhipianchang.desktop`
- 默认窗口：1280 × 800
- 最小窗口：900 × 680
- 本地项目键：`paper-stage-project-v1`

开发服务器和正式安装包使用不同 WebView Origin，因此两种模式的 `localStorage` 数据彼此独立。Identifier 发布后不要随意修改，否则会影响应用升级身份和本地数据目录。

## 当前边界

视频导出入口仍只展示准备信息，尚未接入 FFmpeg Sidecar。后续加入 FFmpeg、文件系统或原生命令时，应通过 Tauri capability 按最小权限开放，不启用全局权限。
