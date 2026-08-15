const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('deskLab', {
  runtime: Object.freeze({
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    platform: process.platform,
    arch: process.arch,
  }),
  openDemoFile: () => ipcRenderer.invoke('desklab:read-demo-file'),
})
