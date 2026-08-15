const runtime = window.deskLab.runtime

document.querySelector('[data-runtime]').textContent =
  `Electron ${runtime.electron} · Chromium ${runtime.chrome} · Node.js ${runtime.node}`

document.querySelector('[data-platform]').textContent =
  `${runtime.platform} / ${runtime.arch}`

const openDemoButton = document.querySelector('[data-open-demo]')
const documentStatus = document.querySelector('[data-document-status]')
const documentPanel = document.querySelector('[data-document]')

openDemoButton.addEventListener('click', async () => {
  openDemoButton.disabled = true
  documentStatus.textContent = '正在经由 Preload 请求 Main 读取示例文档…'

  try {
    const content = await window.deskLab.openDemoFile()
    documentPanel.textContent = content
    documentStatus.textContent = `已读取 ${content.length} 个字符：Renderer 收到 Main 返回的结果。`
  } catch (error) {
    documentStatus.textContent = `读取失败：${error.message}`
  } finally {
    openDemoButton.disabled = false
  }
})
