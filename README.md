# DeskLab

一个可运行的 Electron 小型示例。它把一个本地 HTML 页面放进桌面窗口，并通过一条受控 IPC 能力读取应用内的 Markdown fixture。

## 包含的操作

- Main 创建 `BrowserWindow` 并加载 `index.html`；
- Renderer 点击按钮后调用 `window.deskLab.openDemoFile()`；
- Preload 只暴露运行时信息和一个固定的读取操作；
- Main 校验 `file://` 发送方，再读取 `test-fixtures/hello.md`；
- 测试记录启动、页面加载、IPC、进程指标和窗口关闭到应用退出的生命周期顺序；
- Forge 基础打包与原生模块 ABI 实验。

## 环境

本项目锁定 Electron 43.3.0、Electron Forge 7.11.2，开发环境为 Node.js 24。请使用支持该版本的 macOS、Windows 或 Linux 环境。

```bash
npm install
```

## 运行与操作

启动应用：

```bash
npm run start
```

窗口出现后，点击“打开示例文档”。页面会请求 Preload 暴露的 `openDemoFile()`，Main 接受固定的 `desklab:read-demo-file` channel 后读取应用内 fixture，再把文本显示回页面。

运行自动化检查：

```bash
npm test
```

它会以 smoke 模式启动 Electron，验证 Main、Renderer、IPC 和运行时信息已经依次出现。

单独观察关闭窗口后的生命周期日志：

```bash
DESKLAB_LIFECYCLE_SMOKE=1 npm run start
```

该命令在测试模式下加载窗口后请求关闭，依次输出 `window-close-requested`、`window-closed`、`window-all-closed` 与 `before-quit`。macOS 的正常交互关闭最后一个窗口不会自动调用退出；测试模式显式退出，确保命令能够结束并保留完整事件序列。

生成基础应用目录：

```bash
npm run package
```

macOS arm64 上，产物位于 `out/DeskLab-darwin-arm64/DeskLab.app`。这一步验证的是应用代码与 Electron 运行时如何组成可启动目录；它不生成 DMG 或 MSI 安装器。

## 原生模块实验

项目保留 `better-sqlite3`，用于观察原生模块与 Electron ABI 的关系。

```bash
npm run package:with-native
```

该命令强制将原生模块带入打包流程。若编译或加载失败，请记录 Electron 版本、`process.versions.modules`、操作系统与 CPU 架构，再检查模块是否支持目标运行时，而不是把问题归为普通 JavaScript 依赖错误。

其他可直接阅读的独立示例：

- `scripts/asar-observe.js`：读取 ASAR 内文件、观察写入与 `chdir` 限制；
- `scripts/native-observe.js`：尝试加载 SQLite 原生模块并输出运行时 ABI；
- `scripts/update-select.js`：按平台、架构与通道选择更新元数据。

## 项目结构

```text
main.js                 Main、窗口创建、IPC handler 与运行日志
preload.js              受控的页面桥
renderer.js             页面按钮与结果展示
index.html              DeskLab 界面
test/                   启动与 IPC smoke 测试
test-fixtures/          Markdown 与更新元数据 fixture
scripts/                ASAR、原生模块、更新选择实验
```

本仓库只保存可运行示例、测试、fixture 和操作说明。依赖目录、打包输出、屏幕录制、视频素材和其他生成产物均不纳入版本控制。Forge 同时忽略同名的系列制作目录，避免把非示例内容带入 `app.asar`。
