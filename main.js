const fs = require('node:fs/promises')
const path = require('node:path')
const { app, BrowserWindow, ipcMain } = require('electron')

const bootStartedAt = process.hrtime.bigint()
const smokeMode = process.env.DESKLAB_SMOKE === '1'
const lifecycleSmokeMode = process.env.DESKLAB_LIFECYCLE_SMOKE === '1'
const capturePath = process.env.DESKLAB_CAPTURE_PATH
const demoFilePath = path.join(__dirname, 'test-fixtures', 'hello.md')
let mainWindow = null

function elapsedMilliseconds() {
  return Number(process.hrtime.bigint() - bootStartedAt) / 1_000_000
}

function logEvent(event, details = {}) {
  process.stdout.write(`${JSON.stringify({
    source: 'desklab-main',
    event,
    elapsedMs: Number(elapsedMilliseconds().toFixed(3)),
    pid: process.pid,
    ...details,
  })}\n`)
}

function runtimeVersions() {
  return {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    modules: process.versions.modules,
  }
}

ipcMain.handle('desklab:read-demo-file', async (event) => {
  const senderUrl = event.senderFrame?.url ?? ''
  if (!senderUrl.startsWith('file://')) {
    logEvent('ipc-request-rejected', { channel: 'desklab:read-demo-file', reason: 'unexpected-sender-url' })
    throw new Error('unexpected sender')
  }
  logEvent('ipc-request-accepted', { channel: 'desklab:read-demo-file', senderUrl })
  const content = await fs.readFile(demoFilePath, 'utf8')
  logEvent('ipc-response-sent', { channel: 'desklab:read-demo-file', bytes: Buffer.byteLength(content) })
  return content
})

logEvent('main-module-loaded', {
  platform: process.platform,
  arch: process.arch,
  versions: runtimeVersions(),
})

app.once('ready', () => {
  logEvent('app-ready-event')
})

async function createWindow() {
  logEvent('create-window-start')

  mainWindow = new BrowserWindow({
    width: 1120,
    height: 720,
    show: false,
    backgroundColor: '#0b1020',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  const { webContents } = mainWindow

  mainWindow.once('close', () => {
    logEvent('window-close-requested', { windowId: mainWindow.id })
  })

  mainWindow.once('closed', () => {
    logEvent('window-closed')
    mainWindow = null
  })

  webContents.on('did-start-navigation', (_event, url, isInPlace, isMainFrame) => {
    if (isMainFrame && !isInPlace) {
      logEvent('renderer-navigation-start', { url })
    }
  })

  webContents.once('dom-ready', () => {
    logEvent('renderer-dom-ready', { rendererPid: webContents.getOSProcessId() })
  })

  webContents.once('did-finish-load', async () => {
    logEvent('renderer-finish-load', { rendererPid: webContents.getOSProcessId() })

    if (lifecycleSmokeMode) {
      logEvent('lifecycle-close-command-issued', { windowId: mainWindow.id })
      mainWindow.close()
      return
    }

    if (!smokeMode) return

    const runtimeText = await webContents.executeJavaScript(
      "document.querySelector('[data-runtime]').textContent",
    )
    logEvent('smoke-ui-observed', { runtimeText })

    const demoFileText = await webContents.executeJavaScript(`
      (async () => {
        const button = document.querySelector('[data-open-demo]')
        const panel = document.querySelector('[data-document]')
        button.click()
        for (let attempt = 0; attempt < 50; attempt += 1) {
          if (panel.textContent.includes('DeskLab')) return panel.textContent
          await new Promise((resolve) => setTimeout(resolve, 20))
        }
        throw new Error('demo file did not reach the Renderer panel')
      })()
    `)
    logEvent('smoke-ipc-observed', { demoFileText })

    const processMetrics = app.getAppMetrics().map((metric) => ({
      type: metric.type,
      pid: metric.pid,
      cpuPercent: Number(metric.cpu.percentCPUUsage.toFixed(2)),
      workingSetSizeKb: metric.memory.workingSetSize,
    }))
    logEvent('process-metrics-observed', { processMetrics })

    if (capturePath) {
      const image = await webContents.capturePage()
      await fs.writeFile(capturePath, image.toPNG())
      logEvent('smoke-capture-written', { capturePath })
    }

    app.quit()
  })

  mainWindow.once('ready-to-show', () => {
    logEvent('window-ready-to-show')
    if (!smokeMode) mainWindow.show()
  })

  await mainWindow.loadFile('index.html')
  logEvent('load-file-resolved')
}

app.whenReady().then(async () => {
  logEvent('when-ready-resolved')
  await createWindow()
})

app.on('window-all-closed', () => {
  logEvent('window-all-closed')
  if (lifecycleSmokeMode || process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  logEvent('before-quit')
})
